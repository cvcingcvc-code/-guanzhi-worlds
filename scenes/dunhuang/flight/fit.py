"""Check the deformed meshes, how they fit the wall and the camera gate."""
import argparse
from ..access import check_cloud, project, study
from hashlib import sha256
import json
from pathlib import Path
from time import perf_counter

import bpy
from mathutils.bvhtree import BVHTree
import numpy as np

from . import build, pose, silk

BODY = '持莲 · '
SILK = '披帛 · '
SKIRT = BODY + '十四褶长裙'
HANDS = BODY + '手臂与指 '
# Permitted stitched zones, in panel rows, counted from the root at 0.
SEAMS = {
    SKIRT: {'斜襟': 6, '璎珞与束带': 3, '结': 3, SILK + '檀金': 2},
    SILK + '绯霞': {'斜襟': 5, '璎珞与束带': 5, '石绿领': 5, '颈': 2},
    SILK + '碧烟': {'手臂与指 R': 2, '臂钏 R': 2},
    SILK + '檀金': {'结': 4, '璎珞与束带': 3, '斜襟': 3, '十四褶长裙': 2},
}


def points(obj):
    p = np.empty((len(obj.data.vertices), 3), dtype=np.float32)
    obj.data.vertices.foreach_get('co', p.ravel())
    if not np.all(np.isfinite(p)):
        raise ValueError(obj.name + ' coordinates')
    return p


def bounds(scene, meshes, dg):
    """Return projected extrema and a conservative clearance to the wall."""
    render = scene.render
    cam = scene.camera
    proj = cam.calc_matrix_camera(dg, x=render.resolution_x, y=render.resolution_y)
    clip = proj @ cam.matrix_world.inverted()
    wall = scene.objects['画壁 · 设色']
    nearest = float(points(wall.evaluated_get(dg))[:, 1].min())
    furthest = -10.
    gate = {}
    root = scene.objects['飞天 · 从壁上出入']
    for key, obj in meshes.items():
        actual = obj.evaluated_get(dg)
        matrix = np.asarray(actual.matrix_world, dtype='f')
        if not np.allclose(np.array(root.matrix_world), matrix):
            raise ValueError('Inconsistent local space ' + key)
        p = points(actual)
        furthest = max(furthest, float((p @ matrix[1, :3]).max() + matrix[1, 3]))
        m = np.asarray(clip @ actual.matrix_world, dtype='f')
        xyw = p @ m[[0, 1, 3], :3].T + m[[0, 1, 3], 3]
        if np.min(xyw[:, 2]) <= 0:
            raise ValueError('Mesh behind lens ' + key)
        uv = .5 + .5 * xyw[:, :2] / xyw[:, 2:]
        gate[key] = [round(float(x), 4) for x in np.r_[uv.min(0), uv.max(0)]]
    return gate, round(1000. * (nearest - furthest), 3)


def shoulders(meshes):
    """Only treat the proximal segment inside the sleeve as a sewn join."""
    inside = {}
    for side in 'RL':
        mesh = meshes[HANDS + side].data
        centers = np.empty((len(mesh.polygons), 3), dtype='f')
        mesh.polygons.foreach_get('center', centers.ravel())
        inside[side] = np.linalg.norm(centers - np.array(pose.SHOULDER[side]), axis=1) < .125
    return inside


