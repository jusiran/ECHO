#!/usr/bin/env python3
"""Generate ECHO's original dry action impact SFX. No samples or recordings."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
DEST = Path(__file__).resolve().parents[1] / 'echo' / 'audio' / 'sfx'


def contact(seed, duration, body_hz, metal_shift):
    rng = np.random.default_rng(seed)
    t = np.arange(round(duration * SR)) / SR
    white = rng.normal(0.0, 1.0, len(t))

    def filt(lo, hi):
        data = sosfilt(butter(2, (lo, hi), btype='bandpass', fs=SR, output='sos'), white)
        return data / max(np.std(data), 1e-8)

    # Falling, short body thump; a little broadband grit to preserve the
    # force of the impact on small speakers without sounding graphic.
    phase = 2*np.pi*(body_hz*t + 88*.012*(1-np.exp(-t/.012)))
    body = .68*np.sin(phase)*np.exp(-t/.031)
    crack = .22*filt(650, 5400)*np.exp(-t/.010)
    grit = .16*filt(180, 1250)*np.exp(-t/.020)
    steel = np.zeros_like(t)
    for f, amp, decay in [(1216,.18,.019),(1988,.13,.017),(3107,.12,.011),(4831,.085,.007)]:
        steel += amp*np.sin(2*np.pi*f*metal_shift*t+rng.uniform(-.35,.35))*np.exp(-t/decay)
    y = (body + crack + grit + steel) * np.minimum(1,t/.0012)
    y = np.tanh(y*1.3)
    y *= np.clip((duration-t)/.025,0,1)
    y /= max(np.max(np.abs(y)), 1e-8)
    y *= 10**(-2.2/20)
    return (y*32767).astype('<i2').tobytes()


def main():
    variants = [(1931,.155,94,.95),(1932,.171,110,1.04),(1933,.160,101,1.12)]
    DEST.mkdir(parents=True, exist_ok=True)
    for i, row in enumerate(variants,1):
        output = DEST / f'archive-contact-{i}.ogg'
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','pipe:0','-c:a','libvorbis','-q:a','5',str(output)],input=contact(*row), check=True)
        print(output.name)

if __name__ == '__main__':
    main()
