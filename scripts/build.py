"""Background entry point. Embedded meshes, materials, cameras and keyframes."""
from pathlib import Path
import sys, json, time
import bpy
root=Path(__file__).resolve().parents[1]
src=root/'scenes'/'snow'
sys.path.insert(0,str(src))
from meshkit import *
from finish import palette, sky
from gate import doors, joinery, lantern
from roof import roof
from court import court, platform
from garden import garden, flakes

def cameras(s,g,cfg):
    for name,c in cfg['cameras'].items():
        data=bpy.data.cameras.new(name)
        cam=attach(name,data,g)
        data.lens=c['lens']
        data.clip_end=180
        data.dof.use_dof=True
        data.dof.aperture_fstop=3.2 if name!='Threshold' else 2.4
        for i in range(13 if 'end' in c else 1):
            t=i/12
            f=round(1+t*(cfg['last']-1))
            t=(f-1)/(cfg['last']-1)
            t=t*.45+.55*(3*t*t-2*t*t*t)
            cam.location=V(c['eye']).lerp(V(c.get('end',c['eye'])),t)
            target=V(c['at']).lerp(V(c.get('end_at',c['at'])),t)
            aim(cam,target)
            data.dof.focus_distance=(cam.location-target).length-1
            if 'end' in c:
                cam.keyframe_insert('location',frame=f)
                cam.keyframe_insert('rotation_euler',frame=f)
                data.dof.keyframe_insert('focus_distance',frame=f)
        if name=='Main':
            s.camera=cam

def main():
    t=time.perf_counter()
    cfg=json.loads((src/'config.json').read_text(encoding='utf8'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.name=cfg['title']
    s['revision']=cfg['revision']
    s.unit_settings.system='METRIC'
    s.render.engine='CYCLES'
    s.cycles.samples=32
    s.cycles.seed=cfg['seed']
    s.cycles.max_bounces=3
    s.cycles.use_denoising=True
    s.cycles.sample_clamp_indirect=3.4
    s.cycles.caustics_reflective=False
    s.cycles.caustics_refractive=False
    s.render.resolution_x=1920
    s.render.resolution_y=1080
    s.render.resolution_percentage=100
    s.render.fps=cfg['fps']
    s.render.filepath='//render/'
    s.render.image_settings.file_format='PNG'
    s.frame_start=1
    s.frame_end=cfg['last']
    sky(s,cfg)
    M=palette()
    g=group('01 宫门 · 木构与装折')
    doors(g,M)
    joinery(g,M)
    roof(group('02 庑殿顶 · 五脊四坡'),M,0,0,6.036,9.01,4.12,3.025,'宫门')
    platform(group('03 台基 · 石阶与栏杆'),M)
    print('GATE',time.perf_counter()-t,flush=True)
    far=group('07 远景 · 殿脊与林木')
    court(group('04 庭院 · 宫墙与石路'),M,far)
    garden(group('05 冬树 · 枝头积雪'),M,far)
    print('GARDEN',time.perf_counter()-t,flush=True)
    lights=group('08 光源 · 暮光与灯火')
    fixtures=group('06 灯具')
    for sign in [-1,1]:
        lantern(fixtures,lights,M,(sign*2.023,-3.123,4.043),1.084,cfg['light'])
        lantern(fixtures,lights,M,(sign*6.23,-3.11,4.091),.825,cfg['light']*.59)
    lamp(lights,'暮色 · 天光',(-7,-8,16),(.52,.685,1),968,12,(0,0,1.5))
    lamp(lights,'暮色 · 逆光',(-13,5,10),(1,.68,.47),2880,8,(0,0,4))
    lamp(lights,'檐下 · 暖反射',(-.84,-2.14,3.7),(1,.47,.20),84*cfg['light'],2.74,(0,0,2.61))
    flakes(group('09 天气 · 七层飘雪'),M,cfg)
    cameras(s,group('10 机位'),cfg)
    s.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.shading.color_type='MATERIAL'
                area.spaces.active.overlay.show_overlays=False
                area.spaces.active.clip_end=200
    out=root/'build'/(cfg['revision']+'.blend')
    out.parent.mkdir(exist_ok=True,parents=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
    print('GENERATED',cfg['revision'],len(s.objects),out.stat().st_size,
          round(time.perf_counter()-t,2),flush=True)
main()
