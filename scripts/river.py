"""Build, save, reload and render the original Jiangnan water lane."""
import argparse,json,sys,time
from pathlib import Path
from studio import bpy,ROOT,capture,sha
from cinema import frames,save
from meshkit import V,aim,attach,group
sys.path.insert(0,str(ROOT/'scenes'))
from jiangnan.blocks import catalogue,compose


SHOTS={
    'J-creek':((4.861,21.983,1.764),(-1.121,12.379,2.018),31.223),
    'J-wharf':((5.891,22.126,1.834),(-.528,12.562,2.086),32.68),
    'J-sweep':((5.527,21.468,2.322),(-1.144,11.967,1.861),29.733),
    'J-weir':((5.467,21.832,1.591),(-.818,12.101,1.983),30.561),
    'J-towpath':((4.617,22.592,2.036),(-.911,12.021,1.962),32.431),
    'J-moor':((4.651,29.521,5.933),(2.209,12.421,3.743),31.625),
    'J-letter':((4.092,31.673,5.795),(2.419,12.989,3.55),34.414),
    'J-porcelain':((4.881,32.482,6.102),(2.694,12.263,3.593),35.12),
    'J-forebay':((5.963,26.221,4.023),(.681,13.283,2.891),30.16),
    'J-downstream':((5.378,29.362,5.331),(1.13,12.968,3.298),33.731),
    'J-marsh':((-1.723,23.092,3.568),(.028,11.734,2.884),24.782),
    'J-starboard':((5.527,21.468,2.322),(-.572,11.613,2.085),29.733),
    'J-oxbow':((1.279,31.804,7.350),(.437,11.341,3.283),34.37),
    'J-north':((-1.523,28.974,6.634),(-.573,12.696,3.013),30.257),
    'J-lintels':((2.534,33.091,6.702),(-.443,9.337,3.861),40.18),
    'J-tiles':((-3.012,24.74,12.093),(.885,7.167,4.314),31.38),
    'J-upriver':((-2.316,26.951,13.252),(-.117,7.057,3.884),33.74),
    'J-bight':((3.771,27.998,14.621),(.28,4.059,4.451),34.22),
    # J93. Is there room to follow the bend beyond the bridge from the eaves?
    'J-rooftop':((-5.651,-7.71,11.432),(.453,8.624,2.388),30.4),
    'J-headland':((2.687,1.136,9.654),(1.893,15.694,2.918),32.1),
    'J-turn':((5.441,8.681,9.012),(.63,19.945,2.832),31.2),
    'J-rainwall':((-3.743,23.832,10.37),(.197,9.388,2.867),31.7),
    'J-cove':((.155,32.246,5.411),(2.656,15.759,3.441),35.2),
    'J-after':((-6.892,.067,2.173),(-6.387,.657,1.967),26.452),
    'J-willow':((-6.872,-.048,2.167),(-6.282,.562,1.958),27.712),
    'J-sip':((-6.892,.067,2.173),(-6.339,.686,1.989),26.911),
    'J-seat':((-6.823,1.426,2.106),(-6.399,.761,1.999),27.74),
    'J-archway':((-2.849,-6.68,1.134),(.421,3.28,1.621),33.8),
    'J-stern':((3.253,-14.4,1.815),(.765,-1.434,1.934),31.),
    "J-drops":((-4.411,-9.21,.91),(-4.106,-7.827,.032),46.7),
    "J-washday":((-3.66,-11.74,1.928),(-6.159,-8.834,1.53),46.6),
    "J-citrus":((2.186,-5.635,1.713),(4.788,-2.38,1.579),47.3),
    "J-steps":((-3.617,-10.11,.993),(-5.354,-6.511,.953),26.818),
    "J-tide":((1.236,-4.292,1.32),(5.019,-.858,1.153),28.17),
    "J-portal":((-3.727,-1.412,1.377),(.224,4.814,2.161),24.32),
    "J-brow":((-4.862,.667,3.859),(-.427,4.651,3.826),32.94),
    "J-pour":((-4.486,-.105,2.181),(-6.854,.687,1.852),47.873),
    "J-tea":((-2.577,-3.894,2.113),(-6.836,-1.157,2.456),26.42),
    "J-quay":((-2.476,-11.821,1.736),(-6.582,-6.392,2.668),25.47),
    "J-court":((1.211,-6.473,1.835),(5.983,-3.714,2.828),26.86),
    "J-patio":((-2.616,-1.24,3.432),(-6.72,7.902,5.877),27.938),
    "J-rim":((-1.554,-15.716,6.027),(.316,3.128,2.104),28.17),
    "J-wash":((3.986,-5.614,3.044),(1.316,-1.068,.113),31.11),
    "J-fair":((-3.584,-10.132,3.653),(.53,-3.371,.872),33.91),
    "J-scull":((.484,-9.732,4.718),(1.007,-2.177,.941),29.62),
    "J-through":((-2.876,-6.551,1.166),(.098,3.413,1.685),34.9),
    "J-row":((4.521,-4.6,2.077),(1.976,-1.19,1.251),40.28),
    "J-hat":((4.337,-3.826,1.748),(1.986,-1.277,1.273),45.12),
    "J-back":((3.306,-14.43,1.775),(.763,-1.404,1.967),31.07),
    "J-market":((2.926,-8.511,1.913),(-.35,-4.699,.823),51.8),
    'J-arch':((-5.45,-11.94,1.024),(-.341,3.14,1.812),25.8),
    'J-east':((3.608,-11.461,1.54),(1.662,-.914,2.069),26.7),
    'J-lane':((-4.069,-16.6,2.756),(.64,2.054,2.24),27.3),
    'J-loft':((-5.25,-12.38,9.1),(1.73,1.82,1.55),29.4),
    'J-corner':((2.54,-10.7,3.15),(-1.78,-.74,1.17),32.16),
    'J-window':((1.81,1.885,1.46),(-.56,-3.6,1.19),29.34),
    'J-water':((-3.21,-15.61,1.62),(.302,4.14,2.378),34.3),
    'J-high':((-9.11,-16.31,13.34),(.5,4.56,2.733),30.7),
    'J-cabin':((-3.64,-9.83,1.2),(.767,-3.113,1.217),43.2),
}


