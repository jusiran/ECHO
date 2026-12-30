"""HTTP and audio plumbing unit test with fake models, not real inference."""
import io, json, sys, threading, urllib.request, urllib.error, wave
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import voice_server as server
class Segment: text='Ёж спит.'
class FakeWhisper:
    def transcribe(self,audio,**kwargs):
        assert audio.read()==b'fake-audio';assert kwargs['language']=='ru' and kwargs['vad_filter']
        return [Segment()], None
class FakePiper:
    def synthesize_wav(self,text,wav,syn_config):
        assert text=='Ёж спит.' and syn_config['length_scale']==1
        wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(16000);wav.writeframes(b'\x00\x00'*100)
server.MODEL=FakeWhisper();server.PIPER=FakePiper();server.PIPER_CONFIG=lambda **kwargs:kwargs
with server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as s:
    thread=threading.Thread(target=s.serve_forever,daemon=True);thread.start();base=f'http://127.0.0.1:{s.server_port}'
    def post(path,body,typ,origin=base):
        req=urllib.request.Request(base+path,data=body,headers={'Content-Type':typ,'Origin':origin});return urllib.request.urlopen(req)
    try:
        h=json.load(urllib.request.urlopen(base+'/api/health'));assert h['echo'] and h['stt'] and h['tts']
        assert json.load(post('/api/stt',b'fake-audio','audio/webm'))['text']=='Ёж спит.'
        data=post('/api/tts',json.dumps({'text':'Ёж спит.','rate':1}).encode(),'application/json').read();assert data[:4]==b'RIFF'
        try:post('/api/stt',b'fake-audio','audio/webm','https://foreign.example');raise AssertionError('Cross-origin must be rejected')
        except urllib.error.HTTPError as e:assert e.code==403
        try:urllib.request.urlopen(base+'/README.md');raise AssertionError('Server must not expose arbitrary files')
        except urllib.error.HTTPError as e:assert e.code==404
        assert urllib.request.urlopen(base+'/ECHO.html').read().startswith(b'<!doctype html>')
        print('PASS: local-only HTTP, WAV synthesis plumbing, transcription plumbing, cross-origin/file deny')
    finally:s.shutdown();thread.join()
