"""Inspect the actual visitor, bridge and parasol at the selected time."""
from pathlib import Path
import json,argparse
from studio import reopen,bpy,sha
from meshkit import V,Z
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view


def inspect(path):
    sc=reopen(path.resolve())
    settings=json.loads(sc['settings'])
    visitor=settings['visitor']
    o=V(visitor['base'])
    grip,tip=[V(visitor[key]) for key in ('handle','peak')]
    axis=(tip-grip).normalized()
    dg=bpy.context.evaluated_depsgraph_get()
    def geometry(name):
        obj=sc.objects[name].evaluated_get(dg)
        if obj.hide_render or obj.type!='MESH':raise ValueError(name+' not visible')
        me=obj.data
        v=[obj.matrix_world@p.co for p in me.vertices]
        f=[tuple(p.vertices) for p in me.polygons]
        return v,BVHTree.FromPolygons(v,f,all_triangles=False)
    ground=geometry('桥面 · 苔青与墨灰' if visitor['variant']>=3 else '桥面与纵缝 · 0')[1]
    body,_=geometry('行旅 · 袖与靴')
    coat,_=geometry('鹤氅 · 挡风')
    hair,_=geometry('行旅 · 云髻')
    shade,tree=geometry('伞 · 油纸与包边')
    shoes=[p for p in body if p.z<o.z+.155]
    def mark(vs):
        samples=[]
        misses=0
        for p in vs:
            hit=ground.ray_cast(p+.255*Z,-Z,.618)[0]
            if hit is not None:samples.append(p.z-hit.z)
            else:misses+=1
        if not samples:raise ValueError('Missing bridge deck')
        return dict(signed_lowest_m=min(samples),within_4mm=sum(abs(v)<.004 for v in samples),
                    sampled_vertices=len(samples),missed_vertices=misses)
    left,right=[mark([p for p in shoes if (p.x-o.x)*s>0]) for s in (-1,1)]
    gap=min(tree.find_nearest(p)[3] for p in hair)
    shoulder=min((p-grip).cross(axis).length for p in hair)-.0132
    if min(gap,shoulder)<=.001:raise ValueError('Check shaft/head clearance')
    centreline=(tip-grip).length
    points=[world_to_camera_view(sc,sc.camera,p) for p in body+coat+shade+hair]
    box=[min(p.x for p in points),1.-max(p.y for p in points),
         max(p.x for p in points),1.-min(p.y for p in points)]
    if min(box)<=0 or max(box)>=1:raise ValueError('Framing cuts through the subject')
    eye=sc.camera.matrix_world.translation
    below=ground.ray_cast(eye,-Z,4.0)[0]
    if below is None:raise ValueError("Camera must stand above the bridge")
    return dict(sha256=sha(path),camera=sc.camera.name,frame=sc.frame_current,
                limits='Transformed vertices of named meshes; supporting triangle surfaces. Not cloth or character simulation.',
                cloak_lowest_m=mark([p for p in coat if p.z<o.z+.15]),
                shoes=dict(left=left,right=right),height_to_hair_m=max(p.z for p in hair)-o.z,
                hair_to_paper_m=gap,hair_to_shaft_m=shoulder,
                grip_to_peak_m=centreline,projected_bounds_top_left_bottom_right=box,
                camera_height_above_deck_m=eye.z-below.z)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('blend',type=Path)
    parser.add_argument('out',type=Path)
    a=parser.parse_args()
    report=inspect(a.blend)
    with a.out.open('x') as f:print(json.dumps(report,ensure_ascii=False,indent=2),file=f)
    print(report)
