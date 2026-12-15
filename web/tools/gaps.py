"""Compare live component depth with the unreduced surfaces exported by Blender, in the same camera."""
from pathlib import Path
import json,hashlib,argparse
from PIL import Image
import numpy as np
import ctypes as C
from sightlines import geometry


def check(folder,capture,out,xywh):
    meta=json.loads((capture/'measure.json').read_text())
    scene,xyz,tri=geometry(folder)
    assert (meta['shot'],scene['project'])==('lantern','S82')
    lib=C.CDLL(str(Path('build/visibility.so').resolve()))
    ptr=C.c_void_p
    lib.measure.argtypes=[ptr,C.c_int,ptr,C.c_int,ptr,C.c_int,C.c_int,C.c_float,C.c_float,ptr,ptr]
    lib.measure.restype=None
    record=[]
    counts=np.zeros(len(tri),dtype='<u4')
    x,y,width,height=xywh
    out.mkdir(exist_ok=False,parents=True)
    panels=Image.new('RGB',(3*width,3*height),(10,10,10))
    for k,pose in enumerate(meta['rows']):
        raw=capture/(pose['id']+'.f32')
        png=capture/(pose['id']+'.png')
        assert all(hashlib.sha256(f.read_bytes()).hexdigest()==h for f,h in [(raw,pose['depth']),(png,pose['image'])])
        w,h=pose['w'],pose['h']
        assert x>=0 and y>=0 and x+width<=w and y+height<=h
        actual=np.fromfile(raw,'<f4').reshape(h,w)
        target=np.zeros_like(actual)
        matrix=np.array(pose['basis'],dtype='<f4').reshape(3,4)
        matrix[:,1:3]*=-1
        assert np.linalg.det(matrix[:3,:3])>.999
        lib.measure(xyz.ctypes.data,len(xyz),tri.ctypes.data,len(tri),matrix.ctypes.data,w,h,pose['focal'],
            pose['near'],counts.ctypes.data,target.ctypes.data)
        # The static reference does not include post effects, snow or light rays.
        with Image.open(png) as opened:
            im=np.asarray(opened.convert('RGB')).copy()
        roi=np.s_[y:y+height,x:x+width]
        plates=[im[roi]]
        for buf in (target,actual):
            d=buf[roi]
            val=np.clip(273.-2.8/np.maximum(.00001,d),12,244).astype('uint8')
            depth=np.repeat(val[...,None],3,axis=2)
            depth[d==0]=(43,82,101)
            plates.append(depth)
        for i,plate in enumerate(plates):panels.paste(Image.fromarray(plate),(i*width,k*height))
        def metric(a,b):
            close=a>.04762
            return dict(pixels=a.size,sky_ref=int((a==0).sum()),sky_lod=int((b==0).sum()),
                lost=int(((a>0)&(b==0)).sum()),covered=int(((a==0)&(b>0)).sum()),
                deeper_30pct=int(((a>0)&(b<a/1.3)).sum()),
                farther_than_30pct_near_21m=int((close&(b<a/1.3)).sum()),
                closer_30pct=int(((b>0)&(b>1.3*a)).sum()))
        row=dict(id=pose['id'],whole=metric(target,actual),roi=metric(target[roi],actual[roi]),
                 reference=hashlib.sha256(target.tobytes()).hexdigest())
        print(pose['id'],row['roi'])
        record.append(row)
        np.save(capture/(pose['id']+'-full.npy'),target)
    panels.save(out/'depth.png')
    results=dict(source=scene['sha256'],original_triangles=len(tri),
        xywh=xywh,columns=['component RGB','unreduced depth','LOD depth'],rows=record,measured=meta)
    with (out/'comparison.json').open('x') as fp:print(json.dumps(results,indent=2,ensure_ascii=False),file=fp)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for name in ['folder','capture','out']:p.add_argument(name,type=Path)
    p.add_argument('--xywh',type=int,nargs=4,default=(399,106,305,220))
    check(**vars(p.parse_args()))
