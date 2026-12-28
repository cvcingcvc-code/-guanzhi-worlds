"""Compare the full and reduced *raw* mural GLBs, independently of the exporter.

Match each retained triangle, all authored vertex attributes and all morph targets
in source order. Test the discarded triangles in camera space on the full path.
"""
import argparse
from hashlib import sha256
import json
from math import atan2,cos,sin,sqrt,tan
from pathlib import Path
import numpy as np


class Raw:
    def __init__(self,path):
        buf=path.read_bytes()
        end=20+int.from_bytes(buf[12:16],'little')
        self.doc=json.loads(buf[20:end])
        self.sha=sha256(buf).hexdigest()
        self.data=memoryview(buf)[end+8:]
        self.extras=self.doc['scenes'][0]['extras']
        self.mural=self.extras['mural']
        self.meshes={m['name']:m['primitives'][0] for m in self.doc['meshes']}
        assert len(self.meshes)==len(self.doc['meshes'])

    def array(self,id):
        a=self.doc['accessors'][id]
        view=self.doc['bufferViews'][a['bufferView']]
        assert not view.get('extensions') and not a.get('byteOffset') and not view.get('byteStride')
        start=view.get('byteOffset',0)
        dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]
        return np.frombuffer(self.data[start:start+view['byteLength']],dtype=dtype).reshape(a['count'],-1)

    def records(self,name):
        prim=self.meshes[name]
        indices=self.array(prim['indices']).ravel()
        fields=[prim['attributes'],*prim.get('targets',[])]
        values=np.hstack([self.array(field[k]).view('u1') for field in fields for k in sorted(field)])
        return values[indices].reshape(len(indices)//3,-1)


def difference(full,reduced,name):
    """Every candidate record must equal an entire source triangle, byte for byte."""
    n=full.array(full.meshes[name]['indices']).size//3
    missing=np.ones(n,dtype=bool)
    if name not in reduced.meshes:
        return missing
    src=full.records(name)
    dst=reduced.records(name)
    assert src.shape[1]==dst.shape[1]
    if len(src)==len(dst):
        assert np.array_equal(src,dst),name
        missing[:]=False
        return missing
    data=src.tobytes()
    offset=0
    width=src.shape[1]
    for row in dst:
        key=row.tobytes()
        pos=data.find(key,offset)
        while pos>=0 and pos%width:
            pos=data.find(key,pos+1)
        assert pos>=offset,(name,offset)
        missing[pos//width]=False
        offset=pos+width
    return missing


def views(trail,mirror):
    for frame,px,py,pz,x,y,z,w,fov,d in trail:
        # Quaternion basis reconstructed independently, with local right, up
        # and forward axes in columns (camera sees along its local negative Z).
        basis=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),-2*(x*z+y*w)],
                        [2*(x*y+z*w),1-2*(x*x+z*z),-2*(y*z-x*w)],
                        [2*(x*z-y*w),2*(y*z+x*w),2*(x*x+y*y)-1]])
        for side in (-1,0,1):
            offset=side*min(d*.016,.28)
            angle=atan2(offset,d)
            eye=np.array([px,py,pz])+basis[:,0]*offset
            turned=basis@np.array([[cos(angle),0.,-sin(angle)],[0.,1.,0.],[sin(angle),0.,cos(angle)]])
            for sign in ([1,-1] if mirror else [1]):
                flip=np.array([1.,sign,1.])
                ratio=tan(fov/2)/(.9 if sign==-1 else 1.)
                yield frame,side,sign==-1,turned*flip[:,None],eye*flip,ratio


def verify_removed(pts,guard,cameras):
    # A sphere around a short contiguous block is only an acceleration device.
    # For blocks touching the view, test all three camera-space coordinates.
    chunk=32
    lower=np.minimum.reduceat(pts.min(axis=1),np.arange(0,len(pts),chunk))
    upper=np.maximum.reduceat(pts.max(axis=1),np.arange(0,len(pts),chunk))
    mid=(lower+upper)*.5
    radius=np.linalg.norm(mid-lower,axis=1)+guard+.00005
    for frame,side,mirror,basis,eye,v in cameras:
        h=v*16/9
        x,y,z=((mid-eye)@basis).T
        dx=sqrt(1+h*h)
        dy=sqrt(1+v*v)
        maybe=(np.abs(x)-z*h<=radius*dx)&(np.abs(y)-z*v<=radius*dy)
        ids=(np.flatnonzero(maybe)[:,None]*chunk+np.arange(chunk)).ravel()
        ids=ids[ids<len(pts)]
        if not len(ids):
            continue
        x,y,z=np.moveaxis((pts[ids]-eye)@basis,2,0)
        enclosed=np.ones(len(ids),dtype=bool)
        for a,k,factor in ((x,h,dx),(y,v,dy)):
            for sign in (-1,1):
                enclosed&=np.any(a*sign-z*k<=guard*factor+.00005,axis=1)
        if enclosed.any():
            raise ValueError(f'{int(enclosed.sum())} triangles at frame {frame}, side {side}, mirror {mirror}')


def check(full,reduced):
    assert full.doc['asset']==reduced.doc['asset']
    assert full.mural['trail']==reduced.mural['trail'] and full.mural['motionFrames']==reduced.mural['motionFrames']
    assert set(reduced.meshes)<=set(full.meshes)
    bounds=reduced.mural['visibility']
    cameras=list(views(full.mural['trail'],bounds['reflected']))
    limits={d['name']:d['maxBoundM'] for d in bounds['deformed']}
    hidden=0
    parts={}
    for name,primitive in full.meshes.items():
        omitted=difference(full,reduced,name)
        if not omitted.any():
            continue
        assert name.startswith('丹青') or name in limits
        ix=full.array(primitive['indices']).reshape(-1,3)[omitted]
        pts=full.array(primitive['attributes']['POSITION'])[ix]
        verify_removed(pts,limits.get(name,0),cameras)
        hidden+=len(ix)
        parts[name]=dict(removed=len(ix),guardM=limits.get(name,0))
    before,after=[g.extras['counts']['triangles'] for g in (full,reduced)]
    assert hidden==bounds['rejectedTriangles']==before-after
    return dict(raw=[full.sha,reduced.sha],triangles=[before,after],views=len(cameras),
                frames=len(full.mural['trail']),parts=parts,retainedMatch=True,removedVisible=0)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for name in ['full','reduced','output']:
        cli.add_argument(name,type=Path)
    args=cli.parse_args()
    result=check(Raw(args.full),Raw(args.reduced))
    with args.output.open('x') as stream:
        json.dump(result,stream,ensure_ascii=False,indent=2)
        stream.write('\n')
    print(result)
