"""Freeze one evaluated J56 skiff, separating its original assemblies on a 48-frame timeline."""
import argparse,json,time,sys,tempfile
import numpy as np
from pathlib import Path
from studio import bpy,sha,reopen,capture
from restore import verify,catalog
from meshkit import aim,lamp,V,attach

# Displacements in metres in the skiff's original frame. +Y is its bow.
LEVELS=[
    ('01 船壳与铆钉',(0.,0.,-1.03),['篷船 · 七列搭接船板','篷船 · 铆钉与包头']),
    ('02 舱骨与舷边',(0.,0.,.16),['篷船 · 舷边、首尾板与舱骨']),
    ('03 脚板与横凳',(0.,0.,1.41),['篷船 · 脚板与横凳','渡口 · 一筐秋橘']),
    ('04 缆桩与提灯',(0.,.607,1.336),['船头 · 灯架','船灯 · 竹丝、提梁与红穗','船灯 · 蜜色灯纸',
                                   '船首 · 系缆横桩与铜环','船首 · 麻绳']),
    ('05 弯弓与系帘',(0.,0.,2.16),[k+' · '+s for k in ['艄篷','中篷','艏篷']
                                  for s in ['弯弓与压边','缀绳']]+['船舱 · 吊帘绳','船舱 · 布帘与挡风']),
    ('06 黑油篾席与里衬',(0.,0.,3.99),[k+' · 黑油篾席与里衬' for k in ['艄篷','中篷','艏篷']]),
    ('07 长橹与舵枕',(-.182,-.68,1.35),['摇橹 · 把手','摇橹 · 舵枕','摇橹 · 长柄与橹叶'])
]


def separate(old,variant):
    old.frame_set(84)
    graph=bpy.context.evaluated_depsgraph_get()
    root=old.objects['乌篷 · 船体轴']
    inverse=root.evaluated_get(graph).matrix_world.inverted()
    sc=bpy.data.scenes.new('烟雨江南 · 乌篷船分解')
    records=[]
    selection={key for _,_,keys in LEVELS for key in keys}
    source={ob.name for ob in old.objects if ob.type=='MESH' and ob.users_collection
            and ob.users_collection[0].name.startswith('04 · ') and not ob.name.startswith('舟子') and not ob.hide_render}
    if source!=selection:raise ValueError(('Missing or extra boat geometry',source^selection))
    moves={}
    # Despite its name, this mesh is the ferryman's fingers, not the wood of the oar.
    excluded=[]
    if variant>=3:
        hands=old.objects['摇橹 · 把手']
        if not all(mat.name=='舟子 · 肤色' for mat in hands.data.materials):raise ValueError('Changed hand materials')
        excluded.append(hands.name)
    if variant>=2:
        offsets=[(0.,0.,-1.325),(0.,0.,.086),(0.,0.,1.687),(0.,0.,1.687),
                 (0.,0.,2.632),(0.,0.,4.695),(-.182,-.257,1.843)]
    else:offsets=[row[1] for row in LEVELS]
    if variant>=3:offsets[6]=(-.17,-.619,1.95)
    for (label,_,names),offset in zip(LEVELS,offsets):
        group=bpy.data.collections.new(label)
        sc.collection.children.link(group)
        pivot=attach(label,None,group)
        pivot.empty_display_size=.15
        moves[label]=list(offset)
        for name in names:
            if name in excluded:continue
            original=old.objects[name].evaluated_get(graph)
            data=bpy.data.meshes.new_from_object(original,depsgraph=graph)
            obj=attach('分件 · '+name,data,group)
            obj.parent=pivot
            obj.matrix_basis=inverse@original.matrix_world
            obj['source_object']=name
            obj['section']=label
            obj['source_frame']=84
            records.append(dict(name=obj.name,source=name,group=label,vertices=len(data.vertices),
                                materials=[material.name for material in data.materials],
                                rest=[list(r) for r in obj.matrix_basis]))
        for frame,factor in [(1,0.),(7,0.),(42,1.),(48,1.)]:
            pivot.location=V(offset)*factor
            pivot.keyframe_insert('location',frame=frame)
    return sc,dict(source_frame=84,parts=records,moves=moves,variant=variant,omitted=excluded)


def bounds(sc):
    points=[]
    camera=sc.camera.matrix_world.inverted()
    for ob in sc.objects:
        if ob.type!='MESH':continue
        xyz=np.empty((len(ob.data.vertices),3),dtype='f')
        ob.data.vertices.foreach_get('co',xyz.ravel())
        m=np.array(camera@ob.matrix_world)
        xy=xyz@m[:2,:3].T+m[:2,3]
        points.extend([xy.min(axis=0),xy.max(axis=0)])
    return np.array(points)


