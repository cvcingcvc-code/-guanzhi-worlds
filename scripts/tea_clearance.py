"""Check the real western window against earlier camera rails and a recovered tea move."""
import json,sys,argparse
from pathlib import Path
from studio import bpy,ROOT,sha,reopen
from restore import catalog,verify
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(ROOT/'scenes'))
from jiangnan.teaglide import viewpoint

NAMES=['西4 · 格扇与横披','西4 · 槛窗与上巷踏步']


def window(sc):
    dg=bpy.context.evaluated_depsgraph_get()
    out={}
    for name in NAMES:
        ob=sc.objects[name]
        if ob.animation_data or ob.parent or ob.hide_render:raise ValueError('Expected a visible, fixed window')
        obj=ob.evaluated_get(dg)
        p=[obj.matrix_world@v.co for v in obj.data.vertices]
        out[name]=BVHTree.FromPolygons(p,[list(k.vertices) for k in obj.data.polygons])
    return out


def measure(sc,trees,rev,camera_path=True):
    c=sc.camera
    clip=c.data.clip_start
    theta=c.data.sensor_width/c.data.lens
    # Trace the whole near frustum. Ray z component is exactly one, hence ray t is optical depth.
    nearest=None
    intersections=[]
    blocked=[]
    previous=None
    records=[]
    for f in range(1,169):
        eye,aim=viewpoint(f,rev)
        axis=(aim-eye).normalized()
        right=axis.cross(V((0,0,1))).normalized()
        up=right.cross(axis)
        if camera_path:
            sc.frame_set(f)
            pose=c.matrix_world
            if (pose.translation-eye).length>1.e-5 or (pose.to_3x3()@V((0,0,-1))-axis).length>1.e-5:
                raise ValueError('Camera does not match the saved path')
        count=0
        near=None
        for name,bvh in trees.items():
            p,_,_,d=bvh.find_nearest(eye)
            if nearest is None or d<nearest['distance']:
                nearest=dict(frame=f,object=name,eye=list(eye),where=list(p),distance=d)
            if previous is not None:
                move=eye-previous
                hit=bvh.ray_cast(previous,move.normalized(),move.length)
                if hit[0] is not None:intersections.append(dict(frame=f,object=name,point=list(hit[0])))
            for i in range(13):
                for j in range(9):
                    direction=axis+theta*((i/12-.5)*right+(.5-j/8)*.5625*up)
                    _,_,_,depth=bvh.ray_cast(eye,direction.normalized(),.28*direction.length)
                    if depth is not None:
                        depth/=direction.length
                        if depth<clip:count+=1
                        near=depth if near is None else min(near,depth)
        if count:blocked.append(f)
        records.append([f,round(near,7) if near is not None else None,count])
        previous=eye
    return dict(revision=rev,verified_against_animation=camera_path,nearest=nearest,
                intersections=intersections,near_clip=clip,frames_inside_near=blocked,
                columns=['frame','min_axial_m_up_to_028','rays_within_near'],measurements=records)


def evaluate(project,out):
    entry,=catalog()[project.stem]
    verify(project,entry)
    sc=reopen(project.resolve())
    sc.frame_set(84)
    if sc.camera.name!='J-after' or sc.render.resolution_x*9!=sc.render.resolution_y*16:
        raise ValueError('Expected the tea window')
    g=window(sc)
    live=project.stem!='J83'
    revisions=[json.loads(sc['settings'])['revision']] if live else [84,86]
    records=[measure(sc,g,rev,live) for rev in revisions]
    data=dict(file=project.name,sha256=sha(project),solids=NAMES,
        method='Evaluated static solids. 167 camera path segments. Per frame nearest surface to origin and 13x9 rays at axial depths 0 to 0.28 m.',
        records=records)
    out.parent.mkdir(exist_ok=True,parents=True)
    with out.open('x') as fp:print(json.dumps(data,ensure_ascii=False,indent=2),file=fp)
    for item in records:
        print(item['revision'],item['nearest'],len(item['intersections']),'crossings',len(item['frames_inside_near']),'near')
    if live and (records[0]['intersections'] or records[0]['frames_inside_near']):
        raise ValueError('Obstructed rail')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for name in ['project','out']:cli.add_argument(name,type=Path)
    evaluate(**vars(cli.parse_args()))
