"""Diegetic sound for the painted river, pool, bridge, stage and sky.

`--measure` reads a saved shot and its camera without rendering. The ordinary
entry point builds a 62 second stereo float track using only those measurements,
the P03 acoustic model, and a reproducible stream of local random numbers.
"""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import subprocess

from . import EVIDENCE, FPS, PROJECTS, RATE, ROOT, SPEED, SPF
from . import digest, one_cpu, output, read, write

one_cpu()
import numpy as np
import scipy
from scipy.io import wavfile
from scipy.signal import butter, find_peaks, savgol_filter, sosfilt
from . import sources
from .__main__ import level, meter, metrics
from .acoustics import (TAU, air, band, curve, gate, grains, moving_band, put,
                        room, seconds, smooth, stereo, stereo_offsets, wandering)

CUTS = {'river': (0, 9), 'bloom': (9, 15), 'pond': (15, 24), 'procession': (24, 31),
        'revel': (31, 43), 'flight': (43, 55), 'dusk': (55, 62)}
SPAN = 62
COUNT = SPAN*RATE
ARCHIVE = EVIDENCE / 'mural'
SEED = 112407
BRIDGE = {'pond':'M10', 'procession':'P05'}


def bridge_witness():
    """Both sides of the edit must preserve all feet, walkers and hand props."""
    refs = {}
    for key, take in BRIDGE.items():
        path = ROOT/'evidence/dunhuang/within'/take/'projection.json'
        record = read(path)
        if record['shot']!=key or record['feet']!=12 or record['frames']!=FPS*(CUTS[key][1]-CUTS[key][0]):
            raise ValueError('Unmatched bridge inspection')
        refs[key] = record, digest(path)
    a, b = (refs[k][0]['cut'] for k in BRIDGE)
    if not a or a!=b:
        raise ValueError('Unmatched bridge cut')
    return refs


def rounded(x):
    return round(float(x), 6)


def xyz(obj):
    """Local points on a mesh, including the evaluated shape and skin."""
    v = obj.data.vertices
    buf = np.empty(3*len(v), dtype='f')
    v.foreach_get('co', buf)
    return buf.reshape(-1, 3)


def velocity(v):
    return FPS*savgol_filter(v, 7, 3, deriv=1, axis=0)


def maxima(v, n, gap, minimum=0.):
    ix = find_peaks(v, height=minimum, distance=gap)[0]
    return sorted(int(i) for i in sorted(ix, key=lambda k:-v[k])[:n])


def source(frame, shot, pos, camera, kind, label, **values):
    """The un-delayed sample is a picture time, arrival denotes the nearer ear."""
    from mathutils import Vector
    point = Vector(pos)
    eye, proj = camera
    delta = point-eye
    q = proj @ point.to_4d()
    d = delta.length
    if q.w > .01:
        uv = (.5+.5*q.x/q.w, .5+.5*q.y/q.w)
        horizontal = 1.57*(uv[0]-.5)
    else:
        # Keep an object on its correct side as it passes behind the listener.
        uv = None
        horizontal = proj[0].xyz.normalized().dot(delta.normalized())
    pan = rounded(np.clip(horizontal, -.79, .79))
    delay = round(d*RATE/SPEED)
    start = CUTS[shot][0]*RATE+(frame-1)*SPF
    return dict(frame=frame, sample=start, arrive=start+delay, source=label, kind=kind,
                range_m=rounded(d), air_delay=delay, pan=pan, ear_lag=stereo_offsets(pan),
                xyz_m=[rounded(x) for x in point], uv=uv and [rounded(v) for v in uv], **values)


def pond_surface(water, centre):
    """Vertical heights interpolated on the animated triangular pond mesh.

    Waves change z only. Restrict the triangles to a patch around the first
    contact so that no full-resolution acceleration tree is needed per frame.
    """
    mesh = water.data
    mesh.calc_loop_triangles()
    faces = np.empty(3*len(mesh.loop_triangles),np.int32)
    mesh.loop_triangles.foreach_get('vertices',faces)
    faces = faces.reshape(-1,3)
    world = np.asarray(water.matrix_world)
    points = xyz(water) @ world[:3,:3].T + world[:3,3]
    local = np.abs(points[:,:2]-centre[:2]).max(axis=1)<1.17
    iv, tri = np.unique(faces[np.all(local[faces],axis=1)],return_inverse=True)
    tri = tri.reshape(-1,3)
    uv = points[iv[tri],:2]
    origin = uv[:,0]
    solve = np.linalg.inv(uv[:,1:]-origin[:,None])

    def heights(ob, xy):
        relative = xy[:,None,:]-origin
        coeff = np.einsum('aji,jik->ajk',relative,solve)
        weights = np.concatenate((1.-coeff.sum(axis=-1,keepdims=True),coeff),axis=2)
        margin = np.min(weights,axis=2)
        choice = margin.argmax(axis=1)
        if margin.max(axis=1).min() < -1.e-5:
            raise ValueError('Lamp outside local surface patch')
        v = np.asarray([ob.data.vertices[int(j)].co[:] for j in iv]) @ world[:3,:3].T + world[:3,3]
        if np.max(np.abs(v[:,:2]-points[iv,:2]))>1.e-5:
            raise ValueError('Horizontal wave deformation')
        z = v[tri[choice],2]
        return np.sum(weights[np.arange(len(choice)),choice]*z,axis=1)
    return heights


