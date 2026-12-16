"""Check the actual landing infill, not just its design parameters."""
import argparse,json
from pathlib import Path
from collections import Counter
from studio import bpy,reopen,sha
from mathutils.bvhtree import BVHTree
from meshkit import V,X,Z


def examine(path):
    sc=reopen(path.resolve())
    group=bpy.data.collections['37 · 丹陛 · 阶下砌体']
    bodies=[]
    for ob in group.objects:
        mesh=ob.data
        edges=Counter(a for f in mesh.polygons for a in f.edge_keys)
        if set(edges.values())!={2}:raise ValueError('Unpaired edge on '+ob.name)
        if any(face.area<=1e-9 for face in mesh.polygons):raise ValueError('Degenerate face on '+ob.name)
        bodies.append(dict(name=ob.name,faces=len(mesh.polygons),unpaired_edges=0))
    if len(bodies)!=9:raise ValueError('Incomplete infill')
    dg=bpy.context.evaluated_depsgraph_get()
    def bvh(name):
        ob=sc.objects[name].evaluated_get(dg)
        mesh=ob.data
        return BVHTree.FromPolygons([ob.matrix_world@v.co for v in mesh.vertices],
                                    [tuple(f.vertices) for f in mesh.polygons])
    stringer_clearances=[]
    lip_samples=[]
    nosings=[]
    sides=0
    open_joints=[]
    bearings=[]
    for i in range(3):
        y=-39+7.2*i
        h=2.7*(i+1)
        if 'tread_clearance' in sc:
            steps=bvh('阶石 · '+str(i+1))
            coping=bvh('须弥座 · '+str(i+1))
            # Evaluate the rendered bevel, not just the transform of the source box.
            for cx,half,n in [(-30,5,5),(0,10,9),(30,5,5)]:
                for j in range(n):
                    x=cx-half+(2*half/n)*(j+.5)
                    # Keep probes on the tread, clear of the 492 mm sloping
                    # parapet bases at x=±2.66 and at the two flight edges.
                    axes=[cx-half+.16,cx+half-.16]+([-2.66,2.66] if not cx else [])
                    step_size=min(.522,min(abs(x-axis) for axis in axes)-.315)
                    if step_size<.10:raise ValueError('Inadequate probe span')
                    for u in (-step_size,0.,step_size):
                        stringer_clearances.append(min(abs(x+u-axis) for axis in axes)-.246)
                        for v in (.069,.17,.239,.304):
                            origin=V((x+u,y-v,h+.121))
                            p=steps.ray_cast(origin,-Z,.173)[0]
                            q=coping.ray_cast(origin,-Z,.173)[0]
                            if p is None or q is None:raise ValueError('Missing tread or backing')
                            diff=p.z-q.z
                            is_end=v>.25
                            if abs(diff-(.0085 if is_end else .006))>.0001:
                                raise ValueError((i,x,u,v,diff))
                            (nosings if is_end else lip_samples).append(diff)
        core=bvh('阶心 · '+str(i+1))
        cheeks=bvh('垂带下 · 镶面石 '+str(i+1))
        for cx,w in [(-30,5),(0,10),(30,5)]:
            for side in [-1,1]:
                x=cx+side*(w-.346)
                for step in range(18):
                    z=h-.15*step
                    for along in (.048,.152):
                        p=V((x,y-.32*step-along,z))
                        hit,_,_,_=core.ray_cast(p,-Z,.244)
                        if hit is None:raise ValueError('Missing seat below tread')
                        bearings.append(z-hit.z)
                for row in range(6):
                    level=h-2.711+row*.403+.18
                    limit=(h-.316-level)*5.76/2.7
                    for fraction in (.31,.51,.791):
                        p=V((cx+side*(w+.46),y-limit*fraction,level))
                        hit,_,_,_=cheeks.ray_cast(p,-side*X,.844)
                        sides+=1
                        if hit is None:
                            check=[]
                            for dy in (-.024,.024):
                                v=cheeks.ray_cast(p+V((0,dy,0)),-side*X,.844)[0]
                                check.append(v is not None)
                            behind=core.ray_cast(p,-side*X,.844)[0] is not None
                            if not all(check) or not behind:raise ValueError('Unbacked gap in facing')
                            open_joints.append(dict(level=i+1,cx=cx,side=side,row=row,t=fraction,
                                                    at_24mm_left_right=check,core_behind=behind))
    report=dict(digest=sha(path),camera=sc.camera.name,meshes=bodies,flights=9,treads=162,
                depth_below_nominal_tread_m=[min(bearings),max(bearings)],bearing_rays=len(bearings),
                facing_rays=sides,facing_misses=open_joints)
    if lip_samples:
        report.update(first_tread_m=[min(lip_samples),max(lip_samples)],lip_m=[min(nosings),max(nosings)],
                      first_tread_samples=len(lip_samples),lip_samples=len(nosings),
                      clear_of_sloped_bases_m=min(stringer_clearances))
    return report


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('file',type=Path)
    p.add_argument('out',type=Path)
    a=p.parse_args()
    report=examine(a.file)
    with a.out.open('x') as f:print(json.dumps(report,ensure_ascii=False,indent=2),file=f)
    print({k:v for k,v in report.items() if k!='meshes'})
