"""Recover timed Foley positions from reopened, self-contained production shots.

No images are rendered. Outputs record the shot-local picture frame, a zero-based
movie sample and the first arriving ear after propagation at 343 m/s.
"""
import argparse
import json

from . import CUTS, FPS, PROJECTS, RATE, ROOT, SPEED, SPF, digest, one_cpu, output, read, write

one_cpu()
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from ..access import check_cloud, project
import numpy as np
from scipy.signal import find_peaks, savgol_filter


def point(scene, pos):
    src = Vector(pos)
    cam = scene.camera
    uv = world_to_camera_view(scene, cam, src)
    if uv.z <= 0:
        raise ValueError('Foley source behind camera')
    d = (cam.matrix_world.translation - src).length
    return dict(xyz_m=[round(x, 5) for x in src],
                uv=[round(uv.x, 5), round(uv.y, 5)],
                range_m=round(d, 5), pan=round(max(-.79, min(.79, 1.57*(uv.x-.5))), 5),
                air_delay=round(d / SPEED * RATE))


def cue(scene, pos, source, *, time=None, **detail):
    shot = scene['dh_shot']
    frame = scene.frame_current
    sample = (frame-1)*SPF if time is None else round(time*RATE)
    src = point(scene, pos)
    tick = CUTS[shot][0]*RATE + sample
    return dict(shot=shot, frame=frame, source=source, sample=tick, arrive=tick+src['air_delay'],
                **src, **detail)


def peaks(series, count, lo=1, hi=None, distance=15):
    values = np.asarray(series)
    idx = find_peaks(values, distance=distance)[0]
    idx = [int(i) for i in idx if i >= lo and (hi is None or i <= hi)]
    return sorted(sorted(idx, key=lambda i:-values[i])[:count])


def dunes(scene):
    from ..landscape.caravan import STANCE
    pads = sorted((ob for ob in scene.objects if ob.get('sole')), key=lambda ob: ob.name)
    assert len(pads) == 20
    ground = scene.objects['沙岗 · 近脊和商路']
    events, last = [], {}
    planted = 0
    for f in range(1, 217):
        scene.frame_set(f)
        for pad in pads:
            _, phase, period, size, anchor, _ = pad['stride']
            contact = ((f-1)/FPS/period + phase) % 1 <= STANCE
            planted += int(contact)
            if contact and last.get(pad.name) is False:
                p = pad.matrix_world.translation.copy()
                ok, hit, _, _ = ground.ray_cast((p.x, p.y, 150.), (0., 0., -1.))
                assert ok and abs(p.z-hit.z) < .001
                events.append(cue(scene, p, pad.name, front=anchor>0,
                                  size=round(size, 4), gap_mm=round((p.z-hit.z)*1000., 4)))
            last[pad.name] = contact
    assert planted == 2634
    return dict(contacts=events, support_frames=planted, pads=len(pads))


def nearest_water(mesh, x, y):
    coords = np.empty((len(mesh.vertices), 3), dtype='f')
    mesh.vertices.foreach_get('co', coords.ravel())
    return int(np.argmin((coords[:, 0]-x)**2+(coords[:, 1]-y)**2))


