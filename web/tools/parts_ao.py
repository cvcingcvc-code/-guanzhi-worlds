"""Bake occlusion only within rigid families, so no shadow is left behind when they separate."""
import argparse
import json
import math
from pathlib import Path
import numpy as np
from extract import bpy,sha  # Registers mathutils from the pinned Blender wheel.
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def samples(n):
    for i in range(n):
        y=(i+.5)*2/n-1
        theta=math.pi*(3-math.sqrt(5))*i
        r=math.sqrt(1-y*y)
        yield Vector((math.cos(theta)*r,y,math.sin(theta)*r))


def bake(root,out,key,steps=96):
    source=root/key
    folder=out/key
    data=json.loads((source/'motion.json').read_text())
    folder.mkdir(parents=True,exist_ok=True)
    reach=.44 if key=='bay' else .18
    bias=.0018 if key=='bay' else .0008
    rays=list(samples(steps))
    report=dict(sha256=data['sha256'],input=sha(source/'motion.json'),radius_m=reach,offset_m=bias,
                samples_sphere=steps,version=bpy.app.version_string,groups=[])
    for layer in data['groups']:
        tables=[]
        for part in layer['parts']:
            path=source/part['file']
            if sha(path)!=part['sha256']:raise ValueError(path)
            tables.append(np.fromfile(path,dtype='<f4').reshape((-1,6)))
        corners=np.concatenate(tables)
        unique,lookup=np.unique(corners,axis=0,return_inverse=True)
        faces=lookup.reshape((-1,3))
        positions=unique[:,:3]
        tri=positions[faces]
        valid=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)>0
        bvh=BVHTree.FromPolygons(positions.tolist(),faces[valid].tolist(),all_triangles=True)

        def ray(position,normal):
            start=position+normal*bias
            occlusion,total=0.,0.
            for direction in rays:
                cosine=normal.dot(direction)
                if cosine<=0:continue
                total+=cosine
                distance=bvh.ray_cast(start,direction,reach)[3]
                if distance is not None:occlusion+=cosine*(1-distance/reach)**2
            amount=occlusion/total if total else 0.
            return round(255*(1-.82*amount)**1.38)

        values=np.array([ray(Vector(a[:3]),Vector(a[3:])) for a in unique],dtype='u1')[lookup.ravel()]
        stats=dict(name=layer['name'],unique=len(unique),triangles=int(valid.sum()),parts={},
                   percentiles=np.percentile(values,[0,10,50,90,100]).tolist())
        offset=0
        for arr,part in zip(tables,layer['parts']):
            filename=part['file']+'.ao'
            values[offset:offset+len(arr)].tofile(folder/filename)
            offset+=len(arr)
            stats['parts'][filename]=sha(folder/filename)
        if offset!=len(values):raise ValueError('AO count')
        report['groups'].append(stats)
        print(key,layer['name'],len(unique),stats['percentiles'],flush=True)
    (folder/'ambient.json').write_text(json.dumps(report,ensure_ascii=False,indent=1)+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    opts=parser.parse_args()
    for study in ('bay','boat'):bake(opts.input,opts.output,study)
