"""Reproducible finishing from immutable Cycles receipts. No output frame is synthesized or retimed."""
from __future__ import annotations
import argparse, hashlib, json, time
from pathlib import Path
from functools import lru_cache
import cv2
import numpy as np
from PIL import Image
from audit_frames import inspect


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def register(im,adj,grid,dis):
    vec=dis.calc(cv2.cvtColor(im,cv2.COLOR_RGB2GRAY),cv2.cvtColor(adj,cv2.COLOR_RGB2GRAY),None)
    warp=cv2.remap(adj,grid+vec,None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return warp.astype('float32'),vec


def refine(source,others,dis,grid,params):
    """Two independently aligned neighbours. Preserve the current frame on disagreement."""
    f=source.astype('float32')
    if len(others)!=2:return source
    a,v=register(source,others[0],grid,dis)
    b,w=register(source,others[1],grid,dis)
    weight=params['mix']
    d=np.maximum(abs(a-f),abs(b-f)).max(axis=2)
    spread=np.sqrt(np.sum((v+w)**2,axis=2))
    speed=np.maximum(np.sum(v*v,axis=2),np.sum(w*w,axis=2))
    # Reject different velocities, silhouette crossings and very fast motion.
    mask=(1./(1.+(d/params['gate'])**4))*(1./(1.+(spread/.56)**2))*(1./(1.+(speed/7.)**2))
    if 'protection' in params:
        # Keep the strongest source lines, including the brass trim and twig silhouettes.
        y=cv2.cvtColor(source,cv2.COLOR_RGB2GRAY).astype('float32')
        kernel=np.ones((3,3),dtype='uint8')
        contrast=cv2.dilate(y,kernel)-cv2.erode(y,kernel)
        mask*=1.-params['protection']*np.minimum(1.,contrast/106.)**1.4
    shift=np.clip(.5*(a+b)-f,-params['limit'],params['limit'])
    return np.rint(f+weight*mask[:,:,None]*shift).clip(0,255).astype('uint8')


PROFILES={
    'T02':dict(mix=.48,gate=23.,limit=10.,protection=.59),
    'T01':dict(mix=.54,gate=27.,limit=15.),
}


def process(src,target,profile):
    started=time.perf_counter()
    records=inspect(src)
    meta=json.loads((src/'run.json').read_text())
    if 'finishing' in meta:raise ValueError('Start with an original')
    if not all(a['frame']+1==b['frame'] for a,b in zip(records,records[1:])):raise ValueError('Non-contiguous take')
    cv2.setNumThreads(2)
    cv2.ocl.setUseOpenCL(False)
    config=PROFILES[profile]
    temporal='mix' in config
    if temporal and len(records)<3:raise ValueError('Refinement requires neighbouring renders')
    w,h=records[0]['size']
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    grid=np.stack(np.meshgrid(np.arange(w),np.arange(h)),axis=-1).astype('float32')
    target.mkdir(parents=True,exist_ok=False)
    meta.update(finishing=dict(version=profile,parameters=config,pipeline_sha256=digest(Path(__file__)),
                input_log=digest(src/'frames.jsonl'),opencv=cv2.__version__,numpy=np.__version__,
                temporal='DIS medium, cubic, two adjacent samples. Unfiltered endpoints.' if temporal else None))
    (target/'run.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
    @lru_cache(maxsize=4)
    def rgb(index):
        with Image.open(src/records[index]['image']) as p:return np.asarray(p.convert('RGB'))
    with (target/'frames.jsonl').open('x') as log:
        for i,row in enumerate(records):
            first=time.perf_counter()
            raw=rgb(i)
            sides=[i-1,i+1] if temporal and 0<i<len(records)-1 else []
            work=refine(raw,[rgb(j) for j in sides],dis,grid,config) if temporal else raw
            result=work
            path=target/row['image']
            Image.fromarray(result).save(path,compress_level=2)
            d=abs(result.astype('int16')-raw)
            stamp=dict(row,source_png=row['sha256'],neighbours=[records[j]['sha256'] for j in sides],
                       source_bytes=row['bytes'],sha256=digest(path),bytes=path.stat().st_size,
                       finish_seconds=round(time.perf_counter()-first,4),
                       abs_mean=round(float(d.mean()),5),abs_max=int(d.max()))
            print(json.dumps(stamp,ensure_ascii=False),file=log,flush=True)
    print(profile,len(records),round(time.perf_counter()-started,3),'s')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('src',type=Path)
    p.add_argument('target',type=Path)
    p.add_argument('profile',choices=PROFILES)
    a=p.parse_args()
    process(a.src,a.target,a.profile)
