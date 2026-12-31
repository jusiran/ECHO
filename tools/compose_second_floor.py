#!/usr/bin/env python3
"""Original ECHO level II score: IRON VESPERS.
Deterministic procedural electronic composition, all oscillators/noise synthesized.
No external recordings, samples, melodies or music models are used.

Requirements: numpy, scipy, ffmpeg. Usage:
  python tools/compose_second_floor.py
or: python tools/compose_second_floor.py /path/second-floor.mp3
"""
from pathlib import Path
import math
import subprocess
import sys
import tempfile
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR=44100
BPM=154
BEAT=60/BPM
BARS=56
N=round(BARS*4*BEAT*SR)
rng=np.random.default_rng(2026123120)
drums=np.zeros((N,2),dtype=np.float32)
music=np.zeros_like(drums)
ambience=np.zeros_like(drums)
duck=np.ones(N,dtype=np.float32)
pi=np.pi

def time(sec):
    return np.arange(max(1,round(sec*SR)),dtype=np.float64)/SR

def midi(n):
    return 440*2**((n-69)/12)

def filt(x,low=None,high=None,order=2):
    if low is not None and high is not None:
        sos=signal.butter(order,[low,high],btype='bandpass',fs=SR,output='sos')
    elif low is not None:
        sos=signal.butter(order,low,btype='highpass',fs=SR,output='sos')
    else:
        sos=signal.butter(order,high,fs=SR,output='sos')
    return signal.sosfilt(sos,x)

def shape(t,a=.002,d=.05,s=.3,r=.045):
    return np.minimum(1,t/max(a,1e-5))*(s+(1-s)*np.exp(-np.maximum(0,t-a)/max(d,1e-5)))*np.minimum(1,np.maximum(0,t[-1]-t)/max(r,1e-5))

def add(bus,beat,x,gain=1,pan=0):
    i=round(beat*BEAT*SR)%N
    sig=np.asarray(x,dtype=np.float32)
    if sig.ndim==1:
        sig=sig[:,None]*np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)],dtype=np.float32)
    first=min(N-i,len(sig));bus[i:i+first]+=sig[:first]*gain
    if first<len(sig):bus[:len(sig)-first]+=sig[first:]*gain

def kick(heavy=1):
    t=time(.38)
    p=2*pi*(45*t+104*.025*(1-np.exp(-t/.025))+205*.0038*(1-np.exp(-t/.0038)))
    body=np.sin(p)*np.exp(-t/.137)
    knock=np.sin(2*pi*(78*t+72*.011*(1-np.exp(-t/.011))))*np.exp(-t/.037)
    click=filt(rng.normal(size=len(t)),1400,8000)*np.exp(-t/.008)
    out=np.tanh(2.2*(body*.95+knock*.20+click*.045))/np.tanh(2.2)
    return out*shape(t,.0009,.4,1,.028)*heavy

def kick_event(b,level=1):
    add(drums,b,kick(),.78*level)
    t=time(.38)
    # A kick-driven duck, with faster attack than bass and slow pumping release.
    g=(1-.79*np.exp(-t/.105)).astype('float32')
    i=round(b*BEAT*SR)%N;first=min(N-i,len(g))
    duck[i:i+first]=np.minimum(duck[i:i+first],g[:first])
    if first<len(g):duck[:len(g)-first]=np.minimum(duck[:len(g)-first],g[first:])

def snare():
    t=time(.22);n=rng.normal(size=len(t))
    burst=sum(.9**i*np.exp(-np.maximum(0,t-q)/.012)*(t>=q) for i,q in enumerate([0,.009,.018,.028]))
    tail=filt(n,730,9000)*(.38*np.exp(-t/.077)+.32*burst)
    mem=np.sin(2*pi*(173*t+90*.012*(1-np.exp(-t/.012))))*np.exp(-t/.041)
    return np.tanh((tail*.57+mem*.31)*1.5)*shape(t,.001,.1,1,.028)

