"""Reopen an exterior .blend and check its evaluated transforms, ground and animation."""
import argparse
from ..access import check_cloud, project
import json
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector as V

from .caravan import STANCE
from .terrain import near


def height(ground, world):
    point = V((world.x, world.y, 150.))
    success, hit, _normal, _face = ground.ray_cast(point, (0., 0., -1.))
    if not success:
        raise AssertionError(f'Outside of the active terrain at {world}')
    return hit.z


def verify_oasis(scene):
    """Measure the metrical water, tree bends, peak framing and ground clearance."""
    from collections import Counter
    from math import degrees
    ground = scene.objects['月湾 · 沙水交界']
    spring = scene.objects['月湾 · 四重行波']
    finial = scene.objects['照水楼 · 铜刹']
    summit = max((finial.matrix_world @ p.co for p in finial.data.vertices), key=lambda v:v.z)
    base = V((summit.x,summit.y,2.29))
    camera = scene.camera
    assert len(spring.data.shape_keys.key_blocks)==9
    probes = [len(spring.data.vertices)//2+i for i in (0,7,65)]
    grove = [ob for ob in scene.objects if ob.get('plant')]
    kinds = Counter(ob['plant'] for ob in grove)
    assert set(kinds)==set('杨柳苇')
    assert all(ob.instance_type=='COLLECTION' and min(ob.scale)>0. for ob in grove)
    worst_root = max(abs(ob.location.z-height(ground,ob.location)) for ob in grove)
    courts = []
    for x,y,w,d in [(-24.06,-4.31,28.253,27.21),(2.85,-5.44,25.61,26.358),
                    (27.88,1.82,25.36,22.365)]:
        levels = [height(ground,V((x+w*(i/20.-.5),y+d*(j/20.-.5),0.)))
                  for i in range(21) for j in range(21)]
        courts.append([min(levels),max(levels)])
    clearance = 1e3
    margin = 1.
    levels = []
    crowns = {}
    instances = {}
    feature = {}
    heading = []
    for f in range(scene.frame_start, scene.frame_end+1):
        scene.frame_set(f)
        eye = camera.matrix_world.translation
        heading.append(degrees(camera.rotation_euler.z))
        clearance = min(clearance, eye.z-height(ground,eye))
        for point in (summit,base):
            v = world_to_camera_view(scene, camera, point)
            assert v.z>0.
            margin = min(margin,v.x,1.-v.x,v.y,1.-v.y)
        if (f-1)%13 and f!=216:
            continue
        graph = bpy.context.evaluated_depsgraph_get()
        water = spring.evaluated_get(graph)
        levels.append([water.data.vertices[i].co.z for i in probes])
        count = Counter()
        sampled = set()
        for item in graph.object_instances:
            if not item.is_instance:
                continue
            ob = item.object
            name = ob.name
            if not ob.get('plant'):
                continue
            count[ob['plant']] += 1
            if name in sampled:
                continue
            if name not in feature:
                feature[name] = max(ob.data.vertices, key=lambda v:v.co.z).index
            crowns.setdefault(name, []).append(ob.data.vertices[feature[name]].co.x)
            sampled.add(name)
        assert count==kinds, (count,kinds)
        instances[f] = sum(count.values())
    delta = [b-a for a,b in zip(heading,heading[1:])]
    result = dict(shot='oasis',frames=scene.frame_end-scene.frame_start+1,
                  min_camera_clearance_m=clearance, min_tower_frame_margin=margin,
                  yaw_step_deg=[min(delta),max(delta)], court_ground_ranges_m=courts, max_root_elevation_error_m=worst_root,
                  plants=dict(kinds),
                  wind_probes=len(instances), water_excursion_m=[max(p)-min(p) for p in zip(*levels)],
                  leaf_x_range_local_m={n:max(q)-min(q) for n,q in sorted(crowns.items())})
    assert clearance>.41 and margin>.03 and worst_root<.075, result
    assert 0.<min(delta)<max(delta)<.3, result
    assert all(-.458<lo<hi<1.755 for lo,hi in courts), result
    assert all(.005<r<.099 for r in result['water_excursion_m']), result
    assert min(result['leaf_x_range_local_m'].values())>.02, result
    return result


def verify(scene):
    shot = scene['dh_shot']
    if shot=='oasis':
        return verify_oasis(scene)
    result = dict(shot=shot, frames=scene.frame_end-scene.frame_start+1)
    ground = scene.objects['沙岗 · 近脊和商路']
    camera = scene.camera
    feet = [ob for ob in scene.objects if ob.get('sole')]
    result['feet'] = len(feet)
    necks = [ob for ob in scene.objects if ob.name.endswith(' · 颈和笼头')]
    joints = [(ob, scene.objects[ob.name.replace(' · 掌',' · 胫')]) for ob in feet]
    stance_points = {}
    ropes = [ob for ob in scene.objects if ob.name.endswith(' · 牵绳')]
    walk = shot == 'dunes'
    if walk:
        assert len(joints)==20 and len(necks)==5 and len(ropes)==4
    min_clearance = 500.
    max_slide = max_gap = max_joint = max_bottom = max_rope = 0.
    margin = 1.
    count = 0
    last = {}
    travel = []
    nose = V((1.798, 0., 2.148))-V((.712, 0., 1.402))
    for f in range(scene.frame_start, scene.frame_end+1):
        scene.frame_set(f)
        t = (f-1)/scene.render.fps
        cam = camera.matrix_world.translation
        if not walk:
            # These 216 positions are well outside the impression masks. A conservative
            # bound includes the relief, the rim height and linear interpolation error.
            bound = cam.z - float(near(cam.x, cam.y)) - .04
            min_clearance = min(min_clearance, bound)
            continue
        min_clearance = min(min_clearance, cam.z-height(ground, cam))
        for ob in necks:
            p = ob.matrix_world @ nose
            view = world_to_camera_view(scene, camera, p)
            assert view.z>0
            margin = min(margin, view.x, 1.-view.x, view.y, 1.-view.y)
        for ob in ropes:
            k = int(ob.name.split(' ')[1])
            prev = scene.objects['旅驼 %02d · 驼鞍'%(k-1)]
            end = ob.matrix_world @ V((0., 0., 1.))
            target = prev.matrix_world @ V((-.635, .316, 1.664))
            max_rope = max(max_rope, (target-end).length)
        for foot, shin in joints:
            _, phase, period, _, _, _ = foot['stride']
            pad = foot.matrix_world.translation.copy()
            gap = pad.z-height(ground, pad)
            max_bottom = max(max_bottom, -gap)
            ankle = foot.matrix_world @ V((0., 0., .093))
            end = shin.matrix_world @ V((0., 0., 1.))
            max_joint = max(max_joint, (end-ankle).length)
            if (t/period+phase)%1 <= STANCE:
                count += 1
                stance_points.setdefault(foot.name, pad)
                max_slide = max(max_slide, (stance_points[foot.name]-pad).length)
                max_gap = max(max_gap, abs(gap))
            else:
                stance_points.pop(foot.name, None)
            if foot.name in last:
                travel.append((last[foot.name]-pad).length)
            last[foot.name] = pad
    result['min_camera_clearance_m'] = min_clearance
    assert min_clearance>.16, result
    if walk:
        result.update(stance_samples=count, max_sole_error_m=max_gap, max_burial_m=max_bottom,
                      max_ankle_gap_m=max_joint, max_slide_m=max_slide, max_rope_error_m=max_rope,
                      max_step_advance_m=max(travel), min_nose_frame_margin=margin)
        assert max_gap<.009 and max_bottom<.009 and max_slide<.0001, result
        assert max_joint<.0001 and max_rope<.0001, result
        assert margin>.03 and .05<max(travel)<.225, result
    else:
        keys = ground.data.shape_keys.key_blocks
        result['min_camera_clearance_bound_m'] = result.pop('min_camera_clearance_m')
        result['end_fill'] = [k.value for k in list(keys)[1:]]
        end_z = [height(ground, V((x, y, 0.))) for x, y in [(-2.083, -8.248), (-1.601, -7.624)]]
        scene.frame_set(1)
        result['start_fill'] = [k.value for k in list(keys)[1:]]
        start_z = [height(ground, V((x, y, 0.))) for x, y in [(-2.083, -8.248), (-1.601, -7.624)]]
        result['impression_recovery_m'] = [e-a for e, a in zip(end_z, start_z)]
        assert min(result['impression_recovery_m'])>.01, result
        assert result['start_fill']==[0., 0.] and result['end_fill']==[1., 1.], result
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('file', type=Path)
    args = p.parse_args()
    check_cloud()
    project(args.file)
    bpy.ops.wm.open_mainfile(filepath=str(args.file.resolve()), load_ui=False, use_scripts=False)
    assert not bpy.utils.blend_paths(absolute=True, packed=False)
    scene = bpy.context.scene
    assert scene.render.fps == 24 and (scene.frame_start, scene.frame_end) == (1, 216)
    print(json.dumps(verify(scene), ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
