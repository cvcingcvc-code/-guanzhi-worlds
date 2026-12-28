"""Read a saved niche scene. Check actual mesh bounds, hand topology and contact pairs."""
import argparse
from collections import defaultdict
from itertools import combinations
import json
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree
from scenes.dunhuang import access
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


class Part:
    def __init__(self, ob):
        self.name = ob['dh_section']
        self.mesh = ob.data
        coords = np.empty((len(ob.data.vertices),3),dtype='f')
        self.mesh.vertices.foreach_get('co',coords.ravel())
        matrix = np.asarray(ob.matrix_world)
        self.position = matrix[:3,3]
        self.vertices = coords @ matrix[:3,:3].T + self.position
        self.a,self.b = self.vertices.min(0),self.vertices.max(0)
        self.tris = len(self.mesh.loop_triangles)
        self._tree = None

    def tree(self):
        if self._tree is None:
            tris = np.empty((self.tris,3),dtype='i')
            self.mesh.loop_triangles.foreach_get('vertices',tris.ravel())
            self._tree = BVHTree.FromPolygons(self.vertices.tolist(),tris.tolist(),all_triangles=True)
        return self._tree

    def overlap(self,other):
        if np.any(self.a>other.b) or np.any(other.a>self.b):
            return 0
        return len(self.tree().overlap(other.tree()))

    def contact(self,other,penetration=False):
        count = self.overlap(other)
        if count and not penetration:
            return {'intersecting_triangle_pairs':count}
        if count:
            tree = other.tree()
            penetration = 0.
            for p in self.vertices:
                if np.any(p<other.a) or np.any(p>other.b):
                    continue
                q,n,_,d = tree.find_nearest(p)
                if np.dot(np.asarray(n),np.asarray(q)-p)>0.:
                    penetration = max(penetration,d)
            return {'intersecting_triangle_pairs':count,'depth_estimate_m':penetration}
        test,target = sorted((self,other),key=lambda p:len(p.vertices))
        nearest = min(float(target.tree().find_nearest(p)[3]) for p in test.vertices)
        return {'closest_sampled_vertex_m':nearest}

    def topology(self):
        indices = np.empty(len(self.mesh.loops),dtype='i')
        self.mesh.loops.foreach_get('edge_index',indices)
        counts = np.bincount(indices,minlength=len(self.mesh.edges))
        edges = np.empty((len(self.mesh.edges),2),dtype='i')
        self.mesh.edges.foreach_get('vertices',edges.ravel())
        network = coo_matrix((np.ones(len(edges)),edges.T),shape=(len(self.vertices),)*2)
        corners = np.empty(len(indices),dtype='i')
        self.mesh.loops.foreach_get('vertex_index',corners)
        starts = np.where(edges[indices,0]==corners,1,-1)
        balance = np.bincount(indices,weights=starts,minlength=len(edges))
        tris = np.empty((self.tris,3),dtype='i')
        self.mesh.loop_triangles.foreach_get('vertices',tris.ravel())
        a,b,c = (self.vertices-self.position)[tris].transpose(1,0,2)
        volume = float(np.sum(a*np.cross(b,c))/6.)
        return {'euler':len(self.mesh.vertices)-len(edges)+len(self.mesh.polygons),
                'border_edges':int(np.sum(counts==1)),
                'overfull_edges':int(np.sum(counts>2)),
                'winding_mismatches':int(np.count_nonzero(balance)),
                'volume_m3':volume,
                'islands':int(connected_components(network,directed=False,return_labels=False))}


def inspect(scene):
    groups = defaultdict(dict)
    for ob in scene.objects:
        label = ob.get('dh_sculpture')
        if label:
            item = Part(ob)
            assert item.name not in groups[label]
            groups[label][item.name] = item
    assert len(groups)==7
    report = {'statues':{},'intersections':[],'triangles':0,'objects':0}
    for label,parts in groups.items():
        local = {}
        report['statues'][label] = local
        local['head'] = parts['面与耳'].position.tolist()
        low = np.min([p.a for p in parts.values()],axis=0)
        high = np.max([p.b for p in parts.values()],axis=0)
        local['min'] = low.tolist()
        local['max'] = high.tolist()
        local['triangles'] = sum(p.tris for p in parts.values())
        report['triangles'] += local['triangles']
        report['objects'] += len(parts)
        if label=='主尊':
            limit = (1.1,6.29,8.24,3.95)
        elif '弟子' in label:
            limit = (2.4,6.28,8.43,4.24)
        else:
            limit = (3.2,4.9,6.28,4.73)
        w,front,back,top = limit
        local['clearance_m'] = min(w+low[0],w-high[0],low[1]-front,back-high[1],top-high[2])
        local['sole_z_error_m'] = abs(low[2]-.6)
        hands = [p for p in parts.values() if p.name.startswith(('左掌','右掌'))]
        local['hands'] = {}
        assert len(hands)==2
        for palm in hands:
            arm = parts[palm.name[0]+'袖与腕'] if label=='主尊' else parts['垂袖与臂']
            row = dict(**palm.topology(),arm=palm.contact(arm))
            if '供具' in parts:
                row['offering'] = palm.contact(parts['供具'],True)
            if '跏趺与垂褶' in parts:
                row['knee'] = palm.contact(parts['跏趺与垂褶'],True)
            local['hands'][palm.name] = row
        if label!='主尊':
            local['palm_pair'] = hands[0].contact(hands[1],True)
    for (u,a),(v,b) in combinations(groups.items(),2):
        for part in a.values():
            for other in b.values():
                count = part.overlap(other)
                if count:
                    report['intersections'].append([u,part.name,v,other.name,count])
    return report


def validate(report):
    """Require one outward hand surface, load on the ledge and the intended contacts."""
    touching = 'intersecting_triangle_pairs'
    props = {'左 · 内胁侍':{'左掌'}, '左 · 外胁侍':{'右掌'},
             '右 · 弟子':{'左掌','右掌'}, '右 · 外胁侍':{'左掌','右掌'}}
    praying = {'左 · 弟子','右 · 内胁侍'}
    assert not report['intersections'] and report['triangles']<=350000
    assert set(report['statues'])==set(props)|praying|{'主尊'}
    for label,item in report['statues'].items():
        assert item['clearance_m']>0. and item['sole_z_error_m']<.0001, label
        for title,test in item['hands'].items():
            assert test['border_edges']==test['overfull_edges']==test['winding_mismatches']==0
            assert test['islands']==1 and test['euler']==2 and test['volume_m3']>0., (label,title)
            assert touching in test['arm'], (label,title)
        if label=='主尊':
            assert touching in item['hands']['左掌 · 垂覆']['knee']
            assert touching not in item['hands']['右掌 · 施无畏']['knee']
        elif label in praying:
            assert touching in item['palm_pair'], label
        else:
            assert touching not in item['palm_pair'], label
            for title,test in item['hands'].items():
                assert (touching in test['offering'])==(title in props[label]), (label,title)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('project',type=Path)
    p.add_argument('--measure',action='store_true',help='Show failed measurements during a sculpting pass')
    args = p.parse_args()
    access.check_cloud()
    bpy.ops.wm.open_mainfile(filepath=str(access.project(args.project)),load_ui=False,use_scripts=False)
    scene = bpy.context.scene
    assert not bpy.utils.blend_paths(absolute=True,packed=False)
    report = inspect(scene)
    print(json.dumps(report,indent=2,ensure_ascii=False),flush=True)
    if not args.measure:
        validate(report)
        print('Seven figures and fourteen palms passed.')


if __name__=='__main__':
    main()
