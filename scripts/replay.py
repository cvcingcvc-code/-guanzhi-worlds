"""Re-render named archived imperial frames on an authorized Linux host with bpy 4.5.17.

Example: python scripts/replay.py S03 A B C A-day --out build/replay
Run scripts/restore.py first. Reads archived settings, never saves over a .blend.
"""
import argparse
import hashlib
import json
from pathlib import Path
import resource
import time

import bpy

from restore import ROOT, catalog, verify

# Frozen daylight.depth presets at 5a984b6, 6f4a205 and 008cf55 respectively.
MIST = {
    "S03": {"A": (347, 404), "B": (143, 285), "C": (62, 362)},
    "S04": {"A": (347, 404), "B": (143, 285), "C": (62, 362), "B2": (172, 285)},
    "S05": {"A": (407, 413), "B": (186, 287), "C": (62, 362), "B2": (204, 289)},
}


def open_scene(entry):
    path = ROOT / "checkpoints" / entry["name"]
    verify(path, entry)
    if bpy.app.version_string != "4.5.17 LTS":
        raise RuntimeError("Use Blender 4.5.17 LTS (bpy==4.5.17 on Python 3.11)")
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    external = list(bpy.utils.blend_paths(absolute=True, packed=False))
    if external or bpy.data.libraries:
        raise ValueError(f"External dependencies found: {external}")
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 4
    scene.cycles.device = "CPU"
    return scene


def shots(version):
    folder = ROOT / "evidence" / version
    dirs = [folder / "grey", folder / "day"] if version == "S03" else [folder]
    for directory in dirs:
        log = json.loads((directory / "frames.json").read_text(encoding="utf8"))
        for shot in log.get("shots") or log["frames"]:
            yield Path(shot["image"]).stem, shot


def render(scene, entry, version, label, shot, folder, clear):
    camera = scene.objects[shot["camera"]]
    scene.camera = camera
    scene.frame_set(shot["frame"])
    scene.render.resolution_x, scene.render.resolution_y = shot["size"]
    scene.render.resolution_percentage = 100
    scene.cycles.samples = shot["samples"]
    if (scene.render.engine != shot["engine"] or scene.cycles.seed != shot["seed"]
            or scene.cycles.max_bounces != shot["bounces"]
            or not scene.cycles.use_denoising or scene.cycles.denoiser != shot["denoise"]
            or camera.data.lens != shot["lens"] or list(camera.location) != shot["eye"]
            or list(camera.rotation_euler) != shot["rotation_xyz"]):
        raise ValueError(f"Unexpected shot settings: {version}/{label}")

    day = entry["name"].endswith("-day.blend")
    scene.render.use_compositing = not clear
    mist = MIST[version][camera.name] if day and not clear else None
    if mist:
        settings = scene.world.mist_settings
        settings.start, settings.depth = mist
        settings.falloff = "QUADRATIC"
    snow = "-snow" in label
    weather = [o for o in scene.objects if o.get("weather")]
    if snow and len(weather) != 3:
        raise ValueError("Expected three snow meshes")
    for ob in weather:
        ob.hide_render = ob.hide_viewport = not snow

    path = folder / (camera.name + "-clear.png" if clear else shot["image"])
    scene.render.filepath = str(path)
    start = time.perf_counter()
    bpy.ops.render.render(write_still=True)
    elapsed = time.perf_counter() - start
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    img = bpy.data.images.load(str(path), check_existing=False)
    if list(img.size) != shot["size"]:
        raise ValueError(f"Unexpected image dimensions: {path}")
    bpy.data.images.remove(img)

    return dict(image=path.name, blend=entry["name"], source=entry["source_commit"],
                snapshot=entry["snapshot"], blend_sha256=entry["sha256"],
                blender=bpy.app.version_string, build=bpy.app.build_hash.decode(),
                objects=len(scene.objects), meshes=len(bpy.data.meshes),
                materials=len(bpy.data.materials), external_files=0,
                diagnostic=clear or (version == "S03" and label == "C-day"),
                camera=camera.name, eye=list(camera.location), lens=camera.data.lens,
                rotation_xyz=list(camera.rotation_euler), frame=scene.frame_current,
                size=shot["size"], engine=scene.render.engine, device=scene.cycles.device,
                threads=scene.render.threads, samples=scene.cycles.samples, seed=scene.cycles.seed,
                bounces=scene.cycles.max_bounces, denoise=scene.cycles.denoiser,
                view=scene.view_settings.view_transform, look=scene.view_settings.look,
                exposure=scene.view_settings.exposure, mist_quadratic_m=mist, snow=snow,
                seconds=round(elapsed, 3), peak_rss_mib=round(rss, 1), bytes=path.stat().st_size,
                sha256=hashlib.sha256(path.read_bytes()).hexdigest())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version", choices=MIST)
    parser.add_argument("labels", nargs="+", help="Frame stems from the archive, e.g. A B C A-day")
    parser.add_argument("--clear", action="store_true",
                        help="Daylight only: bypass compositing for a no-mist material check")
    parser.add_argument("--out", type=Path, required=True, help="New directory (must not exist)")
    args = parser.parse_args()
    available = dict(shots(args.version))
    # The S03 day archive has the C camera and depth preset but no rendered C.
    if args.version == "S03":
        available["C-day"] = dict(available["C"], image="C-day.png")
    if args.clear and any(not label.endswith("-day") for label in args.labels):
        parser.error("--clear only accepts -day labels")
    if len(set(args.labels)) != len(args.labels) or set(args.labels) - available.keys():
        parser.error("Select distinct frame names from " + ", ".join(available))
    folder = args.out.resolve()
    folder.mkdir(parents=True, exist_ok=False)
    current = None
    assets = catalog()
    with (folder / "frames.jsonl").open("x", encoding="utf8") as log:
        for label in args.labels:
            key = args.version + ("-day" if "-" in label else "-grey")
            if key != current:
                entry = assets[key][0]
                scene = open_scene(entry)
                current = key
            record = render(scene, entry, args.version, label, available[label], folder, args.clear)
            print(json.dumps(record), file=log, flush=True)
            print("FRAME", record["image"], record["seconds"], record["peak_rss_mib"], flush=True)


if __name__ == "__main__":
    main()
