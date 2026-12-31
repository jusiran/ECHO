#!/usr/bin/env python3
"""Generate ECHO's original stylized monster-contact SFX. No recorded material."""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
DEST = Path(__file__).resolve().parents[1] / 'echo' / 'audio' / 'sfx'


def contact(seed, duration, body_hz, texture):
    rng = np.random.default_rng(seed)
    t = np.arange(round(duration * SR)) / SR
    white = rng.normal(0.0, 1.0, len(t))

    def filt(lo, hi):
        data = sosfilt(butter(2, (lo, hi), btype='bandpass', fs=SR, output='sos'), white)
        return data / max(np.std(data), 1e-8)

    # A full body pulse, not a ringing metal clang. The low falling pitch
    # resides beneath the sustained, densely textured cutting transient.
    phase = 2*np.pi*(body_hz*t + 75*.018*(1-np.exp(-t/.018)))
    body = .83*np.sin(phase)*np.exp(-t/.058)
    body += .24*np.sin(phase*1.93+.2)*np.exp(-t/.030)
    # Thick, damped, irregular low-mid noise. Modulation gives brief
    # uneven granules of contact rather than a steady hiss.
    slow = filt(30, 140)
    coarse = np.tanh(filt(95, 1550)*1.3)*(0.72+0.28*np.tanh(slow))
    slap = .79*coarse*np.exp(-t/.062)
    textured = np.tanh(filt(450, 4700)*1.4) * (.78+.22*np.tanh(filt(55,210)))
    slice_env = np.minimum(1,t/.004)*np.exp(-t/.040)
    slice = (0.50*texture)*textured*slice_env
    # Brief double crack within the first tens of milliseconds, then a
    # short dry drag tail; no sustained tonal resonances.
    crack = .38*np.tanh(filt(1300,8100)*1.6)*np.exp(-t/.009)
    t2=np.maximum(0,t-.021)
    snap = .33*np.tanh(filt(650,5200)*1.6)*(t>=.021)*np.exp(-t2/.013)
    tail = .21*np.tanh(filt(250,2200)*1.1)*np.exp(-t/.085)*np.minimum(1,t/.018)
    y = body + slap + slice + crack + snap + tail
    y *= np.clip(t/.0008,0,1)*np.clip((duration-t)/.026,0,1)
    # Soft-clipping provides weight and controls random noise peaks.
    y = np.tanh(1.45*y)
    # Smooth cutoff; zero tail and head after compression.
    y *= np.clip(t/.0006,0,1)*np.clip((duration-t)/.024,0,1)
    y /= max(np.max(np.abs(y)), 1e-8)
    y *= 10**(-2.2/20)
    return (y*32767).astype('<i2').tobytes()


def main():
    variants = [(1931,.185,83,1.08),(1932,.195,96,.96),(1933,.181,75,1.17)]
    DEST.mkdir(parents=True, exist_ok=True)
    for i, row in enumerate(variants,1):
        output = DEST / f'archive-contact-{i}.ogg'
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','pipe:0','-c:a','libvorbis','-q:a','5',str(output)],input=contact(*row), check=True)
        print(output.name)

if __name__ == '__main__':
    main()
