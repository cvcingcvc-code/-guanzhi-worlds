import sys
import json
from pathlib import Path
import numpy as np
from PIL import Image
from hashlib import sha256
def inspect(a,b,rect,field=None,camera=None):
    variants=[]
    for d in (a,b):
        variables=[json.loads(s) for s in (d/'frames.jsonl').read_text().splitlines()]
        row=next(r for r in variables if (not field or r['frame']==field) and (not camera or r['camera']==camera))
        src=d/row['image']
        assert sha256(src.read_bytes()).hexdigest()==row['sha256']
        variants.append((row,np.asarray(Image.open(src).convert('RGB'),np.int16)))
    (x,s),(y,t)=variants
    for k in ['size','camera','eye','rotation','lens','shift','frame','exposure','samples','seed','look','view','bounces']:
        assert x[k]==y[k],k
    x0,y0,x1,y1=rect
    err=np.abs(s-t).mean(axis=2)
    diff=err[y0:y1,x0:x1]
    m=np.ones_like(err,dtype=bool)
    m[y0:y1,x0:x1]=False
    return dict(names=[x['image'],y['image']],sources=[x['sha256'],y['sha256']],roi_px=rect,
        inside_mae=float(diff.mean()),elsewhere_mae=float(err[m].mean()),inside_changed_over10=int((diff>10).sum()))
if __name__=='__main__':
    print(json.dumps(inspect(Path(sys.argv[1]),Path(sys.argv[2]),list(map(int,sys.argv[3:7])),int(sys.argv[7]),*sys.argv[8:])))
