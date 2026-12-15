"""Measure seated dressing against stone tops and the tilted iron-bound posts in the saved scene."""
import sys,json
from pathlib import Path
from studio import bpy,reopen,sha,ROOT
sys.path.insert(0,str(ROOT/'scenes'))
from jiangnan.quay import LANDINGS
from jiangnan.village import Lot,town_plan
from mathutils.bvhtree import BVHTree
from mathutils import Matrix
from scullqa import coords


def read(path,probe=False):
    sc=reopen(path.resolve())
    town_plan()
    if probe:
        from jiangnan.shore import goods
        goods(True,probe=='fine')
        bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    def read_obj(label):
        ob=sc.objects[label].evaluated_get(deps)
        pts=coords(ob,Matrix.Identity(4))
        tree=BVHTree.FromPolygons(pts.tolist(),[list(f.vertices) for f in ob.data.polygons])
        return pts,tree
    results=[]
    for side,i in ((1,4),(-1,3)):
        b=Lot(side,i)
        x,s,d=LANDINGS[(side,i)]
        p=b.pt(x+s*1.841,-d-.11,1.1065)
        peg,posts=read_obj(b.prefix+'系舟 · 桩与墩')
        stone,step=read_obj(b.prefix+'河埠 · 入水八级')
        rope,coil=read_obj(b.prefix+'系舟 · 三股苎麻')
        top,box=read_obj(b.prefix+'扁担、盆箍与笸箩')
        row={'lot':b.prefix,'line_against_post':len(coil.overlap(posts)),
             'line_against_stone':len(coil.overlap(step)),'line_against_props':len(coil.overlap(box)),
             'base_error_mm':round(float(top[:,2].min()-p.z)*1000,3),
             'line_min_mm':round(float(rope[:,2].min()-p.z)*1000,3),
             'seated_line_gap_mm':round(min(posts.find_nearest(point)[3] for point in rope if point[2]>1.199)*1000,3)}
        if side<0:
            towel,cloth=read_obj(b.prefix+'蓝布手巾')
            row.update(towel_pole_gap_mm=round(min(box.find_nearest(point)[3] for point in towel)*1000,3),
                       cloth_overlaps=len(cloth.overlap(box)))
        results.append(row)
    passed=all(not any(r.get(k) for k in ('line_against_stone','line_against_props','line_against_post','cloth_overlaps'))
               and max(abs(r['base_error_mm']),abs(r['line_min_mm']),r['seated_line_gap_mm'],r.get('towel_pole_gap_mm',0))<1
               for r in results)
    return dict(asset=sha(path),rebuilt_props=probe,results=results,passed=passed)


if __name__=='__main__':
    result=read(Path(sys.argv[1]),'fine' if '--fine' in sys.argv else '--probe' in sys.argv)
    print(result['results'],flush=True)
    with Path(sys.argv[2]).open('x') as fp:print(json.dumps(result,ensure_ascii=False,indent=2),file=fp)
    if not result['rebuilt_props'] and not result['passed']:raise ValueError("Check seating and overlaps")
