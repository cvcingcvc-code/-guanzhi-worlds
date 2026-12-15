"""Compare a moving patch in a real take with the actual cropped coverage pass."""
from pathlib import Path
import argparse,json,hashlib
import cv2
import numpy as np
from PIL import Image


def analysis(src,layer,measurement,index,out):
    digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
    load=lambda p:json.loads(p.read_text())
    meta=load(src/'run.json')
    motion=load(measurement)
    coverage=load(layer/'report.json')
    if coverage['sha256']!=meta['input_sha256'] or coverage['source_size']!=meta['size']:
        raise ValueError('Mismatched snow layer')
    spots=motion['surfaces'][index]
    centres={c['frame']:c['centre'] for c in spots['cells']}
    frames=coverage['frames']
    x,y,r,b=coverage['crop_top_left_right_bottom']
    rect=(x,y,r,b)
    dx,dy=r-x,b-y
    grid=Image.new('RGB',((dx+2)*len(frames)-2,2*dy+2),(54,56,60))
    cells=[]
    for i,row in enumerate(frames):
        f=row['frame']
        origin=load(src/'receipts'/f'frame-{f:04}.json')
        mask=layer/row['image']
        source=src/origin['image']
        if (digest(mask)!=row['sha256'] or digest(source)!=origin['sha256']
                or row['weather']!=origin['weather'] or origin['shutter']!=coverage['shutter']):
            raise ValueError('Different pose or weather')
        with Image.open(source) as image:patch=image.convert('RGB').crop(rect)
        with Image.open(mask) as image:alpha=image.getchannel('A')
        grid.paste(patch,(i*(dx+2),0))
        grid.paste(alpha,(i*(dx+2),dy+2))
        cx,cy=centres[f]
        c=(cx-x,cy-y)
        if min(*c,dx-c[0],dy-c[1])<5:raise ValueError('Target outside diagnostic')
        sample=lambda img:cv2.getRectSubPix(np.asarray(img),(9,9),c,patchType=cv2.CV_32F)
        luma=np.mean(sample(patch),axis=(0,1))@np.array([.2126,.7152,.0722])
        cells.append(dict(frame=f,centre=[cx,cy],png=origin['sha256'],alpha=row['sha256'],
                          pre_composite_alpha_percent=round(float(sample(alpha).mean())/2.55,4),
                          png_y=round(float(luma),4),decoded_y=spots['luma'][f-motion['first_frame']]))
    data=dict(project=coverage['sha256'],location=spots['position'],object=spots['object'],
              crop=rect,measurement=digest(measurement),rows=cells,
              limitation='Raw alpha pass before depth rejection, spatial softening, colour transform and compression.')
    with out.open('xb') as fp:grid.save(fp,format='PNG')
    with out.with_suffix('.json').open('x') as fp:print(json.dumps(data,indent=2,ensure_ascii=False),file=fp)
    print([(c['frame'],c['pre_composite_alpha_percent'],c['png_y'],c['decoded_y']) for c in cells])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for key in ['src','layer','measurement','out']:p.add_argument(key,type=Path)
    p.add_argument('--index',type=int,default=0)
    a=p.parse_args()
    analysis(a.src,a.layer,a.measurement,a.index,a.out)
