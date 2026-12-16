"""Measure the verified grey meshes, in metres and 960 x 540 screen coordinates."""
import argparse
import json
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

from replay import open_scene
from restore import catalog


def vertices(obj):
    coords = np.empty((len(obj.data.vertices), 3), dtype=np.float32)
    obj.data.vertices.foreach_get("co", coords.reshape(-1))
    world = np.array(obj.matrix_world)
    return coords @ world[:3, :3].T + world[:3, 3]


def screen_rect(points, camera):
    """Unclipped, does not account for occlusion. In pixels from top left."""
    matrix = camera.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=960, y=540)
    transform = np.array(matrix @ camera.matrix_world.inverted())
    clip = points @ transform[:, :3].T + transform[:, 3]
    if np.any(clip[:, 3] <= 0):
        raise ValueError("Geometry behind camera")
    xy = (clip[:, :2] / clip[:, 3, None] * (1, -1) + 1) * (480, 270)
    return np.round([*xy.min(axis=0), *xy.max(axis=0)], 2).tolist()


def height(obj, x, y):
    """Drop a vertical ray onto a single mesh in its local coordinates."""
    inv = obj.matrix_world.inverted()
    hit, point, _, _ = obj.ray_cast(inv @ Vector((x, y, 4)), inv.to_3x3() @ Vector((0, 0, -1)))
    if not hit:
        raise ValueError(f"No surface at {x}, {y} on {obj.name}")
    return (obj.matrix_world @ point).z


def measure(version):
    entry = catalog()[version + "-grey"][0]
    scene = open_scene(entry)
    objs = scene.objects
    main = [o for o in objs if o.name.startswith("02 · 承霁殿 · ")]
    points = np.vstack([vertices(o) for o in main])
    roof = np.vstack([vertices(o) for o in main if "下檐" in o.name])
    gate = np.vstack([vertices(o) for o in objs if o.name.startswith("阙门 · ")])
    # Between the central and eastern roads, just north of the bridges.
    court = objs["雪庭 · 水道与御路"]
    levels = [height(court, 10, -55.95 + i * .1) for i in range(120)]
    camera = objs["C"].location
    eye = camera.z - height(objs["三桥 · 0"], camera.x, camera.y)
    markers = [vertices(o) for o in objs if "尺度 1.72" in o.name]
    return dict(blend=entry["name"], sha256=entry["sha256"],
                hall_min_max_z_m=[round(float(fn(points[:, 2])), 3) for fn in (np.min, np.max)],
                lower_roof_span_m=round(float(np.ptp(roof[:, 0])), 3),
                A_gate_building_px=screen_rect(gate, objs["A"]),
                A_main_hall_px=screen_rect(points, objs["A"]),
                C_lower_roof_px=screen_rect(roof, objs["C"]),
                C_eye_above_deck_m=round(eye, 3),
                marker_heights_m=[round(float(np.ptp(p[:, 2])), 3) for p in markers],
                north_bank_lowest_z_m=round(min(levels), 3),
                north_bank_below_minus_half_m_count=sum(z < -.5 for z in levels))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    result = {v: measure(v) for v in ("S03", "S04", "S05")}
    with args.out.open("x", encoding="utf8") as f:
        print(json.dumps(result, indent=2), file=f)