def overlaps(meshes, dg, inside, petals, f):
    """Triangle contacts in local metres. All objects share one parent matrix."""
    geometry = {k: BVHTree.FromObject(obj, dg) for k, obj in meshes.items()}
    contacts, inspect = {}, []
    for name, limits in SEAMS.items():
        columns = 112 if name == SKIRT else 14
        for target, bvh in geometry.items():
            hits = geometry[name].overlap(bvh)
            if not hits:
                continue
            low, high = min(hits)[0] // columns, max(hits)[0] // columns
            key = name + ' / ' + target
            contacts[key] = (low, high)
            if high > limits.get(target.removeprefix(BODY), -1):
                inspect.append(key)
    for side in 'RL':
        arm = HANDS + side
        for target, bvh in geometry.items():
            if (target == arm or target.startswith(SILK) or
                    target in (BODY + '臂钏 ' + side, BODY + '短袖 ' + side)):
                continue
            hits = geometry[arm].overlap(bvh)
            if target.removeprefix(BODY) in ('斜襟', '璎珞与束带', '石绿领'):
                hits = [(a, b) for a, b in hits if not inside[side][a]]
            if hits:
                key = arm + ' / ' + target
                contacts[key] = len(hits)
                if side != 'R' or target != BODY + '初华':
                    inspect.append(key)
    inv = meshes[SKIRT].matrix_world.inverted()
    for obj in petals:
        if obj.hide_render or obj['release'] >= f:
            continue
        m = inv @ obj.matrix_world
        vertices = [m @ v.co for v in obj.data.vertices]
        polygons = [p.vertices[:] for p in obj.data.polygons]
        bvh = BVHTree.FromPolygons(vertices, polygons)
        for target, other in geometry.items():
            hits = bvh.overlap(other)
            if hits:
                key = obj.name + ' / ' + target
                contacts[key] = len(hits)
                if target != BODY + '初华' or f - obj['release'] > 6:
                    inspect.append(key)
        geometry[obj.name] = bvh
    # Missing contact at a stitch or stem would allow a floating object.
    for source, target in ((SKIRT, '斜襟'), (SILK + '绯霞', '斜襟'),
                           (SILK + '碧烟', '臂钏 R'), (SILK + '檀金', '结'),
                           (HANDS + 'R', '初华')):
        key = source + ' / ' + BODY + target
        if key not in contacts:
            inspect.append('detached ' + key)
    return contacts, inspect


def inspect_camera(scene, dg):
    """Project the four camera corners through both Y bounds of the wall."""
    wall = scene.objects['画壁 · 设色'].evaluated_get(dg)
    box = np.array(wall.bound_box)
    minimum, maximum = box.min(axis=0), box.max(axis=0)
    cam = scene.camera
    room = []
    for corner in cam.data.view_frame(scene=scene):
        ray = cam.matrix_world.to_quaternion() @ corner
        for plane in (minimum[1], maximum[1]):
            pt = cam.location + ray * float((plane - cam.location.y) / ray.y)
            room.extend((pt.x-minimum[0], maximum[0]-pt.x,
                         pt.z-minimum[2], maximum[2]-pt.z))
    return round(1000.*min(room), 3)


def millimetres(point):
    return [round(1000.*value, 3) for value in point]


def pose_record(scene, dg):
    rig = scene.objects['飞天 · 拈花'].evaluated_get(dg)

    def at(bone, p):
        b = rig.pose.bones[bone]
        return rig.matrix_world @ b.matrix @ b.bone.matrix_local.inverted() @ p

    points = {'heart': at('Heart', pose.CHEST), 'head': at('Face', pose.HEAD),
              'lotus': at('Wrist.R', pose.FLOWER)}
    for side in 'RL':
        points['palm.' + side] = at('Wrist.' + side, pose.PALM[side])
        points['ankle.' + side] = at('Ankle.' + side, pose.ANKLE[side])
    pin_errors = {}
    for name, (bone, origin, *_) in silk.STREAMS.items():
        obj = scene.objects[SILK+name].evaluated_get(dg)
        verts = obj.data.vertices
        # The small built-in ripple lifts this midpoint slightly off the pin.
        midpoint = obj.matrix_world @ ((verts[0].co + verts[14].co) * .5)
        pin_errors[name] = round(1000. * (midpoint - at(bone, origin)).length, 3)
        points[name] = obj.matrix_world @ verts[-8].co
    cam = scene.camera
    points['camera'] = cam.matrix_world.translation
    return {
        'position_mm': {key: millimetres(v) for key, v in points.items()},
        'root_edge_offset_mm': pin_errors,
        'focus_m': round(cam.data.dof.focus_distance, 6),
        'f_stop': round(cam.data.dof.aperture_fstop, 4),
        'wall_border_mm': inspect_camera(scene, dg),
    }


