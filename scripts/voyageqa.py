"""Sample the evaluated moving boat against the stone arch and real near-bank triangle meshes."""
import argparse,json
from pathlib import Path
import numpy as np
from studio import bpy,reopen,sha
from mathutils.bvhtree import BVHTree
from mathutils import Matrix
from scullqa import coords


def bank_tree(sc):
    dg=bpy.context.evaluated_depsgraph_get()
    verts,tri=[],[]
    extent=8.
    for name in ('01 · 岸石','03 · 水阁','46 · 汀草','47 · 埠上人家'):
        if name not in bpy.data.collections:continue
        for original in bpy.data.collections[name].all_objects:
            if original.type!='MESH' or original.hide_render:continue
            ob=original.evaluated_get(dg)
            pts=coords(ob,Matrix.Identity(4))
            mesh=ob.data
            if not ((np.abs(pts[:,0])<8)&(np.abs(pts[:,1])<24)&(pts[:,2]<3.2)).any():continue
            mesh.calc_loop_triangles()
            ids=np.empty(len(mesh.loop_triangles)*3,dtype='int32')
            mesh.loop_triangles.foreach_get('vertices',ids)
            ids=ids.reshape(-1,3)
            pts3=pts[ids]
            keep=((np.abs(pts3[:,:,0]).min(axis=1)<8)&(np.abs(pts3[:,:,1]).min(axis=1)<24)&
                  (pts3[:,:,2].min(axis=1)<3.2))
            ids=ids[keep]
            if not len(ids):continue
            unique,local=np.unique(ids.flatten(),return_inverse=True)
            extent=min(extent,float(np.abs(pts[unique,0]).min()))
            tri.extend((local.reshape(-1,3)+len(verts)).tolist())
            verts.extend(pts[unique].tolist())
    return BVHTree.FromPolygons(verts,tri,all_triangles=True),extent


def coverage(sc,dg,points):
    # Normalized picture edges. Includes submerged samples, clothing, and the moving paddle.
    c=sc.camera
    pose=c.evaluated_get(dg)
    mat=np.asarray(pose.calc_matrix_camera(dg,x=sc.render.resolution_x,y=sc.render.resolution_y)
                   @pose.matrix_world.inverted())
    clip=points@mat[:,:3].T+mat[:,3]
    uv=clip[:,:2]/clip[:,3:]*.5+.5
    a,b=uv.min(axis=0)
    e,f=uv.max(axis=0)
    hat=sc.objects['舟子 · 箬笠'].evaluated_get(dg)
    xyz=coords(hat,Matrix.Identity(4)).mean(axis=0)
    q=mat[:,:3]@xyz+mat[:,3]
    h=q[:2]/q[3]*.5+.5
    return [a,b,1.-e,1.-f,h[0],h[1],clip[:,3].min()]


def measure(path,framing=False,guide_width=None):
    sc=reopen(path.resolve())
    if guide_width is not None:
        if not framing or guide_width % 16 or not 16<=guide_width<=8192:
            raise ValueError('Use a valid 16:9 width with --frame-guide')
        sc.render.resolution_x=guide_width
        sc.render.resolution_y=guide_width*9//16
    sc.frame_set(84)
    tree,x_edge=bank_tree(sc)
    group=bpy.data.collections['04 · 舟']
    root=sc.objects['乌篷 · 船体轴']
    fixed=[]
    moving=[]
    dg=bpy.context.evaluated_depsgraph_get()
    for ob in group.all_objects:
        if ob.type!='MESH' or ob.hide_render:continue
        if ob.parent==root and not ob.data.shape_keys and not ob.animation_data:
            fixed.append(coords(ob.evaluated_get(dg),root.matrix_world.inverted()))
        else:moving.append(ob)
    model=np.concatenate(fixed)
    results=[]
    collisions=[]
    guide=[]
    for frame in range(sc.frame_start,sc.frame_end+1):
        sc.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        pose=np.array(root.matrix_world)
        p=np.concatenate([model@pose[:3,:3].T+pose[:3,3]]+[coords(ob.evaluated_get(dg),Matrix.Identity(4))
                          for ob in moving])
        if framing:guide.append(coverage(sc,dg,p))
        x,y,z=p.T
        if np.abs(y).max()>22 or z.max()>2.7:raise ValueError('Outside bank corridor')
        # Inset the designed elliptical opening by 50 mm for stone facets, joints and bevels.
        inside=np.abs(y-5.)<1.577
        radial=np.hypot(x[inside]/3.37,np.maximum(z[inside]-.218,0)/(3.06-.218-.05))
        gap=(1.-radial.max())*2.792 if inside.any() else None
        scan=p[np.abs(x)>x_edge-.46]
        bank=.46
        if len(scan):
            # Surfaces entirely further than this threshold cannot reduce the reported value.
            for q in scan:
                hit=tree.find_nearest(q,.46)
                if hit[0] is not None:bank=min(bank,hit[3])
        if bank<.09:
            for raw in group.all_objects:
                if raw.type!='MESH':continue
                ob=raw.evaluated_get(dg)
                pts=coords(ob,Matrix.Identity(4))
                if np.abs(pts[:,0]).max()<x_edge:continue
                hull=BVHTree.FromPolygons(pts.tolist(),[list(q.vertices) for q in ob.data.polygons])
                if hull.overlap(tree):collisions.append((frame,raw.name))
        results.append([frame,*root.location,float(gap) if gap is not None else None,bank])
    a=[r[4] for r in results if r[4]!=None]
    mask=np.asarray([r[1:4] for r in results])
    vel=np.linalg.norm(np.diff(mask,axis=0),axis=1)*sc.render.fps
    limits=dict(arch_m=min(a) if a else None,bank_m_capped_at_046=min(r[5] for r in results),
                overlap=collisions,slowest_mps=float(vel.min()),fastest_mps=float(vel.max()),
                length_m=float(vel.sum()/sc.render.fps),arch_frames=len(a))
    ok=not collisions and (not a or min(a)>.046) and limits['bank_m_capped_at_046']>.046 and vel.min()>.0
    picture={}
    if guide:
        uv=np.asarray(guide)
        edges=['left','bottom','right','top']
        guide_min=dict(zip(edges,uv[:,:4].min(axis=0).tolist()))
        print(guide_min,flush=True)
        picture={'edges':edges,'closest_to_edges':guide_min,
                 'columns':edges+['hat_u','hat_v','least_forward_depth_m'],
                 'origin':'lower left, normalized frame, no occlusion test',
                 'guide':uv.round(7).tolist()}
        ok=ok and uv[:,6].min()>sc.camera.data.clip_start and (uv[:,4:6]>0).all() and (uv[:,4:6]<1).all()
    print(limits,flush=True)
    return dict(project=sha(path),limits=limits,passed=bool(ok),bank_threshold=x_edge,framing=picture,
                columns=['frame','x','y','z','inset_arch_margin_m','bank_nearest_sample_up_to_046_m'],poses=results)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('project',type=Path)
    cli.add_argument('dest',type=Path)
    cli.add_argument('--frame-guide',action='store_true')
    cli.add_argument('--guide-width',type=int,help='Set the guide matrix width to compare identical projection settings')
    opt=cli.parse_args()
    report=measure(opt.project,opt.frame_guide,opt.guide_width)
    if opt.guide_width:report['guide_width_override']=opt.guide_width
    with opt.dest.open('x') as fp:print(json.dumps(report,ensure_ascii=False),file=fp)
    if not report['passed']:raise ValueError(report['limits'])
