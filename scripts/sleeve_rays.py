"""Replay the sampled camera rays of the bridge dolly on both sides of the shoulder correction."""
import argparse,json
from collections import Counter
from pathlib import Path
from studio import bpy,reopen,sha
from meshkit import V
from restore import verify,catalog
from present import save


def rays(name):
    entry,=catalog()[name]
    path=Path('checkpoints')/(name+'.blend')
    verify(path,entry)
    sc=reopen(path.resolve())
    for ob in sc.objects:
        if ob.get('air_effect') and ob.name.startswith('余雨 · '):ob.hide_set(True)
    c=sc.camera
    corners=c.data.view_frame(scene=sc)
    grid=[V((0,0,-1))]
    for i,corner in enumerate(corners):
        grid.extend([corner,(corner+corners[(i+1)%4])/2])
    seen={}
    for f in [*range(1,169,6),168]:
        sc.frame_set(f)
        bpy.context.view_layer.update()
        dg=bpy.context.evaluated_depsgraph_get()
        m=c.evaluated_get(dg).matrix_world.copy()
        p,q=m.translation,m.to_quaternion()
        for i,v in enumerate(grid):
            direction=q@v.normalized()
            hit,point,_,_,obj,_=sc.ray_cast(dg,p,direction,distance=c.data.clip_end)
            seen[f,i]=dict(eye=list(p),direction=list(direction),surface=obj.name if hit else None,
                           distance=(point-p).length if hit else None,hit=list(point) if hit else None)
    trace=Path('evidence/jiangnan')/name/'qa/trajectory.json'
    counts=Counter(v['surface'] for v in seen.values() if v['surface'])
    metadata=json.loads(trace.read_text())
    if metadata['sha256']!=entry['sha256'] or counts!=metadata['sampled_hits']:
        raise ValueError('Replayed projection differs '+name)
    return seen,dict(project=entry['sha256'],camera=sha(trace))


def compare():
    changes=[]
    a,source=rays('J92')
    b,current=rays('J134')
    if set(a)!=set(b) or len(a)!=261:raise ValueError('Incomplete grid')
    for key,o in a.items():
        t=b[key]
        if o['eye']!=t['eye'] or o['direction']!=t['direction']:raise ValueError('Projection moved')
        if t==o:continue
        changes.append(dict(frame=key[0],ray=key[1],before=o,after=t))
    return dict(source=source,current=current,cast=len(a),changes=changes,
                method='Centre, corners and edge midpoints on 29 frames, identical rays. Coordinates in world metres.')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('output',type=Path)
    data=compare()
    save(cli.parse_args().output,data)
    for c in data['changes']:print(c['frame'],c['ray'],*(c[k]['surface'] for k in ['before','after']))
