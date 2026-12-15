"""Build both curtain cuts and compare their face crossings against the actual woven canopy."""
from pathlib import Path
import sys,json
from studio import bpy,ROOT
from mathutils.bvhtree import BVHTree
from meshkit import group,Mesh
sys.path.insert(0,str(ROOT/'scenes'))
from jiangnan import skiff,provisions,blocks


def tree(ob):
    return BVHTree.FromPolygons([tuple(ob.matrix_world@v.co) for v in ob.data.vertices],
                                [tuple(p.vertices) for p in ob.data.polygons])


def measure(g,m,n):
    provisions.stage(g,m,n)
    bpy.context.view_layer.update()
    curtain=g.objects['船舱 · 布帘与挡风']
    # The two small filler strips intentionally join the hoop at its end.
    points=[tuple(curtain.matrix_world@v.co) for v in curtain.data.vertices]
    ids=[tuple(p.vertices) for p in curtain.data.polygons
         if all(-.375<points[k][1]<-.129 for k in p.vertices)]
    cloth=BVHTree.FromPolygons(points,ids)
    roof=tree(g.objects['中篷 · 黑油篾席与里衬'])
    overlap=roof.overlap(cloth)
    verts=set(k for face in ids for k in face)
    clear=min(roof.find_nearest(points[k])[3] for k in verts)
    return dict(cut=n,vertices=len(verts),face_pairs=len(overlap),nearest_vertex_to_surface_m=clear)


def verify():
    rows=[]
    for n in (21,22):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        g=group('试装')
        m=blocks.catalogue()
        skiff.palette(m)
        skiff.shelter(g,m)
        rows.append(measure(g,m,n))
    print(rows)
    return dict(cuts=rows,passed=rows[0]['face_pairs']>0 and rows[1]['face_pairs']==0)


if __name__=='__main__':
    result=verify()
    with Path(sys.argv[1]).open('x') as fp:print(json.dumps(result,indent=2),file=fp)
    assert result['passed']
