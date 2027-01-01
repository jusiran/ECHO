#!/usr/bin/env python3
"""Original procedural fantasy-energy and monster foley for ECHO v21.
No recorded samples, musical motifs or third-party source material.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

SR=48000
DEST=Path(__file__).resolve().parents[1]/'echo'/'audio'/'sfx'

def make(kind, seed, duration):
    r=np.random.default_rng(seed)
    t=np.arange(round(SR*duration))/SR
    noise=r.normal(0,1,len(t))
    def band(lo,hi):
        a=sosfilt(butter(2,(lo,hi),btype='bandpass',fs=SR,output='sos'),noise)
        return a/max(np.std(a),1e-8)
    def fall(f,excess,tau):
        return 2*np.pi*(f*t+excess*tau*(1-np.exp(-t/tau)))
    def env(decay,attack=.0015):
        return np.minimum(1,t/attack)*np.exp(-t/decay)
    if kind=='shot-pulse':
        ph=fall(73,245,.026)
        body=np.sin(ph)+.25*np.sin(2.07*ph)
        z=.80*body*env(.059)+.43*np.tanh(band(280,3000))*env(.040)+.3*np.sin(fall(340,960,.048))*env(.046)+.14*band(3800,7600)*env(.011)
    elif kind=='shot-scatter':
        z=.73*np.sin(fall(44,120,.025))*env(.085)+.68*np.tanh(band(85,1450))*env(.072)+.39*np.tanh(band(1100,5600))*env(.051)+.13*np.sin(fall(145,380,.018))*env(.07)
        z+= .23*np.tanh(band(400,3100))*np.exp(-np.maximum(0,t-.021)/.047)*(t>.021)
    elif kind=='hit':
        z=.66*np.sin(fall(69,70,.024))*env(.05)+.72*np.tanh(band(120,1650))*env(.054)+.25*band(1000,6200)*env(.016)
    elif kind=='switch':
        z=.26*band(850,4200)*env(.026)+.36*np.sin(fall(126,100,.019))*env(.033)
        td=np.maximum(0,t-.055)
        z+=.55*np.tanh(band(280,1900))*np.exp(-td/.026)*(t>.055)
    elif kind=='dash':
        z=.69*np.tanh(band(180,2400))*np.sin(np.pi*t/duration)**1.5+.24*np.sin(fall(66,110,.075))*env(.092,.025)
    elif kind=='pickup':
        z=.36*np.tanh(band(380,3100))*env(.056,.013)+.36*np.sin(fall(170,600,.064))*env(.092,.009)+.07*np.sin(fall(401,340,.063))*env(.04)
    elif kind=='hurt':
        z=.74*np.sin(fall(49,81,.021))*env(.077)+.70*np.tanh(band(60,1250))*env(.062)+.14*band(1900,3800)*env(.016)
    elif kind=='death':
        z=.67*np.sin(fall(36,111,.076))*env(.17)+.52*np.tanh(band(70,1600))*env(.13)+.18*band(1500,4400)*env(.039)
    else:
        raise ValueError(kind)
    z=np.tanh(z*1.35)*np.clip(t/.0008,0,1)*np.clip((duration-t)/.025,0,1)
    z/=max(np.max(np.abs(z)),1e-6)
    return (z*10**(-2.2/20)*32767).astype('<i2').tobytes()

def main():
    variants=[('shot-pulse',.20),('shot-scatter',.255),('hit',.176),
              ('switch',.16),('dash',.22),('pickup',.29),('hurt',.20),('death',.46)]
    DEST.mkdir(parents=True,exist_ok=True)
    for i,(kind, dur) in enumerate(variants):
        out=DEST/('fps-'+kind+'.ogg')
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','pipe:0','-c:a','libvorbis','-q:a','5',str(out)],input=make(kind,2701+i,dur),check=True)
        print(out.name)
if __name__=='__main__':main()
