"""Projection, cut matching and foot contact checks on reopened Cycles projects."""
from collections import defaultdict
import argparse
import json
from pathlib import Path
from itertools import groupby
import bpy
import numpy as np
from mathutils import Vector
from . import music, procession
from ..access import check_cloud, study
from scripts.dunhuang import reopen, sha
from coordination.protocol import require, SHOTS


def intervals(f):
    return [[g[0][1],g[-1][1]] for _,seq in groupby(enumerate(f),lambda it: it[1]-it[0])
            for g in (list(seq),)]


def rect(ob,graph,proj):
    mesh=ob.evaluated_get(graph)
    out=np.empty(len(mesh.data.vertices)*3,'f')
    mesh.data.vertices.foreach_get('co',out)
    clip=np.asarray(proj@mesh.matrix_world)
    pts=out.reshape(-1,3)@clip[:,:3].T+clip[:,3]
    if pts[:,3].min()<=0:
        return np.full(4,np.nan)
    a=.5+.5*pts[:,:2]/pts[:,3:]
    return np.r_[a.min(axis=0),a.max(axis=0)]


def boxes(sc,geom):
    cam=sc.camera
    graph=bpy.context.evaluated_depsgraph_get()
    projection=cam.calc_matrix_camera(graph,x=1920,y=1080)@cam.matrix_world.inverted()
    box={}
    for k,objects in geom.items():
        require(objects,'missing geometry '+k)
        r=np.array([rect(ob,graph,projection) for ob in objects])
        box[k]=np.r_[r.min(axis=0)[:2],r.max(axis=0)[2:]]
    return box


def floor(sc):
    """Measure against the actual baked top quads, independent of gait equations."""
    obj=next(ob for ob in sc.objects if ob.name.startswith('曲栏 ·'))
    pts=obj.data.vertices
    decks=[]
    for face in obj.data.polygons:
        if len(face.vertices)!=4:
            continue
        xyz=np.array([obj.matrix_world@pts[j].co for j in face.vertices])
        delta=xyz.max(axis=0)-xyz.min(axis=0)
        if .99<delta[0]<1.07 and 1.74<delta[1]<1.81 and .86<xyz[:,2].mean()<1.69:
            decks.append(xyz)
    require(len(decks)==24,'missing primary planks, found '+str(len(decks)))
    origin=np.array([p[0] for p in decks])
    # The two edges work for either cyclic order or winding.
    bases=np.array([[p[1]-p[0],p[-1]-p[0]] for p in decks])
    inv=np.linalg.inv(bases[:,:,:2])
    def at(q):
        uv=np.einsum('ij,ijk->ik',np.asarray(q)[:2]-origin[:,:2],inv)
        i=np.flatnonzero((uv.min(axis=1)>=-1e-5)&(uv.max(axis=1)<=1.00001))
        require(len(i)>0,'off planks')
        n=i[0]
        return float(q[2]-origin[n,2]-np.dot(uv[n],bases[n,:,2]))
    return at