def create(opts):
    if bpy.app.version_string!='4.5.17 LTS':raise RuntimeError(bpy.app.version_string)
    if opts.base:
        from restore import catalog,restore
        from studio import reopen
        from jiangnan.develop import apply
        base,=catalog()[opts.base]
        sc=reopen(restore(base))
        return apply(sc,opts,SHOTS,opts.base,base['sha256'])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.name=opts.id+' · 烟雨江南'
    sc.render.engine='CYCLES'
    sc.cycles.device='CPU'
    sc.render.threads_mode='FIXED'
    sc.render.threads=4
    sc.cycles.samples=opts.samples
    sc.cycles.use_adaptive_sampling=False
    sc.cycles.max_bounces=opts.bounces
    sc.cycles.seed=3527
    sc.cycles.use_animated_seed=False
    sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.sample_clamp_indirect=5.0
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.render.resolution_percentage=100
    sc.render.resolution_x=opts.width
    sc.render.resolution_y=round(opts.width*9/16)
    sc.render.fps=24
    sc.render.use_persistent_data=opts.revision>=13
    sc.frame_start,sc.frame_end=1,168
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=.214
    env=group('90 · 天光')
    sky=bpy.data.worlds.new('雨歇')
    sky.use_nodes=True
    sky.node_tree.nodes.get('Background').inputs['Color'].default_value=(.322,.431,.549,1.)
    sc.world=sky
    day=attach('斜照',bpy.data.lights.new('暮色','SUN'),env)
    day.location=(-29,55,48)
    aim(day,(0,0,0))
    day.data.energy=1.732
    day.data.color=(.98,.829,.67)
    day.data.angle=.391
    mats=catalogue()
    compose(sc,opts.revision,mats)
    cams=group('91 · 分镜')
    for name,(eye,target,lens) in SHOTS.items():
        data=bpy.data.cameras.new(name)
        ob=attach(name,data,cams)
        data.sensor_width=36
        data.lens=lens
        data.clip_start=.067
        data.clip_end=350.
        ob.location=eye
        aim(ob,target)
    sc.camera=bpy.data.objects[opts.shots[0]]
    settings=dict(revision=opts.revision,fps=24,grey=opts.grey,sky=opts.sky)
    if opts.revision>=6:
        from jiangnan.monsoon import light
        light(sc,mats,day,settings)
    if opts.revision>=19:
        from jiangnan.voyage import set_boat
        set_boat(sc,opts.station)
        settings["station"]=opts.station
    if opts.revision>=21:
        from jiangnan.wake import build as wake
        wake(sc)
    if opts.revision>=23:
        from jiangnan.wake import paddle
        paddle(sc)
    sc['settings']=json.dumps(settings,ensure_ascii=False)
    if opts.grey:
        from plates import clay
        clay(sc,[-45.,32.])
    bpy.context.view_layer.update()
    return sc