class Picture:
    """One read-only pass over a project's actual timeline and evaluated meshes."""

    def __init__(self, sc):
        self.sc = sc
        self.shot = sc['dh_shot']
        self.frames = sc.frame_end
        self.events, self.cameras = [], []
        self.series, self.checks = {}, {}

    def play(self):
        import bpy
        sc, cam = self.sc, self.sc.camera
        for f in range(1, self.frames+1):
            sc.frame_set(f)
            graph = bpy.context.evaluated_depsgraph_get()
            proj = cam.calc_matrix_camera(graph, x=sc.render.resolution_x, y=sc.render.resolution_y,
                                          scale_x=sc.render.pixel_aspect_x,
                                          scale_y=sc.render.pixel_aspect_y)
            self.cameras.append((cam.matrix_world.translation.copy(), proj @ cam.matrix_world.inverted()))
            yield f, graph

    def save(self, name, series):
        self.series[name] = np.asarray(series, dtype=float).round(6).tolist()

    def add(self, index, pos, kind, label, **values):
        data = source(index+1, self.shot, pos, self.cameras[index], kind, label, **values)
        self.events.append(data)
        return data

    def sweep(self, name, points, kind, count, gap, threshold, speeds=None):
        """Use local velocity peaks. Treat a pronounced dip as a separate event."""
        points = np.asarray(points)
        if speeds is None:
            speeds = np.linalg.norm(velocity(points), axis=1)
        self.save(name, speeds)
        for i in maxima(speeds, count, gap, threshold):
            self.add(i, points[i], kind, name, speed_m_s=rounded(speeds[i]))

    def river(self):
        from ..river.water import midline
        from mathutils import Vector
        sc = self.sc
        doe = sc.objects['白鹿 · 饮水闻声']
        mouth = int(xyz(doe)[:, 2].argmin())
        trees = [ob for ob in sc.objects if ob.name.startswith('柳丝 · ')]
        crests = [ob for ob in sc.objects if ob.name.startswith('水行 · ')]
        cascade = sc.objects['银波 · 3']
        # Follow the same vertex on each spiral, at both swept banks and midstream.
        swirls = []
        for j, (y, dx) in enumerate(((-5.64, 1.241), (5.82,-1.38), (11.2,.73),
                                      (17.71,-1.65), (22.83,1.44))):
            ob = crests[j%3]
            pts = xyz(ob)
            v = np.linalg.norm(pts[:, :2]-[midline(y)+dx, y], axis=1)+20.*(pts[:,2]<.024)
            swirls.append((ob, int(v.argmin())))
        tips = [(ob, int(xyz(ob)[:,2].argmin())) for ob in trees]
        flows, leaves, muzzle, fall = defaultdict(list), defaultdict(list), [], []
        for _, graph in self.play():
            for collection, paths in ((swirls, flows), (tips, leaves)):
                for ob, vid in collection:
                    key = f'{ob.name} / {vid}'
                    v = ob.evaluated_get(graph)
                    paths[key].append(tuple(v.matrix_world @ v.data.vertices[vid].co))
            muzzle.append(tuple(doe.evaluated_get(graph).data.vertices[mouth].co))
            fall.append(xyz(cascade.evaluated_get(graph)).mean(axis=0))
        muzzle, fall = np.array(muzzle), np.array(fall)
        z = muzzle[:,2]
        lift = int(np.flatnonzero(z > .03)[0])
        fastest = int(velocity(z).argmax())
        self.save('lip_height_m', z)
        self.save('cascade_z_m', fall[:, 2])
        self.checks.update(muzzle_vertex=mouth, raise_frame=lift+1, fastest_frame=fastest+1)
        # Ripples are already spreading on frame one. The muzzle only leaves once.
        low = int(z[25:lift].argmin())+25
        self.add(low, muzzle[low], 'sip', doe.name, height_m=rounded(z[low]))
        self.add(lift, muzzle[lift], 'lift', doe.name, height_m=rounded(z[lift]))
        self.add(fastest, muzzle[fastest], 'breath', doe.name, speed_m_s=rounded(velocity(z)[fastest]))
        for name, path in flows.items():
            # Catch the eddy when it approaches the lower edge of the frame.
            scores = []
            for j, p in enumerate(path):
                eye, proj = self.cameras[j]
                clip = proj @ Vector((*p,1.))
                if clip.w > .01:
                    u, v = .5+.5*clip.x/clip.w, .5+.5*clip.y/clip.w
                    scores.append((abs(v-.112)+.143*abs(u-.5), j))
            _, i = min(scores)
            self.add(i, path[i], 'eddy', name)
        for name, path in leaves.items():
            points = np.array(path)
            speed = np.linalg.norm(velocity(points), axis=1)
            self.save(name, speed)
            options = []
            for j,p in enumerate(path):
                eye, proj = self.cameras[j]
                if (proj @ Vector((*p,1.))).w > 0.1:
                    d = (eye-Vector(p)).length
                    options.append((speed[j]/d, j))
            if options:
                _, i = max(options)
                self.add(i, path[i], 'willow', name, speed_m_s=rounded(speed[i]))
        # A glint moves down the lower chute. The receiving basin is stationary.
        for i in maxima(-fall[:,2], 7, 29, -1.):
            self.add(i, (5.11,19.57,.024), 'falls', cascade.name, height_m=rounded(fall[i,2]))

    def bloom(self):
        from mathutils import Vector
        sc = self.sc
        ducks = [sc.objects['双游 · '+s] for s in ('鸳','鸯')]
        flower = sc.objects['莲房 · 逐风']
        layers = [[ob for ob in sc.objects if ob.name.startswith(f'绽 · 第{n}重')]
                  for n in (1, 2, 3, 4)]
        assert list(map(len,layers)) == [11, 9, 7, 6]
        petals, wakes, angles = defaultdict(list), defaultdict(list), defaultdict(list)
        for _, _graph in self.play():
            for ob in ducks:
                # Aft point near the wake. Yaw and roll follow the actual body.
                wakes[ob.name].append(tuple(ob.matrix_world @ Vector((-.237, 0., .016))))
            for j, ring in enumerate(layers):
                name = f'莲房 · 第{j+1}重'
                petals[name].append(tuple(flower.matrix_world @ Vector((-.068,.012,.677+.023*j))))
                angles[name].append(np.mean([ob.rotation_euler.y for ob in ring]))
        for name, path in wakes.items():
            v = -velocity(np.array(path)[:,2])
            self.sweep(name, path, 'wake', 4, 27, .005, v)
        self.checks['wake_end_m'] = {name:[rounded(x) for x in v[-1]] for name,v in wakes.items()}
        for name, path in petals.items():
            rates = velocity(angles[name])
            j = int(rates.argmax())
            self.save(name+'_rad_s', rates)
            self.add(j, path[j], 'petal', name, angular_speed=rounded(rates[j]))

    def crossings(self):
        from ..within import procession
        from ..within.check import floor
        from inspect import getsource
        shoes = sorted((ob for ob in self.sc.objects if 'dh_bridge_foot' in ob), key=lambda o:o.name)
        assert len(shoes)==12
        ref, witness = bridge_witness()[self.shot]
        cut = ref['cut']
        assert all(ob.name in cut for ob in shoes)
        over = floor(self.sc)
        last, gap, supports, clear = {}, [], 0, []
        footfalls = []
        relevant = (getsource(procession.step)+getsource(procession.passage)+getsource(procession.bridge)
                    +repr([procession.PERIOD,procession.WALK,procession.SPAN,procession.DURATION]))
        for f, graph in self.play():
            if f==(1 if self.shot=='procession' else self.frames):
                for key, matrix in cut.items():
                    pose = self.sc.objects[key].matrix_world
                    if [rounded(x) for row in pose for x in row]!=matrix:
                        raise ValueError(f'Bridge pose at the cut changed for {key}')
            for ob in shoes:
                s, j, sign = ob['dh_bridge_foot']
                if self.shot=='procession':
                    time = (f-1)/FPS
                else:
                    time = procession.passage('pond',f,self.frames,j)
                p, _, h = procession.step(s, j, time, sign)
                actual = ob.matrix_world.translation
                clearance = over(actual)
                diff = (actual-p).length
                gap.append(diff)
                clear.append(abs(h-clearance))
                hold = clearance <= .00002
                supports += int(hold)
                if hold and last.get(ob.name) is False:
                    footfalls.append((ob.name,f))
                    self.add(f-1, actual, 'plank', ob.name, bridge=s, walker=j, foot=sign,
                             clearance_mm=rounded(clearance*1000), lift_mm=rounded(h*1000),
                             step_s=rounded(time), origin_diff_mm=rounded(diff*1000))
                last[ob.name] = hold
            yield f, graph
        assert max(gap)<.00001 and max(clear)<.00001
        self.checks.update(step_sha256=sha256(relevant.encode()).hexdigest(), planted=supports,
                          max_origin_diff_mm=rounded(max(gap)*1000), soles=len(shoes),
                          clearance_delta_mm=rounded(1000*max(clear)))
        landings = {(name,b+1) for name,windows in ref['flights'].items()
                    for a,b in windows if b < self.frames}
        assert len(footfalls)==len(landings) and set(footfalls)==landings
        assert ref['support_probes']==supports
        self.checks.update(reference_sha256=witness, matching_landings=len(landings),
                           matching_cut_transforms=len(cut))

    def pond(self):
        from mathutils import Vector
        sc = self.sc
        ducks = [sc.objects['双游 · '+s] for s in ('鸳','鸯')]
        wakes = defaultdict(list)
        bodies = sorted((ob for ob in sc.objects if ob.name.startswith('丹顶 · 引颈')),
                        key=lambda ob:ob.name)
        assert len(bodies) == 3
        tips = {body: [(wing, int(np.abs(xyz(wing)[:,1]).argmax())) for wing in body.children
                       if wing.name.startswith('鹤羽')] for body in bodies}
        assert all(len(v)==2 for v in tips.values())
        paths, spread = defaultdict(list), defaultdict(list)
        banners = [(ob,int(xyz(ob)[:,2].argmin())) for ob in sc.objects
                   if ob.name.startswith('华幡 · ')]
        flags = defaultdict(list)
        for _, graph in self.crossings():
            for duck in ducks:
                wakes[duck.name].append(tuple(duck.matrix_world @ Vector((-.237, 0., .016))))
            for ob,vid in banners:
                v = ob.evaluated_get(graph)
                flags[ob.name].append(tuple(v.matrix_world @ v.data.vertices[vid].co))
            for root, wings in tips.items():
                centre = root.matrix_world.translation
                ends = [w.matrix_world @ w.evaluated_get(graph).data.vertices[vid].co for w,vid in wings]
                paths[root.name].append(tuple(centre))
                spread[root.name].append(.5*(ends[0].z+ends[1].z)-centre.z)
        self.checks['wake_start_m'] = {name:[rounded(x) for x in v[0]] for name,v in wakes.items()}
        for name,path in wakes.items():
            self.sweep(name, path, 'wake', 5, 27, .005, -velocity(np.array(path)[:,2]))
        for body, tips_z in spread.items():
            speeds = -velocity(tips_z)
            self.save(body+'_down_m_s', speeds)
            for i in maxima(speeds, 10, 14, 1.):
                p = paths[body]
                e = self.add(i, p[i], 'wings', body, speed_m_s=rounded(speeds[i]))
                # A five-frame projection to either side is used during each pass.
                e['arc_frames'] = [max(-i,-5), 0, min(5,self.frames-1-i)]
                e['pan_arc'] = [source(i+j+1, self.shot, p[i+j], self.cameras[i+j], 'wings', body)['pan']
                                for j in e['arc_frames']]
        for name, path in flags.items():
            self.sweep(name, path, 'banner', 2, 58, .45)
        self.checks['tip_vertices'] = {root.name:{ob.name:idx for ob,idx in wings}
                                       for root,wings in tips.items()}


    def procession(self):
        cloth = sorted((ob for ob in self.sc.objects if ob.name.startswith('后帛 · ') and
                        ob.parent.parent['dh_walker'][0]==-1), key=lambda o:o.name)[::2]
        assert len(cloth)==3
        tips = [(ob,int(xyz(ob)[:,1].argmax())) for ob in cloth]
        paths = defaultdict(list)
        for _, graph in self.crossings():
            for ob, vid in tips:
                v = ob.evaluated_get(graph)
                paths[ob.name].append(tuple(v.matrix_world @ v.data.vertices[vid].co))
        for name, path in paths.items():
            self.sweep(name, path, 'sash', 3, 30, .48)

    def revel(self):
        from mathutils import Vector
        sc = self.sc
        record = ROOT/'evidence/dunhuang/revel/audit-288.json'
        check = read(record)
        rows = check['records']
        assert len(rows)==self.frames
        supports = {side:[sc.objects['反弹 · '+part+' '+side] for part in ('足弓','点趾')]
                    for side in ('R','L')}
        tips = [(sc.objects['反弹 · 披帛 '+name], 127*23+11) for name in ('金霞','青鸾')]
        tips.extend([(sc.objects['反弹 · 垂衣'], 48*112+i) for i in (14,98)])
        paths, diff = defaultdict(list), []
        for frame, graph in self.play():
            for side, obs in supports.items():
                foot = [xyz(ob.evaluated_get(graph)) for ob in obs]
                part = min((v[v[:,2].argmin()] for v in foot), key=lambda v:v[2])
                z = rows[frame-1]['feet_z_mm'][side]
                diff.append(abs(float(part[2])*1.e3-z))
                if frame>1 and rows[frame-2]['feet_z_mm'][side]>.1 and z<=.1:
                    speed = (rows[frame-4]['feet_z_mm'][side]-z)*.001*FPS/3
                    self.add(frame-1, obs[0].matrix_world @ Vector(part), 'carpet', '足底 '+side,
                             speed_m_s=rounded(speed))
            for ob,vid in tips:
                v = ob.evaluated_get(graph)
                key = f'{ob.name} / {vid}'
                paths[key].append(tuple(v.matrix_world @ v.data.vertices[vid].co))
        assert max(diff)<.001
        for name,path in paths.items():
            self.sweep(name, path, 'silk' if '帛' in name else 'hem', 5, 38, .13)
        self.checks.update(audit_sha256=digest(record), max_foot_diff_mm=rounded(max(diff)))

    def dusk(self):
        sc = self.sc
        sc.frame_set(1)
        water = sc.objects['池面 · 殿影']
        cups = [obj for obj in sc.objects if obj.name.startswith('莲灯 · ') and obj.data.shape_keys]
        if len(cups)!=1:
            raise ValueError('Expected one opening lamp')
        cup, root = cups[0], cups[0].parent
        wicks = [child for child in root.children if child.name.startswith('心焰 · ')]
        assert len(wicks)==1
        fire = wicks[0]
        # Follow four heights on the outer flame's centre line. Test real
        # sightlines through the moving cup from the active camera.
        points = xyz(fire)
        outer = fire.data.polygons[0].material_index
        skin = np.unique([i for face in fire.data.polygons if face.material_index==outer
                          for i in face.vertices])
        heights = points[skin,2]
        centreline = []
        for height in (.48, .67, .84, 1.):
            z = heights.max()*height
            nearest = heights[np.abs(heights-z).argmin()]
            centreline.append(skin[heights==nearest])
        from mathutils import Vector
        clear, bend = [], []
        below = np.flatnonzero(xyz(cup)[:,2]<-.044)
        assert len(below)>=15
        rings = sorted((ob for ob in sc.objects if ob.name.startswith('触水 · ')),
                       key=lambda ob:ob.name)
        assert len(rings)==3
        ripples = []
        sample = pond_surface(water,np.array(root.matrix_world.translation))
        stem,tip,glow,delta,wet,folds = [],[],[],[],[],[]
        for f, graph in self.play():
            if f<=42:
                v = cup.evaluated_get(graph)
                world = np.asarray(v.matrix_world)
                rim = xyz(v)[below] @ world[:3,:3].T + world[:3,3]
                centres = np.asarray([ob.matrix_world.translation[:] for ob in rings])
                xy = np.vstack((rim[:,:2], centres[:,:2]))
                depths = sample(water.evaluated_get(graph),xy)
                ripples.append(centres[:,2]-depths[-len(rings):])
                surface = depths[:-len(rings)]
                gap = rim[:,2]-surface
                j = int(np.argmin(gap))
                delta.append(gap[j])
                wet.append((rim[j,0],rim[j,1],surface[j]))
            stem.append(tuple(root.matrix_world.translation))
            tip.append(tuple(fire.matrix_world.translation))
            glow.append(fire.scale.x)
            bend.append(fire.data.shape_keys.key_blocks['微焰'].value if fire.data.shape_keys else 0.)
            seen = 0
            if fire.scale.x>.02:
                mesh = cup.evaluated_get(graph)
                moving = xyz(fire.evaluated_get(graph))
                eye, projection = self.cameras[-1]
                local = mesh.matrix_world.inverted()
                origin = local @ eye
                for ring in centreline:
                    aim = fire.matrix_world @ Vector(moving[ring].mean(axis=0))
                    clip = projection @ aim.to_4d()
                    if clip.w<=0. or max(abs(clip.x),abs(clip.y))>=clip.w:
                        continue
                    ray = local @ aim-origin
                    hit,_,_,_ = mesh.ray_cast(origin,ray.normalized(),distance=ray.length-.0001)
                    seen += int(not hit)
            clear.append(seen)
            folds.append([ob.value for ob in cup.data.shape_keys.key_blocks[1:]])
        delta = np.array(delta)
        first = int(np.flatnonzero(delta<=0.)[0])
        assert first>0 and np.all(delta[:first]>0.)
        ripples = np.array(ripples)
        visible = [int(np.flatnonzero(v>0.)[0]) for v in ripples.T]
        self.save('ring_height_mm',ripples*1000)
        self.save('bottom_clearance_mm',delta*1000)
        self.save('wick_width_scale',glow)
        self.save('wick_bend',bend)
        self.save('closed_petals',folds)
        opening = -velocity(np.asarray(folds))
        centre = opening.mean(axis=1)
        flower = int(np.argmax(centre))
        peak = int(np.argmax(velocity(glow)))
        light = next(j for j in range(peak,self.frames-2) if min(clear[j:j+3])>=2)
        self.save('visible_wick_points',clear)
        self.checks.update(ring_frames=[j+1 for j in visible],cup_vertices=len(below), first_wet=first+1,
                           petal_peaks=(opening.argmax(axis=0)+1).tolist(),
                           wick_peak=peak+1, wick_frame=light+1)
        self.add(first, wet[first], 'lamp', cup.name, gap_mm=rounded(delta[first]*1000),
                 ripple_delay=max(0,visible[0]-first)*SPF)
        self.add(flower, stem[flower], 'lotus', cup.name, opening_rate=rounded(centre[flower]))
        self.add(light, tip[light], 'flame', fire.name, growth_rate=rounded(velocity(glow)[light]))

    def flight(self):
        # F19 was inspected in full in the P03 work. Do not replace its camera
        # or time-stretch its five velocity tracks to fit the new picture edit.
        record = EVIDENCE/'flight.json'
        data = read(record)
        assert data['frames']==self.frames and data['project_sha256']==digest(PROJECTS/'flight.blend')
        shift = CUTS['flight'][0]*RATE-data['first_sample']
        for event in data['events']:
            self.events.append(dict(event, kind='silk', sample=event['sample']+shift,
                    arrive=event['arrive']+shift, ear_lag=stereo_offsets(event['pan'])))
        self.checks.update(shift=shift, original_sha256=digest(record))


