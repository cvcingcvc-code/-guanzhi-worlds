"""Compare the raw, pre-occlusion snow pass against the registered projection movie at a peak."""
import argparse
import json
from pathlib import Path
from PIL import Image
import cv2
import numpy as np
from bt709 import Reader
from present import sha,save


def load(file):
    return json.loads(file.read_bytes())


def analyze(take,folder):
    check=load(take/'check.json')
    film=take/check['video']
    meta=load(take/'source/run.json')
    peaks=load(folder/'peaks.json')
    event,=[p for p in peaks['points'] if p['key']=='tile']
    report=load(folder/'alpha/report.json')
    if (sha(film)!=peaks['film'] or report['sha256']!=meta['input_sha256'] or
        report['source_size']!=meta['size'] or [r['frame'] for r in report['frames']]!=event['frames'] or
        event['peak']!=load(take/'flow.json')['summary']['hotspot']['peak_frame']):
        raise ValueError('Take, range or film changed')
    sources={r['frame']:r for r in map(json.loads,(take/'source/frames.jsonl').read_bytes().splitlines())}
    x,y,r,b=report['crop_top_left_right_bottom']
    w,h=r-x,b-y
    left,top=event['origin']
    if (not x<=left<=r-peaks['strip_width_px'] or not y<=top<=b-peaks['strip_height_px']):
        raise ValueError('Incomplete crop')
    grid=Image.new('RGB',(len(report['frames'])*(w+2)-2,h*2+2),'#262f30')
    stats=[]
    stream=Reader(film,max(event['frames']))
    try:
        for frame in range(1,max(event['frames'])+1):
            ok,image=stream.read()
            if not ok:raise ValueError('Missing frame')
            if frame not in event['frames']:continue
            i=event['frames'].index(frame)
            row=report['frames'][i]
            source=sources[frame]
            mask=folder/'alpha'/row['image']
            if (sha(mask)!=row['sha256'] or report['shutter']!=source['shutter'] or
                row['weather']!=source['weather'] or row['weather']['samples']!=report['samples']):
                raise ValueError('Different layer, weather or shutter')
            with Image.open(mask) as m:alpha=m.getchannel('A')
            if alpha.size!=(w,h):raise ValueError('Unexpected crop')
            grid.paste(Image.fromarray(image[y:b,x:r,::-1]),(i*(w+2),0))
            grid.paste(alpha,(i*(w+2),h+2))
            a=np.asarray(alpha)
            count,_,boxes,centres=cv2.connectedComponentsWithStats((a>=48).astype('uint8'),connectivity=8)
            blobs=sorted(range(1,count),key=lambda k:-boxes[k,-1])
            components=[dict(centre=[round(float(u)+d,2) for u,d in zip(centres[k],(x,y))],pixels=int(boxes[k,-1]))
                        for k in blobs[:3]]
            stats.append(dict(frame=frame,alpha=sha(mask),coverage=components))
    finally:
        stream.release()
    with (folder/'snow.png').open('xb') as dest:grid.save(dest,format='PNG')
    save(folder/'snow.json',dict(film=sha(film),frames=stats,alpha_min=48,source=report['sha256'],
         shutter=report['shutter'],weather_matches=True,crop=[x,y,r,b],script=sha(__file__),
         description='Largest independent eight-connected pre-compositor alpha regions by area. No temporal identity assumed.'))
    print([(r['frame'],r['coverage'][:1]) for r in stats])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('take',type=Path)
    p.add_argument('folder',type=Path)
    a=p.parse_args()
    analyze(a.take,a.folder)