def edge(at,axis):
    # Blender stores a float border and truncates its pixel coordinate to int.
    # At 1920 pixels, float(1008/1920) * 1920 lands just short of 1008.
    import numpy as np
    ratio=np.float32(at/axis)
    to_pixel=lambda p:int(p*np.float32(axis))
    if to_pixel(ratio)<at:ratio=np.nextafter(ratio,np.float32(1))
    if to_pixel(ratio)!=at:raise ValueError(('Cannot represent film border',at,axis))
    return float(ratio)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('shots',nargs='+',choices=list(SHOTS))
    cli.add_argument('--revision',type=int,default=0)
    cli.add_argument('--id')
    cli.add_argument('--sky',help='Override saved sky. New builds start with pearl')
    cli.add_argument('--station',type=float,help='Arc length from the hero pose, metres')
    cli.add_argument('--frames',default='84')
    cli.add_argument('--width',type=int,default=608)
    cli.add_argument('--samples',type=int,default=5)
    cli.add_argument('--bounces',type=int,default=3)
    cli.add_argument('--crop',nargs=4,type=int,metavar=('X','Y','W','H'),help='Cycles border in film pixels from top left')
    cli.add_argument('--base')
    cli.add_argument('--save',action='store_true')
    cli.add_argument('--grey',action='store_true')
    opts=cli.parse_args()
    if {'J-archway','J-stern'}.intersection(opts.shots):
        if opts.revision<51 or len(opts.shots)>1:cli.error('Dolly move needs a single P7 shot from J51 on')
        if opts.station is None:opts.station=-6.43 if opts.shots[0]=='J-archway' else 0.
    if not opts.base:
        if opts.station is None:opts.station=0.
        if opts.sky is None:opts.sky='pearl'
    if opts.revision>=31 and not opts.base:cli.error('Choose a verified checkpoint, e.g. --base J30')
    if opts.base and opts.grey:cli.error('Use scripts/plates.py to generate matched clay passes')
    opts.id=opts.id or f'J{opts.revision:02d}'
    if len(opts.shots)>1 and opts.save:cli.error('One active camera per archived project')
    directory=opts.out.resolve()
    directory.mkdir(exist_ok=False,parents=True)
    started=time.perf_counter()
    sc=create(opts)
    timeline=frames(opts.frames)
    sc.frame_set(timeline[0])
    meta=dict(args=sys.argv[1:],scene=sc.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              settings=json.loads(sc['settings']))
    if opts.save:sc=save(sc,opts,meta,directory)
    if opts.crop:
        # Set after saving and reopening so the editable file always keeps its complete film gate.
        x,y,w,h=opts.crop
        r=sc.render
        W,H=r.resolution_x,r.resolution_y
        if min(x,y,W-x-w,H-y-h)<0 or min(w,h)<=0:cli.error('Crop outside image')
        r.use_border=r.use_crop_to_border=True
        r.border_min_x=edge(x,W)
        r.border_max_x=edge(x+w,W)
        r.border_min_y=edge(H-y-h,H)
        r.border_max_y=edge(H-y,H)
        meta.update(crop_xywh=opts.crop,origin='top left',film_size=[W,H])
    meta['build_seconds']=round(time.perf_counter()-started,3)
    (directory/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    print('READY',sc.name,meta['build_seconds'],flush=True)
    with (directory/'frames.jsonl').open('x') as log:
        for name in opts.shots:
            sc.camera=bpy.data.objects[name]
            for f in timeline:
                if not sc.frame_start<=f<=sc.frame_end:raise ValueError(f)
                sc.frame_set(f)
                bpy.context.view_layer.update()
                stem=name if len(timeline)==1 else f'{name}-{f:04}'
                capture(sc,directory,stem,log,crop=opts.crop)


if __name__=='__main__':main()