def measure(folder, shot, saved=None):
    import bpy
    from ..access import check_cloud, project
    check_cloud()
    path = project(saved or PROJECTS/(shot+'.blend'))
    target = folder/(shot+'.json')
    if target.exists():
        raise FileExistsError(target)
    reference = digest(path)
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    sc = bpy.context.scene
    start, stop = CUTS[shot]
    sc.render.threads_mode, sc.render.threads = 'FIXED', 1
    assert sc['dh_shot']==shot and (sc.frame_start,sc.frame_end,sc.render.fps)==(1,(stop-start)*FPS,FPS)
    if bpy.data.libraries:
        raise ValueError('Expected a self-contained project')
    if shot=='flight':
        assert reference==digest(PROJECTS/'flight.blend')
    picture = Picture(sc)
    getattr(picture,shot)()
    ordered = sorted(picture.events, key=lambda e:(e['sample'],e['source']))
    assert reference==digest(path)
    if shot in BRIDGE:
        assert reference==bridge_witness()[shot][0]['project_sha256']
    data = dict(shot=shot, camera=sc.camera.name, frames=sc.frame_end, first_sample=start*RATE,
                project_sha256=reference, checks=picture.checks, probes=picture.series, events=ordered)
    write(target, data, compact=True)
    print(shot, Counter(e['kind'] for e in ordered), picture.checks, flush=True)


