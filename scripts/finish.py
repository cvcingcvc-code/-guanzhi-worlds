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


STOPS=(0,16,40,72,112,160,200,231,255)


def print_color(frame,params,*,region=None):
    """Per-shot display curves independent of frame number or the content of neighbouring shots."""
    h,w=frame.shape[:2]
    table=np.stack([np.interp(np.arange(256),STOPS,line) for line in params['curves']],axis=1).astype('float32')
    rgb=cv2.LUT(frame,table.reshape(256,1,3))
    if 'warm' in params:
        base=frame.astype('float32')
        t=np.clip((base[:,:,0]-base[:,:,2]+3.)/43.,0.,1.)
        t=(t*t*(3-2*t))[:,:,None]
        warmer=base*np.array(params['warm'],dtype='float32')
        if 'wood' in params:
            # Lift the weak red-brown side boards. Preserve wet black on the water and bright window light.
            lift=np.clip(1.-base[:,:,0:1]/101.,0.,1.)**2
            warm_mask=np.clip((base[:,:,0:1]-base[:,:,2:3]-.5)/12.,0.,1.)
            warmer+=warm_mask*lift*np.array(params['wood'],dtype='float32')
            t=np.maximum(t,.81*warm_mask*lift)
        rgb+=t*(warmer-rgb)
    y=cv2.transform(rgb,np.array([[.2126,.7152,.0722]],dtype='float32'))
    x0,y0=params['centre']
    # A Cycles border is already in original pixels. Preserve the full-film falloff.
    u,v,W,H=(0,0,w,h) if region is None else region
    if min(u,v,W-u-w,H-v-h)<0:raise ValueError('Crop beyond original film gate')
    dx=((np.arange(u,u+w,dtype='float32')+.5)/W-x0)*2
    dy=((np.arange(v,v+h,dtype='float32')+.5)/H-y0)*2
    r2=(dx[None,:]**2+.64*dy[:,None]**2)/1.64
    fall=1./(1+params['corners']*r2**1.55)
    out=(y[:,:,None]+(rgb-y[:,:,None])*params['saturation'])*fall[:,:,None]
    return np.rint(out).clip(0,255).astype('uint8')


PROFILES={
    'R04':dict(mix=.409,gate=19.,limit=8.,protection=.675,
               curves=[[4,15,35,64,104,159,211,243,255],
                       [6,19,43,75,116,167,211,241,254],
                       [11,25,48,81,121,165,207,234,250]],
               centre=[.55,.568],corners=.157,saturation=.898,warm=[1.066,1.034,1.007],wood=[18.2,10.44,7.1]),
    'R03':dict(mix=.409,gate=19.,limit=8.,protection=.675,
               curves=[[4,15,35,64,104,159,211,243,255],
                       [6,19,43,75,116,167,211,241,254],
                       [11,25,48,81,121,165,207,234,250]],
               centre=[.55,.568],corners=.157,saturation=.898,warm=[1.087,1.039,1.004]),
    'R02':dict(mix=.4,gate=20.,limit=8.,protection=.71,
               curves=[[2,11,32,60,101,158,209,243,255],
                       [4,16,39,71,114,166,211,241,254],
                       [7,20,43,77,121,168,208,235,249]],
               centre=[.451,.476],corners=.181,saturation=.885,warm=[1.045,1.006,.978]),
    'R01':dict(mix=.416,gate=21.,limit=8.,protection=.71,
               curves=[[3,13,33,60,100,160,208,242,255],
                       [6,17,40,73,118,169,210,241,254],
                       [9,21,42,74,118,162,203,232,246]],
               centre=[.478,.468],corners=.143,saturation=.913,warm=[1.079,1.018,.963]),
    'T05':dict(mix=.48,gate=23.,limit=10.,protection=.59,
               curves=[[3,14,32,60,102,162,222,245,255],
                       [6,16,38,67,109,162,210,238,253],
                       [10,22,45,77,116,158,195,226,249]],
               centre=[.50,.43],corners=.21,saturation=.96),
    'T04':dict(curves=[[2,12,28,54,92,144,201,237,253],
                       [6,17,37,66,108,160,211,239,254],
                       [9,22,43,76,119,172,218,240,254]],
               centre=[.43,.50],corners=.19,saturation=.94,warm=[1.06,1.048,.975]),
    'T03':dict(curves=[[2,10,25,51,89,140,196,232,253],
                       [5,16,36,65,107,157,208,235,254],
                       [10,24,47,78,121,174,218,239,254]],
               centre=[.44,.51],corners=.18,saturation=.99),
    'T02':dict(mix=.48,gate=23.,limit=10.,protection=.59),
    'T01':dict(mix=.54,gate=27.,limit=15.),
}


