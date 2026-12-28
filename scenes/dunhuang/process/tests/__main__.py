"""Read-only action and mesh checks. Does not render or save any projects."""
import hashlib
import json

import bpy
import numpy as np
from scipy.spatial import cKDTree

from coordination.protocol import require
from scenes.dunhuang import access
from scenes.dunhuang.process import STAGES, capture, lamps, materials, prepare
from scripts import dunhuang as job


def curves():
    """Include each Blender 4.5 channel bag, its handles and interpolation."""
    digest = hashlib.sha256()
    count = keys = 0
    for action in sorted(bpy.data.actions,key=lambda a:a.name):
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        pts = curve.keyframe_points
                        label = (action.name,layer.name,bag.slot_handle,curve.data_path,
                                 curve.array_index,tuple(pt.interpolation for pt in pts))
                        digest.update(repr(label).encode())
                        for attr in ('co','handle_left','handle_right'):
                            xy = np.empty(2*len(pts),np.float32)
                            pts.foreach_get(attr,xy)
                            digest.update(xy.tobytes())
                        keys += len(pts)
                        count += 1
    return dict(curves=count,keyframes=keys,sha256=digest.hexdigest())


def check_lines(sc, extra, report):
    """Match both centres of each stroke to one evaluated source edge in 6D."""
    graph = bpy.context.evaluated_depsgraph_get()
    edges, marks = [], []
    for obj in sc.objects:
        if obj.type!='MESH':
            continue
        ev = obj.evaluated_get(graph)
        matrix = np.asarray(ev.matrix_world)
        mesh = ev.data
        v = np.empty((len(mesh.vertices),3),np.float32)
        mesh.vertices.foreach_get('co',v.ravel())
        v = v@matrix[:3,:3].T + matrix[:3,3]
        if obj in extra:
            marks.append(v.reshape(-1,2,4,3).mean(axis=2).reshape(-1,6))
        else:
            ij = np.empty((len(mesh.edges),2),np.int32)
            mesh.edges.foreach_get('vertices',ij.ravel())
            edges.append(v[ij].reshape(-1,6))
    ink = np.concatenate(marks)
    source = np.concatenate(edges)
    require(len(ink)>0 and len(ink)==sum(v['selected'] for v in report.values()),
            'selected edge count differs')
    distances,_ = cKDTree(source).query(ink,workers=1)
    worst = float(distances.max())
    require(worst<.00001,'wire strokes departed from the evaluated mesh')
    return dict(source=len(source),selected=len(ink),max_endpoint_pair_error_m=worst)


def outputs(sc):
    return {m.name:m.node_tree.get_output_node('CYCLES').inputs['Surface'].links[0].from_node.type
            for m in materials(sc)}


def inspect(shot, frame):
    path = access.project(access.ARCHIVE/(shot+'.blend'))
    original = job.sha(path)
    first = None
    results = {}
    for mode in STAGES:
        sc = job.reopen(path)
        require(sc['dh_shot']==shot and not sc.get('dh_geometry_proxy'),'invalid study source')
        job.configure(sc,640,4,2,1)
        sc.frame_set(frame)
        before = capture(sc)
        motion = curves()
        if first is None:
            first = (before,motion)
        require((before,motion)==first,'unexpected change between project loads')
        original_output = outputs(sc)
        key, overlays, report = prepare(sc,mode)
        require(capture(sc,overlays)==before and curves()==motion,'geometry or animation changed')
        visible = [ob.name for ob in lamps(sc)]
        if mode=='light':
            require(visible==[key] and sum(sc.world.color)==0.,'expected isolated key lamp')
        actual = outputs(sc)
        if mode in ('light','final'):
            require(actual==original_output,'material branch changed')
        else:
            expected = 'BSDF_DIFFUSE' if mode=='clay' else 'EMISSION'
            require(all(v==expected for v in actual.values()),'unexpected preview material')
        results[mode] = dict(lamps=visible,overlays=len(overlays),surface_types=sorted(set(actual.values())))
        if mode=='wire':
            results[mode].update(check_lines(sc,overlays,report))
        require(job.sha(path)==original,'archive changed')
    return dict(shot=shot,frame=frame,blend_sha256=original,capture=before,actions=motion,
                preparations=results)


def main():
    access.check_cloud()
    checks = [inspect('flight',222),inspect('joinery',1)]
    require(checks[0]['actions']['keyframes']>0,'unexpected static animation')
    print(json.dumps(checks,ensure_ascii=False,indent=2),flush=True)


if __name__=='__main__':
    main()