def distance_gain(e, near, exponent=.72):
    dist = (near/e['range_m'])**exponent
    if e['uv'] is None:
        return dist*.36
    # Sound falls away gradually toward the edges. Keep a little outside frame.
    u,v = e['uv']
    outside = max(0., abs(u-.5)-.5, abs(v-.5)-.5)
    return min(1.4,dist)*(.23+.77*np.exp(-2.8*outside))


def emit(buf, event, mono, gain, *, lead=0, echo=0.):
    """Locate an effect in stereo and measure the isolated direct sound.

    Lead is the build-up time in samples before the motion cue. Moving birds
    follow the camera pan across a ten-frame arc. The narrow interaural delay
    is held at its central value, avoiding pitch jumps on quick passes.
    """
    start, pan = event['arrive']-lead, event['pan']
    n = len(mono)
    direct = stereo(n+max(event['ear_lag']))
    if 'pan_arc' in event:
        path = np.interp((np.arange(n)-lead)/SPF, event['arc_frames'], event['pan_arc'])
        theta = (np.pi/4)*(1.+path)
        for ch, power in enumerate((np.cos(theta),np.sin(theta))):
            off = event['ear_lag'][ch]
            direct[off:off+n,ch] = gain*mono*power
    else:
        put(direct, 0, mono, gain, pan)
    if not np.isfinite(direct).all() or start < 0 or start+len(direct)>len(buf):
        raise ValueError(f'Bad transient at {start} · {event["source"]}')
    buf[start:start+len(direct)] += direct
    # A single early return is deliberately softer and broader than the attack.
    if echo:
        put(buf, start+round(RATE*(.023+.009*pan)), mono, gain*echo, -.61*pan)
    energy = np.sum(np.square(direct,dtype=float),axis=0)
    power = np.sum(direct*direct, axis=1)
    sample = int(power.argmax())
    hits = np.flatnonzero(power>power[sample]*1.e-6)
    balance = 10.*np.log10(energy[1]/energy[0])
    # Estimate the lag independently from the signals, for both ITD signs.
    left, right = direct.T
    # r[n+d] is later than l[n] when d>0.
    extent = 23
    dots = [np.dot(left[extent:-extent],right[extent+d:len(direct)-extent+d])
            for d in range(-extent+1,extent)]
    lag = int(np.argmax(dots))-(extent-1)
    if lag!=event['ear_lag'][1]-event['ear_lag'][0]:
        raise ValueError(f'Interaural lag mismatch at {start}')
    if abs(pan)>.05 and balance*pan<0.:
        raise ValueError(f'Pan reversed at {start}')
    event['direct'] = dict(first_60=start+int(hits[0]), last_60=start+int(hits[-1]),
                           peak_sample=start+sample, peak=rounded(np.max(np.abs(direct))),
                           anchor_offset=-lead, right_minus_left_samples=lag,
                           right_minus_left_db=round(float(balance),3), gain=round(float(gain),8))


def wind(a,rng):
    # Shared pressure below the trees. The high band is allowed to spread in air.
    air(a,rng,0.,SPAN,.628,1.94,
        [(56,151,.00209),(167,418,.00178),(484,1126,.000853),(1180,2137,.00038)],
        [(0.,.83),(1.19,1.06),(2.81,.68),(5.,.819),(6.79,1.),(9.,.68),
         (11.14,.53),(14.,.36),(15.57,.83),(17.79,.88),(20.11,.72),(23.48,.82),
         (24.95,.54),(27.62,.65),(30.45,.38),(31.81,.59),(35.61,.36),
         (39.88,.42),(42.12,.59),(44.81,.71),(47.65,.5),(50.19,.39),
         (53.04,.66),(55.21,.39),(57.07,.68),(60.6,.72),(61.97,.42)],.51)
    for t0, life, f0, pan, amp in ((.02,3.28,308,.23,.00112),(4.3,3.73,523,-.31,.001),
               (14.76,3.96,341,-.64,.00137),(19.83,3.81,408,.61,.00123),
               (22.55,3.27,211,-.31,.0011),(26.82,3.87,514,.32,.00082),
               (33.4,4.97,292,-.48,.00054),(41.13,3.93,329,.39,.00081),
               (44.87,3.68,432,.51,.00149),(49.66,4.32,253,-.36,.00128),
               (55.71,5.09,194,-.33,.00112)):
        t = seconds(life)
        env = gate(t,.44*life,.59*life)*wandering(rng,t,.45,.16)
        signal = moving_band(rng,t,f0*(.67+.32*env+.071*t/life),77.)
        put(a,round(t0*RATE),signal*env,amp,pan)


