"""Check rendered willow assemblies against nearby roofs, parapets, buildings and the skiff."""
from pathlib import Path
import sys,json
from studio import bpy,reopen,ROOT,sha
from mathutils.bvhtree import BVHTree
from mathutils import Vector
sys.path.insert(0,str(ROOT/'scenes'))


def bounds(ob):
    points=list(zip(*(ob.matrix_world@Vector(v) for v in ob.bound_box)))
    return [(min(axis),max(axis)) for axis in points]


def overlap(a,b):
    return all(l1<=h2 and h1>=l2 for (l1,h1),(l2,h2) in zip(a,b))


def test(sc):
    dg=bpy.context.evaluated_depsgraph_get()
    models=[o.evaluated_get(dg) for c in ['02 · 桥','03 · 水阁','04 · 舟','07 · 灯市']
        for o in bpy.data.collections[c].all_objects if o.type=='MESH' and not o.hide_render]
    trees=[o.evaluated_get(dg) for o in sc.objects if o.get('tree_id') and o.type=='MESH']
    boxes={o.name:bounds(o) for o in models+trees}
    index={}
    def get(o):
        if o.name not in index:
            index[o.name]=BVHTree.FromPolygons([tuple(o.matrix_world@v.co) for v in o.data.vertices],
                                            [tuple(p.vertices) for p in o.data.polygons])
        return index[o.name]
    checks=0
    problems=[]
    for plant in trees:
        for other in models:
            if not overlap(boxes[plant.name],boxes[other.name]):continue
            checks+=1
            hits=get(plant).overlap(get(other))
            if hits:
                i,j=hits[0]
                where=plant.matrix_world@plant.data.polygons[i].center
                problems.append(dict(branch=plant.name,building=other.name,faces=len(hits),sample=list(where)))
    print(checks,problems,flush=True)
    return dict(frame=sc.frame_current,pairs_checked=checks,plants=[o.name for o in trees],contacts=problems)


if __name__=='__main__':
    path=Path(sys.argv[1])
    sc=reopen(path.resolve())
    if len(sys.argv)>3:
        from jiangnan.willow import first
        code=int(sys.argv[3])
        first(code>=37,code>=38)
        frames=[84]
    else:
        code=None
        frames=[int(s) for s in (1,42,84,126,168)]
    runs=[]
    for f in frames:
        sc.frame_set(f)
        bpy.context.view_layer.update()
        runs.append(test(sc))
    result=dict(source=sha(path),addition=code,tests=runs,
                passed=all(q['plants'] and not q['contacts'] for q in runs))
    with Path(sys.argv[2]).open('x') as fp:print(json.dumps(result,indent=2,ensure_ascii=False),file=fp)
    if not result['passed']:raise ValueError('No trees or unexpected contact')
