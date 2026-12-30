#!/usr/bin/env python3
"""Optional ECHO neural speech server. Loopback only; nothing is sent to a cloud API."""
import argparse
import io
import json
import math
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
import wave
import os

ROOT = Path(__file__).resolve().parent
AUDIO_MAX = 12 * 1024 * 1024
MODEL = None
PIPER = None
PIPER_CONFIG = None
MODEL_NAME = ''
LOCK = Lock()


def transcribe(audio):
    with LOCK:
        segments, _ = MODEL.transcribe(io.BytesIO(audio), language='ru', beam_size=5,
                                       vad_filter=True, condition_on_previous_text=False)
        return ' '.join(s.text.strip() for s in segments if s.text.strip()).strip()


def synthesize(text, rate):
    target = io.BytesIO()
    with LOCK, wave.open(target, 'wb') as wav:
        PIPER.synthesize_wav(text, wav, syn_config=PIPER_CONFIG(length_scale=1 / rate))
    return target.getvalue()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Do not log recordings, text or request payloads.
        pass

    def reply(self, status, data, kind='application/json; charset=utf-8'):
        if isinstance(data, dict):
            data = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def valid_origin(self):
        port = self.server.server_port
        host = self.headers.get('Host', '').lower()
        if host not in (f'127.0.0.1:{port}', f'localhost:{port}'):
            return False
        origin = self.headers.get('Origin')
        if origin is not None and origin != 'http://' + host:
            return False
        return self.headers.get('Sec-Fetch-Site') not in ('cross-site', 'same-site')

    def do_GET(self):
        if not self.valid_origin():
            return self.reply(403, {'error': 'Local origin required'})
        if self.path == '/api/health':
            return self.reply(200, {'echo': True, 'stt': MODEL is not None, 'tts': PIPER is not None, 'model': MODEL_NAME})
        if self.path in ('/', '/ECHO.html', '/ECHO-v2.html'):
            return self.reply(200, (ROOT / 'ECHO.html').read_bytes(), 'text/html; charset=utf-8')
        return self.reply(404, {'error': 'Not found'})

    def do_POST(self):
        if not self.valid_origin():
            return self.reply(403, {'error': 'Local origin required'})
        try:
            n = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            return self.reply(400, {'error': 'Invalid length'})
        cap = AUDIO_MAX if self.path == '/api/stt' else 28000
        if not 0 < n <= cap:
            return self.reply(413, {'error': 'Invalid payload size'})
        content_type = self.headers.get('Content-Type', '').split(';')[0]
        if self.path == '/api/stt':
            if MODEL is None:
                return self.reply(503, {'error': 'Whisper is unavailable'})
            if content_type not in ('audio/webm', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/x-wav'):
                return self.reply(415, {'error': 'Audio format unsupported'})
            try:
                return self.reply(200, {'text': transcribe(self.rfile.read(n))})
            except Exception:
                return self.reply(422, {'error': 'Audio could not be recognized'})
        if self.path == '/api/tts':
            if PIPER is None:
                return self.reply(503, {'error': 'Piper voice is unavailable'})
            if content_type != 'application/json':
                return self.reply(415, {'error': 'JSON required'})
            try:
                payload = json.loads(self.rfile.read(n)); text = payload['text']; rate = float(payload.get('rate', 1))
                if not isinstance(text, str) or not text.strip() or len(text) > 4000 or not math.isfinite(rate) or not .6 <= rate <= 1.5:
                    raise ValueError()
            except (ValueError, KeyError, TypeError):
                return self.reply(400, {'error': 'Invalid text or speaking rate'})
            try:
                return self.reply(200, synthesize(text, rate), 'audio/wav')
            except Exception:
                return self.reply(422, {'error': 'Speech synthesis failed'})
        return self.reply(404, {'error': 'Not found'})


def main():
    global MODEL, PIPER, PIPER_CONFIG, MODEL_NAME
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--whisper-model', default='small', help='Multilingual model name or local model directory')
    parser.add_argument('--piper-model', default='ru_RU-irina-medium.onnx')
    parser.add_argument('--download-whisper', action='store_true', help='Explicitly permit initial model download; subsequent starts work locally')
    args = parser.parse_args()
    if not args.download_whisper:
        os.environ['HF_HUB_OFFLINE'] = '1'
        os.environ['TRANSFORMERS_OFFLINE'] = '1'
    try:
        from faster_whisper import WhisperModel
        MODEL = WhisperModel(args.whisper_model, device='cpu', compute_type='int8', local_files_only=not args.download_whisper)
        MODEL_NAME = 'Whisper ' + Path(args.whisper_model).name
        print(MODEL_NAME + ' готов', flush=True)
    except Exception as e:
        print('Whisper недоступен:', type(e).__name__, '— проверь установку или запусти с --download-whisper.', flush=True)
    try:
        try:
            from piper_tts import PiperVoice, SynthesisConfig
        except ImportError:
            from piper import PiperVoice, SynthesisConfig
        PIPER = PiperVoice.load(str(Path(args.piper_model).expanduser().resolve()))
        PIPER_CONFIG = SynthesisConfig
        print('Piper готов', flush=True)
    except Exception as e:
        print('Piper недоступен:', type(e).__name__, '— проверь наличие .onnx и .onnx.json.', flush=True)
    print(f'ECHO: http://127.0.0.1:{args.port}/ECHO.html (Ctrl+C для остановки)', flush=True)
    with ThreadingHTTPServer(('127.0.0.1', args.port), Handler) as server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == '__main__':
    main()
