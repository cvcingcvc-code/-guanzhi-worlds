"""《风过一江》. Original stereo Foley and a sparse modal score for six shots. No sample library."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np
from aisle import project
from present import save,sha

HZ=48000
FPS=24
CUT=168
SHOTS=('A','B','C','J90','J82','J56')
SECONDS=45
N=HZ*SECONDS
TWO_PI=2*np.pi
SEED=12307


def smooth(t):
    t=np.clip(t,0.,1.)
    return t*t*(3.-2.*t)


def ramp(t,start,fade,end,tail):
    return smooth((t-start)/fade)*smooth((end-t)/tail)


def band(rng,n,centre,width):
    """Zero-mean unit-power log-normal band of noise, frequencies in Hz, width in octaves."""
    f=np.fft.rfftfreq(n,1/HZ)
    env=np.exp(-.5*(np.log2(np.maximum(1.,f)/centre)/width)**2)
    z=(rng.normal(size=len(f))+1j*rng.normal(size=len(f)))*env
    z[0]=0.
    a=np.fft.irfft(z,n)
    return a/max(1.e-9,a.std())


def add(track,start,mono,pan=0.,gain=1.):
    frame=round(HZ*start)
    n=max(0,min(len(mono),len(track)-frame))
    angle=(1+np.clip(pan,-1.,1.))*np.pi/4
    # Interaural time difference limited to 0.43 milliseconds.
    for ch,amp in enumerate((np.cos(angle),np.sin(angle))):
        off=frame+round(np.clip((1-2*ch)*pan,0.,1.)*.00043*HZ)
        use=min(n,len(track)-off)
        if use>0:track[off:off+use,ch]+=mono[:use]*gain*amp


def silk(rng,hz,duration,pluck,slide=0.,harmonic=False):
    """A synthetic plucked string with two polarisations and a short wooden soundboard response."""
    t=np.arange(round(duration*HZ))/HZ
    out=np.zeros_like(t)
    bend=np.exp(-t*5.1)
    # Reverse the approach over a short slide. Hold the final pitch.
    u=t+.00052*(1-np.exp(-45*t))+slide*(1-bend)/5.1
    if not harmonic:
        onset=rng.uniform(.083,.36)
        u+=.000091*smooth((t-onset)/.24)*np.sin(t*TWO_PI*rng.uniform(4.3,5.9))*np.exp(-t*1.5)
    length=rng.uniform(.92,1.08)
    for k in range(1,26):
        f=k*hz*np.sqrt(1.+.000087*(k*k-1))
        if f>11900:break
        tau=length*(1.42 if harmonic else .695)/(1.+.034*k+.007*k*k)*(164/hz)**.18
        # A bridge near the end of the instrument couples the upper modes much more strongly at attack.
        amp=np.sin(np.pi*pluck*k)*np.exp(-k/12.)/k**.849
        amp*=.83+.36*np.sin(f*.0141)+.23*np.exp(-.5*((f-471.)/212.)**2)
        if harmonic:amp*=np.exp(-.107*(k-1)**2)
        ringing=np.exp(-t/tau)
        fast=np.exp(-t*(26.+1.78*k))
        phase=TWO_PI*f*u+rng.uniform(-.16,.26)*k**.6
        voice=np.sin(phase)+.32*np.sin(phase*1.0021+.37)
        out+=amp*(ringing*voice+fast*np.sin(phase-.749)*min(1.36,.114*k))
    tick_length=round(.158*HZ)
    tt=t[:tick_length]
    tap=band(rng,tick_length,1960 if harmonic else 1513,1.18)*np.exp(-tt*153)
    for f,level in [(101.,.44),(171.,1.),(321.,.74),(533.,.441),(940.,.23)]:
        tap+=np.sin(TWO_PI*f*tt+rng.uniform(-1.,1.))*np.exp(-tt*55)*level
    out[:tick_length]+=(.065 if harmonic else .16)*tap
    out*=smooth(t/(.0026 if harmonic else .00086))*smooth((duration-t)/.23)
    return out/(.37+np.sin(pluck*np.pi))


def bronze(t,hz):
    x=np.zeros_like(t)
    for ratio,amp,decay in ((.5,.32,2.95),(1.,1.,3.08),(1.198,.18,1.35),
                            (1.52,.14,1.24),(2.006,.32,1.95),(2.745,.17,1.04),
                            (3.994,.088,.63),(5.17,.09,.52),(7.36,.045,.32)):
        q=TWO_PI*t*hz*ratio
        x+=amp*np.exp(-t/decay)*(np.sin(q)+.35*np.sin(q*1.0031))
    return x*smooth(t/.021)*smooth((t[-1]-t)/.53)


def chamber(rng,track):
    # Damped late reflections. A different impulse per channel avoids a fixed comb.
    n=round(2.6*HZ)
    t=np.arange(n)/HZ
    out=np.zeros_like(track)
    size=1<<((len(track)+n-1).bit_length())
    for ch in (0,1):
        ir=(band(rng,n,575,1.7)+.24*band(rng,n,2320,1.2))*np.exp(-3.*t)*smooth((t-.037)/.21)
        ir*=.344/np.linalg.norm(ir)
        for delay,amp in ((.029,.168),(.051,.113),(.086,.094),(.161,.066)):
            ir[round((delay+rng.uniform(-.004,.004))*HZ)]+=amp
        mono=.64*track[:,ch]+.36*track[:,1-ch]
        out[:,ch]=np.fft.irfft(np.fft.rfft(mono,size)*np.fft.rfft(ir,size),size)[:len(track)]
    return out


# Seconds, MIDI pitch, level, direction, bright node touch, pitch approach in semitones.
PHRASES=[
    (.77,38,.116,-.18,0,.35),(2.04,45,.082,.09,0,0.),(3.35,50,.091,.17,0,0.),
    (5.23,57,.068,.31,1,0.),(7.65,54,.077,-.23,0,-.55),(8.93,52,.064,-.06,0,.31),
    (10.32,45,.074,.14,0,0.),(12.6,38,.097,-.15,0,.15),
    (14.44,59,.062,.18,1,0.),(15.1,62,.057,.3,1,0.),(16.98,57,.064,.11,1,0.),
    (18.42,52,.056,-.11,0,-.56),
    (21.84,47,.072,-.16,0,.22),(22.95,54,.061,.08,0,0.),(24.26,57,.059,.27,0,-.5),
    (25.18,62,.046,.17,1,0.),(26.13,64,.051,.09,1,0.),(27.51,59,.047,-.08,0,.15),
    (29.23,42,.07,.05,0,0.),(30.78,50,.056,-.09,0,.19),(32.31,52,.055,-.18,0,-.65),
    (33.02,54,.042,.14,0,0.),(35.3,45,.064,-.13,0,0.),(36.53,57,.048,.17,1,0.),
    (38.36,52,.06,.04,0,.29),(40.11,38,.093,-.21,0,.24),(40.37,50,.043,.1,1,0.),
    (41.76,62,.039,.23,1,0.)]


def score():
    rng=np.random.default_rng(SEED)
    a=np.zeros((N,2))
    for start,note,level,pan,bright,slide in PHRASES:
        hz=440*2**((note-69)/12)
        pluck=rng.uniform(.128,.272)
        dry=silk(rng,hz,5.,pluck,2**(slide/12)-1.,bool(bright))
        add(a,start,dry,pan,level)
    for start,hz,amp,pan in ((3.95,147.2,.026,-.21),(13.81,221.1,.011,.35),(39.26,147.2,.009,-.37)):
        add(a,start,bronze(np.arange(10*HZ)/HZ,hz),pan,amp)
    return a+chamber(rng,a)


def snow():
    rng=np.random.default_rng(SEED+1)
    n=round(HZ*22.4)
    t=np.arange(n)/HZ
    a=np.zeros((N,2))
    env=ramp(t,0,.87,22.4,3.46)
    state=np.interp(t,[0.,4.8,6.4,8.,10.1,12.3,14.1,16.,19.,21.],[.58,.84,.74,1.08,.87,1.14,.75,.49,.59,.41])
    for sweep in range(5):
        centre,spread,level=[(93,1.,.013),(264,1.,.012),(615,.76,.0059),
                             (1370,.9,.0029),(3000,1.,.0017)][sweep]
        bed=band(rng,n,centre,spread)
        for ch in (0,1):
            air=.66*bed+.74*band(rng,n,centre*1.02,spread)
            swell=1+.205*np.sin(t*(1.+.12*sweep)+sweep+.93*ch)+.126*np.sin(2.1*t-.55*ch)
            a[:n,ch]+=air*level*env*state*swell
    for st,length,pan,hz in ((2.5,4.1,.5,431),(6.22,5.6,-.69,711),(10.74,4.8,.68,481),(16.09,3.76,-.54,354)):
        t=np.arange(round(length*HZ))/HZ
        air=band(rng,len(t),hz,.128)
        add(a,st,air*ramp(t,0,length*.55,length,length*.45),pan,.0062)
    return a*.72


def drop(rng,hz,life,depth):
    t=np.arange(round(life*HZ))/HZ
    splash=band(rng,len(t),2640,1.04)*np.exp(-127*t)
    wave=TWO_PI*hz*(t-.18*.009*(1.-np.exp(-t/.009)))
    pulse=np.sin(wave)*np.exp(-t*63)+.27*np.sin(wave*1.753)*np.exp(-t*72)
    return (splash+depth*pulse)*smooth(t/.00056)*smooth((life-t)/.01)


def sculls(a,rng,logs):
    events=[]
    for shot in SHOTS[3:]:
        src=Path('evidence/jiangnan')/shot/'qa'
        for key in ['trajectory','scull']:
            path=src/(key+'.json')
            logs[str(path)]=sha(path)
        rig=json.loads((src/'trajectory.json').read_text())['trajectory']
        log=json.loads((src/'scull.json').read_text())['measurements']
        if len(rig)!=CUT or [c['frame'] for c in rig]!=list(range(1,CUT+1)) or [r['frame'] for r in log]!=list(range(1,CUT+1)):
            raise ValueError('Need the complete 168 frame sweep')
        speed=np.gradient([r['stroke'] for r in log])*FPS
        for i in range(1,CUT-1):
            if abs(speed[i])<=max(abs(speed[i-1]),abs(speed[i+1])):continue
            p,b=(np.array(log[i][k]) for k in ('pin','blade'))
            if not b[2]<0<p[2]:raise ValueError('Blade above water')
            q=p+(b-p)*p[2]/(p[2]-b[2])
            u,v=project(rig[i],np.array([q]))[0]
            d=float(np.linalg.norm(q-rig[i]['eye']))
            pan=np.clip(1.65*(u-.5),-.68,.68)
            centre=(SHOTS.index(shot)*CUT+i)*HZ//FPS
            offset=round(d/343.*HZ)
            events.append(dict(shot=shot,frame=i+1,stroke_rad_s=round(float(speed[i]),5),
                               water=q.round(5).tolist(),uv=[round(float(u),5),round(float(v),5)],
                               m=round(d,4),sample=centre,delay_samples=offset,pan=round(float(pan),5)))
            until=(centre+offset)/HZ
            soft={'J90':.57,'J82':.97,'J56':1.09}[shot]*(14./d)**1.3
            st=until-.325
            t=np.arange(round(.88*HZ))/HZ
            foam=band(rng,len(t),rng.uniform(410,630),1.06)
            rush=.71*band(rng,len(t),154,.84)
            syllable=ramp(t,0,.325,.88,.555)
            add(a,st,(foam+ rush)*syllable,pan,.014*soft*rng.uniform(.87,1.046))
            for _ in range(19):
                add(a,until+rng.uniform(-.14,.425),drop(rng,rng.uniform(292,1696),.135,1.45),
                    pan+rng.uniform(-.093,.093),rng.uniform(.002,.010)*soft)
    return events


def canal():
    rng=np.random.default_rng(SEED+2)
    a=np.zeros((N,2))
    start=19.56
    n=N-round(start*HZ)
    t=start+np.arange(n)/HZ
    gate=ramp(t,start,2.89,44.5,3.3)
    for ch in (0,1):
        waves=band(rng,n,209,.97)*.012+band(rng,n,769,.95)*.006
        waves*=1.+.25*np.sin(t*2.196+ch)+.11*np.sin(t*4.82-.91*ch)
        water=np.interp(t,[21,26.78,28.25,33.4,35.63,38,41.74],[.63,.64,.85,.78,1.05,.89,1.05])
        rain=band(rng,n,2870,1.03)*.0047+.0016*band(rng,n,5348,.53)
        a[-n:,ch]+=gate*(waves*water+rain*(1+.14*np.sin(t*.838-.45*ch)))
    for _ in range(847):
        st=rng.uniform(19.67,43.86)
        depth=10**rng.uniform(-.92,.03)
        gain=rng.uniform(.0016,.012)*float(ramp(st,start,2.,44.3,3.))
        add(a,st,drop(rng,rng.uniform(670.,4018.),.11,depth),rng.uniform(-1.,1.),gain)
    # Distinct heavier drips from the near eaves either side of the bridge.
    for st,pan in ((21.77,-.61),(22.46,-.56),(24.9,-.65),(25.04,-.66),(27.67,-.42),
                   (30.48,.58),(34.71,.47),(35.72,.78),(37.27,.69),(37.5,.7),(39.91,.71),(41.16,.75)):
        add(a,st,drop(rng,rng.uniform(780.,1730.),.18,1.87),pan,rng.uniform(.013,.019))
    logs={}
    events=sculls(a,rng,logs)
    return a*.77,events,logs


def measure(samples):
    pipe=['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(HZ),'-ac','2','-i','pipe:0',
          '-af','loudnorm=I=-20:LRA=12:TP=-2.5:print_format=json','-f','null','-']
    r=subprocess.run(pipe,input=np.asarray(samples,dtype='<f4').tobytes(),capture_output=True,check=True)
    body=r.stderr.decode()
    j=json.loads(body[body.rindex('{'):body.rindex('}')+1])
    return {k:float(j['input_'+k]) for k in ('i','tp','lra','thresh')}


def power(a):
    return round(float(10.*np.log10(max(1.e-16,np.mean(a*a)))),3)


def emit(track,path,metadata):
    # One linear gain for the whole piece. Never ride levels across a cut.
    if track.shape!=(N,2) or not np.isfinite(track).all():raise ValueError('Incomplete audio')
    if metadata['strings']:
        track=.218*np.tanh(track/.218)
    source=measure(track)
    gain=min(-20.-source['i'],-2.85-source['tp'])
    out=track*10**(gain/20.)
    if np.abs(out).max()>=.99:raise ValueError('Overload')
    rng=np.random.default_rng(209)
    noise=rng.random(out.shape)-rng.random(out.shape)
    pcm=np.rint(out*32768+noise).astype('<i2').tobytes()
    cmd=['ffmpeg','-v','error','-nostdin','-n','-f','s16le','-ar',str(HZ),'-ac','2','-i','pipe:0',
         '-c:a','flac','-compression_level','8',str(path)]
    subprocess.run(cmd,input=pcm,check=True)
    decoded=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-f','s16le','pipe:1'])
    if pcm!=decoded:raise ValueError('FLAC roundtrip mismatch')
    check=np.frombuffer(decoded,dtype='<i2').reshape(N,2)/32768.
    actual=measure(check)
    if actual['tp']>-2.48:raise ValueError('Excessive true peak')
    rms=[]
    for i,label in enumerate((*SHOTS,'end')):
        x=check[HZ*7*i:HZ*7*(i+1)]
        rms.append(dict(shot=label,channel_dbfs=[power(y) for y in x.T],mono_dbfs=power(x.mean(axis=1)),
                        correlation=round(float(np.corrcoef(x.T)[0,1]),5),peak=round(float(np.abs(x).max()),6)))
    metadata.update(audio=path.name,bytes=path.stat().st_size,sha256=sha(path),
        pcm_sha256=hashlib.sha256(pcm).hexdigest(),hz=HZ,channels=2,format='s16le',per_channel=N,
        fps=FPS,samples_per_frame=HZ//FPS,seconds=SECONDS,roundtrip='all decoded samples identical to PCM',
        gain_db=round(gain,3),before=source,after=actual,meter='FFmpeg loudnorm. i LUFS, tp dBTP, lra LU, thresh LUFS',
        shots=rms,score_sha256=sha(__file__),numpy=np.__version__,
        ffmpeg=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0])
    save(path.with_suffix('.json'),metadata)
    print(path,actual,metadata['pcm_sha256'],flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--ambience',action='store_true',help='Also output a separate field-only comparison')
    parser.add_argument('--strings',type=float,default=1.)
    opts=parser.parse_args()
    if not .05<=opts.strings<=2.:parser.error('Strings level outside test range')
    opts.folder.mkdir(exist_ok=False,parents=True)
    field,events,inputs=canal()
    field+=snow()
    clock=np.arange(N)/HZ
    field*=ramp(clock,0.,.23,44.94,.68)[:,None]
    if opts.ambience:emit(field,opts.folder/'water.flac',dict(inputs=inputs,strokes=events,strings=0))
    mix=field+score()*opts.strings*ramp(clock,0.,.1,44.94,1.51)[:,None]
    emit(mix,opts.folder/'wind.flac',dict(inputs=inputs,strokes=events,strings=opts.strings,notes=len(PHRASES)))
