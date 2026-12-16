"""Check native retiming of the river shader and its connection to the material after restoration."""
import sys,json
from pathlib import Path
from studio import bpy,reopen,sha


def check(path):
    sc=reopen(path.resolve())
    river=sc.objects['河面 · 长短波']
    mat=river.data.materials[0]
    clock=mat.node_tree.nodes['雨圈时标']
    bump=mat.node_tree.nodes['落水微澜']
    bsdf=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    if (bsdf.inputs['Normal'].links[0].from_node!=bump or
        not bump.inputs['Height'].is_linked or not bump.inputs['Normal'].is_linked):
        raise ValueError('Disconnected ring inputs')
    tracks=[]
    for frame in range(sc.frame_start,sc.frame_end+1):
        sc.frame_set(frame)
        tracks.append(float(clock.outputs[0].default_value))
    dt=1./(sc.render.fps/sc.render.fps_base)
    err=max(abs(t-i*dt) for i,t in enumerate(tracks))
    result=dict(asset=sha(path),material=mat.name,strength=bump.inputs['Strength'].default_value,
                height_input_m=bump.inputs['Distance'].default_value,elapsed_s=tracks,
                frame_count=len(tracks),max_clock_error_s=err)
    if not (err<2e-6 and len(tracks)==168 and result['strength']>0):raise ValueError(result)
    import numpy as np
    from mathutils import Vector
    tracks=[]
    for ob in [o for o in sc.objects if o.get('air_effect') and o.name.startswith('余雨')]:
        base=np.empty(len(ob.data.vertices)*3,dtype='float32')
        ob.data.vertices.foreach_get('co',base)
        base=base.reshape(-1,3)
        if np.any((base[:,1]>3.48)&(base[:,1]<6.52)):raise ValueError('Rain under the bridge')
        speed=Vector(ob['speed_mps'])
        if speed.z>=0. or abs(speed.y)>.0001:raise ValueError('Rain went off path')
        err=0.
        for f in range(1,169):
            position=Vector([ob.animation_data.action.fcurves.find('location',index=i).evaluate(f) for i in range(3)])
            delta=(position-speed*((f-1)/24)).length
            err=max(err,delta)
        if err>1e-4:raise ValueError('Acceleration or jump in rain')
        tracks.append(dict(name=ob.name,velocity_m_s=list(speed),max_error_m=err,
                           first_z=[float(base[:,2].min()),float(base[:,2].max())],
                           last_z=[float(v+speed.z*167/24) for v in (base[:,2].min(),base[:,2].max())]))
    result['streaks']=tracks
    if tracks:
        shader=bpy.data.materials['雨丝 · 水天'].node_tree
        mask=next(node for node in shader.nodes if node.type=='TEX_COORD')
        if mask.object!=sc.objects['乌篷 · 船体轴']:raise ValueError('Moving mask detached')
        result['shelter']=mask.object.name
    return result


if __name__=='__main__':
    result=check(Path(sys.argv[1]))
    with Path(sys.argv[2]).open('x') as fp:print(json.dumps(result,ensure_ascii=False,indent=2),file=fp)
    print(result['frame_count'],result['max_clock_error_s'],flush=True)