def rill(a,rng,start,stop,pan,density,amplitude):
    # Entrained air in moving water. A family of nearby events shares the
    # angle of the stream and a slowly drifting range of radii.
    u = seconds(.071)
    d = .0
    while True:
        d += rng.exponential(1./density)
        if d>=stop-start-.14:
            break
        side = pan+.176*np.sin(2.17*d+1.24*pan)
        t = start+d
        near = smooth(d/.73)*smooth((stop-start-d)/.89)
        group = rng.uniform(.31,1.14)*(.817+.233*np.sin(4.43*d))
        scale = rng.uniform(.00132,.00523)
        for _ in range(int(rng.integers(1,5))):
            radius = np.clip(scale*rng.uniform(.56,1.31),.000964,.0096)
            hz = np.sqrt(3.*1.4*101325./998.)/(TAU*radius)
            decay = hz*.111+62.
            shape = np.sin(TAU*hz*(u-.00111*(1.-np.exp(-u*146))))
            shape *= np.exp(-decay*u)*gate(u,.00073,.017)
            tick = round((t+rng.uniform(.0,.059))*RATE)
            put(a,tick,shape,near*amplitude*group*rng.uniform(.65,1.27),side+rng.uniform(-.11,.11))


def water(a,rng):
    # A continuous bent reach, then lower and less sibilant water in the lotus pool.
    air(a,rng,0.,10.16,.72,1.86,
        [(119,346,.00217),(369,1037,.0023),(1074,2338,.0011),(2634,5140,.000687)],
        [(0.,.86),(2.14,.95),(3.62,.62),(5.89,.91),(7.05,.855),(8.67,1.07),(10.,.7)],.65)
    air(a,rng,7.93,24.9,1.83,2.41,
        [(127,326,.0019),(309,830,.0019),(873,1677,.00103),(1611,3830,.000648)],
        [(8.,.71),(9.43,.842),(10.69,1.05),(13.97,.68),(16.24,.71),
         (18.81,.54),(22.07,.47),(23.9,.54)],.695)
    # Under-bridge spill, diminishing as we move close to the carpet.
    air(a,rng,22.26,43.14,2.14,1.43,
        [(144,396,.00148),(453,1227,.00119),(1249,2278,.00056)],
        [(22.45,.67),(24.41,.997),(28.21,.67),(30.86,.52),(32.14,.479),
         (33.8,.28),(38.95,.31),(42.11,.294)],.61)
    air(a,rng,54.15,SPAN,2.04,1.73,
        [(93,264,.00178),(291,767,.0012),(886,1890,.00068),(1982,3986,.000381)],
        [(54.4,.32),(55.93,.78),(57.5,1.),(59.02,.75),(61.89,.59)],.702)


    # Lower the steady wash so the short water texture remains audible.
    a *= np.float32(.67)
    for values in ((.03,9.55,.53,21.,.00541),(.01,9.72,-.37,26.,.00593),
                   (7.97,14.34,.208,8.1,.00321),(8.82,15.73,-.49,5.78,.00341),
                   (15.87,24.82,.33,4.2,.00136),(22.93,30.33,-.43,6.31,.00168),
                   (55.51,61.46,.38,5.19,.00281)):
        rill(a,rng,*values)


def eddies(a,rng,events):
    # Air trapped in a swiftly compressed pocket rings only for milliseconds.
    design = {'sip':(.386,.041,.00367,7), 'lift':(.426,.071,.00312,4),
              'eddy':(.72,.26,.0038,12), 'wake':(.536,.124,.00419,16),
              'falls':(1.136,.36,.0043,22)}
    for e in events:
        kind = e['kind']
        if kind=='breath':
            t = seconds(.424)
            sound = (.67*band(rng,len(t),167,617)+.55*band(rng,len(t),712,1432)
                      +.18*band(rng,len(t),1589,3540))
            sound *= gate(t,.049,.37)*wandering(rng,t,.067,.241)
            emit(a,e,sound,.00251*distance_gain(e,14.),lead=round(.041*RATE))
            continue
        life,lead,amp,bubbles = design[kind]
        # The opening eddy appears within the first quarter-second.
        lead = min(lead,.85*e['arrive']/RATE)
        if kind=='falls':
            amp *= distance_gain(e,10.,1.17)
        elif kind=='wake':
            amp *= distance_gain(e,4.3)*(.57+5.51*e['speed_m_s'])
        elif kind in ('sip','lift'):
            amp *= distance_gain(e,14.)
        else:
            amp *= distance_gain(e,10.)
        t = seconds(life)
        g = .456 if kind=='falls' else .287
        noise = (.631*band(rng,len(t),158,489)+.487*band(rng,len(t),548,1476)
                 +g*band(rng,len(t),1631,3668)+.127*grains(rng,t,456,1810,5316,.00214))
        noise *= gate(t,lead,life-lead)*wandering(rng,t,.061,.221)
        noise *= .85 if kind=='falls' else .66
        for _ in range(bubbles):
            # Approximate the Minnaert resonance of a small water bubble.
            u = seconds(.09)
            radius = rng.uniform(.00202,.00748)
            hz = np.sqrt(3.*1.4*101325./998.)/(TAU*radius)
            x = np.sin((TAU*hz)*(u-.0018*(1.-np.exp(-109*u))))
            x += .161*band(rng,len(u),1250,4260)
            x *= np.exp(-u*(45.+.042*hz))*gate(u,.00054,.02)
            offset = np.clip(rng.normal(lead+.041,.082*life+.022),.009,life-.095)
            j = round(offset*RATE)
            noise[j:j+len(u)] += rng.uniform(.561,1.41)*x
        emit(a,e,noise,amp,lead=round(lead*RATE),echo=.091)


def feather(a,rng,events):
    for e in events:
        # Downstroke pressure, soft turbulent edge and a delayed return ruffle.
        speed = e['speed_m_s']
        life = np.clip(2.83/(speed+1.25),.27,.44)
        t = seconds(life)
        s = t/life
        strike = np.exp(-.5*((s-.328)/.134)**2)
        back = np.exp(-.5*((s-.746)/.146)**2)
        low = .86*band(rng,len(t),77,204)+.36*band(rng,len(t),262,538)
        sweep = moving_band(rng,t,(385+47*speed)*(1.-.43*s),114.)
        vanes = .42*band(rng,len(t),736,2413)+.14*band(rng,len(t),2641,5039)
        detail = .18*grains(rng,t,236,734,4328,.0038)
        flutter = wandering(rng,t,.031,.174)
        hit = (.73*low+.38*sweep+vanes*flutter)*strike
        hit += .46*(vanes+.28*sweep+detail)*back*flutter
        hit *= gate(t,.063,.071)
        gain = .00568*distance_gain(e,11.2,.876)*(speed/7.4)**1.34
        emit(a,e,hit,gain,lead=round(.328*life*RATE),echo=.167)


def steps(a,rng,events):
    # A short distributed load on an individual plank followed by the sole.
    for e in events:
        plank = e['kind']=='plank'
        t = seconds(.358)
        if plank:
            size = rng.uniform(.89,1.065)
            sole = (.85*band(rng,len(t),91,229)+.513*band(rng,len(t),237,693)
                    +.227*band(rng,len(t),888,2127))*np.exp(-33*t)
            board = sum(c*np.sin(TAU*hz*size*t)*np.exp(-d*t)
                        for c,hz,d in ((.58,163,33),(.341,324,48),(.238,576,66),(.118,873,78)))
            toe = band(rng,len(t),183,1044)*np.exp(-48*t)*gate(t,.009,.071)
            sole += np.roll(toe,round(rng.uniform(.022,.039)*RATE))*.271
            brush = grains(rng,t,426,556,2674,.0028)*smooth(t/.044)*np.exp(-21*t)
            wave = (sole+.56*board+.48*brush)*gate(t,rng.uniform(.0061,.0131),.091)
            gain = (.00684,.00572,.00482)[e['walker']]*rng.uniform(.79,1.145)
            if e['bridge']==1:
                gain *= .38
            else:
                gain *= .895
            gain *= distance_gain(e,5.4,.768)
            if e['bridge']==-1 and e['walker']==1 and e['foot']==-1:
                # Occasionally a second sound as the forward plank unloads.
                sources.wood(a,rng,e['arrive']+round(.085*RATE),e['pan'],gain*.11,size)
            emit(a,e,wave,gain,echo=.126)
        else:
            # Ball of the foot on a carpet. High frequencies die out rapidly.
            sole = (.87*band(rng,len(t),73,186)+.717*band(rng,len(t),182,479)
                    +.177*band(rng,len(t),612,1594))*np.exp(-26*t)
            bend = np.exp(-60*t)*np.sin(TAU*(108*t-.063*(1.-np.exp(-73*t))))
            fibre = grains(rng,t,459,698,2539,.0023)*np.exp(-21*t)*smooth(t/.039)
            gain = .00938*distance_gain(e,5.)*(.52+2.73*e['speed_m_s'])
            emit(a,e,(sole+.714*bend+.183*fibre)*gate(t,.011,.084),gain,echo=.087)
    room(a,rng,22.,43.,6.48,8.61,5.4,.433,.279)


