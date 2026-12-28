"""Project the arm and ankle masks and sample forearm/wrist angular velocity.

Use after fit.py. An overlap of two projected masks is different from mesh
intersection. This measurement is camera-dependent and has no visibility test.
"""
import argparse
from ..access import check_cloud, project, study
from hashlib import sha256
import json
from pathlib import Path

import bpy
import cv2
import numpy as np

from . import pose
from .fit import BODY, SILK, HANDS, points

WIDTH, HEIGHT = 960, 540


def subset(obj, selection):
    """Keep triangles with all three vertices in the specified rest region."""
    mesh = obj.data
    mesh.calc_loop_triangles()
    triangles = np.empty((len(mesh.loop_triangles), 3), dtype='i')
    mesh.loop_triangles.foreach_get('vertices', triangles.ravel())
    if selection is not None:
        triangles = triangles[np.all(selection[triangles], axis=1)]
    ids, remap = np.unique(triangles.ravel(), return_inverse=True)
    return obj, ids, remap.reshape(-1, 3)


def regions(scene):
    objects = scene.objects
    arm = objects[HANDS + 'L']
    sleeve = objects[BODY + '短袖 R']
    leg = objects[BODY + '足 L']
    train = objects[SILK + '檀金']
    delta = points(arm) - np.asarray(pose.WRIST['L'])
    forward = np.array((pose.PALM['L'] - pose.WRIST['L']).normalized())
    hand = np.linalg.norm(delta, axis=1) < .188
    distance = np.linalg.norm(points(leg) - np.asarray(pose.ANKLE['L']), axis=1)
    return {
        'hand': subset(arm, hand & (delta @ forward > .004)),
        'digits': subset(arm, hand & (delta @ forward > .092)),
        'sleeve': subset(sleeve, None),
        'red': subset(sleeve, np.arange(len(sleeve.data.vertices)) // 60 >= 18),
        'ankle': subset(leg, distance < .047),
        'foot': subset(leg, distance < .202),
        'train': subset(train, None),
    }


def projection(dg, clip, region):
    obj, ids, tris = region
    current = obj.evaluated_get(dg)
    m = np.array(clip @ current.matrix_world, dtype='f')
    xyz = points(current)[ids]
    uvw = xyz @ m[[0, 1, 3], :3].T + m[[0, 1, 3], 3]
    half = np.array([WIDTH * .5, HEIGHT * .5])
    xy = np.rint((uvw[:, :2] / uvw[:, 2:] + 1) * half).astype('i')
    mask = np.zeros((HEIGHT, WIDTH), np.uint8)
    for tri in xy[tris]:
        cv2.fillConvexPoly(mask, tri, 1)
    return mask


def coverage(scene):
    parts = regions(scene)
    pairs = [('hand', 'sleeve'), ('digits', 'red'), ('digits', 'sleeve'),
             ('ankle', 'train'), ('foot', 'train')]
    rows = []
    for f in range(49, 122):
        scene.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        cam = scene.camera
        clip = cam.calc_matrix_camera(dg, x=WIDTH, y=HEIGHT) @ cam.matrix_world.inverted()
        masks = {k: projection(dg, clip, region) for k, region in parts.items()}
        row = {'frame': f}
        for part, other in pairs:
            overlap = cv2.countNonZero(cv2.bitwise_and(masks[part], masks[other]))
            area = cv2.countNonZero(masks[part])
            row[part + '_' + other] = round(overlap / area, 4) if area else None
            row[part + '_px'] = area
        rows.append(row)
    return rows


def angular(scene):
    """Shortest rotation between consecutive frames, expressed in degrees/s."""
    rig = scene.objects['飞天 · 拈花']
    previous, velocity, rows = {}, {}, []
    for f in range(103, 148):
        scene.frame_set(f)
        active = rig.evaluated_get(bpy.context.evaluated_depsgraph_get())
        row = {'frame': f}
        for name in ('Lower.L', 'Wrist.L'):
            bone = active.pose.bones[name]
            absolute = (active.matrix_world @ bone.matrix).to_quaternion()
            for space, q in (('joint', bone.rotation_quaternion.copy()), ('world', absolute)):
                q.normalize()
                k = space + '_' + name
                if k in previous:
                    delta = q @ previous[k].inverted()
                    delta.normalize()
                    if delta.w < 0:
                        delta.negate()
                    xyz = np.degrees(np.array(delta.to_exponential_map(), float)) * scene.render.fps
                    row[k + '_deg_s'] = round(float(np.linalg.norm(xyz)), 5)
                    if k in velocity:
                        accel = (xyz - velocity[k]) * scene.render.fps
                        row[k + '_deg_s2'] = round(float(np.linalg.norm(accel)), 4)
                    velocity[k] = xyz
                previous[k] = q
        rows.append(row)
    return rows[2:]


def inspect_images():
    """Compare packed PNGs to fresh instances generated from these sources."""
    from . import ink, fresco

    expected = {
        '十四褶 · 小团窠': lambda: ink.embroidery('十四褶 · 小团窠', True),
        '披帛 · 穿珠莲': lambda: ink.embroidery('披帛 · 穿珠莲', False),
        '画壁 · 持莲原设色': fresco.mural_image,
        '画壁 · 泥层裂线': fresco.losses,
    }
    packed = {i.name: i for i in bpy.data.images if i.packed_file}
    if packed.keys() != expected.keys():
        raise ValueError('Unexpected set of packed images')
    images = {}
    for name, build in expected.items():
        ref = packed[name]
        data = ref.packed_file.data
        fresh = build()
        identical = data == fresh.packed_file.data
        images[name] = {'bytes': len(data), 'sha256': sha256(data).hexdigest(),
                        'size': list(ref.size), 'identical': identical}
        bpy.data.images.remove(fresh)
        if not identical:
            raise ValueError('Image differs from the source generator ' + name)
    return images


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('take')
    ap.add_argument('--reopen', type=Path, required=True)
    ap.add_argument('--images-only', action='store_true')
    args = ap.parse_args()
    check_cloud()
    project(args.reopen)
    if Path(args.take).name != args.take or args.take in ('', '.', '..'):
        ap.error('Supply a take name without slashes.')
    output = study('flight',args.take)
    output.mkdir(exist_ok=True, parents=True)
    cv2.setNumThreads(1)
    bpy.ops.wm.open_mainfile(filepath=str(args.reopen.resolve()), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 1
    record = {'project_sha256': sha256(args.reopen.read_bytes()).hexdigest()}
    if args.images_only:
        record.update(images=inspect_images(), external_files=list(bpy.utils.blend_paths(packed=False)),
                      libraries=len(bpy.data.libraries), embedded_scripts=len(bpy.data.texts))
        filename = 'textures.json'
    else:
        record.update(resolution=[WIDTH, HEIGHT], coverage=coverage(scene),
                      frames=angular(scene))
        filename = 'inspection.json'
    with (output / filename).open('x') as fp:
        json.dump(record, fp, ensure_ascii=False, indent=2)
        fp.write('\n')


if __name__ == '__main__':
    main()
