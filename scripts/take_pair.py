"""Pair the same pixels from two original PNG takes, without resampling or colour changes."""
import argparse,json
from pathlib import Path
from PIL import Image
from compare_region import inspect
import numpy as np


def pair(a,b,file,lo,hi,rect):
    meta=[]
    logs=[]
    for d in a,b:
        meta.append(json.loads((d/'run.json').read_text()))
        logs.append({r['frame']:r for r in map(json.loads,(d/'frames.jsonl').read_text().splitlines())})
    if any(meta[0][k]!=meta[1][k] for k in ('fps','camera','size','samples','seed','exposure','bounces')):
        raise ValueError('Choose matching takes')
    x0,y0,x1,y1=rect
    w,h=meta[0]['size']
    if not (0<=x0<x1<=w and 0<=y0<y1<=h and 0<lo<=hi):raise ValueError('Outside frame')
    if file.exists() or file.suffix!='.png' or file.with_suffix('.json').exists():raise ValueError(file)
    width,height=x1-x0,y1-y0
    img=Image.new('RGB',((width+2)*(hi-lo+1)-2,height*2+2),(26,26,26))
    results=[]
    for i in range(lo,hi+1):
        change=inspect(a,b,rect,i)
        stats=[]
        for j,(folder,rows) in enumerate(zip((a,b),logs)):
            with Image.open(folder/rows[i]['image']) as im:
                crop=im.convert('RGB').crop(rect)
            values=np.asarray(crop.convert('L'))
            stats.append(dict(mean=float(values.mean()),below_52=int((values<52).sum())))
            img.paste(crop,((width+2)*(i-lo),j*(height+2)))
        results.append(dict(frame=i,brightness=stats,**change))
    data=dict(input_sha256=[s['input_sha256'] for s in meta],camera=meta[0]['camera'],size=[w,h],
              order='first take on top, second below, frames increase left to right',crops=results)
    with file.open('xb') as out:img.save(out,format='PNG')
    with file.with_suffix('.json').open('x') as out:print(json.dumps(data,indent=2),file=out)
    print(file,[r['inside_changed_over10'] for r in results])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for key in ('a','b','file'):p.add_argument(key,type=Path)
    p.add_argument('first',type=int)
    p.add_argument('last',type=int)
    p.add_argument('region',nargs=4,type=int)
    o=p.parse_args()
    pair(o.a,o.b,o.file,o.first,o.last,o.region)