def aggregate(marks):
    tracking = {}
    for name in marks[0]['position_mm']:
        path = np.array([row['position_mm'][name] for row in marks])
        speeds = np.linalg.norm(np.diff(path, axis=0), axis=1)
        idx = int(np.argmax(speeds))
        tracking[name] = {'step_mm': round(float(speeds[idx]), 3),
                          'from_frame': marks[idx]['frame'], 'to_frame': marks[idx+1]['frame']}
    gate = {}
    for obj in ('脸', '双环髻', '花钿与耳坠', '初华', '手臂与指 L', '手臂与指 R'):
        boxes = np.array([r['gate'][BODY + obj] for r in marks])
        gate[obj] = np.r_[boxes[:, :2].min(0), boxes[:, 2:].max(0)].tolist()
    return {'largest_motion_per_step': tracking, 'gate': gate,
            'minimum_wall_border_mm': min(x['wall_border_mm'] for x in marks),
            'maximum_root_edge_offset_mm': {
                name: max(x['root_edge_offset_mm'][name] for x in marks) for name in silk.STREAMS}}


def run(scene, frames):
    keys = scene.objects[SKIRT].data.shape_keys
    assert keys.key_blocks[-1].frame > keys.key_blocks[0].frame
    actor = {o.name: o for o in scene.objects
             if o.type == 'MESH' and o.name.startswith((BODY, SILK))}
    inside = shoulders(actor)
    petals = [o for o in scene.objects if o.name.startswith('散华 · ')]
    report = []
    for f in frames:
        scene.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        gate, clearance = bounds(scene, actor, dg)
        contacts, inspect = overlaps(actor, dg, inside, petals, f)
        row = {'frame': f, 'shape_t': keys.eval_time, 'gate': gate,
               'wall_mm': clearance, 'contacts': contacts, 'inspect': inspect}
        row.update(pose_record(scene, dg))
        if row['wall_border_mm'] < 0 or clearance <= 0:
            inspect.append('wall')
        report.append(row)
        if not f % 12 or inspect:
            print(f, clearance, *inspect, flush=True)
    return report


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('take')
    ap.add_argument('--step', type=int, default=6)
    ap.add_argument('--reopen', type=Path)
    args = ap.parse_args()
    check_cloud()
    dest = study('flight',args.take)
    start = perf_counter()
    if args.reopen:
        project(args.reopen)
        bpy.ops.wm.open_mainfile(filepath=str(args.reopen.resolve()), load_ui=False, use_scripts=False)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        build(bpy.context.scene, 'flight', preview=True)
    if not 1 <= args.step <= 287:
        ap.error('Use a step between 1 and 287 frames.')
    frames = sorted(set(range(1, 289, args.step)) | {288})
    files = sorted(set(bpy.utils.blend_paths(absolute=True, packed=False)))
    marks = run(bpy.context.scene, frames)
    summary = {'step': args.step, 'frames': len(marks), 'external_files': files,
               'minimum_wall_mm': min(x['wall_mm'] for x in marks),
               'needs_inspection': [x['frame'] for x in marks if x['inspect']],
               'seconds': round(perf_counter() - start, 3)}
    summary.update(aggregate(marks))
    summary['blender'] = bpy.app.version_string
    summary['project_sha256'] = sha256(args.reopen.read_bytes()).hexdigest() if args.reopen else None
    summary['libraries'] = len(bpy.data.libraries)
    summary['packed_images'] = sorted(i.name for i in bpy.data.images if i.packed_file)
    print(summary)
    dest.mkdir(exist_ok=True, parents=True)
    with (dest / 'fit.json').open('x') as fp:
        json.dump({'summary': summary, 'samples': marks}, fp, ensure_ascii=False)


if __name__ == '__main__':
    main()
