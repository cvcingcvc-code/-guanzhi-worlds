"""Extract the assembled world meshes and the exact rigid motion of each family, in metres."""
from pathlib import Path
import argparse
import json
import numpy as np
from extract import ROOT,UP,swatch,bpy,reopen,catalog,verify,sha

STUDIES={'Mingjian':'bay','MingjianInner':'bay','Skiff':'boat'}


def export(tag,folder):
    asset=ROOT/'checkpoints'/(tag+'.blend')
    info,=catalog()[tag]
    verify(asset,info)
    scene=reopen(asset.resolve())
    if (scene.frame_start,scene.frame_end,scene.render.fps)!=(1,48,24):
        raise ValueError('Check the assembly timeline')
    groups=sorted((obj for obj in scene.objects if obj.type=='EMPTY'),key=lambda ob:ob.name)
    if len(groups)!=(8 if STUDIES[tag]=='bay' else 7):raise ValueError('Different split')
    bodies=sorted((obj for obj in scene.objects if obj.type=='MESH' and not obj.hide_render),key=lambda ob:ob.name)
    if any(obj.parent not in groups or obj.data.shape_keys or obj.animation_data for obj in bodies):
        raise ValueError('Expected rigid meshes parented to assembly layers')
    channels={group.name:[] for group in groups}
    baseline={}
    error=0.
    for frame in range(1,49):
        scene.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        for obj in groups+bodies:
            m=np.asarray(obj.evaluated_get(dg).matrix_world,dtype=np.float64)
            if frame==1:baseline[obj.name]=m
            if not np.allclose(m[:3,:3],baseline[obj.name][:3,:3],atol=1e-7):
                raise ValueError('Only translate fixed geometry')
            motion=UP@(m[:3,3]-baseline[obj.name][:3,3])
            if obj.type=='EMPTY':channels[obj.name].append(motion.tolist())
            else:error=max(error,float(np.max(np.abs(motion-channels[obj.parent.name][-1]))))
    if error>.00001:raise ValueError(('Movement differs',error))
    scene.frame_set(7)
    dg=bpy.context.evaluated_depsgraph_get()
    eye=(UP@np.asarray(scene.camera.matrix_world)[:3,2]).tolist()
    tables={g.name:{} for g in groups}
    palette={}
    total=0
    source_meshes=[]
    lo=np.full(3,np.inf)
    hi=-lo
    for obj in bodies:
        ob=obj.evaluated_get(dg)
        position=np.asarray(ob.matrix_world,dtype=np.float64)
        mesh=ob.data
        mesh.calc_loop_triangles()
        n=len(mesh.loop_triangles)
        triangle=np.empty((n,3),np.int32)
        loops=np.empty_like(triangle)
        index=np.empty(n,np.int32)
        mesh.loop_triangles.foreach_get('vertices',triangle.ravel())
        mesh.loop_triangles.foreach_get('loops',loops.ravel())
        mesh.loop_triangles.foreach_get('material_index',index)
        xyz=np.empty((len(mesh.vertices),3),np.float32)
        mesh.vertices.foreach_get('co',xyz.ravel())
        xyz=xyz@position[:3,:3].T+position[:3,3]
        xyz=xyz@UP.T
        normals=np.empty((len(mesh.corner_normals),3),np.float32)
        mesh.corner_normals.foreach_get('vector',normals.ravel())
        normals=normals@np.linalg.inv(position[:3,:3])@UP.T
        norms=np.linalg.norm(normals,axis=1,keepdims=True)
        normals/=np.maximum(norms,1.e-15)
        if np.linalg.det(position[:3,:3])<0:
            triangle=triangle[:,::-1]
            loops=loops[:,::-1]
        batch=tables[obj.parent.name]
        for slot in np.unique(index):
            mask=index==slot
            mat=ob.material_slots[int(slot)].material
            key=mat.name
            pal=swatch(mat)
            bsdf=next((nd for nd in mat.node_tree.nodes if nd.type=='BSDF_PRINCIPLED'),None)
            pal.update(links=[pin.name for pin in bsdf.inputs if pin.is_linked] if bsdf else [])
            if key in palette and palette[key]!=pal:raise ValueError(key)
            palette[key]=pal
            co=xyz[triangle[mask]]
            no=normals[loops[mask]]
            if not np.all(np.isfinite(co)) or not np.all(np.isfinite(no)):raise ValueError(obj.name)
            lo=np.minimum(lo,co.min(axis=(0,1)))
            hi=np.maximum(hi,co.max(axis=(0,1)))
            batch.setdefault(key,[]).append(np.concatenate([co,no],axis=2))
        total+=n
        source_meshes.append(dict(name=obj.name,group=obj.parent.name,triangles=n))
    # Y up, resting on zero. The optical axis remains that of the Blender study.
    centre=(lo+hi)*.5
    centre[1]=lo[1]
    if tag=='MingjianInner':
        # Keep the original assembly origin when adding projecting hardware.
        first=json.loads((ROOT/'evidence/web/parts/G01/bay-motion.json').read_bytes())
        assert first['source']=='Mingjian' and first['sha256']==catalog()['Mingjian'][0]['sha256']
        centre=np.asarray(first['origin'],dtype=np.float64)
    folder.mkdir(exist_ok=False,parents=True)
    data=dict(study=STUDIES[tag],source=tag,sha256=sha(asset),frames=48,fps=24,eye=eye,vertices='triangle corners <f4 xyz normal Y up',
              max_motion_error_m=error,triangles=total,origin=centre.tolist(),materials=palette,meshes=source_meshes,groups=[])
    count=0
    for i,(name,batch) in enumerate(tables.items()):
        group=dict(name=name,translation=channels[name],parts=[])
        for j,(key,arrays) in enumerate(sorted(batch.items())):
            points=np.concatenate(arrays)
            points[:,:,:3]-=centre
            filename=f'{i:02}-{j:02}.bin'
            points.astype('<f4').tofile(folder/filename)
            group['parts'].append(dict(file=filename,material=key,faces=len(points),sha256=sha(folder/filename)))
            count+=len(points)
        data['groups'].append(group)
    if count!=total:raise ValueError('Incomplete parts')
    (folder/'motion.json').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
    print(tag,total,'faces',len(groups),'layers',len(palette),'materials','max deviation',error)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    p.add_argument('--inner',action='store_true',help='Use the double-sided Mingjian')
    a=p.parse_args()
    for tag in ('MingjianInner' if a.inner else 'Mingjian','Skiff'):export(tag,a.folder/STUDIES[tag])
