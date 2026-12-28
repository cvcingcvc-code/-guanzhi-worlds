"""Read a saved river project. Measure the walk, the drinking place and its moving figures."""
from argparse import ArgumentParser
import json
from math import degrees
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils.bvhtree import BVHTree
import numpy as np

from scenes.dunhuang import access
from scripts import dunhuang as job
from .stroke import V
from .water import midline,edge


def check(sc):
    """Measure the evaluated scene, not the original animation controls."""
    assert sc['dh_shot']=='river' and sc['dh_mural']
    assert (sc.frame_start,sc.frame_end,sc.render.fps)==(1,216,24)
    assert (sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure)==(
        'Standard','None',0.)
    sc.render.threads_mode,sc.render.threads='FIXED',1
    cam=sc.camera
    sc.frame_set(1)
    graph=bpy.context.evaluated_depsgraph_get()
    bank=sc.objects['沙汀 · 积石 7']
    hoof=sc.objects['白鹿 · 四蹄立定']
    doe=sc.objects['白鹿 · 饮水闻声']
    axis=sc.objects['水殿 · 山口']
    ground=BVHTree.FromObject(bank,graph)
    trunk=BVHTree.FromObject(hoof,graph)
    contacts=np.array(hoof['dh_contact']).reshape(4,3)
    feet=[]
    for p in contacts:
        hit,pt,_,_=bank.ray_cast(V(p)+V((0.,0.,.15)),V((0.,0.,-1.)))
        assert hit
        feet.append(dict(landing=p.tolist(),height_error_m=abs(pt.z-p[-1]),
                         near_hoof_surface_m=float(trunk.find_nearest(pt)[3])))
    fixed=[]
    moving=[]
    for ob in sc.objects:
        if ob.type!='MESH':
            continue
        assert all(m.get('dh_color') is not None for m in ob.data.materials),ob.name
        if ob.get('dh_motion'):
            moving.append(ob)
        else:
            fixed.append((ob,BVHTree.FromObject(ob,graph)))
    range_x=np.linspace(-22.,30.,2601)
    widths=np.array([edge(1.,v)-edge(-1.,v) for v in range_x])
    out=dict(midline_endpoints=[midline(y) for y in (0.,24.)],
             largest_midline_offset_m=max(abs(midline(y)) for y in range_x),
             min_nominal_width_m=widths.min(),max_nominal_width_m=widths.max(),
             moving=[ob.name for ob in moving],feet=feet,frames=0,
             triangles=sum(len(o.data.loop_triangles) for o in sc.objects if o.type=='MESH'))
    camera=[]
    angles=[]
    clear=(100.,'none',0)
    contacts=[]
    lips=[]
    shape_counts=set()
    attachment=[]
    for f in range(1,sc.frame_end+1):
        sc.frame_set(f)
        graph=bpy.context.evaluated_depsgraph_get()
        camera.append(list(cam.location))
        angles.append(list(cam.rotation_euler))
        ob=doe.evaluated_get(graph)
        shape_counts.add(len(ob.data.vertices))
        points=np.empty((len(ob.data.vertices),3),dtype='f')
        ob.data.vertices.foreach_get('co',points.ravel())
        lips.append(float(points[:,2].min()))
        head=BVHTree.FromObject(doe,graph)
        contacts.append(len(head.overlap(ground)))
        attachment.append(len(head.overlap(trunk)))
        if f%4==1 or f==sc.frame_end:
            for obj,tree in fixed:
                local=obj.matrix_world.inverted()@cam.location
                d=(obj.matrix_world@tree.find_nearest(local)[0]-cam.location).length
                clear=min(clear,(d,obj.name,f))
            for obj in moving:
                if obj.name.startswith(('柳丝','白鹿')):
                    tree=BVHTree.FromObject(obj,graph)
                    clear=min(clear,(tree.find_nearest(cam.location)[3],obj.name,f))
        out['frames']+=1
    out.update(
        camera_start=camera[0],camera_end=camera[-1],
        camera_z_range_m=[np.min(camera,axis=0)[2],np.max(camera,axis=0)[2]],
        max_camera_step_m=np.linalg.norm(np.diff(camera,axis=0),axis=1).max(),
        max_euler_step_degrees=degrees(abs(np.diff(angles,axis=0)).max()),
        camera_sample_min_m=clear[0],nearest_part=clear[1],nearest_frame=clear[2],
        head_mesh_sizes=sorted(shape_counts),head_bank_contact_frames=int(np.count_nonzero(contacts)),
        min_neck_body_contact_pairs=int(min(attachment)),lowest_mouth_height_m=min(lips),
        lowest_head_point_108_m=lips[107],lowest_head_point_56_m=lips[55],
        last_hall_target=list(world_to_camera_view(sc,cam,axis.location+V((0,0,1.1))))[:2])
    return out


def validate(info):
    assert info['max_euler_step_degrees']<1.5 and info['camera_sample_min_m']>.38
    assert info['largest_midline_offset_m']<6. and info['max_nominal_width_m']<=12.
    assert info['min_nominal_width_m']>=7.
    assert len(info['head_mesh_sizes'])==1 and not info['head_bank_contact_frames']
    assert info['min_neck_body_contact_pairs']>0
    assert -.002<info['lowest_mouth_height_m']<.005
    assert info['lowest_head_point_108_m']-info['lowest_head_point_56_m']>.83
    assert .44<info['last_hall_target'][0]<.56
    for foot in info['feet']:
        assert foot['height_error_m']<.002 and foot['near_hoof_surface_m']<.03


def main():
    p=ArgumentParser(description=__doc__)
    p.add_argument('project',type=Path)
    p.add_argument('--measure',action='store_true')
    args=p.parse_args()
    access.check_cloud()
    sc=job.reopen(access.project(args.project))
    report=check(sc)
    print(json.dumps(report,indent=2,ensure_ascii=False),flush=True)
    if not args.measure:
        validate(report)
        print('Channel, camera and doe passed.')


if __name__=='__main__':
    main()
