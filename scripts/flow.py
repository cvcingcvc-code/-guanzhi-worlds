"""Diagnostic only. Fit DIS optical flow to neighbours and locate bright temporal residuals."""
import argparse
import json
import statistics
from pathlib import Path
import cv2
import numpy as np


def inspect(path):
    cv2.setNumThreads(2)
    cv2.ocl.setUseOpenCL(False)
    stream=cv2.VideoCapture(str(path))
    if not stream.isOpened():raise ValueError(path)
    fps=stream.get(cv2.CAP_PROP_FPS)
    expected=int(stream.get(cv2.CAP_PROP_FRAME_COUNT))
    w,h=[int(stream.get(x)) for x in (cv2.CAP_PROP_FRAME_WIDTH,cv2.CAP_PROP_FRAME_HEIGHT)]
    grid=np.stack(np.meshgrid(np.arange(w),np.arange(h)),axis=-1).astype('float32')
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    def track(reference,neighbour):
        flow=dis.calc(reference,neighbour,None)
        return cv2.remap(neighbour,grid+flow,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),flow
    def fields():
        while True:
            ok,frame=stream.read()
            if not ok:break
            yield cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY)
    frames=fields()
    a,b=next(frames),next(frames)
    rows=[]
    for i,c in enumerate(frames,2):
        back,_=track(b,a)
        fwd,vel=track(b,c)
        # Detect isolated changes between two tracked neighbours. Avoid frame boundaries.
        err=np.abs(b.astype(np.float32)-.5*(back.astype(np.float32)+fwd))[8:-8,8:-8]
        vel=vel[8:-8,8:-8]
        speed=np.hypot(vel[:,:,0],vel[:,:,1])
        residual=cv2.resize(err,(16,9),interpolation=cv2.INTER_AREA)
        y,x=np.unravel_index(residual.argmax(),residual.shape)
        rows.append(dict(frame=i,time_s=round((i-1)/fps,4),
                         median_speed_px=round(float(np.median(speed)),4),
                         speed_p95_px=round(float(np.percentile(speed,95)),4),
                         mean_abs=round(float(err.mean()),4),p99=round(float(np.percentile(err,99)),4),
                         fraction_over25=round(float(np.mean(err>25)),6),
                         hotspot=round(float(residual[y,x]),4),tile_xy=[int(x),int(y)]))
        a,b=b,c
    stream.release()
    if len(rows)!=expected-2:raise ValueError('Incomplete decode')
    summary={'opencv':cv2.__version__,'frames':expected,'fps':fps,'size':[w,h],'grid':[16,9],
             'excludes_border_px':8,'methods':'DIS medium, luma, no modification of source'}
    for key in ('mean_abs','fraction_over25','hotspot','median_speed_px','speed_p95_px'):
        peak=max(rows,key=lambda d:d[key])
        summary[key]={'median':statistics.median(r[key] for r in rows),
                      'peak':peak[key],'peak_frame':peak['frame'],'peak_tile':peak['tile_xy']}
    print(summary)
    return dict(summary=summary,neighbours=rows)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('movie',type=Path)
    p.add_argument('out',type=Path)
    opts=p.parse_args()
    report=inspect(opts.movie)
    with opts.out.open('x') as f:print(json.dumps(report,indent=2),file=f)
