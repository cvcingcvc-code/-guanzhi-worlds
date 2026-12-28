#!/usr/bin/env python3
"""Assemble full-resolution, checked Cycles frames. Never run instructions from a task."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import time

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
sys.path.insert(0,str(ROOT/'scripts'))
from coordination.relay import guard,atomic,load,digest
from coordination.protocol import require,MURAL
from dunhuang_review import receipt,snapshot
from dunhuang_titles import letter,emblem,TYPE,FACES,RES

BUILD=ROOT/'build/dunhuang'
PROJECTS=ROOT/'showcase/dunhuang/projects'
AUDIO=ROOT/'showcase/dunhuang/film/together.flac'
PROOF=ROOT/'evidence/dunhuang'
EDL=ROOT/'scenes/dunhuang/cut.json'
FPS=24
SAMPLES=2000
LENGTH=sum(MURAL.values())
PRESETS={
    'master':['-crf','13','-preset','slow','-tune','film'],
    'screen':['-crf','15','-preset','slow','-tune','film','-maxrate','11600k','-bufsize','16000k'],
    'pilot':['-crf','15','-preset','medium','-tune','film','-maxrate','11600k','-bufsize','16000k'],
}


def sha(p):
    require(p.is_file() and p.resolve()==p,'not a regular source file')
    with p.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def window(seq,first,last):
    """Translate inclusive global frame numbers to one-based local numbers."""
    require(type(first) is int and type(last) is int and 1<=first<=last<=sum(seq.values()),'invalid edit points')
    offset=0
    for shot,length in seq.items():
        a,b=max(1,first-offset),min(length,last-offset)
        if a<=b:
            yield shot,offset,a,b
        offset+=length


def read_sources(first,last):
    selection=load(EDL)
    require(list(selection)==list(MURAL),'unexpected order or missing scene')
    shots=[]
    for shot,offset,a,b in window(MURAL,first,last):
        data=selection[shot]
        require(set(data)=={'take','samples','bounces'} and re.fullmatch('[A-Z][0-9]{2}-[A-Za-z0-9-]+',data['take']),
                'invalid source selection')
        master=PROJECTS/(shot+'.blend')
        p,cfg,rows=receipt(BUILD/'dailies'/data['take'],start=a,end=b,project=master)
        require(cfg['shot']==shot and (cfg['width'],cfg['height'])==RES and
                cfg['frames']==[1,MURAL[shot]] and cfg['samples']==data['samples'] and
                cfg['bounces']==data['bounces'] and cfg['blend_sha256']==load(PROOF/'projects'/(shot+'.json'))['sha256'],
                'expected current native capture and archived project')
        require(all(r['camera']==cfg['camera'] for r in rows),'mixed cameras in shot')
        require(len({r['rgb'] for r in rows})==len(rows),'duplicate in capture')
        shots.append((shot,offset,p,cfg,rows))
    require(sum(len(s[-1]) for s in shots)==last-first+1,'incomplete cut')
    return shots


def engravings():
    data=load(PROOF/'titles/L02/notes.json')
    require(sha(ROOT/'scripts/dunhuang_titles.py')==data['source'] and
            sha(ROOT/'scripts/film_titles.py')==data['mark'] and
            all(sha(TYPE/p)==data['fonts'][p] for p in FACES),'unverified lettering or fonts')
    return sha(PROOF/'titles/L02/notes.json')


def raster(shots):
    for shot,offset,p,cfg,rows in shots:
        for row in rows:
            n=offset+row['frame']
            original=snapshot(p,cfg,row)
            im=letter(original,n)
            require(im.mode=='RGB' and im.size==RES,'raster changed')
            yield n,shot,row,im


def probe(p):
    fields=('stream=codec_name,width,height,pix_fmt,avg_frame_rate,r_frame_rate,nb_read_frames,'
            'time_base,duration_ts,duration,start_time,channels,sample_rate,color_space,'
            'color_transfer,color_primaries,bit_rate')
    return json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames',
        '-show_entries',fields,'-of','json',str(p)]))['streams']


def verify(p,frames):
    v,a=probe(p)
    require(v['codec_name']=='h264' and (v['width'],v['height'])==RES and
            v['pix_fmt']=='yuv420p' and v['avg_frame_rate']==v['r_frame_rate']=='24/1' and
            v['time_base']=='1/24000' and v['duration_ts']==frames*1000 and
            int(v['nb_read_frames'])==frames and float(v['start_time'])==0 and
            all(v[k]=='bt709' for k in ['color_space','color_transfer','color_primaries']),
            'codec, rate, colour or picture length mismatch')
    require(a['codec_name']=='aac' and a['sample_rate']=='48000' and a['channels']==2 and
            abs(float(a['duration'])-frames/FPS)<=.0011 and float(a['start_time'])==0,
            'audio length or format mismatch')
    return dict(sha256=sha(p),bytes=p.stat().st_size,video=v,audio=a)


def encode(folder,shots,first,last,preset,sound):
    result=folder/'picture.mp4'
    require(result.resolve()==result and not result.exists(),'keep the previous edit')
    cut_times=','.join(f'{(off-first+1)/FPS:.9f}' for _,off,*_ in shots[1:])
    sound_filter=f'atrim=start_sample={(first-1)*SAMPLES}:end_sample={last*SAMPLES},asetpts=PTS-STARTPTS'
    args=['ffmpeg','-v','error','-n','-nostdin','-filter_threads','1','-f','rawvideo','-pix_fmt','rgb24',
          '-framerate','24','-video_size','1920x1080','-i','pipe:0','-i',str(sound),
          '-map','0:v:0','-map','1:a:0','-map_metadata','-1','-vf',
          'scale=in_range=full:out_range=limited:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,'
          'format=yuv420p,setsar=1,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
          '-af',sound_filter,
          '-c:v','libx264','-threads','4','-profile:v','high','-level:v','4.1','-g','48',
          '-video_track_timescale','24000','-color_primaries','bt709','-color_trc','bt709',
          '-colorspace','bt709','-color_range','tv',*PRESETS[preset]]
    if cut_times:
        args+=['-force_key_frames',cut_times]
    args+=['-c:a','aac','-ar','48000','-ac','2','-b:a','256k','-movflags','+faststart',
           '-metadata','title=千年敦煌 · 一梦飞天',str(result)]
    form=folder/'rasters.jsonl'
    start=time.monotonic()
    with form.open('x') as f,subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
        try:
            for expected,(n,shot,row,im) in enumerate(raster(shots),first):
                require(n==expected,'nonconsecutive source')
                rgb=im.tobytes()
                h=digest(rgb)
                if not emblem(n):
                    require(row['rgb']==h,'unplanned alteration')
                proc.stdin.write(rgb)
                print(json.dumps(dict(n=n,shot=shot,local=row['frame'],before=row['rgb'],after=h)),file=f)
                if expected%96==0:
                    print(n,shot,'of',last,flush=True)
                    f.flush()
        finally:
            proc.stdin.close()
        require(proc.wait()==0,'encoding failed')
    stats=verify(result,last-first+1)
    require(preset!='screen' or stats['bytes']<98_000_000,'share copy exceeds archive budget')
    return dict(**stats,raster_log=sha(form),elapsed_s=round(time.monotonic()-start,2),settings=args[1:])


def main():
    guard()
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('take')
    ap.add_argument('--first',type=int,default=1)
    ap.add_argument('--last',type=int,default=LENGTH)
    ap.add_argument('--preset',choices=PRESETS,default='screen')
    args=ap.parse_args()
    require(re.fullmatch('[A-Za-z][A-Za-z0-9-]{1,35}',args.take),'new edit name required')
    folder=BUILD/'edit'/args.take
    require(folder.resolve()==folder and not folder.exists(),'use a fresh edit directory')
    sources=read_sources(args.first,args.last)
    sound=load(PROOF/'score/Mix02.json')
    require(sha(AUDIO)==sound['flac'] and sound['samples']==LENGTH*SAMPLES and sound['hz']==48000 and
            sound['shot_frames']==MURAL,'wrong soundtrack')
    record=dict(source=sha(Path(__file__).resolve()),edl=sha(EDL),preset=args.preset,
                lettering=engravings(),sound=sha(AUDIO),fps=FPS,first=args.first,last=args.last,
                clips=[dict(shot=shot,offset=off,take=p.name,first=rows[0]['frame'],last=rows[-1]['frame'],
                            capture=cfg,receipt_sha256=sha(p/'frames.jsonl')) for shot,off,p,cfg,rows in sources])
    folder.mkdir(parents=True)
    atomic(folder/'sources.json',record)
    output=encode(folder,sources,args.first,args.last,args.preset,AUDIO)
    atomic(folder/'encoded.json',output)
    print(output['sha256'],output['bytes'],output['elapsed_s'],flush=True)


if __name__=='__main__':
    main()
