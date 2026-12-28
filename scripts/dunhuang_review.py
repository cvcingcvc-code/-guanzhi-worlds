#!/usr/bin/env python3
"""Read a logged Cycles interval, check individual images, and decode a short motion proof."""
from pathlib import Path
import argparse
import json
import math
import subprocess
import sys

import numpy as np
from PIL import Image,ImageDraw,ImageFont

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from coordination.relay import guard,atomic,load,digest,decode
from coordination.protocol import require,SHOTS,MAX_BYTES

BUILD=ROOT/'build/dunhuang'


def receipt(source,*,start=None,end=None,project=None):
    p=ROOT/source
    require(p.is_relative_to(BUILD) and p.resolve()==p and p.is_dir(),'expected production folder')
    cfg=load(p/'run.json')
    shot=cfg['shot']
    require(shot in SHOTS and cfg['fps']==24 and cfg['engine']=='CYCLES','expected Cycles take')
    require(cfg.get('blend_sha256'),'unversioned take')
    if project:
        file=ROOT/project
        require(file.is_file() and file.resolve()==file and file.suffix=='.blend' and
                (file.is_relative_to(BUILD) or file.is_relative_to(ROOT/'showcase/dunhuang/projects')),
                'only original master projects')
        require(digest(file.read_bytes())==cfg['blend_sha256'],'master differs from capture')
    log=p/'frames.jsonl'
    require(log.resolve()==log and log.is_file(),'missing original frame log')
    frames={}
    for line in log.read_bytes().splitlines():
        row=decode(line)
        f=row['frame']
        require(type(f) is int and f not in frames and 1<=f<=SHOTS[shot] and
                row['file']==f'{shot}-{f:04}.png','invalid receipt')
        frames[f]=row
    first=start or min(frames)
    last=end or max(frames)
    require(1<=first<=last<=SHOTS[shot] and all(i in frames for i in range(first,last+1)),
            'incomplete interval')
    return p,cfg,[frames[f] for f in range(first,last+1)]


def snapshot(p,cfg,row):
    path=p/row['file']
    require(path.resolve()==path and path.is_file() and digest(path.read_bytes())==row['sha256'],
            'image missing or changed')
    with Image.open(path) as im:
        require(im.format=='PNG' and im.size==(cfg['width'],cfg['height']),'dimensions differ')
        rgb=im.convert('RGB')
    require(digest(rgb.tobytes())==row['rgb'],'pixel mismatch')
    return rgb


def validate(p,cfg,rows):
    values=[]
    speeds=[]
    previous=eye=None
    for row in rows:
        image=snapshot(p,cfg,row)
        a=np.asarray(image.resize((160,90),Image.Resampling.BOX),dtype=np.float32)
        b=a@np.array([.2126,.7152,.0722],dtype=np.float32)
        require(np.std(b)>1.2 and np.mean(b)>2,'flat or black capture')
        record=dict(frame=row['frame'],luma=round(float(np.mean(b)),3),
                    p01=round(float(np.percentile(b,1)),3),p99=round(float(np.percentile(b,99)),3))
        pos=np.array(row['eye'])
        if previous is not None:
            record['change']=round(float(np.abs(a-previous).mean()),5)
            speeds.append(float(np.linalg.norm(pos-eye)))
        values.append(record)
        previous=a
        eye=pos
    times=[r['seconds'] for r in rows]
    unique=len({r['rgb'] for r in rows})
    return dict(shot=cfg['shot'],size=[cfg['width'],cfg['height']],samples=cfg['samples'],
                bounces=cfg['bounces'],master=cfg['blend_sha256'],unique=unique,
                frames=len(rows),first=rows[0]['frame'],last=rows[-1]['frame'],
                fps=24,seconds=round(len(rows)/24.,5),render_s=round(sum(times),3),
                cost_s=[round(v,4) for v in (min(times),np.median(times),max(times))],
                peak_mib=max(r['peak_mib'] for r in rows),
                largest_step_m=round(max(speeds,default=0.),6),
                mean_luma_bounds=[min(v['luma'] for v in values),max(v['luma'] for v in values)],
                largest_changes=sorted(values[1:],key=lambda v:-v['change'])[:6])


def sheet(p,rows,name,count):
    cols=min(4,count,len(rows))
    indices=sorted(set(np.linspace(0,len(rows)-1,min(count,len(rows))).round().astype(int).tolist()))
    canvas=Image.new('RGB',(cols*288,math.ceil(len(indices)/cols)*180),'#231f20')
    draw=ImageDraw.Draw(canvas)
    font=ImageFont.load_default(size=12)
    for n,i in enumerate(indices):
        x,y=288*(n%cols),180*(n//cols)
        with Image.open(p/rows[i]['file']) as im:
            canvas.paste(im.resize((288,162),Image.Resampling.LANCZOS),(x,y))
        draw.text((x+7,y+163),f"{rows[i]['frame']:04d}",font=font,fill='#e9be82')
    canvas.save(name,quality=95,subsampling=0)


def proof_clip(p,rows,shot,file,width):
    require(width%32==0 and 128<=width<=1280,'choose an even 16:9 preview')
    subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-framerate','24','-start_number',str(rows[0]['frame']),
                    '-i',str(p/(shot+'-%04d.png')),'-frames:v',str(len(rows)),'-an',
                    '-vf',f'scale={width}:-2:flags=lanczos:out_color_matrix=bt709,format=yuv420p',
                    '-c:v','libx264','-threads','2','-crf','15','-preset','medium',
                    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
                    '-movflags','+faststart',str(file)],check=True)
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
                                            '-count_frames','-show_entries',
                                            'stream=codec_name,avg_frame_rate,width,height,nb_read_frames',
                                            '-of','json',str(file)]))['streams'][0]
    require(int(info['nb_read_frames'])==len(rows) and info['avg_frame_rate']=='24/1' and
            info['width']==width and info['height']==width*9//16,'unexpected preview')
    return dict(**info,sha256=digest(file.read_bytes()))


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('source',type=Path)
    ap.add_argument('output',type=Path)
    ap.add_argument('--project',type=Path,required=True)
    ap.add_argument('--first',type=int)
    ap.add_argument('--last',type=int)
    ap.add_argument('--proof',type=int)
    ap.add_argument('--thumbs',type=int,default=12)
    args=ap.parse_args()
    guard()
    p,cfg,rows=receipt(args.source,start=args.first,end=args.last,project=args.project)
    out=ROOT/args.output
    require(out.is_relative_to(BUILD) and out.resolve()==out and 1<=args.thumbs<=96,'bad output')
    result=validate(p,cfg,rows)
    out.mkdir(parents=True)
    sheet(p,rows,out/'selected.jpg',args.thumbs)
    if args.proof:
        require(args.proof<=cfg['width'],'no enlargement')
        result['video']=proof_clip(p,rows,cfg['shot'],out/'motion.mp4',args.proof)
    atomic(out/'inspection.json',result)
    print(result['shot'],len(rows),result['unique'],result['cost_s'],result['mean_luma_bounds'])


if __name__=='__main__':
    main()
