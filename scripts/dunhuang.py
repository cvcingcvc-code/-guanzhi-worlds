#!/usr/bin/env python3
"""Build, reopen and film a self-contained Dunhuang shot with bpy 4.5.17."""
import argparse
from contextlib import ExitStack
import fcntl
from pathlib import Path
import hashlib
import json
import os
import resource
import sys
import time
import tempfile

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "4")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import bpy
from PIL import Image
from scenes.dunhuang import stage
from coordination.relay import guard


def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def signature(sc):
    cam = sc.camera
    return dict(name=sc.name, shot=sc["dh_shot"], objects=len(sc.objects),
                camera=cam.name, lens=cam.data.lens, frames=[sc.frame_start, sc.frame_end],
                fps=sc.render.fps, engine=sc.render.engine, materials=sum(m.users > 0 for m in bpy.data.materials),
                actions=len(bpy.data.actions), meshes=len(bpy.data.meshes),
                vertices=sum(len(m.vertices) for m in bpy.data.meshes),
                textures=len([i for i in bpy.data.images if i.packed_file]),
                armatures=len(bpy.data.armatures))


def reopen(path):
    from scenes.dunhuang.access import project
    project(path)
    bpy.ops.wm.open_mainfile(filepath=str(path.resolve()), load_ui=False, use_scripts=False)
    sc = bpy.context.scene
    missing = list(bpy.utils.blend_paths(absolute=True, packed=False))
    if missing or bpy.data.libraries:
        raise ValueError(f"External dependencies {missing}")
    if not sc.camera or sc.render.engine != 'CYCLES' or sc.render.fps != 24:
        raise ValueError('Expected an active camera and 24 fps Cycles')
    return sc


def create(shot, preview=False):
    sc = stage.fresh(shot, 1 if shot == "probe" else 216)
    if shot == "probe":
        stage.probe(sc)
    elif shot in ('dunes', 'oasis', 'night'):
        from scenes.dunhuang import landscape
        landscape.build(sc, shot, preview=preview)
    elif shot=='flight':
        from scenes.dunhuang import flight
        sc.frame_end = 288
        flight.build(sc, shot, preview=preview)
    elif shot in ('shrine','lotus'):
        from scenes.dunhuang import cavern
        cavern.build(sc, shot, preview=preview)
    elif shot=='river':
        from scenes.dunhuang import river
        river.build(sc, preview=preview)
    elif shot in ('pond','bloom','revel','procession','dusk'):
        from scenes.dunhuang import within
        within.build(sc,shot,preview=preview)
    elif shot in ('joinery','cliff','eaves') or shot.startswith('bay'):
        from scenes.dunhuang import tower
        tower.build(sc, shot, preview=preview)
    else:
        from scenes.dunhuang import clay
        clay.build(sc, shot)
    sc.frame_set(1)
    bpy.context.view_layer.update()
    return sc


def configure(sc, width, samples, bounces, threads):
    r, c = sc.render, sc.cycles
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, width*9//16, 100
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGB'
    r.image_settings.color_depth = '8'
    r.image_settings.compression = 20
    r.threads_mode, r.threads = 'FIXED', threads
    r.use_persistent_data = True
    c.device = 'CPU'
    c.seed = stage.SEED
    c.use_animated_seed = False
    c.use_adaptive_sampling = False
    c.samples = samples
    c.max_bounces = bounces
    c.diffuse_bounces = min(bounces, 2)
    c.glossy_bounces = min(bounces, 2)
    # Mineral scenes use emissive pigments. Their thin contour lines are the signal.
    c.use_denoising = not sc.get('dh_mural',False)
    c.denoiser = 'OPENIMAGEDENOISE'
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 5


def frames(arg, sc):
    requested = []
    for piece in arg.split(','):
        items = [int(n) for n in piece.split(':')]
        if len(items) == 1:
            requested += items
        elif len(items) in (2, 3):
            a, b, *step = items
            requested += list(range(a, b+1, *step))
        else:
            raise ValueError(piece)
    if not requested or min(requested)<sc.frame_start or max(requested)>sc.frame_end:
        raise ValueError(f'Frame range must be within {sc.frame_start}..{sc.frame_end}')
    return list(dict.fromkeys(requested))


def commit_log(path, data):
    """Replacing one small manifest avoids partial JSON records after interruption."""
    with tempfile.NamedTemporaryFile('w', dir=path.parent, delete=False) as tmp:
        tmp.write(data)
        tmp.flush()
        os.fsync(tmp.fileno())
    os.replace(tmp.name, path)


