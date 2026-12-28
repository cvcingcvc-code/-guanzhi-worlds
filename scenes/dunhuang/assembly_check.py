"""Check the intact eight-layer study in object space, prior to decorative bevels."""
import argparse
import itertools
import json
from collections import Counter
from pathlib import Path

import bpy  # Register the embedded mathutils module in standalone Python.
from mathutils.bvhtree import BVHTree
import numpy as np
from .joinery import LAYERS
from coordination.relay import guard, ROOT
from coordination.protocol import require
from scripts.dunhuang import reopen, sha


def fired_tiles(mesh):
    """The study has eleven rows of separate 11- and 5-point tile profiles."""
    parent=list(range(len(mesh.vertices)))
    def leader(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    for edge in mesh.edges:
        x,y=edge.vertices
        parent[leader(x)]=leader(y)
    lots=Counter(leader(i) for i in range(len(parent)))
    faces=Counter()
    edges=Counter()
    for face in mesh.polygons:
        faces[leader(face.vertices[0])]+=1
        edges.update(face.edge_keys)
    tile={k for k,n in lots.items() if (n,faces[k]) in ((44,42),(20,18))}
    defects=sum(1 for e,count in edges.items() if leader(e[0]) in tile and count!=2)
    return dict(barrel=sum(lots[i]==44 for i in tile),pan=sum(lots[i]==20 for i in tile),
                nonmanifold_edges=defects)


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
        if i==6:
            tiles=fired_tiles(me)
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
    return dict(blend=sha(path),parts=parts,screen_clearance_fraction=margin,tiles=tiles,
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
    require(report['tiles']==dict(barrel=286,pan=275,nonmanifold_edges=0),
            'expected 561 closed fired pieces')


if __name__=='__main__':
    main()
