"""Test the upper sleeve against the continuous mantle backing, in boat space at every frame."""
from pathlib import Path
import sys,json,argparse
from scullqa import coords
from studio import bpy,reopen,sha,ROOT
import numpy as np
from mathutils.bvhtree import BVHTree


def test(sc,times):
    samples=[]
    for f in times:
        sc.frame_set(f)
        dg=bpy.context.evaluated_depsgraph_get()
        obj=lambda name:sc.objects[name].evaluated_get(dg)
        local=obj('乌篷 · 船体轴').matrix_world.inverted()
        mantle=obj('舟子 · 蓑衣内胎')
        sleeve=obj('舟子 · 衣袖')
        outer=coords(mantle,local)
        inner=coords(sleeve,local)
        shell=BVHTree.FromPolygons(outer,[face.vertices[:] for face in mantle.data.polygons])
        # Upper arm from the shoulder seam to the second sleeve ring. Include the shoulder caps.
        if len(inner)!=252:raise ValueError('Sleeve topology changed')
        shoulder=[k for k in range(len(inner)) if k%126<36]
        ids=set(shoulder)
        faces=[face.vertices[:] for face in sleeve.data.polygons if all(v in ids for v in face.vertices)]
        if len(faces)!=38:raise ValueError(len(faces))
        top=BVHTree.FromPolygons(inner,faces)
        contacts=top.overlap(shell)
        # The outward-facing backing winds from the tail to the neck.
        gaps=[]
        for k in shoulder:
            p,n,idx,d=shell.find_nearest(inner[k])
            gaps.append(float((np.array(p)-inner[k])@np.array(n)))
        samples.append(dict(frame=f,stroke=obj('摇橹 · 支点').rotation_euler.z,
            contacts=len(contacts),min_inward_m=min(gaps),max_inward_m=max(gaps)))
    return dict(samples=samples,frames=len(samples),max_contacts=max(v['contacts'] for v in samples),
        min_inward_m=min(v['min_inward_m'] for v in samples),
        max_inward_m=max(v['max_inward_m'] for v in samples))


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('project',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--trial',type=int)
    cli.add_argument('--frames')
    cli.add_argument('--check',action='store_true')
    opt=cli.parse_args()
    sc=reopen(opt.project.resolve())
    if opt.trial is not None:
        sys.path.insert(0,str(ROOT/'scenes'))
        from jiangnan.raincoat import drape
        drape(sc,opt.trial)
    times=list(map(int,opt.frames.split(','))) if opt.frames else range(sc.frame_start,sc.frame_end+1)
    result=test(sc,times)
    result.update(input_sha256=sha(opt.project),trial=opt.trial)
    print({k:v for k,v in result.items() if k!='samples'},flush=True)
    ok=result['max_contacts']==0 and result['min_inward_m']>0
    result['passed']=ok
    with opt.output.open('x') as f:print(json.dumps(result,indent=2),file=f)
    if opt.check and not ok:raise ValueError('Mantle contact at shoulder')


if __name__=='__main__':main()
