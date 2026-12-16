"""Prove that only the intended two stationary ends can use held frames."""
from pathlib import Path
from studio import bpy, sha, reopen
from restore import catalog,verify
import argparse, json, math


def poses(sc, frame):
    sc.frame_set(frame)
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    result={ob.name: [float(x) for row in ob.evaluated_get(graph).matrix_world for x in row]
            for ob in sc.objects}
    if sc.camera.data.type!='ORTHO':raise ValueError('Unexpected camera')
    result[sc.camera.name].append(float(sc.camera.data.ortho_scale))
    return result


def movement(a,b):
    if a.keys()!=b.keys(): raise ValueError('Objects changed')
    return max(math.dist(a[k],b[k]) for k in a)


def inspect(asset,output):
    record,=catalog()[asset.stem]
    verify(asset,record)
    sc=reopen(asset.resolve())
    if (sc.frame_start,sc.frame_end,sc.render.fps)!=(1,48,24):
        raise ValueError('Expected two-second assembly timeline')
    if any(ob.data.shape_keys or ob.data.animation_data for ob in sc.objects if ob.type=='MESH'):
        raise ValueError('Non-rigid deformation requires additional checks')
    matrices=[poses(sc,i) for i in range(1,49)]
    changes=[movement(a,b) for a,b in zip(matrices,matrices[1:])]
    if max(changes[:6]+changes[-6:])>1e-7 or min(changes[6:-6])<1e-6:
        raise ValueError('Hold times do not match the real motion')
    data=dict(scene=sc.name,sha256=sha(asset),frames=48,fps=24,rendered=[7,42],
              holds=[[1,6,7],[43,48,42]],objects=len(matrices[0]),
              measure='max L2 norm of consecutive evaluated world matrix differences, appending orthographic scale on the camera',
              changes=changes)
    print(data['objects'],'objects, static boundaries checked, 35 moving intervals')
    output.parent.mkdir(exist_ok=True,parents=True)
    with output.open('x') as f: json.dump(data,f,ensure_ascii=False,indent=2); f.write('\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('asset',type=Path)
    p.add_argument('output',type=Path)
    inspect(**vars(p.parse_args()))
