"""Check an archived stream against the analytic deep-water phase at distributed control points."""
import json,sys
from pathlib import Path
from math import sin,cos,sqrt,pi
from studio import bpy,sha,reopen
from stream import MODES,CURRENT,GRAVITY


def verify(path):
    sc=reopen(path.resolve())
    ob=sc.objects['河面 · 长短波']
    w,h=map(int,ob['grid_size'])
    assert ob['water_modes']==len(MODES)
    ids=[iw+w*ih for iw in (80,103,113,124,129,142,167) for ih in (107,165,237,303,348,393,481,547)]
    control={i:tuple(ob.data.vertices[i].co) for i in ids}
    errors=[]
    samples=[]
    fps=sc.render.fps/sc.render.fps_base
    for frame in range(sc.frame_start,sc.frame_end+1):
        sc.frame_set(frame)
        dg=bpy.context.evaluated_depsgraph_get()
        verts=ob.evaluated_get(dg).data.vertices
        secs=(frame-1)/fps
        heights=[]
        for i,(x,y,z) in control.items():
            test=verts[i].co
            assert abs(test.x-x)<.00002 and abs(test.y-y)<.00002
            val=0.
            for length,angle,amp,phase in MODES:
                k=2*pi/length
                a=angle*pi/180
                val+=amp*sin(k*(x*cos(a)+(y-CURRENT*secs)*sin(a))+phase-sqrt(GRAVITY*k)*secs)
            heights.append(test.z)
            errors.append(abs(val-test.z))
        samples.append((frame,min(heights),max(heights),heights[28]))
    extreme=max(errors)
    series=[r[3] for r in samples]
    diffs=[abs(a-b) for a,b in zip(series,series[1:])]
    limits=dict(max_error_m=extreme,probe_range_m=max(series)-min(series),max_step_m=max(diffs),
                spatial_samples=len(ids),total_samples=len(errors))
    print(limits,flush=True)
    return dict(project=sha(path),passed=extreme<.000002 and limits['probe_range_m']>.01,
                limits=limits,vertex_ids=ids,probe=ids[28],columns=['frame','min_m','max_m','probe_m'],samples=samples)


if __name__=='__main__':
    report=verify(Path(sys.argv[1]))
    with Path(sys.argv[2]).open('x') as fp:print(json.dumps(report),file=fp)
    if not report['passed']:raise ValueError(report['limits'])
