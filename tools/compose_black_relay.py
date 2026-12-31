"""ECHO v12: original dark electro-techno instrumental, 'Black Relay'.
140 BPM, 64 bars, no borrowed samples, tracks, hooks or melodies.
All synthesizer, percussion and room effects are generated numerically.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
PI=np.pi; SR=44100; BPM=140; BEAT=60/BPM; BARS=64; N=round(BARS*4*BEAT*SR)
rng=np.random.default_rng(95483)
drums=np.zeros((N,2),np.float32); music=np.zeros_like(drums); space=np.zeros_like(drums)
kick_times=[]
def tt(d): return np.arange(max(2,round(d*SR)),dtype=np.float64)/SR
def midi(n):return 440*2**((n-69)/12)
def lp(x,f,order=2):
    return signal.sosfilt(signal.butter(order,min(f,SR*.47),fs=SR,output='sos'),x)
def hp(x,f,order=2):
    return signal.sosfilt(signal.butter(order,f,fs=SR,btype='highpass',output='sos'),x)
def bp(x,l,h,order=2):
    return signal.sosfilt(signal.butter(order,[l,h],fs=SR,btype='bandpass',output='sos'),x)
def edge(t,attack,release):
    return np.minimum(1,t/attack)*np.minimum(1,np.maximum(0,(t[-1]+1/SR-t)/release))
def add(buf,when,x,vol=1,pan=0):
    i=round(when*BEAT*SR)%N;x=np.asarray(x,dtype=np.float32)*vol
    g=np.array([np.sqrt(.5*(1-pan)),np.sqrt(.5*(1+pan))],np.float32)
    y=x[:,None]*g if x.ndim==1 else x
    n=min(len(y),N-i);buf[i:i+n]+=y[:n]
    if n<len(y):buf[:len(y)-n]+=y[n:]
def db(x):return 20*np.log10(x+1e-12)
# 909/analog-inspired percussion synthesized from first principles, not samples.
def kick():
    t=tt(.42); phase=2*PI*(48*t+105*.033*(1-np.exp(-t/.033))+40*.004*(1-np.exp(-t/.004)))
    sub=np.sin(phase)*np.exp(-t/.14)
    punch=np.sin(2*phase+.20)*np.exp(-t/.029)
    click=bp(rng.standard_normal(len(t)),1400,5800)*np.exp(-t/.007)
    return np.tanh(2.4*(sub+.175*punch+.055*click))*edge(t,.0009,.025)
def clap():
    t=tt(.24); z=rng.standard_normal(len(t))
    x=bp(z,1050,8900)
    e=np.exp(-t/.064)
    for lag,strength in [(.011,.63),(.022,.52),(.034,.32)]:
        e+=strength*np.exp(-np.maximum(t-lag,0)/.018)*(t>=lag)
    skin=.24*np.sin(2*PI*(184*t+25*.014*(1-np.exp(-t/.014))))*np.exp(-t/.028)
    return np.tanh(x*e*.82+skin)*edge(t,.001,.02)
def hat(opened=False):
    t=tt(.32 if opened else .085)
    noise=hp(rng.standard_normal(len(t)),5100)
    # Triangle-ish metallic oscillators, slightly inharmonic; no 'chip' square waves.
    metal=np.zeros_like(t)
    for f in [3137,4129,5431,6547,7867,9203]:
        metal+=np.sin(2*PI*f*t+rng.uniform(-PI,PI))+.14*np.sin(2*PI*2*f*t)
    metal=hp(metal/6,4700)
    a=np.exp(-t/(.112 if opened else .029))
    return np.tanh((.67*noise+.29*metal)*a)*edge(t,.0015,.01)
def rim():
    t=tt(.12)
    z=.26*bp(rng.standard_normal(len(t)),1000,5400)*np.exp(-t/.019)
    z+=.67*np.sin(2*PI*(760*t+95*.012*(1-np.exp(-t/.012))))*np.exp(-t/.027)
    return np.tanh(z)*edge(t,.001,.012)
def tom(freq):
    t=tt(.26);x=np.sin(2*PI*(freq*t+70*.025*(1-np.exp(-t/.025))))
    return np.tanh(1.3*x)*np.exp(-t/.082)*edge(t,.002,.025)
def ride():
    t=tt(.67);x=bp(rng.standard_normal(len(t)),2900,12500)
    for f in [3929,5609,6841,7749]:x+=.065*np.sin(2*PI*f*t)
    return np.tanh(x*.54)*np.exp(-t/.28)*edge(t,.003,.035)
def noise_sweep(length,down=False):
    t=tt(length*BEAT)
    x=bp(rng.standard_normal(len(t)),480,9200)
    ph=t/t[-1];e=(1-ph if down else ph)**2
    gate=.65+.35*np.sin(2*PI*(t/BEAT)*2)**2
    return x*e*gate*edge(t,.025,.02)
# Continuous analog-like saws: partials are dynamically filtered, with resonance.
def analog(note,length,cut=900,reso=.9,drop=.09,detune=1.006,sub=.5,drive=1.5,atk=.008,rel=.04):
    t=tt(length*BEAT);f=midi(note); max_h=min(28,int(12500/f))
    # Filter decays after note onset; cutoff modulation yields a real squelching envelope.
    cutoff=180+cut*(.20+.80*np.exp(-t/drop))
    x=np.zeros_like(t);y=np.zeros_like(t)
    for k in range(1,max_h+1):
        hz=f*k
        roll=1/np.sqrt(1+(hz/cutoff)**5)
        bump=1+reso*np.exp(-.5*((hz-cutoff)/(cutoff*.22+20))**2)
        a=(roll*bump/k)*(-1 if k%2==0 else 1)
        x+=a*np.sin(2*PI*f*k*t+.04*k)
        y+=a*np.sin(2*PI*f*detune*k*t+.21+.024*k)
    base=np.sin(2*PI*f*t+.05)
    subwave=np.sin(PI*f*t)
    z=np.tanh(drive*(.68*x+.37*y+sub*(.70*base+.30*subwave)))
    return lp(z,6700)*edge(t,atk,rel)*(.80+.20*np.exp(-t/.07))
def deep_bass(note,length,accent,brightness):
    t=tt(length*BEAT);f=midi(note)
    z=analog(note,length,380+brightness*1000, .6+accent*.65,.095,1.003,.9,1.8,.009,.035)
    sub=np.sin(2*PI*f*t)*edge(t,.008,.035)
    return .69*z+.31*sub
def acid(note,length,brightness,accent):
    # A syncopated low-mid resonant analog pulse, riff rather than an 8-bit melody.
    return analog(note,length,530+brightness*2300,1.0+accent*.7,.065,1.005,.06,2.4,.011,.036)
def stab(note,length,wide):
    t=tt(length*BEAT);f=midi(note)
    left=analog(note,length,1050+wide*400,.15,.13,.996,.03,1.2,.008,.075)
    right=analog(note+.03,length,950+wide*400,.35,.15,1.006,.03,1.2,.01,.075)
    # Lower register provides layers, not synthetic squeaks.
    return np.column_stack([left,right])
def pad(note,length):
    t=tt(length*BEAT);f=midi(note)
    w=2*PI*f*t
    a=sum(np.sin(k*w+.38*k)/k for k in range(1,9))
    b=sum(np.sin(k*w*1.004-.21*k)/k for k in range(1,9))
    a=lp(a,660);b=lp(b,680)
    env=edge(t,.24,.34)*(.76+.24*np.sin(2*PI*.52*t))
    return np.column_stack([np.tanh(a*1.1)*env,np.tanh(b*1.1)*env])
K=kick(); C=[clap() for _ in range(4)]; H=[hat() for _ in range(5)];O=[hat(True) for _ in range(5)]
R=[rim() for _ in range(4)];Ride=ride()
# Two original dark harmonic cycles in E flat minor with altered neighboring tones.
roots=[39,39,35,37,39,42,35,34]
harm=[(51,54,58),(51,56,58),(47,51,54),(49,52,56),(51,54,58),(54,57,61),(47,51,54),(46,50,53)]
for b in range(BARS):
    p=b*4; s=b//8; root=roots[b%8]; chord=harm[b%8]
    busy=s in (2,4,5,7)
    # A stable thumping pulse allows the game action to drive the feeling of speed.
    kp=[0,1,2,3]
    if b%8==7:kp=[0,1,2,2.75,3.5]
    if s==3 and b%2==1:kp=[0,1.5,2,3]
    for j in kp:
        add(drums,p+j,K,.95);kick_times.append(p+j)
    for j in (1,3):
        add(drums,p+j,C[(b+int(j))%4],.48 if busy else .41,.02)
        add(space,p+j+.08,C[(b+int(j))%4],.037,-.55)
        add(space,p+j+.19,C[(b+int(j))%4],.024,.62)
    for j in range(8):
        add(drums,p+j*.5+(.014 if j%2 else 0),H[(b+j)%5],.115+(.045 if j%2 else 0),(-.42+.84*(j%3)/2))
    for j in (.5,1.5,2.5,3.5):
        add(drums,p+j,O[(b+int(j))%5],.19 if busy else .135,.28)
    if busy:
        for j in [1,3,5,7,9,11,13,15]: add(drums,p+j*.25+.016,H[(b+j)%5],.045+(.025 if j%4==3 else 0),-.35)
        for j in (.5,2.5):add(drums,p+j,Ride,.07,.45)
    if s not in (0,3) or b%2==1:
        for j,vel in [(.75,.11),(1.5,.145),(2.75,.12),(3.75,.105)]:
            if j==1.5 and b%2:continue
            add(drums,p+j,R[(b+int(j*4))%4],vel,-.45 if j<2 else .35)
    if b%8==7:
        for j,f in [(3,140),(3.25,118),(3.5,90),(3.75,70)]: add(drums,p+j,tom(f),.25,-.6+(j-3)*1.6)
        add(space,p+2,noise_sweep(2),.11,.07)
    if b%8==0:add(space,p,noise_sweep(2,True),.08,-.08)
    # Gated, syncopated deep groove with longer energetic note bodies.
    rhythms=[(.25,0,.24),(.5,0,.45),(1.25,0,.26),(1.6,12,.32),(2.25,0,.42),(2.75,7,.2),(3.25,0,.39),(3.75,-1 if b%8==7 else 0,.22)]
    if b%2==1:rhythms=[(.25,0,.23),(.5,0,.38),(1.25,7,.24),(1.5,0,.45),(2.25,12,.23),(2.55,0,.4),(3.25,0,.26),(3.65,7,.26)]
    if s==3:rhythms=[(.5,0,.43),(1.5,0,.42),(2.5,0,.43),(3.5,-1 if b%2 else 0,.4)]
    for j,n,l in rhythms:
        add(music,p+j,deep_bass(root+n,l,.9 if j<1 else .4,.45 if s==3 else .86),.70)
    # A second resonant synth moves across the pulse in original angular 3+3+2 accents.
    if s not in (0,3) or b%2==0:
        pattern=[(.0,12,.29),(.75,15,.36),(1.5,10,.21),(2.0,12,.42),(2.75,7,.23),(3.5,10,.34)]
        if b%4==3:pattern=[(0,12,.24),(.75,10,.35),(1.5,15,.21),(2.25,12,.30),(2.75,10,.25),(3.5,6,.35)]
        for j,n,l in pattern:
            bright=(.52+.22*np.sin(b*.36+j*.3))+( .12 if busy else 0)
            x=acid(root+n,l,bright,.88 if j in (0,2) else .34)
            vol=.205 if busy else .14
            add(music,p+j,x,vol,-.14)
            add(space,p+j+.375,x,vol*.19,.65)
            add(space,p+j+.75,x,vol*.095,-.55)
    # Big lower-mid bass/chord stabs every other beat, dirty dark warehouse space.
    if s in (1,2,4,5,6,7):
        spots=[.75,2.5] if s in (1,6) else [.75,1.75,2.5,3.5]
        for j in spots:
            for k,n in enumerate(chord):
                x=stab(n,.42,.55 if busy else .2)
                add(music,p+j,x,.054)
                add(space,p+j+.375,x,.015)
                add(space,p+j+.75,x,.007)
    # Wide, restrained dark harmonic wash in alternating phrases; never an 8-bit lead.
    if s in (0,3,4,6,7) and b%2==0:
        for n in chord:
            x=pad(n-12,7.85)
            add(space,p,x,.043 if s==3 else .025)
# Sidechain: quick compression on bass and space against every kick.
duck=np.ones(N,np.float32);t=tt(.39);curve=1-.70*np.exp(-t/.096)
for p in kick_times:
    i=round(p*BEAT*SR)%N;n=min(N-i,len(curve));duck[i:i+n]=np.minimum(duck[i:i+n],curve[:n])
    if n<len(curve):duck[:len(curve)-n]=np.minimum(duck[:len(curve)-n],curve[n:])
# Low-end kept mono, restrained stereo reflections, small bus saturation.
mix=drums+music*duck[:,None]+space*(.4+.6*duck[:,None])
for ch in range(2):mix[:,ch]=hp(mix[:,ch],25)
mix=np.tanh(mix*1.04)
mix-=np.mean(mix,axis=0)
mix*=.76/np.max(np.abs(mix))
out=Path(__file__).parent
wavfile.write(out/'black-relay.wav',SR,(mix*32767).astype(np.int16))
print('seconds',N/SR,'peak',float(np.max(np.abs(mix))),'RMS',float(np.sqrt(np.mean(mix**2))),'BPM',BPM)