def hat(opened=False):
    t=time(.29 if opened else .105)
    frequencies=[3187,4729,6131,7403,8767,10421]
    phases=rng.uniform(0,2*pi,len(frequencies))
    metal=sum(np.sin(2*pi*f*t+p) for f,p in zip(frequencies,phases))*.10
    n=filt(rng.normal(size=len(t)),4400,13500)*.69
    return (n+metal)*np.exp(-t/(.082 if opened else .023))*shape(t,.001,.2,1,.02)

def rim():
    t=time(.16)
    metal=np.sin(2*pi*1034*t+2.6*np.sin(2*pi*487*t))*np.exp(-t/.028)
    n=filt(rng.normal(size=len(t)),1200,4800)*np.exp(-t/.027)
    return np.tanh((metal*.8+n*.23)*1.3)*shape(t,.0008,.08,1,.023)

def machine(pitch=0):
    t=time(.25);f=105+pitch*24
    x=np.sin(2*pi*f*t+3.4*np.sin(2*pi*f*2.71*t+2.0*np.sin(2*pi*81*t)))
    x=filt(np.tanh(x*1.6),125,2300)*shape(t,.002,.025,.13,.04)
    return x

def tom(note):
    t=time(.23);f=midi(note)
    p=2*pi*(f*t+115*.025*(1-np.exp(-t/.025)))
    return np.tanh((np.sin(p)*np.exp(-t/.072)+.12*filt(rng.normal(size=len(t)),500,1600)*np.exp(-t/.03))*1.6)*shape(t,.003,.15,1,.035)

def bass(note,beats=.24,bright=0,accent=1):
    t=time(beats*BEAT);f=midi(note)
    # Distinct weight from a clean sine/sub plus a dirty additive pulse.
    sub=np.sin(2*pi*f/2*t)
    saw=sum(((-1)**(k+1)/k)*np.sin(2*pi*f*k*t+(.12 if k%2==0 else 0)) for k in range(1,11))
    pulse=sum(np.sin(2*pi*f*k*t)/k for k in (1,3,5,7,9))
    grit=np.tanh((saw*.76+pulse*.29+np.sin(2*pi*f*2*t+1.9*np.sin(2*pi*f*t))*.13)*2.1)
    # Sweep on every note while retaining a defined sub fundamental.
    hi=filt(grit,high=780+bright*640)
    lo=filt(grit,high=260+bright*140)
    current=np.exp(-t/(.035+bright*.018))
    x=(lo*.70+(hi-lo)*(.26+.65*current)+sub*.57)*shape(t,.004,.046,.73,.021)
    return np.tanh(x*1.25)*accent

def staccato(note,beats=.34,bright=0):
    t=time(beats*BEAT);f=midi(note)
    ph=2*pi*f*t;mod=np.sin(2*pi*f*1.997*t)*(.8+1.7*np.exp(-t/.047))
    fm=np.sin(ph+mod)
    det=sum(np.sin(2*pi*f*k*t*rate)/k for rate in (.995,1.006) for k in (1,2,3,4))*.31
    x=np.tanh((fm*.65+det*.45)*1.65)
    return filt(x,180,1850+1000*bright)*shape(t,.003,.036,.16,.026)

def chord(notes,beats=.80,bright=.35):
    t=time(beats*BEAT);parts=[]
    for j,no in enumerate(notes):
        f=midi(no);p=rng.uniform(0,2*pi)
        s=sum(np.sin(2*pi*f*k*t*det+p)/k for det in (.996,1.004) for k in range(1,7))*.26
        parts.append(s)
    x=np.tanh(sum(parts)/math.sqrt(len(parts))*1.7)
    return filt(x,170,1650+bright*1300)*shape(t,.009,.049,.33,.13)

