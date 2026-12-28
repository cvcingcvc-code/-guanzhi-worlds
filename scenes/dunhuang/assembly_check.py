"""Check the intact eight-layer study in object space, prior to decorative bevels."""
import argparse
import itertools
import json
from pathlib import Path

import bpy  # Register the embedded mathutils module in standalone Python.
from mathutils.bvhtree import BVHTree
import numpy as np
from .joinery import LAYERS
from coordination.relay import guard, ROOT
from coordination.protocol import require
from scripts.dunhuang import reopen, sha


def inspect(path):
    require(bpy.app.version==(4,5,17),'use bpy 4.5.17')
    sc=reopen(path)
    require(sc["dh_shot"]=="joinery" and sc.frame_end==1, "expected a one-frame bay")
    layers=[ob for ob in sc.objects if 'dh_layer' in ob]
    require(sorted(ob['dh_layer'] for ob in layers)==list(range(8)), 'missing layer')
    cam=sc.camera
    graph=bpy.context.evaluated_depsgraph_get()
    transform=cam.calc_matrix_camera(graph,x=1920,y=1080) @ cam.matrix_world.inverted()
    margin=.5
    trees={}
    parts=[]
    for obj in sorted(layers,key=lambda ob:ob['dh_layer']):
        i=obj['dh_layer']
        me=obj.data
        require(obj['dh_part']==LAYERS[i] and not obj.hide_render and len(me.vertices)>0,
                'unexpected layer data')
        coords=np.empty(len(me.vertices)*3,dtype='f')
        me.vertices.foreach_get("co",coords)
        xyz=coords.reshape(-1,3)
        model=np.array(obj.matrix_world)
        world=xyz@model[:3,:3].T+model[:3,3]
        proj=np.array(transform)
        clip=world@proj[:,:3].T+proj[:,3]
        require((clip[:,3]>0.).all(),'behind camera')
        margin=min(margin,.5-.5*float(np.max(np.abs(clip[:,:2]/clip[:,3:4]))))
        trees[i]=BVHTree.FromPolygons(world.tolist(),[tuple(f.vertices) for f in me.polygons],
                                     epsilon=.003)
        parts.append(dict(index=i,name=LAYERS[i],vertices=len(xyz),faces=len(me.polygons)))
    contacts={}
    for a,b in itertools.combinations(trees,2):
        n=len(trees[a].overlap(trees[b]))
        if n:
            contacts[f"{a}-{b}"]=n
    needed=('0-1','0-2','1-3','2-3','3-4','4-5','5-6','6-7')
    return dict(blend=sha(path),parts=parts,screen_clearance_fraction=margin,
                tolerance_m=.003,triangle_contacts=contacts,
                missing_contacts=[pair for pair in needed if pair not in contacts])


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',type=Path)
    args=p.parse_args()
    guard()
    project=args.project.resolve()
    require(project.is_relative_to(ROOT/'build/dunhuang')
            or project.is_relative_to(ROOT/'showcase/dunhuang/projects'),'foreign project')
    report=inspect(project)
    print(json.dumps(report,ensure_ascii=False,indent=2))
    require(not report['missing_contacts'] and report['screen_clearance_fraction']>.05,
            'check layer support or framing')


if __name__=='__main__':
    main()