def brush(a,rng,events):
    # The wide leaves and each staggered petal ring move independently.
    for e in events:
        leaf = e['kind']=='willow'
        life = rng.uniform(.69,1.12) if leaf else rng.uniform(.435,.681)
        t = seconds(life)
        env = gate(t,.395*life,.62*life)*wandering(rng,t,.047,.207)
        if leaf:
            dry = (.72*band(rng,len(t),684,1817)+.584*band(rng,len(t),1960,4412)
                   +.38*grains(rng,t,345,2550,5883,.0028))
            lead = min(.395*life,.984*e['arrive']/RATE)
            amp = .00284*distance_gain(e,6.)*(.55+1.25*e['speed_m_s'])
        else:
            dry = (.623*band(rng,len(t),917,1970)+.664*band(rng,len(t),2321,4449)
                   +.32*grains(rng,t,181,1435,4438,.00217))
            lead = .395*life
            if e['kind']=='lotus':
                amp = .000812*distance_gain(e,3.4)*(.47+.46*e['opening_rate'])
            else:
                amp = .001843*distance_gain(e,5.12)*(.64+.782*e['angular_speed'])
        emit(a,e,env*dry,amp,lead=round(lead*RATE))


def cloth(a,rng,events):
    # Broad sleeves displace air. Fabric friction occupies a smaller patch.
    widths = {'sash':(.287,.484,.00171), 'hem':(.281,.456,.00296),
              'silk':(.497,.74,.00367), 'banner':(.78,1.28,.00379)}
    tones = {'绯霞':(331,1070,1.2), '碧烟':(424,1350,.96), '檀金':(523,1540,.79),
             'palm.L':(781,2120,.53), 'ankle.L':(660,1478,.69)}
    for e in events:
        if e['source'] in tones:
            lo,hi,amount = tones[e['source']]
            life = rng.uniform(.59,1.09) if lo<600 else rng.uniform(.34,.569)
            gain = amount*.00345*(.29+1.78*e['relative_m_s'])*(3.4/e['range_m'])**.73
        else:
            lo,hi = ((317,1122) if e['kind']=='silk' else (577,1898))
            lower,upper,amp = widths[e['kind']]
            life = rng.uniform(lower,upper)
            gain = amp*(.312+1.034*e['speed_m_s'])*distance_gain(e,4.7)
        t = seconds(life)
        envelope = gate(t,.401*life,.614*life)
        bright = band(rng,len(t),hi,2980)+.47*band(rng,len(t),2997,5632)
        slip = moving_band(rng,t,hi*(.721+.31*envelope),213.)
        flutter = band(rng,len(t),.71*lo,.94*hi)+.367*bright+.157*slip
        patch = np.exp(-.5*((t-.353*life)/(.138*life))**2)
        folds = grains(rng,t,376,hi*1.1,4534,.00188)
        first = np.exp(-.5*((t-.215*life)/(.076*life))**2)
        face = .65+.28*patch+.148*first
        signal = (flutter*face+.23*folds*patch+.14*bright*first)
        signal *= envelope*wandering(rng,t,.043,.194)
        emit(a,e,signal,gain,lead=round(.401*life*RATE))
    room(a,rng,23.,42.92,6.48,8.61,5.4,.49,.238)
    room(a,rng,43.,55.89,6.5,8.6,5.9,1.12,.522)


def lantern(a,rng,events):
    """A soft floating cup breaks the surface. A small wick stirs in the air."""
    for e in events:
        if e['kind']=='lamp':
            t = seconds(.73)
            touch = (.72*band(rng,len(t),108,282)+.65*band(rng,len(t),316,754)
                     +.462*band(rng,len(t),876,2689))
            touch *= .855*np.exp(-21*t)*gate(t,.014,.154)
            ripples = .54*band(rng,len(t),167,639)+.27*band(rng,len(t),765,2286)
            rim = grains(rng,t,244,1360,4261,.0037)
            stress = gate(t,.076,.663)*wandering(rng,t,.067,.226)
            lag = e['ripple_delay']
            pulse = np.zeros(len(t)+lag)
            pulse[:len(t)] = touch
            pulse[lag:] += .396*(ripples+.198*rim)*stress
            # A few small air releases after the rim has parted the water.
            for j,sec in enumerate((.006,.015,.031,.048,.084,.142,.196,.268)):
                u = seconds(.104)
                radius = rng.uniform(.0023,.0047)*(1.15-.046*j)
                hz = np.sqrt(3.*1.4*101325./998.)/(TAU*radius)
                fizz = np.sin((TAU*hz)*(u-.00198*(1.-np.exp(-u*86))))
                fizz *= np.exp(-u*(39.+hz*.051))*gate(u,.00138,.017)
                start = lag+round((sec+rng.uniform(-.003,.007))*RATE)
                pulse[start:start+len(u)] += fizz*(.484-.046*j)
            emit(a,e,pulse,.00417*distance_gain(e,3.68),echo=.118)
        else:
            life = rng.uniform(.421,.65)
            t = seconds(life)
            glow = .55*band(rng,len(t),235,584)+.371*band(rng,len(t),1842,3726)
            heat = moving_band(rng,t,916.+233*np.sin(TAU*t/life),174.)
            air_noise = (glow+.216*heat)*gate(t,.122,life-.111)*wandering(rng,t,.037,.261)
            # A wick contracts a little unevenly. Each short grain dies unpitched.
            for sec in (.137,.228):
                u = seconds(.031)
                flare = band(rng,len(u),1300,5180)*gate(u,.00132,.012)*np.exp(-231*u)
                start = round((sec+rng.uniform(-.017,.021))*RATE)
                air_noise[start:start+len(u)] += rng.uniform(.31,1.08)*flare
            emit(a,e,air_noise,.00151*distance_gain(e,3.8),lead=round(.115*RATE))


def markers(folder, provisional):
    records, hashes = {}, {}
    witnesses = bridge_witness()
    for shot,(start,end) in CUTS.items():
        if provisional and shot=='dusk':
            continue
        path = folder/(shot+'.json')
        data = read(path)
        assert shot==data['shot'] and start*RATE==data['first_sample']
        assert data['frames']==FPS*(end-start)
        if shot in witnesses:
            ref, witness = witnesses[shot]
            assert data['project_sha256']==ref['project_sha256']
            assert data['checks']['reference_sha256']==witness
            assert data['checks']['matching_cut_transforms']==len(ref['cut'])
        marks = data['events']
        assert marks and sorted(marks, key=lambda e:e['sample'])==marks
        for e in marks:
            assert e['sample']==start*RATE+SPF*(e['frame']-1) and 1<=e['frame']<=data['frames']
            assert e['arrive']==e['sample']+e['air_delay']
            assert abs(e['air_delay']-e['range_m']*RATE/SPEED)<.501
            assert stereo_offsets(e['pan'])==e['ear_lag']
        records[shot] = marks
        hashes[shot] = digest(path)
    if not provisional:
        end = read(folder/'bloom.json')['checks']['wake_end_m']
        begin = read(folder/'pond.json')['checks']['wake_start_m']
        if max(np.linalg.norm(np.array(begin[n])-end[n]) for n in end)>.001:
            raise ValueError('Waterfowl moved across the cut')
    return records, hashes