def compose(sc):
    points=[]
    cam=sc.camera
    for frame in (1,48):
        sc.frame_set(frame)
        bpy.context.view_layer.update()
        points.append(bounds(sc))
    xy=np.concatenate(points)
    low=xy.min(axis=0)
    high=xy.max(axis=0)
    cx,cy=(low+high)*.5
    cam.location+=cam.matrix_world.to_quaternion()@V((cx,cy,0))
    size=high-low
    cam.data.ortho_scale=1.076*max(size[1],size[0]*sc.render.resolution_y/sc.render.resolution_x)
    bpy.context.view_layer.update()


def studio(sc,variant,width,samples):
    sc.frame_start=1
    sc.frame_end=48
    sc.render.fps=24
    sc.render.use_compositing=False
    sc.render.film_transparent=True
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGBA'
    sc.render.engine='CYCLES'
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.render.resolution_percentage=100
    sc.render.resolution_x=width
    sc.render.resolution_y=round(width*1.08)
    sc.cycles.samples=samples
    sc.cycles.max_bounces=4
    sc.cycles.seed=706
    sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.use_adaptive_sampling=False
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=-.19
    sc.world=bpy.data.worlds.new('水天')
    sc.world.use_nodes=True
    sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.354,.427,.515,1.)
    g=bpy.data.collections.new('08 试拍')
    sc.collection.children.link(g)
    cam=attach('Skiff',bpy.data.cameras.new('Skiff'),g)
    sc.camera=cam
    cam.data.type='ORTHO'
    centre=(0,0,1.8)
    cam.location=(14,7,7.47)
    aim(cam,centre)
    lamp(g,'纸窗',(4,4,8.7),(1.,.825,.648),1393,4,centre)
    lamp(g,'北岸',(3.,-4.,3.28),(.634,.774,1.),463,3.,centre)
    lamp(g,'河面反射',(-2.7,2.,5.),(1.,.781,.603),917,3.,centre)
    sc.frame_set(48)
    bpy.context.view_layer.update()
    sc.render.filepath='//Skiff.png'


def check(sc,report):
    from mathutils import Matrix
    views=[]
    for frame in [1,24,48]:
        sc.frame_set(frame)
        bpy.context.view_layer.update()
        xy=bounds(sc)/sc.camera.data.ortho_scale
        xy[:,0]*=sc.render.resolution_y/sc.render.resolution_x
        margin=float(.5-np.max(np.abs(xy)))
        if margin<.0001:raise ValueError(('Clipped',frame,margin))
        drift=0.
        for row in report['parts']:
            ob=sc.objects[row['name']]
            if len(ob.data.vertices)!=row['vertices']:raise ValueError('Changed mesh')
            transform=Matrix(row['rest'])
            if frame==48:transform.translation+=V(report['moves'][row['group']])
            if frame!=24:
                drift=max(drift,max((ob.matrix_world@V(p)-transform@V(p)).length for p in ob.bound_box))
        if drift>.0001:raise ValueError(('Changed mounting',frame,drift))
        views.append(dict(frame=frame,margin=margin,max_drift_m=drift if frame!=24 else None))
    return views


def main(a):
    entry,=catalog()['J56']
    verify(a.base,entry)
    start=time.perf_counter()
    folder=a.folder.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    old=reopen(a.base.resolve())
    sc,record=separate(old,a.variant)
    bpy.context.window.scene=sc
    studio(sc,a.variant,a.width,a.samples)
    path=folder/'Skiff.blend'
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        library=Path(tmp)/'focus.blend'
        bpy.data.libraries.write(str(library),{sc},fake_user=False,compress=True)
        sc=reopen(library)
        compose(sc)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    sc=reopen(path)
    assert len(bpy.data.scenes)==1
    record.update(views=check(sc,record),camera=sc.camera.name,scene=sc.name,ortho_scale=sc.camera.data.ortho_scale,
                  args=sys.argv[1:],input_sha256=sha(a.base),sha256=sha(path),bytes=path.stat().st_size,
                  blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
                  reopened=True,external_files=0,build_seconds=round(time.perf_counter()-start,3))
    (folder/'run.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
    with (folder/'frames.jsonl').open('x') as fp:
        for f in a.frames:
            sc.frame_set(f)
            capture(sc,folder,'skiff-%02d'%f,fp)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--base',type=Path,default=Path('checkpoints/J56.blend'))
    parser.add_argument('--variant',type=int,choices=[1,2,3],default=3)
    parser.add_argument('--width',type=int,default=520)
    parser.add_argument('--samples',type=int,default=6)
    parser.add_argument('--frames',nargs='+',type=int,choices=range(1,49),default=[48])
    main(parser.parse_args())
