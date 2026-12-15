"""Compare PNG pixels from a render and a cloud replay. Ignore timestamp and other PNG metadata."""
import argparse
import json
from pathlib import Path
from hashlib import sha256
from PIL import Image
import numpy as np

def compare(x,y):
    def read(path):
        with Image.open(path) as im:
            im.load()
            if im.format!='PNG':raise ValueError(path)
            data=np.asarray(im).copy()
        return data,{'file':path.name,'sha256':sha256(path.read_bytes()).hexdigest(),
                     'pixels_sha256':sha256(data.tobytes()).hexdigest()}
    a,origin=read(x)
    b,replay=read(y)
    if a.shape!=b.shape or a.dtype!=b.dtype:raise ValueError('Frame layouts differ')
    err=np.abs(a.astype(np.int32)-b.astype(np.int32))
    return dict(origin=origin,replay=replay,shape=list(a.shape),different_pixels=int(np.count_nonzero(
                err.any(axis=2) if err.ndim==3 else err)),max_abs_diff=int(err.max()),
                mean_abs_diff=float(err.mean()))

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('reference',type=Path)
    p.add_argument('replay',type=Path)
    p.add_argument('out',type=Path)
    a=p.parse_args()
    result=compare(a.reference,a.replay)
    with a.out.open('x') as fp:print(json.dumps(result,indent=2),file=fp)
    print(result)
