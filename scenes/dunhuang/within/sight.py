"""Sight lines to both eyes, nose and lips against two moving foreground objects."""
import argparse
from pathlib import Path
import json
from scripts.dunhuang import reopen,sha
from scenes.dunhuang.revel.face import front
from scenes.dunhuang.within.check import intervals
from scenes.dunhuang.access import check_cloud, study
from coordination.protocol import require
import bpy
from mathutils.bvhtree import BVHTree


def main():
    check_cloud()
    ap=argparse.ArgumentParser()
    ap.add_argument('take')
    args=ap.parse_args()
    result=study('within',args.take)/'sight.json'
    require(not result.exists(),'preserve previous measurements')
    result.parent.mkdir(parents=True,exist_ok=True)
    p=Path('showcase/dunhuang/projects/procession.blend')
    sc=reopen(p)
    out=dict(project=sha(p),shot='procession',unit='mm',fps=sc.render.fps)
    for obname,name,start,end in [('团扇 · 听风','远听 · 2',1,110),('横笛 · 合奏','横笛 · 倾听',120,168)]:
        mesh=sc.objects[obname]
        face=sc.objects[name]
        graph=bpy.context.evaluated_depsgraph_get()
        bvh=BVHTree.FromObject(mesh,graph)
        samples=[(-31,1),(31,1),(0,-22),(0,-56)]
        lost=[[] for _ in samples]
        for f in range(start,end+1):
            sc.frame_set(f)
            xform=mesh.matrix_world.inverted()
            eye=xform@sc.camera.matrix_world.translation
            for i,(x,z) in enumerate(samples):
                d=xform@face.matrix_world@front(x,z,3.38)-eye
                hit,n,idx,dist=bvh.ray_cast(eye,d.normalized(),d.length-.0001)
                if hit is not None:
                    lost[i].append(f)
        out[name]=dict(occluder=obname,range=[start,end],samples=samples,blocked=[intervals(seq) for seq in lost])
    print(out)
    result.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')


if __name__=='__main__':
    main()
