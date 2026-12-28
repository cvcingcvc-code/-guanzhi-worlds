#!/usr/bin/env python3
"""Read-only N04 rebuild comparison. No scene creation, rendering or project saves."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys

sys.dont_write_bytecode = True
for limit in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[limit] = '1'

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from coordination.protocol import MURAL, canonical, decode, digest, require
from coordination.relay import atomic, guard, load

ARCHIVE = ROOT/'showcase/dunhuang/projects'
RECORDS = ROOT/'evidence/dunhuang'
REFERENCE = RECORDS/'within/N04'
RESTORE = ROOT/'build/dunhuang/restore'
FRAME = 61


def local(path):
    require(path.resolve() == path and path.is_file(), 'expected an unlinked project file')
    return path


def sha(path):
    with local(path).open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def catalogue():
    """Only the seven feature sources. No Blender import or scene evaluation."""
    records = {}
    for shot, end in MURAL.items():
        name = shot+'.blend'
        meta = load(RECORDS/'projects'/(shot+'.json'))
        path = local(ARCHIVE/name)
        require(meta['shot'] == shot and meta['project'] == name and meta['frames'] == [1, end]
                and meta['fps'] == 24 and meta['engine'] == 'CYCLES' and meta['frame_size'] == [1920, 1080]
                and meta['auto_scripts'] == meta['external_paths'] == 0 and meta['bytes'] == path.stat().st_size
                and meta['sha256'] == sha(path), 'archive or receipt mismatch for '+shot)
        records[shot] = {k: meta[k] for k in ('sha256', 'frames', 'bytes', 'camera', 'fps')}
    return records


def sources():
    """Compare the current files against the named N04 working copy, without importing it."""
    snapshot = load(RECORDS/'within/sources-water.json')['N04']
    base = ROOT/'scenes/dunhuang/within'
    recorded = snapshot['within']
    require(recorded and all(Path(k).name == k and k.endswith('.py') for k in recorded),
            'unexpected module name in source index')
    current = {k: sha(base/k) for k in recorded}
    return dict(modules=len(current), index_sha256=digest(canonical(recorded)),
                current_sha256=digest(canonical(current)),
                changed=sorted(k for k in recorded if current[k] != recorded[k]),
                entry_sha256=sha(ROOT/'scripts/dunhuang.py'))


def receipt(directory):
    rows = [decode(line) for line in local(directory/'frames.jsonl').read_bytes().splitlines()]
    by_frame = {r['frame']: r for r in rows}
    require(len(rows) == len(by_frame) and FRAME in by_frame and all(
        type(f) is int and 1 <= f <= MURAL['dusk'] and r['file'] == f'dusk-{f:04d}.png'
        for f, r in by_frame.items()), 'missing or malformed frame record')
    return by_frame


def compare_pixels(a, b, rebuild_dir):
    from PIL import Image
    import numpy as np
    pixels = []
    for directory, row in ((REFERENCE, a), (rebuild_dir, b)):
        path = local(directory/row['file'])
        require(sha(path) == row['sha256'], 'PNG file differs from its receipt')
        with Image.open(path) as image:
            require(image.format == 'PNG' and image.mode == 'RGB' and image.size == (704, 396),
                    'expected 704 x 396 RGB PNG')
            require(digest(image.tobytes()) == row['rgb'], 'decoded pixels differ from their receipt')
            pixels.append(np.asarray(image, dtype=np.int16))
    diff = np.abs(pixels[0] - pixels[1])
    return dict(size=[704, 396], reference_rgb=a['rgb'], rebuild_rgb=b['rgb'],
                reference_png=a['sha256'], rebuild_png=b['sha256'],
                changed_pixels=int(np.any(diff, axis=2).sum()), max_channel_error=int(diff.max()),
                mean_channel_error=float(diff.mean()))


def update_array(h, items, name, width=1, dtype='i4'):
    import numpy as np
    data = np.empty(len(items)*width, dtype=dtype)
    items.foreach_get(name, data)
    h.update(canonical([name, len(items), width, dtype]))
    h.update(data)


def geometry(data):
    vertices, faces, shapes = (hashlib.sha256() for _ in range(3))
    blocks = 0
    for m in sorted(data.meshes, key=lambda m: m.name):
        vertices.update(canonical(m.name))
        update_array(vertices, m.vertices, 'co', 3, 'f4')
        faces.update(canonical([m.name, [s.name for s in m.materials]]))
        update_array(faces, m.edges, 'vertices', 2)
        update_array(faces, m.loops, 'vertex_index')
        for prop in ('loop_start', 'loop_total', 'material_index'):
            update_array(faces, m.polygons, prop)
        if m.shape_keys:
            for key in m.shape_keys.key_blocks:
                blocks += 1
                shapes.update(canonical([m.name, key.name, key.relative_key.name,
                                         key.slider_min, key.slider_max]))
                update_array(shapes, key.data, 'co', 3, 'f4')
    return dict(vertex_sha256=vertices.hexdigest(), topology_slots_sha256=faces.hexdigest(),
                shape_sha256=shapes.hexdigest(), shape_blocks=blocks, shape_sets=len(data.shape_keys),
                faces=sum(len(m.polygons) for m in data.meshes))


def owners(sc, data):
    for ob in sc.objects:
        yield 'camera' if ob == sc.camera else 'object', ob.name, ob
    yield 'camera', sc.camera.name+'/lens', sc.camera.data
    for key in data.shape_keys:
        yield 'shape', key.name, key
    for mat in data.materials:
        if mat.node_tree:
            yield 'material', mat.name, mat.node_tree


def bags(data):
    for action in sorted(data.actions, key=lambda a: a.name):
        for layer in action.layers:
            for i, strip in enumerate(layer.strips):
                for bag in strip.channelbags:
                    yield action.name, layer.name, i, bag


def animation(sc, data):
    """Follow every 4.5 channel bag to the actual slot bound to each target."""
    groups, bindings = {}, {}
    for category, label, owner in sorted(owners(sc, data), key=lambda item: item[:2]):
        ad = owner.animation_data
        if not ad:
            continue
        require(not ad.drivers and not ad.nla_tracks, 'expected keyed actions only')
        if ad.action:
            require(ad.action_slot, 'no active action slot on '+label)
            key = (ad.action.name, ad.action_slot_handle)
            bindings.setdefault(key, []).append((category, label, ad.action_slot.identifier))
    seen = set()
    for name, layer, i, bag in bags(data):
        key = (name, bag.slot_handle)
        require(key in bindings, 'unbound animation slot '+str(key))
        seen.add(key)
        targets = bindings[key]
        category = targets[0][0]
        result = groups.setdefault(category, dict(owners=[], curves=0, points=0, hashes=[]))
        result['owners'].extend(label for _, label, _ in targets)
        h = hashlib.sha256(canonical([targets, key, layer, i]))
        for c in sorted(bag.fcurves, key=lambda c: (c.data_path, c.array_index)):
            require(not c.modifiers and not c.sampled_points and c.keyframe_points, 'non-keyed curve')
            if category == 'camera' and c.data_path == 'lens':
                result['lens_mm'] = [list(pt.co) for pt in c.keyframe_points]
            if category == 'material' and targets[0][1] == '画中 · 入夜 · petal':
                result['petal_gain'] = [list(pt.co) for pt in c.keyframe_points]
            result['curves'] += 1
            result['points'] += len(c.keyframe_points)
            h.update(canonical([c.data_path, c.array_index, c.extrapolation, c.mute, c.auto_smoothing]))
            for attr in ('co', 'handle_left', 'handle_right'):
                update_array(h, c.keyframe_points, attr, 2, 'f4')
            h.update(canonical([(p.interpolation, p.easing, p.handle_left_type, p.handle_right_type)
                                for p in c.keyframe_points]))
        result['hashes'].append(h.hexdigest())
    require(seen == set(bindings) and {k[0] for k in seen} == {a.name for a in data.actions},
            'unaccounted action or slot')
    for label, values in groups.items():
        values['bags'] = len(values['hashes'])
        values['sha256'] = digest(canonical(values.pop('hashes')))
        if label not in ('material', 'camera'):
            del values['owners']
    return groups


def camera(cam):
    return dict(camera=cam.name, eye=list(cam.location), euler=list(cam.rotation_euler),
                lens=cam.data.lens, focus=cam.data.dof.focus_distance)


def samples(sc, data, logs):
    """Check real camera receipts and scene evaluation at the same twelve source frames."""
    import bpy
    objects = sorted(sc.objects, key=lambda ob: ob.name)
    animated = sorted((m for m in data.materials if m.node_tree and m.node_tree.animation_data and
                       m.node_tree.animation_data.action), key=lambda m: m.name)
    sockets = [(m.name, n.name, i, sock) for m in animated for n in m.node_tree.nodes
               for i, sock in enumerate(n.inputs) if sock.type in ('VALUE', 'VECTOR', 'RGBA')]
    shape_objects = [ob for ob in objects if ob.type == 'MESH' and ob.data.shape_keys]
    snapshots = {}
    for f, row in sorted(logs.items()):
        sc.frame_set(f)
        cam = camera(sc.camera)
        require(all(row[k] == v for k, v in cam.items()), 'camera disagrees with take at frame '+str(f))
        graph = bpy.context.evaluated_depsgraph_get()
        h = hashlib.sha256()
        for ob in shape_objects:
            h.update(canonical(ob.name))
            update_array(h, ob.evaluated_get(graph).data.vertices, 'co', 3, 'f4')
        pose = [(o.name, o.parent.name if o.parent else None, o.data.name if o.data else None,
                 [list(v) for v in o.matrix_world]) for o in objects]
        colours = [(m, name, i, s.default_value if s.type == 'VALUE' else list(s.default_value))
                   for m, name, i, s in sockets]
        snapshots[str(f)] = dict(camera=cam, object_sha256=digest(canonical(pose)),
                                 material_inputs_sha256=digest(canonical(colours)),
                                 deformed_vertices_sha256=h.hexdigest())
    return dict(frames=sorted(logs), pose_and_colour_sha256=digest(canonical(snapshots)),
                sample_61=snapshots['61'], deformed_meshes=len(shape_objects))


def inspect(path, meta, logs):
    import bpy
    from scripts import dunhuang as job
    require(sha(path) == meta['blend_sha256'], 'project differs from capture')
    sc = job.reopen(path)  # project() checks the path. UI and embedded scripts are disabled.
    data = bpy.data
    require(sc['dh_shot'] == 'dusk' and sc.get('dh_mural') and sc.render.fps_base == 1 and
            [sc.frame_start, sc.frame_end] == [1, 168], 'expected the mural night lamp')
    require(not data.libraries and not bpy.utils.blend_paths(absolute=True, packed=False)
            and not any(t.use_module for t in data.texts), 'linked resource or autorun script')
    require(all(im.packed_file and min(im.size) > 0 for im in data.images
                if im.source in ('FILE', 'MOVIE', 'SEQUENCE', 'TILED')), 'external image')
    saved = dict(bytes=path.stat().st_size, sha256=meta['blend_sha256'], frame=sc.frame_current,
                 lens=sc.camera.data.lens)
    require(all(meta[k] == v for k, v in job.signature(sc).items()), 'project differs from run receipt')
    sc.frame_set(FRAME)
    result = dict(signature=job.signature(sc), external_files=0, libraries=0, auto_scripts=0,
                  geometry=geometry(data), animation=animation(sc, data), sampled=samples(sc, data, logs))
    require(sha(path) == saved['sha256'], 'project changed during comparison')
    return saved, result


def verify(directory, index):
    from scenes.dunhuang.access import check_cloud
    check_cloud()
    cfg, rec = load(REFERENCE/'run.json'), load(directory/'run.json')
    original, trial = receipt(REFERENCE), receipt(directory)
    require(list(trial) == [FRAME] and len(original) == 12 and
            index['dusk']['sha256'] == cfg['blend_sha256'], 'unexpected project or interval')
    ignore = ('lens', 'blend_sha256')  # saved frame is 1 in the archive, 61 in the clean rebuild
    settings = {k: v for k, v in cfg.items() if k not in ignore}
    require(settings == {k: v for k, v in rec.items() if k not in ignore}, 'different capture settings')
    pixel = compare_pixels(original[FRAME], trial[FRAME], directory)
    a, src = inspect(ARCHIVE/'dusk.blend', cfg, original)
    b, dst = inspect(directory/'dusk.blend', rec, original)
    require(all(trial[FRAME][k] == v for k, v in dst['sampled']['sample_61']['camera'].items()),
            'rebuild camera receipt mismatch')
    mismatch = [k for k in src if src[k] != dst[k]]
    report = dict(catalogue=index, current_sources=sources(), archive=a, rebuilt=b, frame=FRAME, pixels=pixel,
                  rebuild_capture=trial[FRAME], settings=settings, archive_data=src,
                  differences=mismatch, passed=not mismatch and pixel['changed_pixels'] == 0)
    if mismatch:
        report['rebuilt_differences'] = {k: dst[k] for k in mismatch}
    atomic(directory/'verification.json', report)
    require(report['passed'], 'differences found, see verification.json')
    print(json.dumps(dict(passed=True, frame=FRAME, rgb=pixel['rebuild_rgb'],
                          animation=src['animation']), ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('target', choices=['catalogue', 'N04', 'N04a'])
    args = parser.parse_args()
    guard()
    require(Path.cwd().resolve() == ROOT, 'run at the project root')
    if os.nice(0) < 11:
        os.nice(11-os.nice(0))
    if args.target == 'catalogue':
        print(json.dumps(catalogue(), indent=2, ensure_ascii=False))
    else:
        rebuild_dir = RESTORE/args.target
        require(rebuild_dir.resolve() == rebuild_dir and rebuild_dir.is_dir(), 'expected a local rebuild')
        verify(rebuild_dir, catalogue())
