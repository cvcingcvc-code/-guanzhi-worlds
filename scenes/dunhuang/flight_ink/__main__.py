"""Two low-resolution camera checks. Never writes into the source project tree."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
import os
import re
import resource
import subprocess
from time import monotonic, process_time

import bpy
import numpy as np
from PIL import Image

from ..access import ROOT, BUILD, ARCHIVE, check_cloud, project
from scripts.dunhuang import configure, reopen, signature, output, sha
from . import apply, branch, PROFILES, INK, HALO, KEY, WASH

REFERENCE = ROOT/'evidence/dunhuang/flight'
F19 = '69f750544cd2743b23334fd25042b7f1efc532687ed94529d5a7a2395f70e4f6'
FRAMES = (145,85)
BOXES = {
    145: dict(face=(327,109,400,174), near_hand=(418,270,497,322),
              near_arm=(496,193,575,298), lotus_arm=(155,274,336,344),
              sleeve=(429,141,531,228), wall=(12,61,252,185)),
    85: dict(face=(180,72,239,124), near_hand=(191,201,239,239),
             near_arm=(231,146,286,225), lotus_arm=(84,152,198,217),
             sleeve=(235,108,288,162), wall=(336,104,426,157)),
}


def dump(path, values):
    with path.open('x',encoding='utf-8') as f:
        json.dump(values,f,indent=2,ensure_ascii=False,allow_nan=False)
        f.write('\n')


def snapshot(sc):
    """Record all evaluated vertex positions, object transforms and lighting."""
    graph = bpy.context.evaluated_depsgraph_get()
    weighted = sha256()
    matrices = sha256()
    lamps = {}
    n = 0
    for ob in sorted(sc.objects,key=lambda ob:ob.name):
        v = ob.evaluated_get(graph)
        matrices.update(ob.name.encode()+b'\0')
        matrices.update(np.asarray(v.matrix_world,dtype='<f4').tobytes())
        if ob.type=='MESH':
            coords = np.empty(3*len(v.data.vertices),dtype='f')
            v.data.vertices.foreach_get('co',coords)
            weighted.update(ob.name.encode()+b'\0')
            weighted.update(coords.tobytes())
            n += len(coords)//3
        if ob.type=='LIGHT':
            lamps[ob.name] = [v.data.energy, list(v.data.color), v.data.size]
    cam = sc.camera.data
    return dict(vertices=n, local_xyz=weighted.hexdigest(), object_matrices=matrices.hexdigest(),
                lights=lamps, camera=sc.camera.name, focus=cam.dof.focus_distance, lens=cam.lens,
                fstop=cam.dof.aperture_fstop, wall=sc.objects['画壁 · 设色'].data.materials[0].name)


def curves(mat):
    """All key values, tangents and interpolation modes on the material tree."""
    tree = mat.node_tree
    values = []
    for fc in tree.animation_data.action.fcurves:
        values.append([fc.data_path,fc.array_index,[
            [list(k.co),list(k.handle_left),list(k.handle_right),k.interpolation]
            for k in fc.keyframe_points]])
    assert values
    return sha256(json.dumps(values,sort_keys=True).encode()).hexdigest()


def check_profiles(sc,slots):
    census = {}
    for ob in sc.objects:
        if ob.type=='MESH':
            for slot in ob.material_slots:
                if slot.material.name.startswith('持莲墨 · '):
                    census[ob.name] = slot.material.name
    assert census=={ob:values[1] for ob,values in slots.items()}
    result = {}
    for name in PROFILES:
        mat = bpy.data.materials['持莲墨 · '+name]
        parent = bpy.data.materials[PROFILES[name]['material']]
        new, inherited = curves(mat), curves(parent)
        assert new==inherited
        assert branch(mat)[0].inputs['Base Color'].links[0].from_node.label=='赭线'
        result[name] = new
    return result


def match(camera, expected):
    for key in ('camera','lens','focus','eye','euler'):
        if camera[key]!=expected[key]:
            raise ValueError('Different camera '+key)


def compare(frame,output_path,ref):
    baseline = REFERENCE/ref['file']
    assert sha(baseline)==ref['sha256']
    with Image.open(baseline) as im:
        a = np.asarray(im.convert('RGB'))
    with Image.open(output_path) as im:
        b = np.asarray(im.convert('RGB'))
    assert a.shape==b.shape==(360,640,3)
    assert sha256(a.tobytes()).hexdigest()==ref['rgb']
    signed = b.astype(np.int16)-a.astype(np.int16)
    change = np.max(np.abs(signed),axis=2)
    stats = {}
    for key,box in dict(all=(0,0,640,360),**BOXES[frame]).items():
        x,y,u,v = box
        patch = change[y:v,x:u]
        rgb = signed[y:v,x:u]
        stats[key] = dict(box=box, pixels=patch.size, max=int(patch.max()),
                          changed=int((patch>0).sum()), at_least_six=int((patch>=6).sum()),
                          rgb_signed=rgb.mean(axis=(0,1)).round(4).tolist(),
                          rms=round(float(np.sqrt(np.mean(np.square(rgb,dtype=float)))),4))
    return stats


def main():
    started, cpu = monotonic(), process_time()
    check_cloud()
    if len(os.sched_getaffinity(0))!=1 or os.getpriority(os.PRIO_PROCESS,0)<11:
        raise RuntimeError('Use a single CPU at nice 11 or below in priority')
    ap = ArgumentParser(description=__doc__)
    ap.add_argument('take', help='New study number such as I01')
    name = ap.parse_args().take
    folder = BUILD/'flight_ink'/name
    if not re.fullmatch(r'I[0-9]{2}[a-z]?',name) or folder.resolve()!=folder:
        ap.error('Expected a fresh flight ink take')
    path = project(ARCHIVE/'flight.blend')
    assert sha(path)==F19
    runs = json.loads((REFERENCE/'F19.json').read_text())['runs']
    study = runs[0]
    baseline = {}
    for f in FRAMES:
        stamp = sha(REFERENCE/f'flight-{f:04d}.png')
        rows = [row for run in runs if run['renderer']['blend_sha256']==F19
                for row in run['per_frame'] if row['frame']==f and row['sha256']==stamp]
        if not rows:
            raise ValueError('Unregistered reference frame '+str(f))
        baseline[f] = rows[0]
    assert study['renderer']['blend_sha256']==F19
    folder.mkdir(exist_ok=False,parents=True)
    sc = reopen(path)
    assert sc['dh_shot']=='flight'
    original = signature(sc)
    initial = sc.frame_current
    evidence = {}
    for f in FRAMES:
        sc.frame_set(f)
        evidence[f] = snapshot(sc)
    sc.frame_set(initial)
    changes = apply(sc)
    time_curves = check_profiles(sc,changes)
    candidate = folder/'flight.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(candidate),compress=True,copy=True)
    sc = reopen(candidate)
    assert check_profiles(sc,changes)==time_curves
    assert sha(path)==F19
    configure(sc,640,4,2,1)
    for f in FRAMES:
        sc.frame_set(f)
        after = snapshot(sc)
        if after!=evidence[f]:
            raise ValueError('Geometry, lighting or camera changed '+str(f))
    sig = signature(sc)
    for key in ('name','shot','objects','camera','frames','fps','engine','meshes',
                'vertices','textures','armatures'):
        assert original[key]==sig[key]
    meta = dict(**sig,build=bpy.app.build_hash.decode(), blender=bpy.app.version_string,
                width=sc.render.resolution_x,height=sc.render.resolution_y,
                samples=sc.cycles.samples,bounces=sc.cycles.max_bounces,seed=sc.cycles.seed,
                colour=[sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure],
                blend_sha256=sha(candidate),threads=sc.render.threads,
                denoiser=sc.cycles.denoiser if sc.cycles.use_denoising else 'NONE')
    for key in ('width','height','samples','seed','colour','denoiser','bounces','build','blender'):
        assert meta[key]==study['renderer'][key]
    source = {str(p.relative_to(ROOT)):sha(p) for p in
              [*sorted(Path(__file__).parent.glob('*.py')), ROOT/'scripts/dunhuang.py']}
    proof = dict(head=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),
                 code=source, raw_project=F19, candidate=meta['blend_sha256'], base=original,
                 target=meta, take=name, changed_slots=changes, shade=PROFILES,
                 recipe=dict(srgb=INK,halo=HALO,axis=KEY,wash=WASH),
                 material_curve_sha256=time_curves, shared_evaluated_states=evidence,
                 source_and_copy_match=True, checked_frames=FRAMES,
                 nice=os.getpriority(os.PRIO_PROCESS,0), cpus=sorted(os.sched_getaffinity(0)),
                 prepare_seconds=round(monotonic()-started,3))
    dump(folder/'setup.json',proof)
    print('Reopened independent F19 variant',candidate,meta,flush=True)
    output(folder,sc,FRAMES,meta)
    report = {}
    for line in (folder/'frames.jsonl').read_text().splitlines():
        rendered = json.loads(line)
        f = rendered['frame']
        match(rendered,baseline[f])
        report[f] = dict(original=baseline[f], painted=rendered,
                         delta=compare(f,folder/rendered['file'],baseline[f]))
    assert tuple(report)==FRAMES and sha(path)==F19 and sha(candidate)==meta['blend_sha256']
    dump(folder/'check.json',dict(images=report,unchanged_source=F19,
         seconds=round(monotonic()-started,3),cpu_seconds=round(process_time()-cpu,3),
         peak_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,1)))
    print('Compared both pictures against F19 at the same cameras.',flush=True)


if __name__=='__main__':
    main()
