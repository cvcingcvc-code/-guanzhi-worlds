"""Independent low-cost dailies. Creates a fresh take, never overwrites a frame."""
from pathlib import Path
from time import perf_counter
from hashlib import sha256
import argparse
import json
import resource
import subprocess
import sys

import bpy
from . import build, pose
from .form import aim, V
from ..access import check_cloud, project as checked_project, study


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('take',type=Path)
    ap.add_argument('frames',nargs='+')
    ap.add_argument('--width',type=int,default=640)
    ap.add_argument('--samples',type=int,default=4)
    ap.add_argument('--threads',type=int,default=2,choices=(1,2))
    ap.add_argument('--view',choices=('main','face','flower','ankles','hands','side'),default='main')
    ap.add_argument('--crop',action='store_true',help='retain optical centre for detail views')
    ap.add_argument('--save',action='store_true')
    ap.add_argument('--clay',action='store_true')
    ap.add_argument('--reopen',type=Path)
    a=ap.parse_args()
    check_cloud()
    if a.reopen:
        checked_project(a.reopen)
    if not 16<=a.width<=960 or a.samples<1:
        ap.error('Use the production renderer for full resolution.')
    out=study('flight',a.take)
    out.mkdir(parents=True,exist_ok=False)
    t0=perf_counter()
    code=Path(__file__).parent
    source=sha256()
    for py in sorted(code.glob('*.py')):
        source.update(py.name.encode()+b'\0'+py.read_bytes())
    if a.reopen:
        bpy.ops.wm.open_mainfile(filepath=str(a.reopen.resolve()),load_ui=False,use_scripts=False)
        sc=bpy.context.scene
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc=bpy.context.scene
        sc.unit_settings.system='METRIC'
        sc.render.engine='CYCLES'
        sc.view_settings.view_transform='AgX'
        sc.view_settings.look='AgX - Medium High Contrast'
        build(sc,'flight',preview=True)
    sc.render.threads_mode='FIXED'
    sc.render.threads=a.threads
    sc.render.resolution_x=a.width
    sc.render.resolution_y=round(a.width*9/16)
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.render.use_persistent_data=True
    sc.cycles.device='CPU'
    sc.cycles.samples=a.samples
    sc.cycles.max_bounces=2
    sc.cycles.seed=407
    sc.cycles.use_animated_seed=False
    sc.cycles.use_adaptive_sampling=False
    sc.cycles.use_denoising=True
    if a.clay:
        clay=bpy.data.materials.new('Neutral')
        clay.diffuse_color=(.4,.4,.4,1)
        bpy.context.view_layer.material_override=clay
    rig=next(ob for ob in sc.objects if ob.type=='ARMATURE')
    if a.view!='main':
        if not a.crop:
            sc.camera.animation_data_clear()
        sc.camera.data.lens=62
        sc.camera.data.dof.use_dof=False
    project=out/'study.blend'
    if a.save:
        bpy.ops.wm.save_as_mainfile(filepath=str(project.resolve()),compress=True)
    frames=[]
    for item in a.frames:
        if ':' not in item:
            frames.append(int(item))
            continue
        first,last=map(int,item.split(':'))
        frames.extend(range(first,last+1))
    if min(frames)<1 or max(frames)>288 or len(set(frames))!=len(frames):
        raise ValueError('Frame range')
    meta={'git':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),
          'source':source.hexdigest(),'args':sys.argv,'camera':sc.camera.name,
          'build_s':round(perf_counter()-t0,3), 'seed':407, 'bounces':2,
          'size':[sc.render.resolution_x, sc.render.resolution_y],
          'samples':sc.cycles.samples,'threads':sc.render.threads,
          'project_bytes':project.stat().st_size if a.save else None,
          'objects':len(sc.objects), 'bones':len(rig.data.bones),
          'vertices':sum(len(ob.data.vertices) for ob in sc.objects if ob.type=='MESH'),
          'frames':[]}
    print('STUDY',meta,flush=True)
    for f in frames:
        sc.frame_set(f)
        if a.view!='main':
            bone,pt,offset={
                'face':('Face',pose.HEAD,(0,-.84,.055)),
                'flower':('Wrist.R',pose.FLOWER,(0,-.89,.072)),
                'ankles':('Calf.L',pose.ANKLE['L'],(.19,-1.52,0.)),
                'hands':('Wrist.L',pose.PALM['L'],(0,-.97,.063)),
                'side':('Heart',pose.CHEST,(3.52,-2.03,.12))}[a.view]
            b=rig.pose.bones[bone]
            target=rig.matrix_world @ b.matrix @ b.bone.matrix_local.inverted() @ pt
            if a.crop:
                # Keep the exact main sightline. Lens shifts place the selected
                # bone in the centre of the crop, preserving its perspective.
                lens=sc.camera.data
                location=sc.camera.matrix_world.inverted() @ target
                width={'face':.411,'flower':.411,'hands':.352,'ankles':.64,'side':1.12}[a.view]
                lens.lens=-location.z*lens.sensor_width/width
                lens.shift_x=location.x/width
                lens.shift_y=location.y/width
            else:
                sc.camera.location=target+V(offset)
                aim(sc.camera,target)
        path=(out/f'{f:04d}.png').resolve()
        sc.render.filepath=str(path)
        t=perf_counter()
        bpy.ops.render.render(write_still=True)
        row={'frame':f,'seconds':round(perf_counter()-t,3),
             'position':list(sc.camera.location),'rotation':list(sc.camera.rotation_euler),
             'peak_kib':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
             'sha256':sha256(path.read_bytes()).hexdigest()}
        print('FRAME',row,flush=True)
        meta['frames'].append(row)
        (out/'take.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    main()
