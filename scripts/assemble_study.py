"""Turn Cycles RGBA assembly poses into a seekable annotated-gallery source. No motion synthesis."""
from pathlib import Path
import argparse, shutil, subprocess, json
import numpy as np
from PIL import Image
from audit_frames import inspect
from present import RATE,output,decode,probe,sha,save

PAPER='#f4f0e7'


def flatten(path):
    with Image.open(path) as im:
        if im.mode!='RGBA':raise ValueError('Expected RGBA')
        paper=Image.new('RGBA',im.size,PAPER)
        return Image.alpha_composite(paper,im).convert('RGB')


def render(src,proof,dest,name):
    if name!=Path(name).name or not name:raise ValueError(name)
    project=json.loads((src/'run.json').read_text())
    record=json.loads(proof.read_text())
    if (record['sha256']!=project['input_sha256'] or record['scene']!=project['scene'] or
            project['fps']!=RATE or record['fps']!=RATE or len(record['changes'])!=47 or
            max(record['changes'][:6]+record['changes'][41:])>1e-7 or min(record['changes'][6:41])<1e-6):
        raise ValueError('Mismatched pose verification')
    rows=inspect(src)
    if [r['frame'] for r in rows]!=list(range(7,43)) or len({r['sha256'] for r in rows})!=36:
        raise ValueError('Expected 36 unique renders at frames 7–42')
    for r in rows:
        expected=project['camera_track'][r['frame']-1]['eye'] if 'camera_track' in project else rows[0]['eye']
        if r['eye']!=expected:raise ValueError('Unrecorded camera move')
        if any(r[k]!=rows[0][k] for k in ('camera','rotation','size','lens','samples','exposure','view','look')):
            raise ValueError('Camera or rendering variation')
    size=rows[0]['size']
    dest.mkdir(exist_ok=False,parents=True)
    movie=dest/(name+'.mp4')
    order=[0]*6+list(range(36))+[35]*6
    with output(movie,size,crf=14,interval=9,keyframes=(41,)) as (pipe,command):
        for i in order:pipe.write(flatten(src/rows[i]['image']).tobytes())
    meta=probe(movie,48,expected_size=size)
    panel=Image.new('RGB',(5*240,round(240*size[1]/size[0])),PAPER)
    checks=[]
    previous=None
    for k,frame in enumerate(decode(movie,size,48)):
        i=order[k]
        expected=np.asarray(flatten(src/rows[i]['image']))
        err=np.abs(frame.astype(np.int16)-expected)
        diff=None if previous is None else np.abs(frame.astype(np.int16)-previous).mean()
        previous=frame
        if k in (0,12,23,35,47):
            col=(0,12,23,35,47).index(k)
            panel.paste(Image.fromarray(frame).resize((240,panel.height),Image.Resampling.LANCZOS),(240*col,0))
        checks.append(dict(frame=k+1,source=rows[i]['frame'],mae=round(float(err.mean()),4),
                           change=round(float(diff),5) if diff is not None else None))
    if max(f['mae'] for f in checks)>5 or min(f['change'] for f in checks[7:42])<=0:
        raise ValueError('Decoded frame differs from its render or repeats during the move')
    panel.save(dest/'strip.png')
    for filename in ['frames.jsonl','run.json']:shutil.copy2(src/filename,dest/filename)
    meta.update(background=PAPER,project=project['input_sha256'],check_sha256=sha(proof),
                source_count=len(rows),max_mae=max(f['mae'] for f in checks),frames=checks,command=command,
                ffmpeg=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0])
    save(dest/'check.json',meta)
    print(movie,meta['count'],'frames at',RATE,'fps, max RGB MAE',meta['max_mae'],meta['bytes'],'bytes')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for field in ['src','proof','dest']:cli.add_argument(field,type=Path)
    cli.add_argument('name')
    render(**vars(cli.parse_args()))