def pad(notes,beats=4):
    t=time(beats*BEAT);arr=[]
    for j,no in enumerate(notes):
        f=midi(no);p=rng.uniform(0,2*pi)
        arr.append(np.sin(2*pi*f*t+p+.35*np.sin(2*pi*(.27+j*.08)*t)))
        arr.append(np.sin(2*pi*f*2.004*t+p+.8*np.sin(2*pi*(.33+j*.09)*t))*.22)
    x=sum(arr)/len(notes);x=filt(x,75,650)
    return x*shape(t,.19,.4,.78,.28)

# The 7 eight-bar phrases alternate groove, tension and release. A new
# syncopated lower-register pattern drives this floor rather than a quote.
patterns=[
 [(1,39),(3,39),(5,42),(6,39),(9,39),(10,46),(13,40),(15,39)],
 [(2,39),(3,39),(5,39),(7,40),(9,42),(11,39),(13,46),(14,42)],
 [(1,37),(3,37),(5,39),(7,37),(9,37),(10,44),(13,42),(15,37)],
 [(1,35),(2,35),(5,39),(7,35),(9,35),(11,40),(13,42),(15,39)],
 [(1,39),(3,39),(6,46),(7,39),(9,39),(11,40),(13,42),(15,39)],
]
# Distinctive, 2-bar call/response, syncopated and mostly non-repeating.
motifs=[
 [(1.50,63,.28),(2.75,66,.24),(3.50,64,.28)],
 [(0.75,58,.28),(1.50,61,.38),(2.50,62,.21),(3.75,66,.22)],
 [(0.50,63,.32),(1.75,67,.23),(3.25,66,.30)],
 [(1.00,62,.23),(2.00,58,.25),(3.00,61,.42)],
]
chords=[[51,58,63,66],[49,56,61,64],[47,54,59,63],[51,58,64,67]]

