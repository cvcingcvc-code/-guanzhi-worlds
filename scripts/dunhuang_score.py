#!/usr/bin/env python3
"""《从水里来》 · an original frame-addressed score, composed for the seven mural shots."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys

os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
os.environ.setdefault('OMP_NUM_THREADS','1')
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))

import numpy as np
from scipy import signal
from scipy.io import wavfile
from coordination.relay import guard
from coordination.protocol import MURAL, require

HZ=48000
FPS=24
N=HZ*sum(MURAL.values())//FPS
TAU=2*np.pi
SEED=112172
BASE=ROOT/'build/dunhuang'
VOICES=('silk','lute','air','reed','skin','chime')


def axis(length):
    return np.arange(round(HZ*length),dtype=np.float64)/HZ


def smooth(a):
    p=np.clip(a,0,1)
    return p*p*(3-2*p)


def hz(midi):
    return 440.*2**((midi-69.)/12.)


def noise(rng,t,low,high):
    filt=signal.butter(2,(low,high),'bandpass',fs=HZ,output='sos')
    n=signal.sosfilt(filt,rng.standard_normal(len(t)))
    return n/max(1.e-8,n.std())


def pluck(rng,note,length,slide,hard):
    """Attacks with a short bridge response, paired string modes and a finger release."""
    t=axis(length)
    f=hz(note)
    v=t+.00031*(1.-np.exp(-68*t))
    bend=2.**(slide/12.)-1.
    v+=bend*(1-np.exp(-14.*t))/14.
    v+=.000071*np.sin(TAU*(5.3+rng.uniform(-.56,.56))*t)*smooth((t-.092)/.14)
    hit=rng.uniform(.082,.159) if hard else rng.uniform(.149,.272)
    ring=(.342 if hard else .879)*(175./f)**.127*rng.uniform(.897,1.131)
    out=np.zeros_like(t)
    for k in range(1,19 if hard else 14):
        partial=k*f*np.sqrt(1.+(.000074 if hard else .000043)*(k*k-1))
        if partial>12600:
            break
        g=np.sin(k*hit*np.pi)/(k**(.893 if hard else 1.148))
        g*=.636+.356*np.exp(-.5*((partial-610.)/169.)**2)+.174*np.sin(.00742*partial)
        if hard:
            g*=.877+.407*np.exp(-.5*((partial-1452.)/562.)**2)
        phase=TAU*partial*v+rng.uniform(-.182,.164)*k**.46
        env=np.exp(-t/ring*(1.+.089*k+.009*k*k))
        partials=np.sin(phase)+.273*np.sin(phase*1.00169+.328)
        attack=min(2.,.32*k) if hard else min(.943,.134*k)
        out+=g*env*(partials+attack*np.exp(-(28.+1.34*k)*t)*np.sin(phase+.772))
    click=noise(rng,t,1040,4740)
    out+=(.122 if hard else .079)*click*np.exp(-t*149)
    if hard:
        out+=.118*noise(rng,t,2780,6190)*np.exp(-t*97.)*(.63+.37*np.sin(TAU*f*t))
    for freq,g in ((151,.183),(286,.128),(423,.112),(689,.089),(1232,.059)):
        out+=g*np.sin(TAU*freq*t)*np.exp(-t*49.)
    return out*smooth(t/.000766)*smooth((length-t)/min(.22,length*.37))/(.413+np.sin(hit*np.pi))


def breathing(rng,note,length,slide,reeds):
    """Breath onset precedes the pitch. Air and reed voices have separate spectra."""
    t=axis(length)
    f=hz(note)
    extent=min(.19 if reeds else .117,length*.187)
    ramp=smooth(t/extent)*smooth((length-t)/min(.429,length*.336))
    trem=np.sin(TAU*rng.uniform(4.57,5.28)*t+.176*np.sin(t*4.61))*smooth((t-.129)/.25)
    drift=(.0013 if reeds else .00608)*trem+.00071*np.sin(5.94*t)
    if not reeds and length>1.01:
        drift-=.0072*smooth((t-length+.262)/.211)
        if note in (70,72,77):
            centre=length*(.627 if note==72 else .741)
            drift+=.106*smooth((t-centre)/.029)*smooth((centre+.085-t)/.037)
    drift+=(2**(slide/12)-1.)*np.exp(-t*(11.7 if reeds else 16.1))
    drift-=.0101*smooth(1.-(length-t)/.227)
    phase=TAU*f*np.cumsum(1.+drift)/HZ
    out=np.zeros_like(t)
    spectrum=(.75,.284,.219,.051,.084,.025,.014) if reeds else (1.,.237,.092,.051,.019,.016)
    for k,g in enumerate(spectrum,1):
        attack=smooth(t/(.023+k*.0041))
        angle=phase*k+rng.uniform(-.31,.27)
        out+=g*attack*(np.sin(angle)+(.319 if reeds else .094)*np.sin(angle*1.0027+.726))
    air=noise(rng,t,810,4180)
    rustle=noise(rng,t,2190,6080)
    emb=(1.+.281*np.sin(phase)+.162*np.sin(2.*phase+.52))
    out+=(.019 if reeds else .063)*air*emb+.135*rustle*np.exp(-t*12.471)
    if not reeds:
        out+=.034*rustle*smooth((t-length+.239)/.171)+.029*air*np.sin(3*phase+.174*t)
        out*=1.+.04*np.sin(3.374*t)
    sway=.951+.029*np.sin(5.134*t)+.032*trem+.024*np.sin(16.34*t)
    return ramp*out*sway


def strike(rng,note,length,bronze):
    t=axis(length)
    body=np.zeros_like(t)
    if bronze:
        v=hz(note)*TAU*t
        modes=[(.498,.298,2.31),(1.,1.,2.23),(1.094,.184,1.991),
               (1.542,.176,1.42),(2.031,.23,1.649),(2.61,.153,.691),
               (3.961,.159,.743),(4.822,.062,.481),(6.187,.066,.351)]
    else:
        v=hz(note)*TAU*(t+.00521*(1-np.exp(-59*t)))
        modes=[(1.,.894,.144),(1.552,.364,.096),(2.103,.234,.067),
               (2.759,.212,.051),(3.779,.123,.036),(4.393,.078,.029)]
    for ratio,g,life in modes:
        p=v*ratio+rng.uniform(-.36,.31)
        body+=g*(np.sin(p)+(.193 if bronze else .04)*np.sin(p*1.0023+.826))*np.exp(-t/life)
    body+=(.021 if bronze else .165)*noise(rng,t,269,1932)*np.exp(-87.*t)
    return body*smooth(t/(.019 if bronze else .0019))*smooth((length-t)/min(.46,.27*length))


def notation():
    """New phrases in seconds and semitones. Movements, not a metronome, set the entry points."""
    notes=[]
    def hit(part,at,pitch,level,pan=0.,length=None,bend=0.,tag=''):
        if length is None:
            length=dict(silk=3.01,lute=1.27,skin=.63,chime=6.4,reed=2.53,air=1.27)[part]
        notes.append(dict(part=part,sample=round(at*HZ),pitch=pitch,level=level,
                          pan=pan,seconds=length,bend=bend,cue=tag))
    # Wind across the water. The descending fourth comes back at the very end.
    for at,pitch,lev,pan,b in [
        (.812,41,.131,-.22,.31),(1.692,60,.099,.11,0),(2.539,56,.082,.24,-.63),
        (2.865,58,.073,.28,.18),(4.283,53,.104,-.154,-.12),(5.896,48,.072,-.15,.34),
        (7.024,55,.074,.073,-.371),(8.071,65,.083,.216,.09),
        (9.319,60,.089,-.263,.16),(9.687,68,.056,-.13,0.),(10.634,63,.082,.04,.414),
        (11.134,58,.059,.137,0.),(11.958,53,.064,-.29,-.25),(12.792,60,.077,.163,.12),
        (13.114,65,.062,.236,-.164),(14.03,70,.073,.29,.08),
        (15.27,46,.131,-.258,.24),(16.734,53,.102,-.217,-.32),
        (17.236,65,.085,.04,.0),(17.561,68,.069,.278,-.34),(17.919,72,.062,.349,.12),
        (19.914,48,.117,-.216,.12),(21.19,63,.069,.227,-.37),(21.691,65,.078,.16,.11),
        (22.599,58,.064,.04,-.17),(23.661,56,.074,-.29,.21),
        (24.539,46,.122,-.271,.17),(26.411,53,.093,-.23,.09),
        (28.678,48,.114,-.34,-.052),(30.272,60,.103,.096,-.153),
        (32.184,41,.141,-.324,.19),(34.227,48,.103,-.196,-.07),
        (36.491,46,.113,-.342,.08),(38.39,53,.108,-.244,-.18),
        (40.232,44,.103,-.213,.106),(41.911,48,.106,-.328,.143),
        (43.064,53,.119,-.215,.19),(44.139,60,.089,.321,-.06),
        (45.643,70,.061,.213,-.348),(46.239,68,.074,.26,.12),(47.31,60,.072,.274,-.13),
        (48.076,48,.103,-.217,-.139),(49.77,63,.091,.176,.15),
        (50.038,65,.078,.316,-.16),(51.926,58,.074,.05,.14),
        (53.204,53,.099,-.113,.29),(54.056,60,.061,.24,-.099),
        (56.832,68,.063,.061,-.214),(57.537,65,.077,.117,.196),
        (58.321,60,.078,.193,-.131),(59.071,53,.099,-.216,.241)]:
        hit('silk',at,pitch,lev,pan,bend=b)
    for at,p,lev in ((.331,53,.0158),(13.548,65,.013),(18.84,58,.012),
                     (42.928,53,.021),(49.35,60,.011),(57.491,65,.012)):
        hit('chime',at,p,lev,-.12 if p==53 else .182)
    for at,p,n,level,pan,slide in [
        (3.173,72,1.812,.031,-.19,-.63),(5.088,68,1.22,.033,-.171,.233),
        (6.171,70,.627,.029,-.117,-.827),(6.718,65,1.817,.028,-.075,.311),
        (11.083,67,1.061,.021,.21,-.381),(11.983,65,1.54,.025,.11,.105),
        (16.59,70,1.958,.031,-.232,-.617),(18.391,75,.64,.036,-.071,-.39),
        (18.918,72,1.591,.032,.097,.286),(20.346,68,.714,.031,.218,.09),
        (20.917,70,.674,.034,.317,-.74),(21.424,65,1.231,.032,.348,-.016),
        (26.914,65,.641,.031,-.221,-.47),(27.388,68,.428,.035,-.18,-.893),
        (27.735,72,1.181,.043,.097,-.34),(28.82,70,.69,.041,.282,.251),
        (29.352,65,.471,.039,.231,.304),(29.708,67,.449,.038,-.071,-.37),
        (30.082,63,1.162,.034,-.299,.182),(31.084,65,1.124,.031,-.37,-.542),
        (34.511,68,.665,.025,-.38,-.411),(35.044,70,1.13,.027,-.39,-.289),
        (37.232,65,1.55,.023,-.352,.097),(40.167,63,.617,.026,-.351,.19),
        (40.681,65,.96,.032,-.38,-.29),(41.538,72,1.213,.031,-.329,-.63),
        (43.891,77,1.95,.031,.259,-.693),(45.712,75,.601,.027,.161,.196),
        (46.18,68,1.132,.035,.069,.39),(47.14,72,2.159,.032,-.113,-.52),
        (49.574,70,.733,.03,-.218,.219),(50.168,68,.52,.029,-.29,.09),
        (50.55,65,1.752,.032,-.36,.064),(52.042,60,1.991,.027,-.321,-.173)]:
        hit('air',at,p,level,pan,n,slide)
    # Stopped breath and a quiet open fifth in the side pavilions.
    for at,pitches,n,level in [
        (.947,(41,48),4.192,.013),(5.03,(44,51),2.79,.012),
        (13.197,(53,60),2.577,.012),(15.786,(46,53,60),3.394,.014),
        (19.269,(44,51,58),3.276,.015),(24.023,(46,53),2.781,.013),
        (27.658,(48,55,63),3.481,.017),(31.048,(41,48),2.216,.02),
        (33.492,(44,51),2.361,.014),(36.141,(46,53),2.69,.018),
        (39.192,(48,55),3.674,.014),(43.051,(41,48,60),3.233,.02),
        (46.205,(44,51,58),2.99,.015),(49.145,(46,53,60),2.693,.013),
        (51.769,(41,48),2.627,.013),(57.397,(53,60),2.489,.011)]:
        for i,p in enumerate(pitches):
            hit('reed',at+.059*i,p,level*(1.-i*.148),-.167+.226*i,n,.09-.15*i)
    # The two drums answer in phase. Each mallet turns down twice per cycle as a pair.
    for begin,count in ((15.,15),(24.,13),(31.,21)):
        for n in range(count):
            t=(.125+.5*n)/.948
            at=begin+t
            strength=(.67+.369*math.cos(1.251*n)**2)*(.641 if n%2 else 1.)
            if begin==15. and n<5 or begin==24. and n<4:
                continue
            level=.027 if begin==15. else (.053 if at<29 else .081)
            hit('skin',at,40 if n%2==0 else 47,level*strength,-.166+.373*(n%2),
                tag='pair of mallets')
    # Entry call ahead of the dance, echoed by the short-string figure.
    for i,p in enumerate((58,60,53,None,63,60,None,58,55,60)):
        if p is not None:
            hit('lute',24.576+.5274*i,p,.041+.014*(i%3==0),.21,bend=.22*(-1)**i)
    # A period of 16 frames in the right hand. Numbers are the struck courses
    # within each gesture. Index, middle and ring fingers peak at different phases.
    figures=[(53,60),(63,65,68),(60,),(58,63),(65,63,60),(56,60),
             (58,65,70),(68,),(63,60),(65,68,72),(70,65),(63,),
             (60,58,53),(56,60),(63,65,68),(67,63),(60,58,55),(53,)]
    for beat,sequence in enumerate(figures):
        for i,p in enumerate(sequence):
            start=31.+(beat+(.6+1.25*i)/TAU)*16/FPS
            emph=(1. if i==0 else .643)*(1.13 if beat in (0,5,9,12,17) else .93)
            hit('lute',start,p,.102*emph,.077-.11*math.sin(.65*beat),
                bend=(-.591 if beat in (3,7,13,14) else .253)/(i+1.),
                tag='right hand '+str(i+1))
            if i==0 and beat in (2,7,11):
                for r in range(1,5):
                    hit('lute',start+.069*r+.0021*r*r,p+(0.,.029,-.049,.011)[r-1],
                        (.046,.039,.052,.036)[r-1],.066,bend=.07*(-1)**r,tag='short roll')
    return sorted(notes,key=lambda e:e['sample'])


def gallery(track,rng):
    """Early reflections from wood and water followed by a quiet decorrelated tail."""
    t=axis(2.127)
    wet=np.zeros_like(track)
    for ch in range(2):
        h=(noise(rng,t,107.,1592.)+.214*noise(rng,t,603.,4182.))*np.exp(-3.243*t)
        h*=smooth((t-.048)/.146)
        h*=.424/np.linalg.norm(h)
        for dt,level in ((.027,.168),(.044,.13),(.091,.114),(.121,.087),(.196,.068)):
            h[round(HZ*(dt+rng.uniform(-.003,.003)))]+=level
        src=.731*track[:,ch]+.269*track[:,1-ch]
        wet[:,ch]=signal.oaconvolve(src,h,mode='full')[:N]
    return wet


def render(notes,folder,stems):
    score=np.zeros((N,2))
    for i,part in enumerate(VOICES):
        rng=np.random.default_rng(SEED+i)
        track=np.zeros_like(score)
        for event in (n for n in notes if n['part']==part):
            pitch=event['pitch']
            length=event['seconds']
            if part in ('lute','silk'):
                v=pluck(rng,pitch,length,event['bend'],part=='lute')
            elif part in ('air','reed'):
                v=breathing(rng,pitch,length,event['bend'],part=='reed')
            else:
                v=strike(rng,pitch,length,part=='chime')
            pan=event['pan']
            angle=(1.+pan)*math.pi*.25
            for ch,g in enumerate((math.cos(angle),math.sin(angle))):
                q=event['sample']+round(max(0.,pan*(1-2*ch))*.000418*HZ)
                end=min(N,q+len(v))
                track[q:end,ch]+=v[:end-q]*g*event['level']
        if stems:
            wavfile.write(folder/(part+'.wav'),HZ,track.astype('f'))
        print(part,len([e for e in notes if e['part']==part]),round(float(np.std(track)),6),flush=True)
        score+=track
    tail=gallery(score,np.random.default_rng(SEED+13))
    if stems:
        wavfile.write(folder/'gallery.wav',HZ,tail.astype('f'))
    score+=tail
    score=signal.sosfilt(signal.butter(2,34,'highpass',fs=HZ,output='sos'),score,axis=0)
    t=axis(N/HZ)
    score*=smooth(t/.192)[:,None]*smooth((N/HZ-t)/1.27)[:,None]
    return score


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def level(x):
    require(x.shape==(N,2) and np.isfinite(x).all(),'bad signal')
    cmd=['ffmpeg','-nostdin','-hide_banner','-nostats','-threads','1',
         '-f','f32le','-ar',str(HZ),'-ac','2','-i','pipe:0','-filter_threads','1',
         '-af','loudnorm=I=-20:LRA=14:TP=-2.5:print_format=json','-f','null','-']
    stats=subprocess.run(cmd,input=np.asarray(x,dtype='<f4').tobytes(),capture_output=True,check=True)
    body=stats.stderr.decode()
    d=json.loads(body[body.rindex('{'):body.rindex('}')+1])
    return {k:float(d['input_'+k]) for k in ('i','tp','lra','thresh')}


def dynamics(x):
    def db(a):
        return round(float(10*np.log10(max(1.e-12,np.mean(a*a)))),3)
    def describe(a):
        return dict(l=db(a[:,0]),r=db(a[:,1]),mono=db(.5*(a[:,0]+a[:,1])),
                    correlation=round(float(np.corrcoef(a.T)[0,1]),5),
                    peak=round(float(np.max(np.abs(a))),6))
    shots={}
    pos=0
    for name,n in MURAL.items():
        end=pos+n*HZ//FPS
        shots[name]=describe(x[pos:end])
        pos=end
    return dict(all=describe(x),shots=shots)


def controlled(x,target):
    raw=level(x)
    # Soft peaks are reduced before a single common gain for the stereo pair.
    limit=np.quantile(np.abs(x),.99993)*1.29
    soft=np.tanh(x/limit)*limit
    m=level(soft)
    gain=min(target-m['i'],-2.94-m['tp'])
    y=soft*10.**(gain/20.)
    require(y.shape==(N,2) and np.isfinite(y).all() and np.abs(y).max()<.88,'gain out of range')
    return y,dict(pre=raw,ceiling=float(limit),soft=m,gain_db=round(gain,4),post=level(y))


def save(folder,label,x):
    wavfile.write(folder/(label+'.wav'),HZ,x.astype('<f4'))
    rng=np.random.default_rng(SEED+19)
    dither=rng.random(x.shape)-rng.random(x.shape)
    pcm=np.rint(x*32768.+dither).astype('<i2').tobytes()
    path=folder/(label+'.flac')
    subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-f','s16le','-ac','2',
                    '-ar',str(HZ),'-i','pipe:0','-threads','1','-c:a','flac',
                    '-compression_level','8',str(path)],input=pcm,check=True)
    check=subprocess.check_output(['ffmpeg','-v','error','-nostdin','-threads','1',
                                    '-i',str(path),'-f','s16le','pipe:1'])
    require(check==pcm,'FLAC altered quantised samples')
    return dict(wav=digest(folder/(label+'.wav')),flac=digest(path),flac_bytes=path.stat().st_size,
                decoded_pcm=hashlib.sha256(check).hexdigest(),metrics=dynamics(x))


def get(folder,stem):
    path=folder/(stem+'.wav')
    require(path.resolve()==path and path.is_file(),'expected checked local sound stem')
    rate,x=wavfile.read(path)
    require(rate==HZ and x.dtype.kind=='f' and x.shape==(N,2) and np.isfinite(x).all(),
            'expected 48 kHz stereo stream, 24 frames per second')
    return x.astype('d'),digest(path)


def main():
    guard()
    ap=argparse.ArgumentParser()
    ap.add_argument('take')
    ap.add_argument('--stems',action='store_true')
    ap.add_argument('--mix',nargs=2,metavar=('SCORE','FOLEY'))
    args=ap.parse_args()
    names=[args.take]+(args.mix or [])
    require(all(re.fullmatch('[A-Za-z][A-Za-z0-9-]{1,24}',n) for n in names),'expected local take names')
    folder=BASE/'score'/args.take
    require(folder.resolve()==folder and not folder.exists(),'keep existing material')
    folder.mkdir(parents=True)
    report=dict(take=args.take,source=digest(Path(__file__)),hz=HZ,samples=N,seed=SEED,
                shot_frames=MURAL)
    if args.mix:
        label='together'
        music,h=get(BASE/'score'/args.mix[0],'music')
        fx,w=get(BASE/'foley'/args.mix[1],'mural')
        report.update(music=h,ambience=w,inputs=args.mix)
        # Leave the exhalation after the sip, passage to the bridge and lotus landing in the foreground.
        t=axis(N/HZ)
        duck=.153*smooth((t-3.27)/.481)*smooth((5.15-t)/.721)
        duck+=.221*smooth((t-22.)/.89)*smooth((27.6-t)/.857)
        duck+=.357*smooth((t-54.3)/.561)*smooth((57.926-t)/.861)
        # Thin the steady broad-band wash, but let the sip, footfalls and splash come close.
        bed=np.interp(t,[0,3.1,3.86,4.62,5.8,10.2,12.,15.,18.,21.,23.8,28.3,
                         30.3,34.,40.,44.,48.6,53.4,55.2,56.32,57.18,58.48,60.6,62.],
                        [.59,.61,.81,.81,.54,.62,.77,.58,.69,.75,.89,.84,
                         .64,.64,.72,.61,.61,.53,.65,.93,.91,.55,.43,.36])
        dry=music*(1.-duck)[:,None]+fx*bed[:,None]
        target=-20.25
    else:
        label='music'
        events=notation()
        (folder/'score.json').write_text(json.dumps(events,indent=2)+'\n')
        report.update(events=len(events),sheet=digest(folder/'score.json'))
        dry=render(events,folder,args.stems)
        target=-22.1
    x,gain=controlled(dry,target)
    report.update(gain=gain,**save(folder,label,x))
    require(gain['post']['tp']<-2.55,'true peak')
    (folder/'measurement.json').write_text(json.dumps(report,indent=2)+'\n')
    print(label,report['flac'],gain,report['metrics']['all'])


if __name__=='__main__':
    main()
