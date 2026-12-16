"""Read one body and two wings with 12 shape keys plus the five independent S85 tracks."""
import sys,json,struct,hashlib
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from studio import bpy,reopen,sha
from restore import verify,catalog
from mathutils import Euler

def model(sc,rig):
    base=[]
    colours=[]
    indices=[]
    parts=[]
    for name in [rig['body'],*rig['wings']]:
        ob=sc.objects[name]
        if ob.parent.name!=rig['root'] or not ob.matrix_basis.is_identity:raise ValueError('Nonlocal mesh')
        mesh=ob.data
        mesh.calc_loop_triangles()
        start=len(base)
        coords=[tuple(v.co) for v in mesh.vertices]
        base.extend(coords)
        parts.append(len(base))
        colors=np.zeros((len(coords),3))
        for tri in mesh.loop_triangles:
            indices.extend(start+i for i in tri.vertices)
            col=ob.material_slots[tri.material_index].material.diffuse_color[:3]
            for i in tri.vertices:colors[i]=col
        colours.extend(np.rint(np.minimum(255,colors*255)).astype('u1'))
    variants=[]
    for i in range(12):
        pose=[]
        for name in rig['wings']:
            keys=sc.objects[name].data.shape_keys.key_blocks
            if len(keys)!=13:raise ValueError('Wrong number of wing beats')
            pose.extend(tuple(point.co) for point in keys[i+1].data)
        variants.append(pose)
    values=np.concatenate([np.array(base),np.array(variants).reshape(-1,3)])
    if np.abs(values).max()>1.:raise ValueError('Outside unit scale')
    quantized=np.rint(values*32767.).astype('<i2')
    error=float(np.max(abs(values-quantized/32767.)))
    payload=quantized.tobytes()+np.asarray(colours,dtype='u1').tobytes()+np.asarray(indices,dtype='<u2').tobytes()
    return payload,dict(vertices=len(base),body=parts[0],indices=len(indices),phases=12,precision_m=error)


def run(folder):
    name='S85'
    src=ROOT/'checkpoints/S85.blend'
    desc,=catalog()[name]
    verify(src,desc)
    sc=reopen(src)
    sc.frame_set(84)
    bpy.context.view_layer.update()
    rigs=json.loads(sc['birds'])
    payload,desc=model(sc,rigs[0])
    paths=[]
    frames=sorted(set(range(1,169,3))|{84,168})
    for rig in rigs:
        if model(sc,rig)[0]!=payload:raise ValueError('Unique geometry in flock')
        root=sc.objects[rig['root']]
        if root.parent or root.rotation_mode!='XYZ':raise ValueError('Unsupported path')
        curves={(c.data_path,c.array_index):c for c in root.animation_data.action.fcurves}
        def point(name,f):
            return [curves[name,i].evaluate(f) for i in range(3)]
        poses=[]
        for frame in frames:
            loc=point('location',frame)
            e=point('rotation_euler',frame)
            q=Euler(e,'XYZ').to_quaternion()
            poses.append([*loc,q.x,q.y,q.z,q.w])
            if frame==84 and np.max(np.abs(np.array(loc)-root.location))>1.e-5:raise ValueError('Reference drift')
        start=rig['phase']
        freq=rig['frequency']
        t=((83/sc.render.fps*freq+start)%1)*12
        w=[max(0,1-abs(((i-t+6)%12)-6)) for i in range(12)]
        for wing in rig['wings']:
            weights=[k.value for k in list(sc.objects[wing].data.shape_keys.key_blocks)[1:]]
            if np.max(np.abs(np.array(weights)-w))>.0001:raise ValueError('Timing drift')
        paths.append([start,freq,root.scale.x,*np.array(poses).reshape(-1)])
    header=struct.pack('<4s6I',b'GZF1',desc['vertices'],desc['body'],desc['indices'],desc['phases'],len(rigs),len(frames))
    data=header+np.array(frames,dtype='<f4').tobytes()+np.asarray(paths,dtype='<f4').tobytes()+payload
    folder.mkdir(parents=True,exist_ok=True)
    out=folder/'flock.bin'
    with out.open('xb') as f:f.write(data)
    record=dict(**desc,instanced=len(rigs),fps=sc.render.fps,keys=frames,rigs=rigs,
             source=sha(src),bytes=len(data),sha256=sha(out),sample=84,build=bpy.app.build_hash.decode())
    with (folder/'flock.json').open('x') as f: print(json.dumps(record,ensure_ascii=False,indent=2),file=f)
    print('flock',len(data),'bytes',desc)

if __name__=='__main__':run(Path(sys.argv[1]))
