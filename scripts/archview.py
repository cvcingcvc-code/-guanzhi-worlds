"""Sight lines through the arch silhouette, occlusion independent of the canal clearance test."""
import sys,json
import numpy as np
from pathlib import Path
from aisle import matrix


def read(folder):
    track=json.loads((folder/'trajectory.json').read_text())
    voyage=json.loads((folder/'voyage.json').read_text())
    assert track['sha256']==voyage['project'] and track['camera']=='J-archway'
    samples=voyage['framing']['guide']
    assert len(samples)==len(track['trajectory'])==168
    rows=[]
    for obs,sample in zip(track['trajectory'],samples):
        u,v=sample[4:6]
        # Centroid of evaluated hat vertices. Screen v is measured from the bottom.
        ray=matrix(obs['quaternion'])@np.array([36*(u-.5),20.25*(v-.5),-obs['mm']])
        origin=np.array(obs['eye'])
        margins=[]
        for y in (3.78,6.22):
            x,_,z=origin+ray*((y-origin[1])/ray[1])
            margins.append(1.-np.hypot(x/3.42,(z-.218)/(3.06-.218)))
        rows.append([obs['frame'],*margins])
    nearest=np.min(np.asarray(rows)[:,1:],axis=1)
    return dict(source=track['sha256'],what='Centroid projection only. Signed, dimensionless distance inside design ellipse at both faces. Does not certify visibility of the brim.',
                closest=float(nearest.min()),frame=int(nearest.argmin()+1),
                outside=[i+1 for i,k in enumerate(nearest) if k<=0.],
                columns=['frame','near','far'],observations=rows)


if __name__=='__main__':
    folder=Path(sys.argv[1])
    data=read(folder)
    print(data['frame'],data['closest'],len(data['outside']))
    with (folder/'silhouette.json').open('x') as f:print(json.dumps(data,ensure_ascii=False),file=f)
