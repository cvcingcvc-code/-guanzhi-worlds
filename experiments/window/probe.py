"""Isolated, metrically matched Sculta / meshkit GLB probe. No palace files are opened."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "window.sculta"


def native(output):
    import bpy
    sys.path.insert(0, str(HERE.parents[1] / "scenes/snow"))
    from meshkit import Mesh, group

    bpy.ops.wm.read_factory_settings(use_empty=True)
    start = time.perf_counter()
    collection = group("Lattice")
    mat = bpy.data.materials.new("Wood")
    w, h, b, t = 1.44, 2.16, .09, .04

    def bars(name, size, centers):
        mesh = Mesh()
        for center in centers:
            mesh.block(center, size, mat)
        mesh.finish(name, collection)

    bars("jambs", (b, .12, h), [(s*(w-b)/2, 0, h/2) for s in (-1, 1)])
    bars("rails", (w-2*b, .12, b), [(0, 0, z) for z in (b/2, h-b/2)])
    bars("stiles", (t, t, h-2*b), [(i*(w-2*b)/6, -t/2, h/2) for i in range(-2, 3)])
    bars("rungs", (w-2*b, t, t), [(0, t/2, b+j*(h-2*b)/9) for j in range(1, 9)])
    bpy.context.view_layer.update()
    print("meshkit create ms", round(1000*(time.perf_counter()-start), 3))
    bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", export_materials="NONE")


def measure(command):
    # wait4 gives the child process high-water mark on Linux, not total system usage.
    start = time.perf_counter()
    pid = os.posix_spawn(command[0], command, os.environ)
    _, status, usage = os.wait4(pid, 0)
    if status != 0:
        raise RuntimeError(f"{command[0]} status {status}")
    return dict(ms=round(1000*(time.perf_counter()-start), 3),
                rss_mib=round(usage.ru_maxrss/1024, 2))


def read_back(path):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    coords = {}
    triangles = 0
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            coords[obj.name] = {tuple(round(x, 5) for x in obj.matrix_world @ v.co)
                                for v in obj.data.vertices}
            triangles += len(obj.data.loop_triangles)
    if len(coords) != 4 or triangles != 204 or sum(map(len, coords.values())) != 136:
        raise ValueError(f"Unexpected geometry in {path}")
    return coords


def probe(sculta, out):
    out.mkdir(exist_ok=False)
    sc = out / "sculta.glb"
    bl = out / "meshkit.glb"
    sc_cmd = [str(sculta), "eval", "--strict", "--scene", "--out", str(sc), str(SOURCE)]
    bl_cmd = [sys.executable, str(Path(__file__).resolve()), "--native", str(bl)]
    results = {"sculta": [], "meshkit": []}
    for i in range(3):
        results["sculta"].append(measure(sc_cmd))
        results["meshkit"].append(measure(bl_cmd))
    lint = json.loads(subprocess.check_output([sculta, "lint", "--json", SOURCE]))
    if not lint["clean"] or lint["boolean_approximate"]:
        raise ValueError(lint)
    if read_back(sc) != read_back(bl):
        raise ValueError("World vertices by part differ at 5 decimals")
    import bpy
    results.update(sculta_version=subprocess.check_output([sculta, "--version"], text=True).strip(),
                   blender=bpy.app.version_string, bytes={p.stem: p.stat().st_size for p in (bl, sc)},
                   lint=lint, matched_unique_world_positions=136, triangles=204)
    (out / "check.json").write_text(json.dumps(results, indent=2)+"\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--native", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("sculta", type=Path, nargs="?")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.native:
        native(args.output.resolve())
    elif args.sculta is None:
        parser.error("provide a Sculta executable and a new output directory")
    else:
        probe(args.sculta.resolve(), args.output.resolve())
