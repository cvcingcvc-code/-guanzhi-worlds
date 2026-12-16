"""Compare actual PNG samples before/after finishing. One common, independent registration for all versions."""
from pathlib import Path
import json, argparse
import numpy as np
import cv2
from PIL import Image
from audit_frames import inspect

REGIONS={
    'A-rise':{'trees':(885,454),'wings':(270,34),'shutters':(481,242)},
    'C-lantern':{'lamp':(311,125),'rails':(989,509),'hinges':(41,330)},
    'B-gallery':{'snow':(89,372),'wall':(554,571),'tiles':(780,441)}
}


def run(src,other,target):
    cv2.setNumThreads(2)
    rows=inspect(src)
    tests=inspect(other)
    if len(rows)!=len(tests) or len(rows)<6:raise ValueError('Take size')
    w,h=rows[0]['size']
    grid=np.stack(np.meshgrid(np.arange(w),np.arange(h)),axis=-1).astype('float32')
    records=[]
    for a,b in zip(rows,tests):
        if a['sha256']!=b['source_png'] or a['frame']!=b['frame']:raise ValueError('No match')
        with Image.open(src/a['image']) as im,Image.open(other/b['image']) as ref:
            records.append((np.array(im.convert('RGB')),np.array(ref.convert('RGB'))))
    fields=REGIONS[rows[0]['camera']]
    target.mkdir(parents=True,exist_ok=False)
    dx,dy=230,123
    data=dict(source=[r['sha256'] for r in rows],candidate=[r['sha256'] for r in tests],
              origin_xy=fields,size=[dx,dy],frames=[r['frame'] for r in rows[1:5]],gain=10,
              motion='Farneback on source only, luma, cubic, same mapping for both versions.',
              samples={})
    for name,(x,y) in fields.items():
        plate=Image.new('RGB',(4*dx+6,3*dy+4),(41,47,55))
        for col,pair in enumerate(records[1:5]):
            a,b=(item[y:y+dy,x:x+dx] for item in pair)
            amplified=np.clip(10*abs(b.astype('int16')-a),0,255).astype('uint8')
            for row,item in enumerate((a,b,amplified)):
                plate.paste(Image.fromarray(item),(col*(dx+2),row*(dy+2)))
        plate.save(target/(name+'.png'))
        data['samples'][name]=[]
    gray=[[cv2.cvtColor(img,cv2.COLOR_RGB2GRAY) for img in pair] for pair in records]
    for i in range(1,5):
        pts=[grid+cv2.calcOpticalFlowFarneback(gray[i][0],gray[k][0],None,.5,4,17,4,7,1.35,0) for k in (i-1,i+1)]
        for j in (0,1):
            c=gray[i][j].astype('float32')
            a,b=[cv2.remap(gray[k][j],pt,None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE) for k,pt in zip((i-1,i+1),pts)]
            delta=abs(c-.5*(a.astype('float32')+b))
            contrast=abs(cv2.Laplacian(c,cv2.CV_32F))
            for name,(x,y) in fields.items():
                mean=lambda arr:round(float(arr[y:y+dy,x:x+dx].mean()),5)
                data['samples'][name].append(dict(frame=rows[i]['frame'],candidate=bool(j),
                                                  residual=mean(delta),laplacian=mean(contrast)))
    for name,values in data['samples'].items():
        print(name,[(k,[round(float(np.mean([r[k] for r in values if r['candidate']==idx])),3)
                       for idx in (False,True)]) for k in ('residual','laplacian')])
    (target/'compare.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('src','candidate','out'):p.add_argument(n,type=Path)
    a=p.parse_args()
    run(a.src,a.candidate,a.out)
