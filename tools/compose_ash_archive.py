"""Original procedural instrumental composed for ECHO — Ash Archive.
No samples, reference recordings, or melodies from third-party works.
148 BPM, 48 bars, 4/4; deterministic synthesis and stereo mix.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
from math import pi
SR=44100; BPM=148; beat=60/BPM; bars=48; N=round(bars*4*beat*SR)
rng=np.random.default_rng(814031)
mix=np.zeros((N,2),np.float32)
music=np.zeros_like(mix)
kick_at=[]
def midi(n): return 440*2**((n-69)/12)
def time(d): return np.arange(max(1,round(d*SR)),dtype=np.float64)/SR
def lp(x,hz,order=2):
    return signal.sosfilt(signal.butter(order, min(hz,SR*.47),fs=SR,output='sos'),x)
def hp(x,hz,order=2):
    return signal.sosfilt(signal.butter(order,hz,fs=SR,btype='highpass',output='sos'),x)
def bp(x,l,h,order=2):
    return signal.sosfilt(signal.butter(order,[l,h],fs=SR,btype='bandpass',output='sos'),x)
def add(a,p,x,vol=1,pan=0):
    i=round(p*beat*SR); x=np.asarray(x,dtype=np.float32)*vol
    if len(x)==0:return
    g=np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)],np.float32)
    y=x[:,None]*g if x.ndim==1 else x
    # True circular buffer: the final tail naturally leads into the first bar.
    i%=N; first=min(N-i,len(y));a[i:i+first]+=y[:first]
    if first<len(y):a[:len(y)-first]+=y[first:]
def env(t,atk,dec,sus,rel):
    length=t[-1]+1/SR
    return np.minimum(1,t/atk)*(sus+(1-sus)*np.exp(-np.maximum(t-atk,0)/dec))*np.minimum(1,np.maximum(0,(length-t)/rel))
def kick():
    t=time(.35)
    phase=2*pi*(45*t+95*.022*(1-np.exp(-t/.022)))
    thump=np.sin(phase)*np.exp(-t/0.115)
    click=bp(rng.standard_normal(len(t)),1900,6800)*np.exp(-t/.011)
    return np.tanh(2.1*(thump+.11*click)) * np.minimum(1,t/.0015)*np.minimum(1,(.35-t)/.03)
def snare():
    t=time(.23); z=rng.standard_normal(len(t))
    clap=bp(z,850,8600)
    e=np.exp(-t/.068)
    for delay in (.013,.025,.038):
        e+=.32*np.exp(-np.maximum(t-delay,0)/.018)*(t>=delay)
    body=(np.sin(2*pi*(178*t+10*.03*(1-np.exp(-t/.03))))+.30*np.sin(2*pi*326*t))*np.exp(-t/.034)
    return np.tanh(.75*clap*e+.44*body)*np.minimum(1,t/.0015)*np.minimum(1,(.23-t)/.02)
def hat(op=False):
    d=.22 if op else .075; t=time(d)
    z=hp(rng.standard_normal(len(t)),6800)
    metallic=sum(np.sign(np.sin(2*pi*f*t)) for f in [3921,5123,6281,7519])/4
    x=hp(z+.12*metallic,6000)*np.exp(-t/(.079 if op else .022))
    return np.tanh(x*.64)*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.012)
def tom(note):
    t=time(.24); return np.sin(2*pi*(note*t+60*.027*(1-np.exp(-t/.027))))*np.exp(-t/.07)*np.minimum(1,t/.003)
def bass(note,length,bright):
    t=time(length*beat); f=midi(note)
    sub=np.sin(2*pi*f*t)
    # Stack of original detuned analog-like oscillators, harmonically restricted.
    saw=sum(np.sin(2*pi*f*k*t)/k for k in range(1, min(18,int(6500/f))))
    saw2=sum(np.sin(2*pi*f*1.004*k*t+.3)/k for k in range(1,9))
    filt=lp(.62*saw+.28*saw2,950+bright*1450)
    fuzz=np.tanh(1.7*(filt+.55*sub))
    return (.65*fuzz+.35*sub)*env(t,.004,.065,.66,.024)
def stab(note,length,detune=1,bright=0):
    t=time(length*beat); f=midi(note)
    osc=sum(np.sin(2*pi*f*detune*k*t+0.07*k)/k for k in range(1,11))
    osc=lp(osc,1650+bright*1200)
    return np.tanh(osc*1.3)*env(t,.009,.12,.35,.04)
def pluck(note,length,bright):
    t=time(length*beat); f=midi(note)
    # Bell-like pluck with a soft FM transient, then static harmonics.
    x=np.sin(2*pi*f*t+ (1.75+bright)*np.exp(-t/.06)*np.sin(2*pi*f*2*t))
    x+=.24*np.sin(2*pi*f*2.002*t)+.18*np.sin(2*pi*f*.999*t)
    return lp(x,3100+bright*800)*env(t,.003,.065,.25,.045)
def lead(note,length):
    t=time(length*beat); f=midi(note)
    vibrato=.003*np.sin(2*pi*5.2*t)*(1-np.exp(-t/.12))
    phase=2*pi*f*np.cumsum(1+vibrato)/SR
    a=.52*np.sin(phase)+.35*np.sin(2*phase)+.16*np.sin(3*phase)+.11*np.sin(4*phase)
    b=.5*np.sin(phase*1.003+.25)+.27*np.sin(phase*.996*2+.5)
    return np.tanh(2*(a+b*.6))*env(t,.014,.1,.76,.045)
def riser(beat_len):
    t=time(beat_len*beat); z=rng.standard_normal(len(t))
    x=bp(z,700,7800)*(.15+.85*t/t[-1])**2
    gate=(.30+.7*(.5+.5*np.sin(2*pi*(t/beat)*4)))
    return x*gate*np.minimum(1,(t[-1]-t)/.014)
K=kick(); S=[snare() for _ in range(4)]
H=[hat(False) for _ in range(6)]; OH=[hat(True) for _ in range(3)]
# D minor, Bb major, G minor, A dominant; angular changing phrase.
progress=[(38,[62,65,69,72]),(34,[58,62,65,69]),(31,[55,58,62,65]),(33,[57,61,64,67])]
# Distinct motifs written from scratch, in D minor.
motifs=[
 [(0,69,.65),(.75,65,.4),(1.5,67,.4),(2,62,.7),(3.25,69,.4),(3.75,72,.25)],
 [(0,74,.45),(.75,72,.4),(1.5,69,.6),(2.5,65,.4),(3.25,67,.6)],
 [(0,67,.6),(.75,70,.36),(1.5,74,.4),(2,77,.7),(3.0,74,.6)],
 [(0,76,.6),(.75,73,.4),(1.5,69,.45),(2.5,67,.38),(3,64,.38),(3.5,61,.38)]
]
for b in range(bars):
    pos=4*b; section=b//8; root,chord=progress[b%4]; peak=section in (2,4,5)
    # Driving four-on-the-floor with breakbeat details in alternating measures.
    kicks=[0,1,2,3]
    if b%8==7:kicks=[0,1,2,2.75,3.5]
    if section==3 and b%2:kicks=[0,1.5,2,3.25]
    for j in kicks:
        add(mix,pos+j,K,.84);kick_at.append(pos+j)
    for j in [1,3]:
        add(mix,pos+j,S[(b+int(j))%4],.48 if peak else .42,0.02)
    if b%4==3:
        for j,g in [(2.5,.13),(3.5,.23),(3.75,.16)]:add(mix,pos+j,S[int(j*4)%4],g,-.12)
    for j in range(8):
        add(mix,pos+j*.5+(.012 if j%2 else 0),H[(b+j)%6],.11+(.065 if j%2 else 0),-.4+.8*(j%3)/2)
    if peak:
        for j in [1,3,5,7,9,11,13,15]: add(mix,pos+j*.25+.014,H[(b+j)%6],.06+.02*(j%4==3),.4-0.8*(j%3)/2)
    for j in [.5,1.5,2.5,3.5]:add(mix,pos+j,OH[(b+int(j))%3],.09 if section==3 else .13,.24)
    if b%8==7:
        for j,f in [(3,134),(3.25,117),(3.5,97),(3.75,75)]:add(mix,pos+j,tom(f),.24,(j-3)*1.6-.6)
        add(mix,pos+2,riser(2),.12,.15)
    # 16-step bass: alternating gated octaves and syncopated pickup, no stock loops.
    pattern=[(0,0,.38),(.5,0,.19),(.75,12,.18),(1.25,0,.43),(1.75,0,.20),(2,7,.40),(2.5,0,.22),(2.75,12,.20),(3.25,0,.35),(3.75,-1 if b%4==3 else 7,.19)]
    if section in (1,5):
        pattern=[(0,0,.43),(.5,12,.16),(.75,0,.20),(1.25,7,.21),(1.5,0,.43),(2,0,.40),(2.5,12,.18),(2.75,0,.20),(3.25,7,.35),(3.75,-1 if b%4==3 else 0,.19)]
    for j,n,l in pattern:add(music,pos+j,bass(root+n,l,.76 if peak else .35),.61)
    # Chord stabs for rhythmic harmonic drive, stereo spread.
    stabpos=[.75,2.5] if section in (0,3) else [.75,1.75,2.5,3.5]
    for j in stabpos:
        for k,n in enumerate(chord):
            x=stab(n,.42,1+(.0018*(k-1.5)),.55 if peak else .2)
            add(music,pos+j,x,.088,(-.65+1.3*k/3))
            add(music,pos+j+.75,x,.018,(.65-1.3*k/3))
    # Ascending alternating arpeggio, some skipped notes create room to breathe.
    arp=[0,2,1,3,1,2,0,3,2,3,0,1,2,1,3,0]
    if section!=3 or b%2==0:
        for j,idx in enumerate(arp):
            if (j in (3,7,11,15) and section in (0,1,3)) or (j%2 and section==3):continue
            n=chord[idx]+(12 if (j%8>=4 or peak) else 0)
            x=pluck(n,.24,.8 if peak else .25)
            vol=(.102 if peak else .066)*(1.13 if j%4==0 else .87)
            add(music,pos+j*.25,x,vol,(-.65 if j%2==0 else .65))
            add(music,pos+j*.25+.375,x,vol*.25,(.7 if j%2==0 else -.7))
    # Memorable original lead appears in alternate sections.
    if section in (1,2,4,5):
        for j,n,l in motifs[b%4]:
            if section==1 and j>2.7:continue
            if section==5 and b%2==0:n+=12
            x=lead(n,l)
            add(music,pos+j,x,.20 if section==4 else .16,-.05)
            add(music,pos+j+.375,x,.043,.6)
            add(music,pos+j+.75,x,.026,-.65)
    # Low, ominous sustained tones tie the level to ECHO's atmosphere.
    if section in (0,3,4):
        t=time(4*beat); f=midi(chord[0]-12)
        x=lp(np.sin(2*pi*f*t)+.25*np.sin(2*pi*2*f*t+.4*np.sin(2*pi*.7*t)),560)*env(t,.09,.5,.75,.22)
        add(music,pos,x,.09,-.25)
# Kick-triggered gain reduction for bass and synth layers (rather than clipping).
duck=np.ones(N,np.float32)
d=time(.34); curve=1-.53*np.exp(-d/.087)
for p in kick_at:
    i=round(p*beat*SR)%N; n=min(len(curve),N-i);duck[i:i+n]=np.minimum(duck[i:i+n],curve[:n])
    if n<len(curve):duck[:len(curve)-n]=np.minimum(duck[:len(curve)-n],curve[n:])
mix+=music*duck[:,None]
# Mild analog saturation + stereo master, no hard clipping.
mix=np.tanh(mix*1.13)
mix-=np.mean(mix,axis=0)
mix*=.65/np.max(np.abs(mix))
out=Path(__file__).parent
wavfile.write(out/'ash-archive.wav', SR, (mix*32767).astype(np.int16))
print('seconds',N/SR,'peak',float(np.max(np.abs(mix))),'RMS',float(np.sqrt(np.mean(mix**2))),'BPM',BPM)