def encode(file, track):
    if file.exists():
        raise FileExistsError(file)
    if not np.isfinite(track).all() or track.shape!=(COUNT,2) or track.dtype!=np.float32:
        raise ValueError('Expected full stereo mix')
    wavfile.write(file, RATE,track)
    rate, samples = wavfile.read(file)
    if rate!=RATE or samples.dtype!=np.float32 or not np.array_equal(track,samples):
        raise ValueError('WAV mismatch')


def combine(folder, records, stems):
    passes = {wind:(), water:(), eddies:('sip','lift','breath','eddy','wake','falls'),
              brush:('willow','petal','lotus'), feather:('wings',), steps:('plank','carpet'),
              cloth:('hem','silk','sash','banner'), lantern:('lamp','flame')}
    mix, levels = stereo(COUNT), {}
    all_events = [e for shot in CUTS for e in records.get(shot,[])]
    for i,(fn,kinds) in enumerate(passes.items()):
        rng = np.random.default_rng(SEED+101*i)
        if fn is lantern and 'dusk' not in records:
            continue
        a = stereo(COUNT)
        label = fn.__name__
        args = [[e for e in all_events if e['kind'] in kinds]] if kinds else []
        fn(a, rng, *args)
        mix += a
        levels[label] = metrics(a)
        levels[label]['pcm_sha256'] = sha256(a.tobytes()).hexdigest()
        print(label, levels[label], flush=True)
        if stems:
            encode(folder/(label+'.wav'), a)
    assert all('direct' in e for e in all_events)
    return mix, levels


def boundaries(track):
    out = {}
    for shot, (start, stop) in CUTS.items():
        head, tail = start*RATE, stop*RATE
        strip = track[head:tail]
        mark = dict(first_frame=1+start*FPS, frames=(stop-start)*FPS, first_sample=head,
                    samples=len(strip), **metrics(strip))
        if head:
            span = round(.05*RATE)
            left, right = track[head-span:head], track[head:head+span]
            jump = np.abs(track[head]-track[head-1])
            near = np.diff(track[head-span:head+span],axis=0)
            reference = np.max(np.abs(np.delete(near,span-1,axis=0)),axis=0)
            mark.update(before_50ms_dbfs=level(left), after_50ms_dbfs=level(right),
                        jump_abs=[round(float(x),8) for x in jump],
                        jump_over_local_peak=[rounded(x) for x in jump/reference])
        out[shot] = mark
    return out


def describe(records):
    events = []
    for shot, group in records.items():
        for e in group:
            events.append(dict(shot=shot, **{k:e[k] for k in
                               ('source','frame','sample','arrive','kind','pan')}, **e['direct']))
    return events


