"""Verify live meshes from a saved study with script loading disabled."""
import argparse
from collections import Counter
import json
from pathlib import Path
import os
from time import perf_counter
from hashlib import sha256
if __name__=='__main__':
    os.environ['OPENBLAS_NUM_THREADS']='1'
    os.environ['OMP_NUM_THREADS']='1'
    os.sched_setaffinity(0,{max(os.sched_getaffinity(0))})

import bpy
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from ..access import check_cloud,project,study
from . import dance


def vertices(mesh):
    points=np.empty(len(mesh.vertices)*3,dtype='f')
    mesh.vertices.foreach_get('co',points)
    return points.reshape((-1,3))


def label(ob):
    return ob.name.split(' · ',1)[-1]


def weights(objects):
    count=Counter()
    for ob in objects:
        if not any(m.type=='ARMATURE' for m in ob.modifiers):
            continue
        names=[g.name for g in ob.vertex_groups]
        for v in ob.data.vertices:
            w=tuple(sorted((names[b.group],round(b.weight,5)) for b in v.groups if b.weight>.000001))
            count[w]+=1
            if abs(1.-sum(vv for n,vv in w)) > .00002:
                raise RuntimeError(f'{ob.name} · invalid skin weights on point {v.index}')
    return count


PAIRS=[('四弦曲项',name) for name in ('云绾','缀珠花冠','蛤粉面','交领与束腰',
        '耳珰 R','耳珰 L','皓腕 R','皓腕 L','臂钏 R','臂钏 L','捻弦 R','捻弦 L')]
PAIRS+=[(obj+' '+side,part) for side in ('L','R') for obj in ('皓腕','臂钏','捻弦')
        for part in ('蛤粉面','缀珠花冠','云绾','耳珰 '+side)]
PAIRS+=[('宝花行缠 R','宝花行缠 L'),('足弓 R','足弓 L'),('披帛 金霞','披帛 青鸾')]

for name in ('披帛 金霞','披帛 青鸾'):
    PAIRS += [(name, part) for part in ('蛤粉面','四弦曲项','交领与束腰',
             '皓腕 R','皓腕 L','宝花行缠 R','宝花行缠 L','垂衣')]
    PAIRS.append((name,name))

PAIRS+=[('垂衣',name) for name in ('垂衣','宝花行缠 R','宝花行缠 L','臂钏 R','臂钏 L')]

for name in ('裙绦 绿','裙绦 金'):
    PAIRS += [(name,part) for part in ('披帛 金霞','披帛 青鸾','垂衣',
              '宝花行缠 R','宝花行缠 L',name)]
PAIRS += [('裙绦 绿','裙绦 金')]