def oasis(scene):
    from ..landscape.oasis import ordinate
    water = scene.objects['月湾 · 四重行波']
    # Three small areas at the outer bank, changing their apparent angle as we descend.
    ids = [nearest_water(water.data, x, float(ordinate(x, False)) + 8.64) for x in (-5., 14., 27.)]
    scene.frame_set(193)
    reeds = [ob for ob in scene.objects if ob.get('plant') == '苇']
    assert len(reeds) == 1407
    # Select actual instances on the near bank, spread across the frame.
    candidates = []
    for ob in reeds:
        uv = world_to_camera_view(scene, scene.camera, ob.location)
        if ob.location.y < -19. and uv.z > 0 and -.34 < uv.y < .71:
            candidates.append((uv.x, uv.y, (scene.camera.location-ob.location).length, ob))
    choose = []
    for u in (.18, .52, .82):
        x,y,dist,ob = min(candidates, key=lambda r:
                          abs(r[0]-u)+.48*max(0., .012-r[1])+.0055*r[2])
        choose.append(ob)
        candidates = [r for r in candidates if (r[3].location-ob.location).length > 4.
                      and r[3].instance_collection != ob.instance_collection]
    assert len({ob.name for ob in choose}) == 3
    reeds = [(ob, ob.instance_collection.objects[0]) for ob in choose]
    tips = [max(base.data.vertices, key=lambda v:v.co.z).index for _, base in reeds]
    paths = {k:[] for k in 'water reeds'.split()}
    for f in range(1, 217):
        scene.frame_set(f)
        graph = bpy.context.evaluated_depsgraph_get()
        wave = water.evaluated_get(graph)
        paths['water'].append([tuple(wave.matrix_world @ wave.data.vertices[i].co) for i in ids])
        paths['reeds'].append([tuple(ob.matrix_world @ base.evaluated_get(graph).data.vertices[i].co)
                               for (ob, base), i in zip(reeds, tips)])
    events, probes = [], []
    for name, tracks in paths.items():
        for k, path in enumerate(np.array(tracks).transpose(1, 0, 2)):
            # Vertical crests with enough dynamic movement, and fastest upwind reed tips.
            if name == 'water':
                q = path[:, 2]
                items = peaks(q, 8, distance=19)
                source = f'四重行波 / {ids[k]}'
                assert np.ptp(q) > .01
            else:
                q = np.linalg.norm(savgol_filter(path, 7, 3, deriv=1, axis=0)*FPS, axis=1)
                items = peaks(q, 4, distance=31)
                source = reeds[k][0].name
                assert np.ptp(path[:, 0]) > .06
            probes.append(dict(source=source, span_xyz_m=np.ptp(path, axis=0).round(5).tolist(),
                               values=np.round(q, 5).tolist()))
            for i in items:
                scene.frame_set(i+1)
                events.append(cue(scene, path[i], source, kind=name, value=round(float(q[i]), 5)))
    return dict(events=sorted(events, key=lambda r:r['sample']), probes=probes)


def night(scene):
    ground = scene.objects['沙岗 · 近脊和商路']
    keys = ground.data.shape_keys.key_blocks
    values = []
    for f in range(1, 217):
        scene.frame_set(f)
        values.append([round(keys[k].value, 6) for k in (1, 2)])
    events = []
    for k, (x, y) in enumerate(((-2.083, -8.248), (-1.601, -7.624))):
        v = np.gradient(np.asarray(values)[:, k])*FPS
        i = int(np.argmax(v))
        scene.frame_set(i+1)
        ok, pt, _, _ = ground.ray_cast((x, y, 150.), (0., 0., -1.))
        assert ok
        events.append(cue(scene, pt, keys[k+1].name, fill_s=round(float(v[i]), 6)))
    return dict(events=events, fill=values)


def flight(scene):
    log = ROOT/'evidence/dunhuang/flight/fit-288.json'
    fit = read(log)
    assert fit['summary']['project_sha256'] == digest(PROJECTS/'flight.blend')
    rows = fit['frames']
    assert [r['frame'] for r in rows] == list(range(1,289))
    get = lambda key: np.array([r['position_mm'][key] for r in rows])*.001
    chest = get('heart')
    events, probes = [], []
    for name in ('绯霞', '碧烟', '檀金', 'palm.L', 'ankle.L'):
        path = get(name)
        # Remove the whole figure's linear speed before modelling drag at free ends.
        velocity = savgol_filter(path-chest, 9, 3, deriv=1, axis=0)*FPS
        speed = np.linalg.norm(velocity, axis=1)
        probes.append(dict(source=name, relative_m_s=speed.round(5).tolist()))
        for i in peaks(speed, 4, lo=13, hi=273, distance=32):
            scene.frame_set(i+1)
            camera = np.array(scene.camera.matrix_world.translation)
            assert np.linalg.norm(camera-get('camera')[i]) < 2.e-6
            events.append(cue(scene, path[i], name, relative_m_s=round(float(speed[i]), 5)))
    return dict(log_sha256=digest(log), events=sorted(events, key=lambda r:r['sample']), probes=probes)