def process(src,target,profile,proof=None,still=False):
    started=time.perf_counter()
    records=inspect(src)
    meta=json.loads((src/'run.json').read_text())
    if 'finishing' in meta:raise ValueError('Start with an original')
    if not all(a['frame']+1==b['frame'] for a,b in zip(records,records[1:])):raise ValueError('Non-contiguous take')
    cv2.setNumThreads(2)
    cv2.ocl.setUseOpenCL(False)
    config=PROFILES[profile]
    if proof is not None and proof not in [r['frame'] for r in records]:raise ValueError('No such frame')
    if still and (len(records)!=1 or 'curves' not in config):raise ValueError('One still and a colour profile required')
    temporal='mix' in config and not still
    if temporal and len(records)<3:raise ValueError('Refinement requires neighbouring renders')
    w,h=records[0]['size']
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    grid=np.stack(np.meshgrid(np.arange(w),np.arange(h)),axis=-1).astype('float32')
    target.mkdir(parents=True,exist_ok=False)
    meta.update(finishing=dict(version=profile,proof=proof,still=still,parameters=config,pipeline_sha256=digest(Path(__file__)),
                input_log=digest(src/'frames.jsonl'),opencv=cv2.__version__,numpy=np.__version__,
                temporal='DIS medium, cubic, two adjacent samples. Unfiltered endpoints.' if temporal else None))
    (target/'run.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
    @lru_cache(maxsize=4)
    def rgb(index):
        with Image.open(src/records[index]['image']) as p:return np.asarray(p.convert('RGB'))
    with (target/'frames.jsonl').open('x') as log:
        for i,row in enumerate(records):
            if proof is not None and row['frame']!=proof:continue
            first=time.perf_counter()
            raw=rgb(i)
            sides=[i-1,i+1] if temporal and 0<i<len(records)-1 else []
            work=refine(raw,[rgb(j) for j in sides],dis,grid,config) if temporal else raw
            result=print_color(work,config) if 'curves' in config else work
            path=target/row['image']
            Image.fromarray(result).save(path,compress_level=2)
            d=abs(result.astype('int16')-raw)
            stamp=dict(row,source_png=row['sha256'],neighbours=[records[j]['sha256'] for j in sides],
                       source_bytes=row['bytes'],sha256=digest(path),bytes=path.stat().st_size,
                       finish_seconds=round(time.perf_counter()-first,4),
                       abs_mean=round(float(d.mean()),5),abs_max=int(d.max()))
            print(json.dumps(stamp,ensure_ascii=False),file=log,flush=True)
    print(profile,1 if proof is not None else len(records),round(time.perf_counter()-started,3),'s')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('src',type=Path)
    p.add_argument('target',type=Path)
    p.add_argument('profile',choices=PROFILES)
    p.add_argument('--proof',type=int,help='Only print this original frame number to a proof directory')
    p.add_argument('--still',action='store_true',help='Grade a single original without temporal filtering')
    a=p.parse_args()
    process(a.src,a.target,a.profile,a.proof,a.still)
