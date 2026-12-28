"""Measure the swept clapper and vane in the saved eaves shot, including frame edges."""
import argparse
import json
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from coordination.relay import ROOT, guard, atomic
from coordination.protocol import require
from scripts.dunhuang import reopen, sha


def inspect(path):
    sc=reopen(path)
    require(sc["dh_shot"]=="eaves" and sc.frame_end==120,"expected the wind chime close-up")
    bell=next(ob for ob in sc.objects if ob.name.startswith("铎 · 1.-1") and 'dh_strikes_s' in ob)
    tongue=next(ob for ob in sc.objects if ob.parent==bell)
    scale=bell["dh_bell_scale"]
    shell=BVHTree.FromPolygons([v.co[:] for v in bell.data.vertices],
                               [f.vertices[:] for f in bell.data.polygons])
    points=np.empty(len(tongue.data.vertices)*3,'f')
    tongue.data.vertices.foreach_get('co',points)
    blade=points.reshape(-1,3)
    blade=blade[blade[:,2]<-.382*scale]
    graph=bpy.context.evaluated_depsgraph_get()
    stats=[]
    for i in range(1,121):
        sc.frame_set(i)
        cam=sc.camera
        mat=cam.calc_matrix_camera(graph,x=1920,y=1080) @ cam.matrix_world.inverted()
        m=np.array(mat @ tongue.matrix_world)
        coords=blade @ m[:,:3].T+m[:,3]
        require((coords[:,3]>0.).all(),'behind camera')
        ndc=coords[:,:2]/coords[:,3,None]
        centre=tongue.matrix_local @ Vector((0.,0.,-.308*scale))
        gap=shell.find_nearest(centre)[3]-.044*scale
        stats.append((i,gap*1000.,.5*(1+float(ndc[:,1].min())),
                      .5*(1-float(np.abs(ndc[:,0]).max())),float(-tongue.rotation_euler.y)))
    def extreme(j,fn=min):
        row=fn(stats,key=lambda s:s[j])
        return dict(frame=row[0],value=round(row[j],6))
    return dict(blend_sha256=sha(path),samples=len(stats),
                min_lip_clearance_mm=extreme(1),inside_frames=[s[0] for s in stats if s[1]<-.15],
                bottom_margin=extreme(2),side_margin=extreme(3),
                relative_angle_min_rad=extreme(4),relative_angle_max_rad=extreme(4,max),
                contact_impulses_s_rad_s=json.loads(bell['dh_strikes_s']))


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',type=Path)
    p.add_argument('--record',type=Path)
    args=p.parse_args()
    guard()
    project=args.project.resolve()
    require(project.is_relative_to(ROOT/'build/dunhuang')
            or project.is_relative_to(ROOT/'showcase/dunhuang/projects'),'foreign project')
    require(bpy.app.version==(4,5,17),'use bpy 4.5.17')
    report=inspect(project)
    if args.record:
        require(args.record.resolve().is_relative_to(ROOT/'build/dunhuang')
                and args.record.name=='bell.json','unexpected report location')
        atomic(ROOT/args.record,report)
    print(json.dumps(report,ensure_ascii=False,indent=2))
    require(not report['inside_frames'] and report['bottom_margin']['value']>.05
            and report['side_margin']['value']>.05,'check shell clearance or framing')


if __name__=='__main__':
    main()
