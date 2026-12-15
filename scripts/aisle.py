"""Locate the lamp and the near censer against an independently evaluated camera rail."""
from pathlib import Path
import argparse,hashlib,json
import numpy as np


def matrix(q):
    w,x,y,z=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                     [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                     [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])


def project(camera,points):
    coords=(points-np.array(camera['eye']))@matrix(camera['quaternion'])
    if np.min(-coords[:,2])<=0:raise ValueError('Behind camera')
    d=coords[:,:2]/-coords[:,2:3]
    return .5+d*(camera['mm']/np.array([36.,-20.25]))


def describe(path):
    rig=json.loads(path.read_text())
    if not rig['camera'].startswith('C-'):raise ValueError('Use a measured aisle shot')
    lamp=np.array([-18.382,-18.048,15.365])
    censer=np.array([-15.,-22.,8.104])
    # Symmetric bounds include lateral lamp deflection. Plinth is a full circle on the dais.
    pts=np.array([lamp+[u,v,z] for u in [-.82,.82] for v in [-.82,.82] for z in (-2.477,0)])
    ring=np.arange(80)*np.pi/40
    plinth=np.stack([1.0*np.cos(ring),1.0*np.sin(ring),0.*ring],axis=1)+censer
    rows=[]
    for cam in rig['trajectory']:
        lamp_screen=project(cam,pts)
        foot=project(cam,plinth)
        centre,knob=project(cam,np.array([lamp-[0,0,1.14],censer+[0,0,3.142]]))
        rows.append(dict(frame=cam['frame'],lamp_centre=centre.tolist(),finial=knob.tolist(),
                         left=float(lamp_screen[:,0].min()),top=float(lamp_screen[:,1].min()),
                         floor=1.-float(foot[:,1].max())))
    stats={key:dict(value=min(d[key] for d in rows),frame=min(rows,key=lambda d:d[key])['frame'])
           for key in ('left','top','floor')}
    return dict(camera=rig['camera'],sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                unit='fraction of frame, positive inside',bounds='rest lamp envelope; plinth circle',
                minimum=stats,frames=rows)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('track',type=Path)
    cli.add_argument('out',type=Path)
    opts=cli.parse_args()
    data=describe(opts.track)
    with opts.out.open('x') as f:print(json.dumps(data),file=f)
    print(data['camera'],data['minimum'])
