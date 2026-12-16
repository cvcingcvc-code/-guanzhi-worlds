"""Keep every face of the original assembly, then articulate eight rigid layers in a clean scene."""
from pathlib import Path
import argparse, json, sys, tempfile, time
from studio import bpy, sha, reopen, capture
from restore import verify, catalog
from parts import LAYERS, ornament_groups, studio
from skiff_study import check,compose,bounds
from meshkit import V,attach,aim
import bmesh


def cut(data,labels,key):
    # Delete full connected islands only, including their unused vertices. No face is sliced.
    mesh=data.copy()
    bm=bmesh.new()
    try:
        bm.from_mesh(mesh)
        remove=[v for v in bm.verts if labels[v.index]!=key]
        bmesh.ops.delete(bm,geom=remove,context='VERTS')
        bm.to_mesh(mesh)
    finally:bm.free()
    mesh.update()
    return mesh


def build(old,variant):
    sc=bpy.data.scenes.new('雪落京华 · 承霁明间')
    pivots={}
    parts=[]
    moves={}
    totals={}
    for i,(label,offset,_) in enumerate(LAYERS,1):
        name='%02d · %s'%(i,label)
        g=bpy.data.collections.new(name)
        sc.collection.children.link(g)
        pivot=attach(name,None,g)
        pivot.empty_display_size=.25
        pivot['translation_m']=offset
        pivots[label]=(pivot,g)
        moves[label]=list(offset)
        # Let the upper courses lift before the lower courses. A larger displacement
        # begins earlier, so gaps between superimposed courses can only open.
        begin,end=(7,42)
        if variant>=3:
            delay=[0,4,4,9,6,4,2,0][i-1]
            begin+=delay
        for frame,f in [(1,0),(begin,0),(end,1),(48,1)]:
            pivot.location=V(offset)*f
            pivot.keyframe_insert('location',frame=frame)
    for label,_,names in LAYERS:
        for key in names:
            original,=[ob for ob in old.objects if ob.type=='MESH' and ob.name.split(' · ')[-1]==key]
            if (any(m.type!='BEVEL' for m in original.modifiers) or original.data.shape_keys or
                    original.parent or original.constraints or original.animation_data):
                raise ValueError(('Check geometry and transform dependencies first',key))
            group=ornament_groups(original,label) if key in ('额枋与雀替','旋云与团花') else None
            v=f=0
            for target in (sorted(set(group)) if group else [label]):
                data=cut(original.data,group,target) if group else original.data
                pivot,g=pivots[target]
                ob=original.copy()
                ob.name='明间 · '+key+(' · '+target if group else '')
                ob.data=data
                g.objects.link(ob)
                ob.hide_render=ob.hide_viewport=False
                ob.parent=pivot
                ob.matrix_basis=original.matrix_world.copy()
                ob['source_object']=original.name
                ob['section']=target
                parts.append(dict(name=ob.name,source=original.name,group=target,vertices=len(data.vertices),
                                  faces=len(data.polygons),bevel_m=[m.width for m in ob.modifiers],
                                  rest=[list(r) for r in ob.matrix_basis],
                                  materials=[m.name for m in data.materials]))
                v+=len(data.vertices)
                f+=len(data.polygons)
            if (v,f)!=(len(original.data.vertices),len(original.data.polygons)):
                raise ValueError(('Loss when separating',key))
            totals[key]=[v,f]
    return sc,dict(parts=parts,moves=moves,counts=totals)


def follow(sc):
    # The sill descends just as the ridge rises. Track the centre of this vertical
    # range with the same easing as the stone bases and round tiles.
    cam=sc.camera
    origin=cam.location.copy()
    full=cam.data.ortho_scale
    sc.frame_set(1)
    bpy.context.view_layer.update()
    xy=bounds(sc)
    below=(xy[:,1].min()+xy[:,1].max())*.5
    rest=origin+cam.matrix_world.to_quaternion()@V((0,float(below),0))
    for frame,t in [(1,0.),(7,0.),(42,1.),(48,1.)]:
        cam.location=rest.lerp(origin,t)
        cam.data.ortho_scale=full*(.648+.352*t)
        cam.keyframe_insert('location',frame=frame)
        cam.data.keyframe_insert('ortho_scale',frame=frame)
    sc.frame_set(48)
    bpy.context.view_layer.update()


def trace(sc):
    rows=[]
    for frame in range(1,49):
        sc.frame_set(frame)
        bpy.context.view_layer.update()
        cam=sc.camera
        xy=bounds(sc)/cam.data.ortho_scale
        xy[:,0]*=sc.render.resolution_y/sc.render.resolution_x
        margin=float(.5-abs(xy).max())
        if margin<.03:raise ValueError(('Tight framing',frame,margin))
        rows.append(dict(frame=frame,eye=list(cam.location),scale=cam.data.ortho_scale,margin=margin))
    return rows


def main(folder,base,height,samples,frames,variant):
    entry,=catalog()['S10']
    verify(base,entry)
    start=time.perf_counter()
    folder=folder.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    sc,record=build(reopen(base.resolve()),variant)
    bpy.context.window.scene=sc
    sc.render.engine='CYCLES'
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.render.resolution_percentage=100
    sc.render.resolution_x=2*round(.345*height)
    sc.render.resolution_y=height
    sc.render.fps=24
    sc.render.filepath='//Mingjian.png'
    sc.frame_start,sc.frame_end=1,48
    sc.cycles.samples=samples
    sc.cycles.max_bounces=4
    sc.cycles.seed=328
    sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.use_adaptive_sampling=False
    sc.frame_set(48)
    studio(sc,{p['name']:dict(object=p['name']) for p in record['parts']})
    if variant>=2:
        rim=sc.objects['脊背光']
        rim.location=(11.7,-17.5,31)
        aim(rim,(0,-18.6,19.5))
        rim.data.energy=1965
        rim.data.size=7.6
    record['variant']=variant
    path=folder/'Mingjian.blend'
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        library=Path(tmp)/'isolate.blend'
        bpy.data.libraries.write(str(library),{sc},fake_user=False,compress=True)
        sc=reopen(library)
        compose(sc)
        if variant>=4:follow(sc)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    sc=reopen(path)
    if len(bpy.data.scenes)!=1 or len(sc.objects)!=len(record['parts'])+8+4:
        raise ValueError('Unexpected scene dependencies')
    if variant>=4:record['camera_track']=trace(sc)
    record.update(views=check(sc,record),camera=sc.camera.name,scene=sc.name,ortho_scale=sc.camera.data.ortho_scale,
                  args=sys.argv[1:],input_sha256=sha(base),sha256=sha(path),bytes=path.stat().st_size,
                  blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),fps=sc.render.fps,
                  reopened=True,external_files=0,build_seconds=round(time.perf_counter()-start,3))
    (folder/'run.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
    sc.render.use_persistent_data=True
    with (folder/'frames.jsonl').open('x') as fp:
        for f in frames:
            sc.frame_set(f)
            capture(sc,folder,'bay-%02d'%f,fp)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('--base',type=Path,default=Path('checkpoints/S10.blend'))
    p.add_argument('--height',type=int,default=1440)
    p.add_argument('--samples',type=int,default=32)
    p.add_argument('--variant',type=int,choices=[1,2,3,4],default=4)
    p.add_argument('--frames',nargs='+',type=int,choices=range(1,49),default=[1,48])
    main(**vars(p.parse_args()))
