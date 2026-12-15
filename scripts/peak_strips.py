"""Locate large changes in a seven-second projection copy, then read both movies at the same pixels."""
import argparse
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from present import sha,save
from bt709 import Reader,DECODER

N=168
W,H=1280,720
TILE=80
CW,CH=196,128
LENGTH=5


def load(path):
    return json.loads(path.read_bytes())


def read(folder,keep):
    check=load(folder/'check.json')
    video=folder/check['video']
    report=load(folder/'decode.json')['summary']
    if (sha(video)!=check['sha256'] or check['sha256']!=report['sha256'] or check['fps']!=24 or
        check['count']!=N or check['first_frame']!=1 or check['timestamps']!='exact'):
        raise ValueError(folder)
    stream=Reader(video,max(keep))
    capture={}
    try:
        for f in range(1,max(keep)+1):
            ok,img=stream.read()
            if not ok or img.shape!=(H,W,3):raise ValueError('Decode')
            if f in keep:capture[f]=img
    finally:stream.release()
    return capture,check['sha256']


def change(images,f,signed):
    prev,now=[cv2.cvtColor(images[k],cv2.COLOR_BGR2GRAY).astype(np.float32) for k in (f-1,f)]
    delta=now-prev
    grid=cv2.resize(delta if signed else np.abs(delta),(16,9),interpolation=cv2.INTER_AREA)
    y,x=map(int,np.unravel_index(abs(grid).argmax(),grid.shape))
    return [(x+.5)*TILE,(y+.5)*TILE],[x,y],round(float(grid[y,x]),5)


def review(folder,target):
    cv2.setNumThreads(1)
    stats=load(folder/'decode.json')['summary']
    flow=load(folder/'flow.json')['summary']
    if flow['size']!=[W,H] or flow['grid']!=[16,9] or flow['frames']!=N:raise ValueError('Grid size')
    points=[('luma',stats['largest_shift_frame']),('delta',stats['peak_delta_frame']),
            ('residual',flow['mean_abs']['peak_frame']),('tile',flow['hotspot']['peak_frame'])]
    def around(f):
        start=min(N-LENGTH+1,max(1,f-2))
        return list(range(start,start+LENGTH))
    keep={i for _,f in points for i in around(f)}
    orig,src=read(folder/'source',keep)
    final,film=read(folder,keep)
    trace=dict(decoder=DECODER,original=src,film=film,strip_width_px=CW,strip_height_px=CH,points=[])
    stride=CH*2+32
    grid=Image.new('RGB',((CW+2)*LENGTH-2,stride*len(points)),'#141d20')
    draw=ImageDraw.Draw(grid)
    font=ImageFont.load_default(size=13)
    for j,(mode,f) in enumerate(points):
        if mode in ('luma','delta'):
            centre,tile,value=change(final,f,mode=='luma')
            b=0
        else:
            line=flow['hotspot' if mode=='tile' else 'mean_abs']
            tile=line['peak_tile']
            b=flow['excludes_border_px']
            centre=[b+(k+.5)*(length-2*b)/n for k,length,n in zip(tile,(W,H),(16,9))]
            value=line['peak']
        left=max(0,min(W-CW,round(centre[0]-CW/2)))
        top=max(0,min(H-CH,round(centre[1]-CH/2)))
        band=around(f)
        trace['points'].append(dict(key=mode,peak=f,frames=band,xy=tile,border=b,metric=value,origin=[left,top]))
        for i,t in enumerate(band):
            x,y=i*(CW+2),j*stride
            label=f'{mode}    {t:04}'
            draw.text((x+4,y+6),label,font=font,fill='#ffcd80' if t==f else '#ced8db')
            for k,shots in enumerate((orig,final)):
                clip=shots[t][top:top+CH,left:left+CW,::-1]
                grid.paste(Image.fromarray(clip),(x,y+26+k*(CH+2)))
    target.mkdir(exist_ok=False,parents=True)
    grid.save(target/'peaks.png')
    trace.update(sheet=sha(target/'peaks.png'),script=sha(__file__))
    save(target/'peaks.json',trace)
    print([(p['key'],p['peak'],p['xy'],p['metric']) for p in trace['points']])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('out',type=Path)
    a=p.parse_args()
    review(a.folder,a.out)
