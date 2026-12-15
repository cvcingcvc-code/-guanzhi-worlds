"""Reopen a stored bay and separate its original meshes in a studio. No source edits."""
from pathlib import Path
import argparse,json,sys,time
from studio import bpy,reopen,sha,capture
from meshkit import attach,group,V,lamp,aim

LAYERS=[
    ('石础',(0,0,-1.10),['莲瓣覆盆础']),
    ('檐柱',(0,-.66,0),['收分髹柱','柱箍']),
    ('隔扇',(0,2.28,0),['六扇边梃','八角锦棂','绢心','兽面衔环与门簪']),
    ('枋与彩画',(0,0,1.91),['额枋与雀替','旋云与团花']),
    ('斗栱与拽枋',(0,.17,3.28),['柱头平身科','拽枋']),
    ('飞椽与瓦口木',(0,0,4.74),['飞椽','瓦口木']),
    ('板瓦',(0,0,6.47),['板瓦']),
    ('筒瓦及滴水',(0,1.22,11.16),['筒瓦','莲瓣当与滴水']),
]


def ornament_groups(obj,part):
    offsets=[]
    for v in obj.data.vertices:
        p=obj.matrix_world@v.co
        child=part if p.z<16.35 else '飞椽与瓦口木' if p.y<-21.0 else '斗栱与拽枋'
        offsets.append(child)
    if any(len({offsets[i] for i in f.vertices})!=1 for f in obj.data.polygons):
        raise ValueError('Separation would distort a face')
    return offsets


def isolate(sc,amount):
    index={key:layer for layer in LAYERS for key in layer[2]}
    visible={}
    move={label:V(offset)*amount for label,offset,_ in LAYERS}
    for obj in sc.objects:
        short=obj.name.split(' · ')[-1]
        include=short in index and obj.type=='MESH'
        obj.hide_render=obj.hide_viewport=not include
        if not include:continue
        assert short not in visible
        part,offset,_=index[short]
        shift=V(offset)*amount
        points=[obj.matrix_world@V(pt) for pt in obj.bound_box]
        visible[short]=dict(section=part,object=obj.name,displacement_m=list(shift),
            min_m=list(map(min,zip(*points))),max_m=list(map(max,zip(*points))))
        if short in ('额枋与雀替','旋云与团花'):
            # End bosses, rafter flowers and the upper rails are part of one
            # material batch in the source. Keep them on their bearings.
            offsets=ornament_groups(obj,part)
            inv=obj.matrix_world.inverted().to_3x3()
            for v,label in zip(obj.data.vertices,offsets):
                v.co+=inv@(move[label]-shift)
            visible[short]['vertex_groups']={k:offsets.count(k) for k in sorted(set(offsets))}
            obj.data.update()
        obj.location+=shift
    assert set(index)==set(visible)
    bpy.context.view_layer.update()
    return visible


def studio(sc,items):
    from bpy_extras.object_utils import world_to_camera_view
    sc.render.use_compositing=False
    sc.render.film_transparent=True
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGBA'
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=-.82
    sc.world=bpy.data.worlds.new('天光')
    sc.world.use_nodes=True
    sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.402,.475,.585,1.)
    g=group('局部拆解')
    cam=attach('明间',bpy.data.cameras.new('明间'),g)
    sc.camera=cam
    cam.data.type='ORTHO'
    cam.location=(-24,-54,26.1)
    aim(cam,(0,-18.31,17.1))
    lamp(g,'左柔光',(-8,-26,30),(1.,.794,.583),6659,9.46,(0,-18,18))
    lamp(g,'腰光',(7,-29,14),(1.,.881,.745),3615,6.,(0,-18,14.5))
    lamp(g,'脊背光',(3,-12,26),(.811,.912,1.),3561,6.,(0,-18,19))
    bpy.context.view_layer.update()
    inv=cam.matrix_world.inverted()
    corners=[]
    for key,data in items.items():
        obj=sc.objects[data['object']]
        corners.extend(inv@obj.matrix_world@V(p) for p in obj.bound_box)
    x,y,z=zip(*corners)
    cam.location+=cam.matrix_world.to_quaternion()@V(((max(x)+min(x))/2,(max(y)+min(y))/2,0))
    cam.data.ortho_scale=1.065*max(max(y)-min(y),(max(x)-min(x))*sc.render.resolution_y/sc.render.resolution_x)
    bpy.context.view_layer.update()
    for key,data in items.items():
        obj=sc.objects[data['object']]
        q=world_to_camera_view(sc,cam,obj.matrix_world.translation)
        data['projected_xy']=[q.x,1-q.y]


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('--base',type=Path,default=Path('checkpoints/S10.blend'))
    p.add_argument('--height',type=int,default=1440)
    p.add_argument('--samples',type=int,default=32)
    p.add_argument('--split',type=float,default=1.)
    args=p.parse_args()
    start=time.perf_counter()
    folder=args.folder.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    sc=reopen(args.base.resolve())
    items=isolate(sc,args.split)
    sc.render.resolution_percentage=100
    sc.render.resolution_x=round(args.height*.69)
    sc.render.resolution_y=args.height
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.cycles.samples=args.samples
    sc.cycles.max_bounces=4
    studio(sc,items)
    meta=dict(args=sys.argv[1:],scene=sc.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
        input_sha256=sha(args.base),parts=items,ortho_scale=sc.camera.data.ortho_scale,
        build_seconds=round(time.perf_counter()-start,3))
    (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (folder/'frames.jsonl').open('x') as fp:
        capture(sc,folder,'bay',fp)

if __name__=='__main__': main()
