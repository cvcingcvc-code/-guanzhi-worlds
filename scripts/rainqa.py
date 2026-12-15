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
    return result


if __name__=='__main__':
    result=check(Path(sys.argv[1]))
    with Path(sys.argv[2]).open('x') as fp:print(json.dumps(result,ensure_ascii=False,indent=2),file=fp)
    print(result['frame_count'],result['max_clock_error_s'],flush=True)
