"""Cloud production runner for original palace and river shots. Use from project root."""
import argparse, hashlib, json, os, resource, sys, time
from pathlib import Path
from restore import ROOT, catalog
from replay import open_scene, MIST
sys.path[:0] = [str(ROOT/'scenes'/key) for key in ('v3','snow','imperial','jiangnan')]
from meshkit import bpy, attach, aim, group

STUDIES = {
    'Bridge': ((-29,-90,5.3),(-9,-75,.52),41),
    'Outer': ((28,-132,13),(21,52,9),62),
    'Wing': ((83,-246,19),(52,-161,13.4),49),
    'Hip': ((49,-44,30),(28,-14,25),52),
    'Chi': ((23,-15,37.5),(15.95,0,34.32),73),
    'Steps': ((-11,-57,5),(1,-32,5.8),41),
    'South': ((-31,-209,11),(-3,-157,10.8),42),
    'Corner': ((91,-231,25),(62,-176,14),58),
    'Gate': ((8.1,-187,5.4),(0,-164,8.6),34),
    'Full': ((-3,-42,12.1),(0,-17,13.6),39),
    'Knocker': ((1.67,-21,10.86),(0,-16,10.72),57),
    'Tablet': ((5,-38,22),(0,-16,21.21),85),
    'Inside': ((-1.96,-21.63,9.62),(2.8,-16.3,12.5),24),
    'Bay': ((2.8,-35,13.6),(0,-18,13.65),50),
    'Tile': ((3.7,-26,20.8),(0,-21.05,18.15),42),
    'Lintel': ((-3,-25,15.4),(0,-19,16.4),40),
    'D': ((-14,-41,11),(0,-15,18.7),42),
}

def cameras(views):
    rig=group('09 · 审查机位')
    for key,(eye,target,mm) in views.items():
        cam=attach(key,bpy.data.cameras.new(key),rig)
        cam.location=eye
        cam.data.lens=mm
        cam.data.sensor_width=36
        cam.data.clip_end=2600
        aim(cam,target)
    bpy.context.view_layer.update()

def configure(sc,key,opts):
    sc.camera=sc.objects[key]
    mist=MIST['S05'].get(key)
    if mist:
        sc.world.mist_settings.start,sc.world.mist_settings.depth=mist
    sc.render.use_compositing=bool(mist) and not opts.clear
    sc.render.resolution_percentage=100
    sc.render.resolution_x=opts.width
    sc.render.resolution_y=round(opts.width*9/16)
    sc.cycles.samples=opts.samples
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.render.filepath='//'+key+'.png'

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def reopen(path):
    bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
    sc=bpy.context.scene
    if list(bpy.utils.blend_paths(absolute=True,packed=False)) or bpy.data.libraries:
        raise RuntimeError('Unpacked dependencies')
    return sc

def weather_at(sc):
    """Evaluate the linked camera and falling cells in the auxiliary scene's own graph."""
    fx=bpy.data.scenes[sc['aux_scene']]
    with bpy.context.temp_override(scene=fx,view_layer=fx.view_layers[0]):
        fx.frame_set(sc.frame_current,subframe=sc.frame_subframe)
        graph=bpy.context.evaluated_depsgraph_get()
        objects=[o for o in fx.objects if o.get('weather')]
        positions=[list(o.evaluated_get(graph).matrix_world.translation) for o in objects]
        if fx.camera!=sc.camera or not positions:raise ValueError('Weather pass is disconnected')
        if (fx.camera.evaluated_get(graph).matrix_world.translation-sc.camera.location).length>1e-4:
            raise ValueError('Weather camera out of sync')
        return dict(scene=fx.name,frame=fx.frame_current,samples=fx.cycles.samples,wind=positions)

