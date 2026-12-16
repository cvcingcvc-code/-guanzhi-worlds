"""Read-only geometry extraction in metres. Store intermediate arrays outside the web distribution."""
import argparse,sys,json,collections,time
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from studio import bpy,reopen,sha
from restore import catalog,verify

UP=np.array([[1.,0.,0.],[0.,0.,1.],[0.,-1.,0.]],dtype='f')


def swatch(m):
    if m is None:return dict(name='neutral',albedo=[.32]*3,rough=.8,metal=0.,emission=0.)
    d=dict(name=m.name,albedo=list(m.diffuse_color[:3]),rough=m.roughness,metal=m.metallic,emission=0.)
    if m.use_nodes:
        b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if b:
            for label,key in [('rough','Roughness'),('metal','Metallic'),('emission','Emission Strength')]:
                d[label]=b.inputs[key].default_value
            col=b.inputs['Base Color']
            if not col.is_linked:d['albedo']=list(col.default_value[:3])
            if d['emission']>0.:
                d['emission_color']=list(b.inputs['Emission Color'].default_value[:3])
        else:
            light=next((n for n in m.node_tree.nodes if n.type=='EMISSION'),None)
            if light:
                d['emission']=light.inputs['Strength'].default_value
                d['emission_color']=list(light.inputs['Color'].default_value[:3])
    return d


def dump(name,out,frame):
    start=time.monotonic()
    path=ROOT/'checkpoints'/(name+'.blend')
    source,=catalog()[name]
    verify(path,source)
    sc=reopen(path)
    sc.frame_set(frame)
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    cam=sc.camera
    if cam.data.type!='PERSP' or cam.data.shift_x or cam.data.shift_y:raise ValueError('Need a centred perspective camera')
    matrix=np.asarray(cam.matrix_world,dtype='f')
    matrix[:3]=UP@matrix[:3]
    camera=dict(name=cam.name,matrix=matrix.tolist(),mm=cam.data.lens,sensor=cam.data.sensor_width,
                focus=cam.data.dof.focus_distance,clip=[cam.data.clip_start,cam.data.clip_end],frame=frame)
    print(name,sc.name,cam.name,frame,flush=True)
    meta=dict(project=name,sha256=sha(path),blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              unit='m',axis='Y up, Blender X Z -Y',camera=camera,frame=frame,
              options=json.loads(sc.get('settings','{}')),materials=[],meshes=[],skipped=collections.Counter(),
              linked=collections.Counter())
    indices={}
    def color_index(m):
        if m not in indices:
            indices[m]=len(indices)
            meta['materials'].append(swatch(m))
        return indices[m]
    out.mkdir(parents=True,exist_ok=False)
    v=f=0
    with (out/'positions.f32').open('xb') as positions,(out/'faces.u32').open('xb') as faces:
        for ob in sorted(sc.objects,key=lambda item:item.name):
            if ob.type!='MESH':
                meta['skipped'][ob.type]+=1
                continue
            if ob.hide_render or not ob.visible_camera or any(c.hide_render for c in ob.users_collection):
                meta['skipped']['hidden']+=1
                continue
            if ob.get('weather') or ob.get('air_effect') or ob.name.startswith('天光 · 云影'):
                meta['skipped']['weather']+=1
                continue
            obj=ob.evaluated_get(graph)
            modified=bool(ob.data.shape_keys) or any(m.type not in ('BEVEL','WEIGHTED_NORMAL')
                          and m.show_render and m.show_viewport for m in ob.modifiers)
            me=obj.data if modified else ob.data
            n=len(me.vertices)
            if not n or not len(me.polygons):continue
            me.calc_loop_triangles()
            count=len(me.loop_triangles)
            coords=np.empty(n*3,'f')
            me.vertices.foreach_get('co',coords)
            m=np.array(obj.matrix_world,dtype='f')
            m[:3]=UP@m[:3]
            xyz=coords.reshape(-1,3)@m[:3,:3].T+m[:3,3]
            if not np.all(np.isfinite(xyz)):raise ValueError('Non-finite coordinate '+ob.name)
            triangles=np.empty(count*3,'i')
            me.loop_triangles.foreach_get('vertices',triangles)
            triangles=triangles.reshape(-1,3)
            if np.linalg.det(m[:3,:3])<0:triangles=triangles[:,::-1]
            local=np.empty(count,'i')
            me.loop_triangles.foreach_get('material_index',local)
            palette=[color_index(slot.material) for slot in obj.material_slots] or [color_index(None)]
            rows=np.empty((count,4),'<u4')
            rows[:,:3]=triangles+v
            rows[:,3]=np.asarray(palette)[local]
            meta['meshes'].append(dict(name=ob.name,group=ob.users_collection[0].name,
                    data=ob.data.name,world=m.tolist(),evaluated=modified,v=v,n=n,f=f,count=count,
                    bounds=[xyz.min(0).tolist(),xyz.max(0).tolist()],palette=palette))
            meta['linked'][ob.data.name]+=1
            xyz.astype('<f4',copy=False).tofile(positions)
            rows.tofile(faces)
            v+=n
            f+=count
    meta['linked']={key:value for key,value in meta['linked'].items() if value>1}
    meta.update(vertices=v,triangles=f,seconds=round(time.monotonic()-start,3))
    with (out/'scene.json').open('x') as fp:print(json.dumps(meta,ensure_ascii=False),file=fp)
    print('wrote',len(meta['meshes']),'meshes',v,'vertices',f,'triangles',len(meta['materials']),'swatches',meta['seconds'],'s',flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('name')
    p.add_argument('out',type=Path)
    p.add_argument('--frame',type=int,default=84)
    dump(**vars(p.parse_args()))
