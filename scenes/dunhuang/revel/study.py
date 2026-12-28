"""Small single-thread Cycles dailies for the dancer. Never overwrite a take."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import sys
from time import perf_counter

if __name__=='__main__':
    os.environ['OPENBLAS_NUM_THREADS']='1'
    os.environ['OMP_NUM_THREADS']='1'
    os.sched_setaffinity(0, {max(os.sched_getaffinity(0))})

import bpy
from mathutils import Vector as V
from ..access import check_cloud, project, study
from ..flight.form import aim, attach, collection
from ..within.colour import setup
from . import build, dance


def hash_of(path):
    return sha256(path.read_bytes()).hexdigest()


def configure(sc,args):
    r=sc.render
    r.threads_mode='FIXED'
    r.threads=1
    r.resolution_x,r.resolution_y,r.resolution_percentage=args.width,args.width*9//16,100
    r.image_settings.file_format='PNG'
    r.image_settings.color_mode='RGB'
    r.use_persistent_data=True
    c=sc.cycles
    c.device='CPU'
    c.samples=args.samples
    c.max_bounces=0
    c.use_denoising=False
    c.use_adaptive_sampling=False
    c.seed=407
    c.use_animated_seed=False
    return r,c


def run():
    check_cloud()
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('take')
    ap.add_argument('frames', type=int, nargs='+')
    ap.add_argument('--width', type=int, default=640)
    ap.add_argument('--samples', type=int, default=3)
    ap.add_argument('--view', choices=['head','headroom','wide','back','portrait','hands','feet','profile'], default='wide')
    ap.add_argument('--reopen',type=Path)
    ap.add_argument('--save',action='store_true')
    args=ap.parse_args()
    if args.width>960 or args.width<=0 or args.width%16 or args.samples not in range(1,9):
        ap.error('Use a test resolution up to 960 and 1–8 samples')
    if min(args.frames)<1 or max(args.frames)>288 or len(set(args.frames)) != len(args.frames):
        ap.error('Use distinct frames 1–288')
    tick=perf_counter()
    base = study('revel', args.take)
    base.mkdir(parents=True,exist_ok=False)
    folder = base/'source'
    folder.mkdir()
    src=sha256()
    for path in sorted(Path(__file__).parent.glob('*.py')):
        content=path.read_bytes()
        src.update(path.name.encode()+b'\0'+content)
        (folder/path.name).write_bytes(content)
    saved = None
    if args.reopen:
        saved = project(args.reopen)
        bpy.ops.wm.open_mainfile(filepath=str(saved),load_ui=False,use_scripts=False)
        sc = bpy.context.scene
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc=bpy.context.scene
        sc.frame_start,sc.frame_end=1,288
        sc.render.fps=24
        sc.render.engine='CYCLES'
        sc.unit_settings.system='METRIC'
        setup(sc)
        build(sc)
        g=collection(sc,'试拍 · 乐舞')
        camera=attach(g,'R · 踏节',bpy.data.cameras.new('R · 踏节'))
        sc.camera=camera
        camera.data.lens = 50.
        camera.location=(.24,-5.45,1.325)
        aim(camera,(0,0,.965))
        sc.frame_set(args.frames[0])
        if args.save:
            configure(sc,args)
            sc.render.filepath="//revel-"
            saved=base/'revel.blend'
            bpy.ops.wm.save_as_mainfile(filepath=str(saved.resolve()),compress=True)
            bpy.ops.wm.open_mainfile(filepath=str(saved.resolve()),use_scripts=False,load_ui=False)
            sc=bpy.context.scene
    r,c=configure(sc,args)
    sc.camera.animation_data_clear()
    report=dict(args=sys.argv[1:], source=src.hexdigest(), head=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),
                take=args.take, view=args.view, size=[r.resolution_x,r.resolution_y], samples=c.samples,
                bounces=c.max_bounces, camera=sc.camera.name, seed=c.seed, threads=r.threads,
                colour=[sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure],
                vertices=sum(len(me.vertices) for me in bpy.data.meshes),
                objects=len(sc.objects), bones=sum(len(arm.bones) for arm in bpy.data.armatures),
                build_s=round(perf_counter()-tick,3), project_sha256=hash_of(saved) if saved else None,
                frames=[])
    print(report,flush=True)
    for f in args.frames:
        tick=perf_counter()
        sc.frame_set(f)
        rig=sc.objects['反弹 · 合舞']
        expected=dance.locate(f)[0]
        joint_error=max((expected[b.name].translation-b.head).length for b in rig.pose.bones)
        if joint_error>.0001:
            raise RuntimeError(f'Unexpected joint drift at {f}: {joint_error:g} m')
        head=rig.pose.bones['Head'].head.copy()
        view={
            'wide':(V((0,0,.965)), V((.24,-5.45,.36)),50),
            'back':(V((0,0,1.)),V((.18,5.53,.53)),50),
            'profile':(V((0,0,.97)),V((5.96,-2.18,.52)),56),
            'head':(head+V((0,0,.037)),V((.006,-1.02,.058)),69),
            'headroom':(head+V((0,0,.056)),V((.006,-1.239,.056)),60),
            'portrait':(head-V((0,0,.105)),V((.05,-2.25,.075)),48),
            'hands':(rig.pose.bones['Pipa'].head.copy(),V((-.19,2.033,.32)),61),
            'feet':(V((0,-.111,.231)),V((-.096,-1.54,.193)),56)
        }
        subject,offset,lens=view[args.view]
        cam=sc.camera
        cam.location=subject+offset
        cam.data.lens=lens
        aim(cam,subject)
        output=base/f'{f:04d}.png'
        r.filepath=str(output.resolve())
        bpy.ops.render.render(write_still=True)
        report['frames'].append(dict(frame=f,file=str(output),sha256=hash_of(output),joint_error=joint_error,
                                seconds=round(perf_counter()-tick,3), eye=list(cam.location),
                                rotation=list(cam.rotation_euler),lens=lens))
        (base/'take.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        print(report['frames'][-1],flush=True)


if __name__=='__main__':
    run()
