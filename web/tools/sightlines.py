"""Measure visible pixels across a padded orbit using the unmodified object triangles."""
import argparse,ctypes as C,json,time
from pathlib import Path
import numpy as np
from PIL import Image


def geometry(folder):
    scene=json.loads((folder/'scene.json').read_text())
    xyz=np.memmap(folder/'positions.f32',dtype='<f4',mode='r').reshape(-1,3)
    tri=np.memmap(folder/'faces.u32',dtype='<u4',mode='r').reshape(-1,4)
    if xyz.shape[0]!=scene['vertices'] or tri.shape[0]!=scene['triangles'] or tri[:,:3].max()>=len(xyz):
        raise ValueError('Invalid index buffer')
    if not np.isfinite(xyz).all() or np.abs(xyz).max()>1.e4:raise ValueError('Unexpected scene bounds')
    return scene,xyz,tri


def rail(camera):
    return {
        'J-stern':(.89,.415,1.064),
        'J-archway':(.64,.326,.737),
        'J-after':(.044,.018,.026),
        'A-rise':(16.35,6.21,20.6),
        'B-gallery':(6.21,3.86,8.47),
        'C-lantern':(.86,.41,.82),
    }[camera['name']]


def visible(folder,quality):
    start=time.monotonic()
    lib=C.CDLL(str(Path('build/visibility.so').resolve()))
    ptr=C.c_void_p
    lib.measure.argtypes=[ptr,C.c_int,ptr,C.c_int,ptr,C.c_int,C.c_int,C.c_float,C.c_float,ptr,ptr]
    lib.measure.restype=None
    lib.islands.argtypes=[C.c_int,ptr,C.c_int,ptr]
    lib.islands.restype=None
    scene,xyz,tri=geometry(folder)
    cam=scene['camera']
    basis=np.array(cam['matrix'],dtype='<f4')
    scores=np.zeros(len(tri),dtype='<u4')
    ids=np.zeros(len(tri),dtype='<u4')
    lib.islands(len(xyz),tri.ctypes.data,len(tri),ids.ctypes.data)
    ids.tofile(folder/'islands.u32')
    movement=rail(cam)
    samples=[]
    for i,(x,y,z) in enumerate([(0,0,0),(-1.,-.51,-1.),(1.,.68,-1.),(-.91,1.,1.),(.83,-1.,1.),
                                (-.473,.481,.2),(.345,-.543,.2),(.0,.211,-.62)]):
        eye=basis.copy()
        eye[:3,3]+=basis[:3,:3]@(np.array(movement)*[x,y,z])
        w=quality if not i else int(round(quality*.58/16))*16
        h=w*9//16
        focal=w*cam['mm']/cam['sensor']*(1. if not i else .763)
        depth=np.zeros((h,w),'f') if not i else None
        lib.measure(xyz.ctypes.data,len(xyz),tri.ctypes.data,len(tri),eye.ctypes.data,w,h,focal,
                    cam['clip'][0],scores.ctypes.data,depth.ctypes.data if depth is not None else None)
        if not i:
            scores.tofile(folder/'centre.u32')
            depth.tofile(folder/'centre.f32')
            heat=(np.sqrt(depth/max(1.e-6,np.percentile(depth,99.95)))*248).clip(0,255).astype('uint8')
            Image.fromarray(heat).resize((768,432),Image.Resampling.LANCZOS).save(folder/'z.png')
        samples.append(dict(origin=eye[:3,3].tolist(),width=w,fx=focal,faces=int(np.count_nonzero(scores))))
    scores.tofile(folder/'visibility.u32')
    covered=np.bincount(ids,weights=scores)
    entry=dict(samples=samples,range=list(movement),seconds=round(time.monotonic()-start,3),
               islands_all=int(len(np.unique(ids))),islands_visible=int(np.count_nonzero(covered)),
               connected=int(np.count_nonzero(covered[ids])),vertices=len(xyz))
    (folder/'sightlines.json').write_text(json.dumps(entry,indent=2)+'\n')
    print('triangles raw, centre, union, components',len(tri),samples[0]['faces'],samples[-1]['faces'],
          entry['connected'],'in',entry['seconds'],'seconds')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('--quality',type=int,default=2048)
    args=parser.parse_args()
    visible(**vars(args))
