"""GitHub-hosted Blender entry point for the imperial 16:9 composition study."""
import os, sys, time, json, resource
from pathlib import Path
if os.environ.get('RUNNER_ENVIRONMENT')!='github-hosted':
    raise RuntimeError('Requires authorized GitHub-hosted workflow')
root=Path(__file__).resolve().parents[1]
sys.path[:0]=[str(root/'scenes'/k) for k in ['imperial','snow']]
from meshkit import *
from precinct import build

out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(parents=True,exist_ok=True)
grey=dict(ground=.46,water=.17,arch=.18,powder=.72,snow=.71,court=.58,road=.34,
          stone=.55,ashlar=.395,red=.286,wood=.235,green=.22,teal=.14,bronze=.115,
          door=.14,tile=.32,soffit=.17,gold=.50)
cameras={'A':((0,-468,116),(0,0,5),68),
         'B':((102,-227,60),(2,-64,10),48),
         'C':((-2.65,-80.8,2.7),(0,-9,12.85),24.2),
         'B2':((117,-248,55),(9,-83,8),49)}

def make_grey(revision):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.name=revision+' · 万重宫阙'
    sc.render.engine='CYCLES'
    sc.render.resolution_x=960
    sc.render.resolution_y=540
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.render.use_persistent_data=True
    sc.cycles.device='CPU'
    sc.cycles.max_bounces=2
    sc.cycles.diffuse_bounces=1
    sc.cycles.glossy_bounces=1
    sc.cycles.samples=5
    sc.cycles.seed=731
    sc.cycles.use_adaptive_sampling=False
    sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.unit_settings.system='METRIC'
    sc.world=bpy.data.worlds.new('Diffuse winter')
    sc.world.use_nodes=True
    nodes=sc.world.node_tree.nodes
    bg=nodes.get('Background')
    bg.inputs[0].default_value=(.80,.80,.80,1)
    bg.inputs[1].default_value=.68
    m={}
    for k,v in grey.items():
        a=bpy.data.materials.new(k)
        a.use_nodes=True
        a.diffuse_color=(v,v,v,1)
        shader=a.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=a.diffuse_color
        shader.inputs['Roughness'].default_value=.84
        m[k]=a
    rig=group('00 · 摄影与天光')
    sun=attach('Winter key',bpy.data.lights.new('Overcast','SUN'),rig)
    sun.location=(-65,-46,79)
    sun.data.energy=2.36
    sun.data.angle=.17
    aim(sun,(0,0,0))
    for label,(eye,target,mm) in cameras.items():
        c=attach(label,bpy.data.cameras.new('Camera '+label),rig)
        c.location=eye
        c.data.lens=mm
        c.data.sensor_width=36
        c.data.clip_end=2600
        aim(c,target)
    sc.camera=bpy.data.objects['A']
    sc.render.filepath='//A.png'
    build(m)

def save_and_check(label):
    path=out/(label+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False)
    sc=bpy.context.scene
    assert sc.camera.name=='A' and all(bpy.data.objects[n].type=='CAMERA' for n in cameras)
    assert not bpy.data.libraries and not [i for i in bpy.data.images if i.source=='FILE' and i.filepath and not i.packed_file]
    return dict(file=path.name,bytes=path.stat().st_size,objects=len(sc.objects),external_files=0,reopened=True)

def render(label,which):
    sc=bpy.context.scene
    sc.frame_set(1)
    sc.camera=c=bpy.data.objects[which]
    path=out/(label+'.png')
    sc.render.filepath=str(path)
    t=time.perf_counter()
    bpy.ops.render.render(write_still=True)
    elapsed=round(time.perf_counter()-t,3)
    img=bpy.data.images.load(str(path),check_existing=False)
    assert list(img.size)==[sc.render.resolution_x,sc.render.resolution_y]
    data=dict(image=path.name,camera=which,eye=list(c.location),lens=c.data.lens,
              rotation_xyz=list(c.rotation_euler),frame=1,size=list(img.size),samples=sc.cycles.samples,
              seed=sc.cycles.seed,bounces=sc.cycles.max_bounces,engine=sc.render.engine,device=sc.cycles.device,
              denoise=sc.cycles.denoiser,seconds=elapsed,bytes=path.stat().st_size,
              peak_rss_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,1))
    if which=='A':
        img.scale(240,135)
        img.filepath_raw=str(out/(label+'-small.png'))
        img.file_format='PNG'
        img.save()
    bpy.data.images.remove(img)
    print('FRAME',json.dumps(data),flush=True)
    return data

from daylight import daylight,depth
from flurries import flurry
def take(revision,grey_shots,day_shots):
    info=dict(source=os.environ['GITHUB_SHA'],version=bpy.app.version_string,shots=[],files=[])
    if grey_shots:
        t0=time.perf_counter()
        make_grey(revision)
        info['files'].append(save_and_check(revision+'-grey'))
        info['create_save_reopen_s']=round(time.perf_counter()-t0,3)
        print('SETTINGS',info,flush=True)
        for k in grey_shots:
            info['shots'].append(render(k,k))
    if day_shots:
        if not grey_shots:
            bpy.ops.wm.open_mainfile(filepath=os.environ['INPUT_GREY'],load_ui=False)
        t0=time.perf_counter()
        daylight(bpy.context.scene)
        flurry(bpy.context.scene)
        info['files'].append(save_and_check(revision+'-day'))
        info['light_save_reopen_s']=round(time.perf_counter()-t0,3)
        print('SETTINGS',info['files'][-1],flush=True)
        for k in day_shots:
            depth(bpy.context.scene,k)
            info['shots'].append(render(k+'-day',k))
        sc=bpy.context.scene
        depth(sc,'A')
        for ob in sc.objects:
            if ob.get('weather',False):
                ob.hide_render=False
                ob.hide_viewport=False
        info['shots'].append(render('A-snow','A'))
        sc.render.resolution_x=1920
        sc.render.resolution_y=1080
        sc.cycles.samples=12
        info['shots'].append(render('A-snow-HD','A'))
    (out/'frames.json').write_text(json.dumps(info,indent=2)+'\n')

revision,mode,*note=(root/'remote'/'take.txt').read_text().strip().split()
if revision=='S05' and mode=='pair':
    take('S05',['A','B2','C'],['A','B','C','B2'])
elif revision in ('S03','S04'):
    raise ValueError('Use the archived source revision for this take')
else:
    raise ValueError('Unknown take')