def capture(sc,folder,stem,log,*,crop=None):
    c=sc.camera
    path=folder/(stem+'.png')
    if path.exists():
        raise FileExistsError(path)
    sc.render.filepath=str(path)
    weather=weather_at(sc) if 'aux_scene' in sc else None
    start=time.perf_counter()
    cpu_start=time.process_time()
    bpy.ops.render.render(write_still=True)
    cpu_elapsed=time.process_time()-cpu_start
    elapsed=time.perf_counter()-start
    img=bpy.data.images.load(str(path),check_existing=False)
    size=list(img.size)
    bpy.data.images.remove(img)
    film=[sc.render.resolution_x,sc.render.resolution_y]
    expected=film if crop is None else list(crop[2:])
    if size!=expected:raise ValueError(('Render size',size,expected))
    mist=sc.world.mist_settings
    rec=dict(image=path.name, camera=c.name, eye=list(c.location), rotation=list(c.rotation_euler),
             lens=c.data.lens,shift=[c.data.shift_x,c.data.shift_y],frame=sc.frame_current,size=size,
             exposure=sc.view_settings.exposure,view=sc.view_settings.view_transform,look=sc.view_settings.look,
             mist=[mist.start,mist.depth,mist.falloff] if sc.render.use_compositing else None,
             samples=sc.cycles.samples,seed=sc.cycles.seed,bounces=sc.cycles.max_bounces,
             denoise=sc.cycles.denoiser if sc.cycles.use_denoising else None,engine=sc.render.engine,
             device=sc.cycles.device,threads=sc.render.threads,seconds=round(elapsed,3),cpu_seconds=round(cpu_elapsed,3),
             rss_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,2),
             bytes=path.stat().st_size,sha256=sha(path))
    if crop is not None:rec.update(crop_xywh=list(crop),film_size=film)
    if sc.render.use_motion_blur:
        rec['shutter']=sc.render.motion_blur_shutter
    if c.data.dof.use_dof:
        rec.update(focus=c.data.dof.focus_distance,fstop=c.data.dof.aperture_fstop)
    if weather:rec['weather']=weather
    print(json.dumps(rec),file=log,flush=True)
    print('FRAME',stem,rec['seconds'],rec['rss_mib'],flush=True)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('out',type=Path)
    p.add_argument('shots',nargs='+')
    p.add_argument('--revision',type=int,default=5)
    p.add_argument('--width',type=int,default=800)
    p.add_argument('--samples',type=int,default=6)
    p.add_argument('--clear',action='store_true')
    p.add_argument('--save',action='store_true')
    sources=p.add_mutually_exclusive_group()
    sources.add_argument('--blend',type=Path,help="Render an existing project without rebuilding")
    sources.add_argument('--base',type=Path,help="Continue from S20 for material and camera studies")
    opts=p.parse_args()
    folder=opts.out.resolve()
    folder.mkdir(exist_ok=False,parents=True)
    rev=opts.revision
    start=time.perf_counter()
    if opts.blend:
        sc=reopen(opts.blend.resolve())
    elif opts.base:
        if rev<21: p.error('--base needs a revision after S20')
        sc=reopen(opts.base.resolve())
        if sc.name!='S20 · 万重宫阙': raise ValueError('Use the S20 base')
    else:
        sc=open_scene(catalog()['S05-day'][0])
        cameras(STUDIES)
        if rev>5:
            from palace import develop
            develop(sc,min(rev,20))
            sc.name=f'S{rev:02d} · 万重宫阙'
    if rev>=21 and not opts.blend:
        from winter import finish
        finish(sc,rev)
        sc.name=f'S{rev:02d} · 万重宫阙'
    configure(sc,opts.shots[0],opts)
    meta=dict(args=sys.argv[1:],scene=sc.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              build_seconds=round(time.perf_counter()-start,3))
    if opts.base or opts.blend:
        meta['input_sha256']=sha(opts.base or opts.blend)
    if opts.save:
        path=folder/f'S{rev:02d}.blend'
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
        sc=reopen(path)
        assert sc.camera.name==opts.shots[0]
        meta.update(sha256=sha(path),bytes=path.stat().st_size,reopened=True,external_files=0)
    print('READY',meta,flush=True)
    (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (folder/'frames.jsonl').open('x') as log:
        for key in opts.shots:
            configure(sc,key,opts)
            capture(sc,folder,key,log)

if __name__=='__main__':
    main()