def inspect(path):
    sc=reopen(path)
    shot=sc['dh_shot']
    require(shot in ('pond','revel','procession') and sc.frame_end==SHOTS[shot],'unknown stage')
    foot=[ob for ob in sc.objects if 'dh_bridge_foot' in ob]
    geom={}
    rig=next(ob for ob in sc.objects if ob.type=='ARMATURE')
    if shot=='revel':
        for key,prefix in (('face','蛤粉面'),('eyes','回眸'),('crown','缀珠花冠'),
                           ('lute','四弦曲项'),('ribbon','披帛'),('hands','捻弦')):
            geom[key]=[ob for ob in sc.objects if prefix in ob.name]
    else:
        require(len(foot)==12,'each walker must have exactly two feet')
        over=floor(sc)
        geom['offering']=[sc.objects['远听 · 0']]
        geom['canopy']=[sc.objects['远听 · 1']]
        geom['fan']=[sc.objects['远听 · 2']]
        geom['flute']=[sc.objects['横笛 · 倾听']]
        if shot=='pond':
            for i,ob in enumerate(ob for ob in sc.objects if ob.name.startswith('丹顶 · 引颈')):
                geom['crane_'+str(i)]=[ob]+list(ob.children)
            geom['lotus']=[ob for ob in sc.objects if ob.parent and ob.parent.name=='莲房 · 逐风']
    bounds=defaultdict(list)
    lifts=defaultdict(list)
    prev={}
    slip=contact=stance=pose=0.
    sole=[]
    anchors={}
    for f in range(1,sc.frame_end+1):
        sc.frame_set(f)
        for key,p in boxes(sc,geom).items():
            bounds[key].append(p)
        if shot=='revel':
            from ..revel.dance import locate
            target=locate(f)[0]
            for k,ref in target.items():
                ob=rig.matrix_world@rig.pose.bones[k].matrix
                pose=max(pose,(ob.translation-music.CENTRE-ref.translation).length)
            sole.append(min((rig.matrix_world@rig.pose.bones['Foot.'+side].matrix).translation.z
                             - music.CENTRE.z for side in ('L','R')))
            for side in ('L','R'):
                q=(rig.matrix_world@rig.pose.bones['Foot.'+side].matrix).translation
                cam=sc.camera
                v=cam.data.view_frame(scene=sc)
                cp=cam.matrix_world.inverted()@q
                dim=Vector((max(i.x for i in v),max(i.y for i in v)))
                p=.5+.5*np.array(cp[:2])*v[0].z/(cp.z*np.array(dim))
                bounds['ankle_'+side].append(np.r_[p,p])
        grounded=set()
        for ob in foot:
            s,j,side=ob['dh_bridge_foot']
            key=(s,j)
            q=ob.matrix_world.translation
            clearance=over(q)
            if clearance<=.00002:
                grounded.add(key)
                contact=max(contact,abs(clearance))
                stance+=1
                if ob.name in prev:
                    slip=max(slip,(prev[ob.name]-q).length)
                prev[ob.name]=q.copy()
            else:
                lifts[ob.name].append(f)
                prev.pop(ob.name,None)
        if foot:
            require(len(grounded)==6,'no support '+str(f))
            if f==(1 if shot=='procession' else sc.frame_end):
                anchors={ob.name:[round(v,6) for row in ob.matrix_world for v in row]
                         for ob in sc.objects if 'dh_bridge_foot' in ob or
                         'dh_walker' in ob or ob.name.startswith(('远听 · ','团扇 · ','捧莲','持盖','执扇'))}
    result=dict(shot=shot,project_sha256=sha(path),frames=sc.frame_end,camera=sc.camera.name,
                note='normalised lower-left origin, triangle occlusion excluded',
                projections={})
    for k,values in bounds.items():
        a=np.array(values)
        m=np.c_[a[:,:2],1.-a[:,2:]].min(axis=1)
        centre=(a[:,:2]+a[:,2:])*.5
        require(np.isfinite(m).all() or (shot=='pond' and k.startswith(('crane_','lotus'))),
                'unexpected camera plane crossing for '+k)
        visible=np.isfinite(m)&(a[:,:2]<1.).all(axis=1)&(a[:,2:]>0.).all(axis=1)
        speed=np.linalg.norm(np.diff(centre,axis=0)*[1920,1080],axis=1)[visible[1:]&visible[:-1]]
        result['projections'][k]=dict(min_frame_margin=round(float(np.nanmin(m)),5),
            at=int(np.nanargmin(m))+1,clipped=intervals((np.flatnonzero(m<0)+1).tolist()),
            peak_visible_centre_speed_px_per_frame_1080=round(float(speed.max(initial=0)),3))
        if not np.isfinite(m).all():
            result['projections'][k]['at_or_behind_eye']=intervals((np.flatnonzero(~np.isfinite(m))+1).tolist())
    if shot=='pond':
        result['cranes']={}
        for k,values in bounds.items():
            if k.startswith('crane_'):
                a=np.array(values)
                centre=(a[:,0]+a[:,2])*.5
                enters=(centre>.05)&(centre<.95)
                result['cranes'][k]=dict(in_central_width=intervals((np.flatnonzero(enters)+1).tolist()),
                    top_loss=intervals((np.flatnonzero(enters&(a[:,3]>1))+1).tolist()),
                    sampled_top={n:round(float(a[n-1,3]),4) for n in range(1,217,6)
                                 if enters[n-1] and a[n-1,3]>.8})
    if foot:
        result.update(feet=len(foot),planks=24,support_probes=int(stance),cut=anchors,
            max_support_slide_mm=round(slip*1000,6),max_contact_mm=round(contact*1000,6),
            flights={k:intervals(v) for k,v in lifts.items()})
        require(contact<.00004 and slip<.0001,'foot drift')
    if sole:
        result.update(max_bone_origin_error_mm=round(pose*1000,6),
                      support_z_mm=[round(f*1000,5) for f in (min(sole),max(sole))])
        require(pose<.0011 and max(map(abs,sole))<.0011,'rig detached')
    return result


if __name__=='__main__':
    check_cloud()
    ap=argparse.ArgumentParser()
    ap.add_argument('project',type=Path)
    ap.add_argument('take')
    args=ap.parse_args()
    dest=study('within',args.take)/'projection.json'
    dest.parent.mkdir(parents=True,exist_ok=True)
    require(not dest.exists(),'keep prior report')
    out=inspect(args.project)
    dest.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
    print(dest,out['projections'])