def timeline(folder, data, events):
    """Draw a time/azimuth map below smoothed left and right digital levels."""
    from html import escape
    pigments = ('#16747a','#54753d','#554877','#a45928','#a13e39','#c58a20')
    groups = [('水流与白鹿', ('eddy','wake','sip','lift','breath','falls')),
              ('柳丝与花瓣', ('willow','petal')), ('丹顶鹤', ('wings',)),
              ('履与足', ('carpet','plank')), ('衣料与幡', ('sash','silk','hem','banner')),
              ('灯与水', ('flame','lamp','lotus'))]
    sections = ('青绿山水','双鸳开莲','鹤入池台','桥上行列','反弹琵琶','持莲飞天','月下浮灯')
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1520" height="712" viewBox="0 0 1520 712">',
           '<title>千年敦煌 · 环境与动作声</title>',
           '<rect width="1520" height="712" fill="#f9f3e5"/>',
           '<g font-family="Noto Sans CJK SC, sans-serif" fill="#443027">']
    def text(x,y,s,k=17,align='middle'):
        svg.append(f'<text x="{x}" y="{y}" text-anchor="{align}" font-size="{k}">{escape(s)}</text>')
    def line(x1,y1,x2,y2,tone='#b5a38d',width=1):
        svg.append(f'<path d="M{x1} {y1}L{x2} {y2}" fill="none" stroke="{tone}" stroke-width="{width}"/>')
    def x(seconds):
        return 147+21.5*seconds
    text(29,42,'千年敦煌 · 环境与动作声',26,'start')
    text(1481,41,'48 kHz   /   双声道   /   24 帧每秒   /   62 秒',17,'end')
    for i,(a,b) in enumerate(CUTS.values()):
        if i%2==0:
            svg.append(f'<rect x="{x(a)}" y="64" width="{x(b)-x(a)}" height="557" fill="#f1e8d6"/>')
        text(x((a+b)/2.),89,sections[i],19)
        text(x(a),117,str(a),15)
        line(x(a),125,x(a),621)
    text(x(SPAN),117,str(SPAN),15)
    line(x(SPAN),125,x(SPAN),621)
    text(27,117,'秒',16,'start')
    for tick in range(SPAN):
        line(x(tick),125,x(tick),132)
    for db in (-20,-30,-40,-50):
        y = 146+3*(-db-20)
        line(x(0),y,x(SPAN),y,'#dacbb6')
        text(131,y+5,'−'+str(-db),14,'end')
    text(27,177,'电平',17,'start')
    text(27,201,'dBFS',15,'start')
    rms = np.mean(np.square(data.reshape(SPAN*20, RATE//20, 2),dtype=float),axis=1)
    db = np.clip(10.*np.log10(np.maximum(rms,1.e-12)),-54.,-14.)
    for c,name in enumerate(('左声道','右声道')):
        color = (pigments[0],pigments[4])[c]
        points = ' '.join(f'{x((i+.5)/20):.1f},{146+3*(-v-20):.1f}' for i,v in enumerate(db[:,c]))
        svg.append(f'<polyline points="{points}" fill="none" stroke="{color}" stroke-width="1.4"/>')
        line(28,259+c*24,51,259+c*24,color,3)
        text(59,264+c*24,name,14,'start')
    text(x(0),282,'上图是每 50 毫秒的均方根电平，下图按声音到达近耳的时刻标点。每行中线居中，向上偏右，向下偏左。',16,'start')
    for row,(heading,kinds) in enumerate(groups):
        y = 323+54*row
        text(27,y+6,heading,17,'start')
        line(x(0),y,x(SPAN),y,'#cdbca2')
        for e in events:
            if e['kind'] not in kinds:
                continue
            u,v = x(e['arrive']/RATE), y-23*e['pan']
            tip = f"{e['source']} · {e['frame']} 帧 · {e['arrive']/RATE:.5f} 秒 · {e['pan']:+.3f}"
            svg.append(f'<circle cx="{u:.2f}" cy="{v:.2f}" r="3.7" fill="{pigments[row]}" '
                       f'fill-opacity=".86"><title>{escape(tip)}</title></circle>')
    line(27,640,1481,640)
    text(27,673,'动作点取自工程与镜头投影。风、流水底声与反射持续变化，未单独画点。',16,'start')
    text(1481,673,f'{len(events)} 个动作点',16,'end')
    svg.append('</g></svg>')
    with (folder/'timeline.svg').open('x', encoding='utf-8') as fp:
        fp.write('\n'.join(svg)+'\n')


def build(folder, inputs, *, stems=False, provisional=False):
    records, sources_sha = markers(inputs, provisional)
    mix, levels = combine(folder, records, stems)
    track = sosfilt(butter(2,33.,fs=RATE,btype='highpass',output='sos'),mix,axis=0)
    edge = round(.103*RATE)
    env = smooth(np.linspace(0.,1.,edge))
    track[:edge] *= env[:,None]
    track[-edge:] *= env[::-1,None]
    data = track.astype('<f4')
    scratch = folder/'raw.wav'
    encode(scratch, data)
    before = meter(scratch)
    gain = min(-28.0-before['i'], -7.5-before['tp'])
    data *= np.float32(10**(gain/20.))
    path = folder/'mural.wav'
    encode(path, data)
    after = meter(path)
    raw = data.tobytes()
    args = ['ffmpeg','-v','error','-nostdin','-threads','1','-i',str(path),
            '-f','f32le','-c:a','pcm_f32le','-threads','1','pipe:1']
    if subprocess.check_output(args)!=raw:
        raise ValueError('Independent FFmpeg readback mismatch')
    assert after['tp']<=-7.39 and (data[0]==0.).all() and (data[-1]==0.).all()
    shots = boundaries(data)
    scripts = {p.name:digest(p) for p in sorted(Path(__file__).parent.glob('*.py'))}
    contacts = describe(records)
    write(folder/'objects.json', contacts, compact=True)
    timeline(folder, data, contacts)
    fade = [dict(offset_s=start, rms_dbfs=level(data[j:j+RATE//10])) for start in
            (.0,.1,.2,.3,.4,.5,.6,60.,60.5,61.,61.4,61.7,61.8,61.9) for j in [round(start*RATE)]]
    report = dict(file=path.name, sha256=digest(path), pcm_sha256=sha256(raw).hexdigest(),
                  format='pcm_f32le', channels=2, per_channel=COUNT, rate=RATE, seconds=SPAN,
                  frames=SPAN*FPS, fps=FPS, samples_per_frame=SPF, nbytes=path.stat().st_size,
                  groups_before_gain=levels, samples=metrics(data), gaindb=round(gain,4),
                  before=before, after=after, shots=shots, seed=SEED, sound_speed_m_s=SPEED,
                  script_sha256=scripts, source_sha256=sources_sha, provisional=provisional,
                  numpy=np.__version__, scipy=scipy.__version__, readback='SciPy and FFmpeg matched PCM',
                  meter='FFmpeg loudnorm input, i LUFS, lra LU, tp dBTP, thresh LUFS',
                  ffmpeg=subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0],
                  direct_sha256=digest(folder/'objects.json'), objects=len(contacts),
                  timeline_sha256=digest(folder/'timeline.svg'),
                  edge_rms_100ms=fade, ends=[data[0].tolist(),data[-1].tolist()])
    write(folder/'mural.json',report)
    print(path, after, report['sha256'], flush=True)


def verify(folder, area):
    """Read the saved parts in a separate pass and verify every output sample."""
    import json
    report = read(area/'mural.json')
    mix = area/'mural.wav'
    assert not report['provisional'] and digest(mix)==report['sha256']
    acc = np.zeros((COUNT,2),dtype='f')
    parts = ('wind','water','eddies','brush','feather','steps','cloth','lantern')
    for part in parts:
        rate, a = wavfile.read(area/(part+'.wav'))
        assert rate==RATE and a.dtype==np.float32 and a.shape==acc.shape
        assert sha256(a.tobytes()).hexdigest()==report['groups_before_gain'][part]['pcm_sha256']
        acc += a
    rebuilt = sosfilt(butter(2,33.,fs=RATE,btype='highpass',output='sos'),acc,axis=0)
    edge = round(.103*RATE)
    x = np.linspace(0.,1.,edge)
    env = x*x*(3.-2.*x)
    rebuilt[:edge] *= env[:,None]
    rebuilt[-edge:] *= env[::-1,None]
    reference = rebuilt.astype(np.float32)
    assert np.array_equal(reference,wavfile.read(area/'raw.wav')[1])
    reference *= np.float32(10**(report['gaindb']/20.))
    r,data = wavfile.read(mix)
    assert r==RATE and np.array_equal(data,reference) and np.isfinite(reference).all()
    probe = ['ffprobe','-v','error','-select_streams','a','-show_entries',
             'stream=codec_name,time_base,duration_ts,duration,channels,sample_rate,sample_fmt,bits_per_sample',
             '-of','json',str(mix)]
    audio, = json.loads(subprocess.check_output(probe))['streams']
    assert audio['codec_name']=='pcm_f32le' and audio['duration_ts']==COUNT
    assert audio['channels']==2 and int(audio['sample_rate'])==RATE
    shots = sorted(report['shots'].values(),key=lambda s:s['first_sample'])
    assert [s['first_sample'] for s in shots]==[s*RATE for s in (0,9,15,24,31,43,55)]
    hashes = [sha256(channel.tobytes()).hexdigest() for channel in data.T]
    assert hashes[0]!=hashes[1]
    marks = read(area/'objects.json')
    assert digest(area/'objects.json')==report['direct_sha256']
    assert report['objects']==len(marks)
    for e in marks:
        assert e['sample']%SPF==0 and 0<=e['first_60']<=e['peak_sample']<=e['last_60']<COUNT
        assert e['right_minus_left_samples']==-round(RATE*.00043*e['pan'])
        assert abs(e['pan'])<=.05 or e['right_minus_left_db']*e['pan']>0.
    frames = np.mean(np.square(data.reshape(-1,SPF,2),dtype=float),axis=1)
    levels = 10*np.log10(np.maximum(frames,1.e-15))
    cross = np.sum(np.multiply(data[:,0],data[:,1],dtype=float).reshape(-1,SPF),axis=1)
    corr = cross/(SPF*np.sqrt(np.prod(frames,axis=1)))
    assert np.isfinite(corr).all()
    proof = dict(wav=report['sha256'],ffprobe=audio,sample_peaks=np.abs(data).argmax(axis=0).tolist(),
                 peak_levels_dbfs=(20*np.log10(np.max(abs(data),axis=0))).round(6).tolist(),
                 pcm_lr_sha256=hashes,stems=len(parts),rebuilt_pcm_matches=True,events_verified=len(marks),
                 frame_level_range_dbfs=[levels.min(axis=0).round(6).tolist(),levels.max(axis=0).round(6).tolist()],
                 minimum_frame_correlation=rounded(corr.min()),
                 zero_frames=int(np.count_nonzero(frames.sum(axis=1)==0)),
                 cuts_max_relative_jump=max(max(e.get('jump_over_local_peak',[0])) for e in shots),
                 min_pan=min(e['pan'] for e in marks),max_pan=max(e['pan'] for e in marks))
    write(folder/'independent.json',proof)
    print(proof,flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('take')
    parser.add_argument('--measure',nargs='+',choices=CUTS,help='Read actual saved projects')
    parser.add_argument('--project',type=Path,help='Study project for a single shot')
    parser.add_argument('--verify',help='Audit a full take created with --stems')
    parser.add_argument('--logs',help='Use measured events from this build instead of the archive')
    parser.add_argument('--stems',action='store_true')
    parser.add_argument('--provisional',action='store_true',help='Workprint with no lantern action')
    args = parser.parse_args()
    folder = output(args.take)
    if args.verify:
        if args.measure or args.project or args.logs or args.stems or args.provisional or any(folder.iterdir()):
            parser.error('Use a fresh output and only --verify with the name of a take')
        verify(folder, output(args.verify))
    elif args.measure:
        if args.logs or args.stems or args.provisional or (args.project and len(args.measure)!=1):
            parser.error('Use --measure with shot names, or one shot and --project')
        for shot in args.measure:
            measure(folder, shot, args.project)
    else:
        if args.project or any(folder.iterdir()):
            parser.error('Use a fresh folder for the mix and --project only with --measure')
        build(folder, output(args.logs) if args.logs else ARCHIVE,
              stems=args.stems, provisional=args.provisional)


if __name__=='__main__':
    main()
