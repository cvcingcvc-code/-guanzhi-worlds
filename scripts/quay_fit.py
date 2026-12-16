"""Compare a hanging lamp with the cap of the west mooring. Use the evaluated meshes in metres."""
from pathlib import Path
import argparse,json
from recce import replay
from studio import bpy,sha
from mathutils.bvhtree import BVHTree


def geometry(sc,label):
    src=sc.objects[label].evaluated_get(bpy.context.evaluated_depsgraph_get())
    xyz=[src.matrix_world@v.co for v in src.data.vertices]
    poly=[tuple(f.vertices) for f in src.data.polygons]
    return xyz,BVHTree.FromPolygons(xyz,poly)


def check(folder):
    sc,frame,cfg=replay(folder,'J-porcelain')
    if cfg['revision']<104:raise ValueError('No light on this quay yet')
    name='西7 · 系舟 · 桩与墩'
    timber,a=geometry(sc,name)
    result={}
    for label in ('西七 · 纸灯','西七 · 竹编与流苏','西七 · 临水檠'):
        vertices,b=geometry(sc,label)
        # The handrail and cap may be in the same mesh. Overlap is a surface test.
        result[label]=dict(face_pairs=len(a.overlap(b)),
            lamp_vertex_to_mooring_m=min(a.find_nearest(v)[3] for v in vertices),
            lowest_lamp_vertex_m=min(v.z for v in vertices))
    return dict(scene=sc.name,frame=frame['frame'],source=sha(folder/'run.json'),
         mooring=name,top_m=max(v.z for v in timber),comparisons=result)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('output',type=Path)
    args=cli.parse_args()
    row=check(args.folder)
    print(row['comparisons'])
    with args.output.open('x') as fp:print(json.dumps(row,indent=2,ensure_ascii=False),file=fp)
