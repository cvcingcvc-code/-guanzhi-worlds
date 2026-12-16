"""Blender -b file.blend -P scripts/render.py -- --camera Main --output build/test"""
import argparse
import bpy
import ctypes
import json
from pathlib import Path
import sys
import time

def memory_mib():
    if sys.platform == "win32":
        # PeakWorkingSetSize of this process, including load and preceding frames.
        from ctypes import wintypes as w
        class Stats(ctypes.Structure):
            _fields_ = [('cb',w.DWORD),('faults',w.DWORD),('peak',ctypes.c_size_t),
                        ('other',ctypes.c_size_t*7)]
        stats=Stats()
        stats.cb=ctypes.sizeof(Stats)
        if ctypes.windll.psapi.GetProcessMemoryInfo(
                ctypes.c_void_p(-1),ctypes.byref(stats),stats.cb):
            return round(stats.peak/1048576,1)
    elif sys.platform == 'linux':
        import resource
        return round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,1)
    return None

def run():
    parser=argparse.ArgumentParser()
    parser.add_argument('--camera',default='Main')
    parser.add_argument('--output',required=True)
    parser.add_argument('--width',type=int,default=960)
    parser.add_argument('--samples',type=int,default=12)
    parser.add_argument('--frame',type=int,default=1)
    parser.add_argument('--last',type=int)
    parser.add_argument('--step',type=int,default=1)
    parser.add_argument('--device',choices=['CUDA','OPTIX','CPU'],default='CUDA')
    parser.add_argument('--clear',action='store_true',help='Disable falling snow and compositing')
    parser.add_argument('--gpu-denoise',action='store_true')
    parser.add_argument('--no-denoise',action='store_true')
    parser.add_argument('--resume',action='store_true')
    parser.add_argument('--bounces',type=int,default=3)
    a=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    s=bpy.context.scene
    assert s.render.engine=='CYCLES'
    missing=[image.filepath for image in bpy.data.images if image.source=='FILE'
             and not image.packed_file and not Path(bpy.path.abspath(image.filepath)).exists()]
    assert not missing, missing
    devices=[]
    if a.device!='CPU':
        p=bpy.context.preferences.addons['cycles'].preferences
        p.compute_device_type=a.device
        p.get_devices()
        for d in p.devices:
            d.use=d.type==a.device
            if d.use:
                devices.append(d.name)
        if not devices:
            raise RuntimeError('No requested GPU. Try --device CPU')
    s.camera=bpy.data.objects[a.camera]
    s.cycles.device='CPU' if a.device=='CPU' else 'GPU'
    s.cycles.use_adaptive_sampling=False
    s.cycles.use_animated_seed=False
    s.cycles.samples=a.samples
    s.cycles.use_denoising=not a.no_denoise
    s.cycles.denoiser='OPTIX' if a.gpu_denoise else 'OPENIMAGEDENOISE'
    s.cycles.max_bounces=a.bounces
    s.cycles.diffuse_bounces=min(2,a.bounces)
    s.cycles.glossy_bounces=min(2,a.bounces)
    s.render.resolution_x=a.width
    s.render.resolution_y=round(a.width*9/16)
    s.render.resolution_percentage=100
    s.render.use_persistent_data=True
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB'
    s.render.image_settings.compression=15
    if a.clear:
        s.render.use_compositing=False
        for obj in s.objects:
            if obj.get('weather',False):
                obj.hide_render=True
    path=Path(a.output).resolve()
    path.mkdir(exist_ok=True,parents=True)
    info=dict(blend=Path(bpy.data.filepath).name, version=s.get('revision','-'),
              blender=bpy.app.version_string, engine=s.render.engine,
              backend=a.device, gpu=devices, camera=a.camera, fps=s.render.fps,
              size=[a.width,s.render.resolution_y],seed=s.cycles.seed,
              samples=a.samples,bounces=a.bounces,denoise=s.cycles.use_denoising,
              denoiser=s.cycles.denoiser,clear=a.clear,missing_images=missing,exposure=s.view_settings.exposure,
              view=s.view_settings.view_transform,look=s.view_settings.look)
    print('SETTINGS',json.dumps(info),flush=True)
    for i in range(a.frame,(a.last or a.frame)+1,a.step):
        target=path/f'{i:04d}.png'
        if a.resume and target.exists() and target.stat().st_size and target.read_bytes()[-8:-4]==b'IEND':
            continue
        start=time.perf_counter()
        s.frame_set(i)
        s.render.filepath=str(target)
        bpy.ops.render.render(write_still=True)
        record=dict(info,frame=i,elapsed_s=round(time.perf_counter()-start,3),
                    peak_working_set_mib=memory_mib(),bytes=target.stat().st_size,
                    eye=list(s.camera.location))
        with (path/'frames.jsonl').open('a',encoding='utf-8') as log:
            log.write(json.dumps(record)+'\n')
        print('FRAME',i,record['elapsed_s'],record['peak_working_set_mib'],flush=True)

run()
