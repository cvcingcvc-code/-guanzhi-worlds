"""Verify the saved wing keys, bird separation and screen track. Edges based on body centres."""
import argparse,json
from pathlib import Path
import numpy as np
from studio import bpy,sha,reopen
from aisle import project


def inspect(path,track):
    rig=json.loads(track.read_text())
    if sha(path)!=rig['sha256']:raise ValueError('Wrong camera track')
    sc=reopen(path.resolve())
    flock=json.loads(sc['birds'])
    pairs=np.triu_indices(len(flock),k=1)
    roots=[sc.objects[r['root']] for r in flock]
    keys=[[sc.objects[w].data.shape_keys.key_blocks for w in r['wings']] for r in flock]
    series=[]
    cent=[]
    delta=[]
    bias=[]
    for cam in rig['trajectory']:
        sc.frame_set(cam['frame'])
        pos=np.array([tuple(p.location) for p in roots])
        cent.append(pos)
        xy=project(cam,pos)
        gap=np.linalg.norm(pos[:,None,:]-pos[None,:,:],axis=2)[pairs]
        px=np.linalg.norm((xy[:,None,:]-xy[None,:,:])*[1280,720],axis=2)[pairs]
        weights=np.array([[[s.value for s in list(k)[1:]] for k in both] for both in keys])
        delta.append(float(abs(weights[:,0]-weights[:,1]).max()))
        bias.append(float(abs(weights.sum(axis=2)-1).max()))
        series.append(dict(frame=cam['frame'],screen_xy=xy.tolist(),near_m=float(gap.min()),
             near_px_720=float(px.min()),phase_indices=weights[:,0,:].argmax(axis=1).tolist(),
             visible=int(((xy>0)&(xy<1)).all(axis=1).sum())))
    if max(bias)>.001 or max(delta)>.001:raise ValueError('Wing keys are out of step')
    ph=np.array([r['phase_indices'] for r in series])
    if any(len(set(seq))<10 for seq in ph.T):raise ValueError('Few distinct wing positions')
    speed=np.linalg.norm(np.diff(np.array(cent),axis=0),axis=2)*rig['fps']
    minimum=min(r['near_m'] for r in series)
    if minimum<2.:raise ValueError('Check clearance at full extension')
    seen=[r['frame'] for r in series if r['visible']]
    return dict(sha256=rig['sha256'],birds=len(flock),frames=len(series),rigs=flock,
          summary=dict(centres_in_frame=[min(seen),max(seen)],near_m=minimum,
                speed_m_s=[float(speed.min()),float(speed.max())],
                weights_error=max(bias),sides_error=max(delta),
                closest_screen=min(series,key=lambda r:r['near_px_720'])['frame']),
          frames_by_centre=series)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('blend',type=Path)
    p.add_argument('track',type=Path)
    p.add_argument('out',type=Path)
    o=p.parse_args()
    report=inspect(o.blend,o.track)
    with o.out.open('x') as fp:print(json.dumps(report,ensure_ascii=False),file=fp)
    print(report['summary'])