for bar in range(BARS):
    section=bar//8;within=bar%8;start=bar*4
    # Four-on-floor pulse throughout; one-beat anticipation before new sections.
    for q in range(4):
        if within==7 and q==3 and section in (1,3,5):continue
        kick_event(start+q,1.02 if section in (2,4,5) else .97)
    # Backbeat plus section-specific percussion.
    for q in (1,3):
        add(drums,start+q,snare(),.31 if section==3 else .38,(-.08 if q==1 else .08))
    for k in range(8):
        if k%2 or section not in (0,3,6):
            add(drums,start+k*.5+.013*(k%2),hat(opened=k%2==1 and section in (1,2,4,5)),(.13 if k%2 else .072)*(1.08 if section in (2,4) else 1),(-.27 if k%2 else .34))
    if section in (1,2,4,5,6):
        for k in (3,7,11,15):
            if k==15 and within%2==0:continue
            add(drums,start+k*.25+.008,hat(),.062+(.021 if k==11 else 0),.48 if k%8==3 else -.42)
    for k in ((1.75,3.25) if within%2 else (.75,2.50)):
        add(drums,start+k,rim(),.12 if section in (0,3) else .18,.26 if within%2 else -.31)
    if within%2==0:add(drums,start+2.25,machine(within%3),.15 if section!=3 else .21,-.47)
    else:add(drums,start+.25,machine((within+1)%3),.135,.49)
    if within==7:
        for i,k in enumerate((2.50,3.00,3.5,3.75)):
            add(drums,start+k,tom(42-i),.18+.035*i,-.37+.22*i)
            if section in (1,3,5) or section==6:add(drums,start+k,rim(),.13,.37-.22*i)
    root_pattern=[0,1,2,3,4,1,0][section]
    pat=patterns[(root_pattern+(1 if within in (3,7) else 0))%len(patterns)]
    # Offset from kick, a brief sixteenth pulse never muddies the transient.
    for k,note in pat:
        if section==3 and k in (2,10,14):continue
        if within==7 and k==15:note=39
        duration=.20 if k in (3,7,11,15) else .32
        bright=[.16,.45,.82,.22,1,.63,.36][section]
        acc=1.09 if k in (1,5,9,13) else .83
        add(music,start+k*.25,bass(note,duration,bright,acc),.53 if section in (2,4) else .47)
    # Grow a low ghostly drone across phrase boundaries (sidechain keeps it out
    # of the kick). Original chord voicings deliberately alternate.
    harmony=chords[(bar//2+section)%len(chords)]
    if within%2==0:add(ambience,start,pad([harmony[0]-12,harmony[-1]-12,harmony[1]],8),.13 if section in (3,5) else .09,-.16)
    if section in (0,6):
        phrase=motifs[(within+section)%len(motifs)] if within%2 else []
    elif section==3:
        phrase=motifs[(within+1)%len(motifs)][::2] if within%2 else []
    else:
        phrase=motifs[(within%4)]
    for q,no,duration in phrase:
        bright=.38+(.38 if section in (2,4) else 0)
        s=staccato(no,duration,bright)
        level=.18 if section in (1,2,4,5) else .115
        add(music,start+q,s,level,-.18 if int(q*4)%2 else .21)
        # Rhythmic dark delay, wrapped through the track boundary.
        add(music,start+q+.75,s,level*.27,.51)
        add(music,start+q+1.50,s,level*.11,-.54)
    if section in (1,2,4,5) and within%2==0:
        q=.75 if within in (0,4) else 2.75
        x=chord(harmony,.78,.48 if section in (2,4) else .28)
        add(music,start+q,x,.20,-.16)
        add(music,start+q+.75,x,.056,.55)
    if section in (2,4) and within in (2,6):
        # Sharp percussive high answer, hand designed and not a sample.
        for q,n in [(2.25,75),(2.75,70),(3.25,73)]:
            y=staccato(n,.28,.8);add(music,start+q,y,.095,.41);add(music,start+q+.75,y,.025,-.55)
    if within==7:
        # Filtered noise surge points to the next phrase without silence.
        t=time(BEAT*.95);n=filt(rng.normal(size=len(t)),1800,9500)*np.sin(pi*t/(BEAT*.95))**2
        add(ambience,start+3.03,n,.16,0)

# An original machine texture below the music, with a circular echo to avoid a
# hard loop tail. Crossfeed is mixed quietly to retain mono compatibility.
mix=drums+music*duck[:,None]+ambience*(.37+.63*duck[:,None])
delay=int(.75*BEAT*SR)
cross=np.roll(mix[:,::-1],delay,axis=0)*.035+np.roll(mix,2*delay,axis=0)*.012
mix=mix+cross
# Subtle saturator and DC blocking provide clean transients and headroom.
mix=filt(np.asarray(mix,dtype=np.float64).T,low=28).T
mix=np.tanh(mix*1.65)
mix=mix/np.max(np.abs(mix))*.77
# Smooth the sub-millisecond boundary mismatch left by causal mastering,
# without changing bar length or dropping a beat. MP3 stores gapless trim.
edge_count=round(SR*.003)
edge_curve=(.5+.5*np.cos(np.linspace(0,pi,edge_count)))[:,None]
boundary=(mix[0]+mix[-1])*.5
mix[:edge_count]+=(boundary-mix[0])*edge_curve
mix[-edge_count:]+=(boundary-mix[-1])*edge_curve[::-1]

default=Path(__file__).resolve().parents[1]/'echo'/'audio'/'second-floor.mp3'
out=Path(sys.argv[1]) if len(sys.argv)>1 else default
out.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as td:
    raw=Path(td)/'iron-vespers.wav'
    wavfile.write(raw,SR,np.round(mix*32767).astype('<i2'))
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(raw),'-codec:a','libmp3lame','-b:a','192k','-metadata','title=Iron Vespers','-metadata','artist=ECHO original soundtrack','-metadata','comment=Original procedural synthesis; 154 BPM',str(out)],check=True)
print('Iron Vespers',out,'BPM',BPM,'bars',BARS,'seconds',N/SR,'peak',float(np.max(np.abs(mix))),'RMS',float(np.sqrt(np.mean(mix**2))))