def bells(scene):
    # Impact times are stored at 1/240 s by the actual model. Each simulation step
    # is exactly 200 audio samples. Interpolate only for the source projection.
    events, timber = [], []
    housings = sorted((o for o in scene.objects if 'dh_strikes_s' in o), key=lambda o:o.name)
    assert housings
    for shell in housings:
        near = shell.name.startswith('铎 · 1.-1')
        leaf = next(o for o in scene.objects if o.parent == shell)
        scale = shell['dh_bell_scale']
        bvh = BVHTree.FromPolygons([v.co[:] for v in shell.data.vertices],
                                   [p.vertices[:] for p in shell.data.polygons])
        for stamp, speed in json.loads(shell['dh_strikes_s']):
            step = round(stamp*FPS*10)
            frame, fract = divmod(step, 10)
            assert abs(stamp-step/240.) < .000006
            scene.frame_set(frame+1, subframe=fract*.1)
            center = leaf.matrix_local @ Vector((0.,0.,-.308*scale))
            surface, _, _, distance = bvh.find_nearest(center)
            source = shell.matrix_world @ surface
            events.append(cue(scene, source, shell.name, time=step/240., subframe=fract/10.,
                              tick_240=step, solver_s=stamp, approach_rad_s=speed,
                              rim_gap_mm=round(1000*(distance-.044*scale),4),
                              scale=round(scale,5), primary=near))
        if near:
            # A few wooden stress releases at the supporting hook. Camera and angle
            # are measured, the presence of an audible creak is an artistic decision.
            angle = []
            for f in range(1,scene.frame_end+1):
                scene.frame_set(f)
                angle.append(float(-shell.rotation_euler.y))
            v = np.gradient(angle)*FPS
            for i in peaks(np.abs(v), 2, lo=7, hi=len(v)-7, distance=46):
                scene.frame_set(i+1)
                timber.append(cue(scene,shell.matrix_world.translation,shell.name+' · 木',
                                  angular_speed_rad_s=round(float(v[i]),6)))
    if not events:
        raise ValueError('No physical chime events')
    return dict(events=sorted(events, key=lambda r:r['sample']), timber=timber, bodies=len(housings))


def main():
    check_cloud()
    methods = dict(dunes=dunes, oasis=oasis, night=night, flight=flight, cliff=bells, eaves=bells)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('take')
    parser.add_argument('shots', nargs='+', choices=methods)
    parser.add_argument('--project', help='One project in the authorised build or archive area')
    args = parser.parse_args()
    if args.project and len(args.shots) != 1:
        parser.error('One shot for --project')
    target = output(args.take)
    for shot in args.shots:
        path = project(args.project or PROJECTS / (shot + '.blend'))
        filename = target / (shot + '.json')
        if filename.exists():
            raise FileExistsError(filename)
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
        sc = bpy.context.scene
        start, end = CUTS[shot]
        assert sc['dh_shot'] == shot and sc.render.fps == FPS and sc.frame_start == 1
        assert sc.frame_end == (end-start)*FPS
        sc.render.threads_mode = 'FIXED'
        sc.render.threads = 1
        log = dict(shot=shot, project_sha256=digest(path), camera=sc.camera.name,
                   frames=sc.frame_end, first_sample=start*RATE, **methods[shot](sc))
        write(filename, log, compact=True)
        print(filename.relative_to(ROOT), 'events', len(log.get('contacts', log.get('events', []))),
              digest(filename), flush=True)


if __name__=='__main__':
    main()