def check(objects,graph,pairs,coords):
    boxes={name:(v.min(axis=0),v.max(axis=0)) for name,v in coords.items()}
    tree={}
    def query(name):
        if name not in tree:
            tree[name]=BVHTree.FromObject(objects[name], graph, deform=True)
        return tree[name]
    hits={}
    for a,b in pairs:
        if a not in objects or b not in objects:
            continue
        if (boxes[a][1]<boxes[b][0]).any() or (boxes[b][1]<boxes[a][0]).any():
            continue
        overlap=query(a).overlap(query(b))
        if a==b and overlap:
            # Pairs within a panel often share a grid edge or corner. Keep only
            # pairs with disjoint vertex sets. Both lists follow Clay.sheet order.
            mesh=objects[a].data
            grid=mesh.get('dh_grid')
            if grid:
                width,loop=grid
                faces=np.asarray(overlap,dtype='i')
                i,j=faces.T
                d=np.abs(i%width-j%width)
                neighbors=(np.abs(i//width-j//width)<=1)&((d<=1)|((d==width-1)&bool(loop)))
                count=int(((i<j)&~neighbors).sum())
            else:
                count=sum(i<j and not set(mesh.polygons[i].vertices).intersection(
                            mesh.polygons[j].vertices) for i,j in overlap)
            if count:
                hits[a+'×'+b]=count
        elif overlap:
            span=objects[a].get('dh_strings')
            if span:
                struck=sum(span[0]<=i<span[1] for i,j in overlap)
                if struck:
                    hits['弦×'+b]=struck
                if struck==len(overlap):
                    continue
                overlap=[(i,j) for i,j in overlap if not span[0]<=i<span[1]]
            hits[a+'×'+b]=len(overlap)
    return hits


def extents(points):
    return [float(q) for q in (*points.min(axis=0),*points.max(axis=0),
                                  np.sqrt(np.max((points[:,:2]**2).sum(axis=1))))]


def pose(sc,rig,objects,f,pairs,history):
    sc.frame_set(f)
    graph=bpy.context.evaluated_depsgraph_get()
    coords={label(ob):vertices(ob.evaluated_get(graph).data) for ob in objects}
    points=np.vstack(list(coords.values()))
    if not np.isfinite(points).all():
        raise RuntimeError(f'Non-finite coordinates at frame {f}')
    expected,reaches=dance.locate(f)
    data={'frame':f,'bounds':extents(points),'reach':reaches,
          'max_joint_error':max((expected[b.name].translation-b.head).length for b in rig.pose.bones),
          'bones':{b.name:[*b.head] for b in rig.pose.bones}}
    data['feet']={s:min(float(coords[part+' '+s][:,2].min()) for part in ('足弓','点趾'))
                  for s in ('L','R')}
    def joint_angles(side):
        upper=expected['Upper.'+side].translation
        elbow=expected['Lower.'+side].translation
        wrist=expected['Palm.'+side].translation
        grip=expected['Palm.'+side].to_3x3()@V((1,0,0))
        return [float(np.degrees((elbow-upper).angle(wrist-elbow))),
                float(np.degrees((wrist-elbow).angle(grip)))]
    data['angles']={s:joint_angles(s) for s in ('L','R')}
    if history.get('frame')==f-1:
        prior=history['coords']
        delta={n:v-prior[n] for n,v in coords.items()}
        def largest(values):
            return {n:float(np.sqrt(np.max(np.einsum('ij,ij->i',v,v))))
                    for n,v in values.items()}
        data['max_step']=largest(delta)
        if 'delta' in history:
            data['max_acceleration']=largest({n:v-history['delta'][n] for n,v in delta.items()})
        history['delta']=delta
    else:
        history.clear()
    history['coords']=coords
    history['frame']=f
    if pairs:
        data['overlap']=check({label(ob):ob for ob in objects},graph,pairs,coords)
    return data


def run():
    check_cloud()
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('take')
    parser.add_argument('source',type=Path)
    parser.add_argument('--frames',type=int,nargs='+')
    parser.add_argument('--bvh',action='store_true')
    args=parser.parse_args()
    base=study('revel',args.take)
    source=project(args.source)
    base.mkdir(parents=True,exist_ok=False)
    frames=args.frames or range(1,289)
    if min(frames)<1 or max(frames)>288 or len(set(frames))!=len(frames):
        parser.error('Expected distinct frames within 1–288')
    start=perf_counter()
    bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False,use_scripts=False)
    sc=bpy.context.scene
    objects=[ob for ob in sc.objects if ob.type=='MESH' and ob.name.startswith('反弹 · ')]
    rig=sc.objects['反弹 · 合舞']
    groups=weights(objects)
    info={'frame_count':len(frames),'sha256':sha256(source.read_bytes()).hexdigest(),
          'path':str(source.relative_to(Path.cwd())),'bvh':args.bvh,
          'objects':{label(ob):len(ob.data.vertices) for ob in objects},
          'bones':len(rig.pose.bones),'weights':len(groups),
          'weight_set':{'+'.join(f'{n} {w:.5f}' for n,w in k):v for k,v in groups.items()}}
    print({k:v for k,v in info.items() if k!='weight_set'},flush=True)
    samples=[]
    history={}
    for f in frames:
        row=pose(sc,rig,objects,f,PAIRS if args.bvh else [],history)
        samples.append(row)
        if f % 12 == 0 or len(frames)<=20:
            print('frame',f,'bounds',[round(x,4) for x in row['bounds']],
                  'feet',row['feet'],'contact',row.get('overlap'),flush=True)
    for key in ('max_step','max_acceleration'):
        measured=[s for s in samples if key in s]
        if measured:
            info[key]={name:max((s[key][name],s['frame']) for s in measured)
                       for name in measured[0][key]}
    bounds=np.array([s['bounds'] for s in samples])
    feet=np.array([min(s['feet'].values()) for s in samples])
    info.update({'bounds':bounds[:,:3].min(0).tolist()+bounds[:,3:].max(0).tolist(),
                 'support':[feet.min(),feet.max()],
                 'elbow_wrist_max':{s:np.max([r['angles'][s] for r in samples],axis=0).tolist()
                                    for s in ('L','R')},
                 'max_joint_error':max(row['max_joint_error'] for row in samples),'seconds':perf_counter()-start,
                 'overlap_frames':dict(Counter(pair for s in samples for pair in s.get('overlap',{})))})
    print({k:info[k] for k in ('bounds','support','max_joint_error','seconds','overlap_frames')},flush=True)
    (base/'summary.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n')
    (base/'motion.ndjson').write_text(''.join(json.dumps(v,ensure_ascii=False)+'\n' for v in samples))


if __name__=='__main__':
    run()