def exclusive(stack, path):
    fp = stack.enter_context(path.open("a+"))
    try:
        fcntl.flock(fp, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError as error:
        raise RuntimeError(f"Render already active: {path}") from error


def output(directory, sc, seq, meta):
    receipt = directory/'run.json'
    if receipt.exists():
        if json.loads(receipt.read_text()) != meta:
            raise ValueError("Use a new output directory for changed settings")
    else:
        commit_log(receipt, json.dumps(meta, indent=2, ensure_ascii=False)+'\n')
    log = directory/'frames.jsonl'
    old = {}
    if log.exists():
        for row in log.read_text().splitlines():
            rec = json.loads(row)
            n = rec['frame']
            if n in old or rec['file'] != f'{meta["shot"]}-{n:04d}.png':
                raise ValueError("Frame records inconsistent")
            old[n] = rec
    for f in seq:
        dest = directory/f'{meta["shot"]}-{f:04d}.png'
        if f in old:
            if old[f]['sha256'] != sha(dest):
                raise ValueError(f'Changed frame {dest}')
            print("Verified", dest, flush=True)
            continue
        if dest.exists():
            raise FileExistsError(f'Unlogged frame {dest}, inspect before continuing')
        sc.frame_set(f)
        started = time.monotonic()
        tmp = directory/f'.{dest.stem}.working.png'
        if tmp.exists():
            raise FileExistsError(f'Preserve and inspect interrupted frame {tmp}')
        sc.render.filepath = str(tmp.resolve())
        bpy.ops.render.render(write_still=True)
        with Image.open(tmp) as im:
            assert im.size == (sc.render.resolution_x, sc.render.resolution_y)
            rgb = hashlib.sha256(im.convert("RGB").tobytes()).hexdigest()
        tmp.rename(dest)
        cam = sc.camera
        row = dict(frame=f, file=dest.name, sha256=sha(dest), rgb=rgb,
                   seconds=round(time.monotonic()-started, 3),
                   peak_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024, 1),
                   camera=cam.name, eye=list(cam.location), euler=list(cam.rotation_euler),
                   focus=cam.data.dof.focus_distance, lens=cam.data.lens)
        old[f] = row
        commit_log(log, ''.join(json.dumps(x, ensure_ascii=False)+'\n' for x in old.values()))
        print(f'{dest} · {row["seconds"]} s · peak {row["peak_mib"]} MiB', flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('shot')
    ap.add_argument('out', type=Path)
    source = ap.add_mutually_exclusive_group()
    source.add_argument('--blend', type=Path)
    source.add_argument('--save', action='store_true')
    ap.add_argument('--preview', action='store_true')
    ap.add_argument('--frames', default='1', help='1,108,216 or 1:24 or 1:216:6, inclusive')
    ap.add_argument('--width', default=640, type=int)
    ap.add_argument('--samples', default=4, type=int)
    ap.add_argument('--bounces', default=2, type=int)
    ap.add_argument('--threads', default=4, type=int)
    ap.add_argument('--film', action='store_true',
                    help='Balanced CPU denoising and fast prefilter for motion')
    args = ap.parse_args()
    guard()
    # Keep both project and frame outputs in this checkout's private build tree.
    if (not args.out.resolve().is_relative_to(ROOT/"build/dunhuang")
            or Path(args.shot).name!=args.shot or args.shot in ('.','..')):
        ap.error("Use a Dunhuang shot and a build/dunhuang/ output directory")
    if args.blend and not any(args.blend.resolve().is_relative_to(base) for base in (
            ROOT/'build/dunhuang', ROOT/'showcase/dunhuang/projects')):
        ap.error("Use a project from the current Dunhuang workspace")
    if bpy.app.version != (4, 5, 17):
        ap.error("Use the project's bpy 4.5.17 environment")
    if args.width < 16 or args.width % 16 or min(args.threads, args.samples)<1:
        ap.error('Use a positive multiple of 16 and positive thread/sample counts')
    out = args.out
    out.mkdir(parents=True, exist_ok=True)
    with ExitStack() as stack:
        exclusive(stack, out/'.render.lock')
        if args.width>=1920:
            lock_dir=ROOT/'build/dunhuang'
            lock_dir.mkdir(parents=True, exist_ok=True)
            exclusive(stack, lock_dir/'.cycles.lock')
        shoot(args, out)


def shoot(args, out):
    start = time.monotonic()
    path = args.blend
    if args.save:
        path = out/(args.shot+'.blend')
        if path.exists():
            raise FileExistsError('Use --blend to resume')
    sc = reopen(path) if args.blend else create(args.shot, args.preview)
    if sc.get("dh_geometry_proxy"):
        raise ValueError("Web geometry proxy cannot be rendered as a film shot")
    if sc["dh_shot"] != args.shot:
        raise ValueError('Mismatched shot')
    seq = frames(args.frames, sc)
    if args.save:
        configure(sc, 1920, 8, 3, 4)
        sc.frame_set(seq[0])
        sc.render.filepath = '//renders/'+args.shot+'-'
        sig = signature(sc)
        bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)
        sc = reopen(path)
        assert signature(sc) == sig, "Reopened scene has changed"
    configure(sc, args.width, args.samples, args.bounces, args.threads)
    if args.film:
        sc.cycles.denoising_prefilter = 'FAST'
        sc.cycles.denoising_quality = 'BALANCED'
    meta = dict(**signature(sc), build=bpy.app.build_hash.decode(), blender=bpy.app.version_string,
                width=args.width, height=sc.render.resolution_y, samples=args.samples, bounces=args.bounces,
                seed=sc.cycles.seed, colour=[sc.view_settings.view_transform, sc.view_settings.look,
                                            sc.view_settings.exposure],
                blend_sha256=sha(path) if path else None, threads=args.threads,
                denoiser=sc.cycles.denoiser if sc.cycles.use_denoising else 'NONE')
    if args.film and sc.cycles.use_denoising:
        meta.update(prefilter=sc.cycles.denoising_prefilter, quality=sc.cycles.denoising_quality)
    print('Prepared', json.dumps(meta, ensure_ascii=False), round(time.monotonic()-start, 2), 's')
    output(out, sc, seq, meta)


if __name__ == "__main__":
    main()
