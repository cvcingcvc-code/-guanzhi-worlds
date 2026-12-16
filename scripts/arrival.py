"""Build the view from the imperial bridge, retaining the S82 lamp rig and original inspection cameras."""
import argparse,json,sys,time
from pathlib import Path
from studio import bpy,sha,reopen,cameras,capture
from cinema import save
from meshkit import V
from lightstudy import apply,MOODS,fog

SHOTS={
    'E-bridge':((-1.174,-81.66,2.403),(-.123,-15.0,10.394),27.21),
    'E-swallow':((-4.72,-78.672,2.781),(.117,-14.1,10.497),26.345),
    'E-palace':((2.801,-86.782,1.797),(-1.921,-13.172,10.832),30.761),
}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('shots',nargs='+',choices=list(SHOTS)+['C'])
    parser.add_argument('--base',type=Path,default=Path('checkpoints/S82.blend'))
    parser.add_argument('--id',required=True)
    parser.add_argument('--width',type=int,default=640)
    parser.add_argument('--samples',type=int,default=4)
    parser.add_argument('--bounces',type=int,default=3)
    parser.add_argument('--snow',type=float,default=0.)
    parser.add_argument('--step',type=int,default=0)
    parser.add_argument('--light',choices=['Sun','Dusk','Winter'],default='Sun')
    parser.add_argument('--save',action='store_true')
    parser.add_argument('--frame',type=int,default=84)
    a=parser.parse_args()
    if (a.save or a.snow) and len(a.shots)!=1:raise ValueError('Store one camera')
    folder=a.out.resolve()
    folder.mkdir(exist_ok=False)
    t=time.perf_counter()
    sc=reopen(a.base.resolve())
    if not sc.name.startswith('S82') or not sc.get('tread_clearance'):raise ValueError('Use the corrected porch')
    sc.frame_set(a.frame)
    sc.name=a.id+' · 御桥'
    cameras(SHOTS)
    settings=json.loads(sc['settings'])
    clouds=[ob for ob in sc.objects if ob.name.startswith('天光 · 云影')]
    if a.light=='Sun':
        w=settings['sky']
        fog(sc,w,12.)
    else:
        for ob in clouds:ob.hide_render=True
        settings['cloud']=None
        w=MOODS['Twilight'].copy()
        w.update(sky=(.089,.158,.318),power=1.645,elevation=7.36,azimuth=-109.,size=3.23,
                 windows=1.093,gate=.764,lantern=3.581,EV=.603,depth=.00491,
                 direct=(1,.518,.237),roll=74.,veil=(.298,.397,.682))
        if a.light=='Winter':
            w.update(sky=(.332,.466,.761),power=3.524,elevation=16.492,azimuth=136.,size=7.13,
                     windows=.916,gate=.422,lantern=1.763,EV=.211,depth=.00546,
                     direct=(1,.802,.601),roll=48.16,veil=(.634,.699,.818),
                     high=(.178,.312,.547),horizon=(.818,.879,.943))
        apply(sc,w,12.,False)
    sc.render.use_motion_blur=False
    sc.render.resolution_x=a.width
    sc.render.resolution_y=round(a.width*9/16)
    sc.render.resolution_percentage=100
    sc.cycles.samples=a.samples
    sc.cycles.max_bounces=a.bounces
    sc.render.use_persistent_data=True
    settings.update(sky=w,cut=12.,film=0,blur=0.,step=a.step)
    if a.step:
        from arrival_set import install
        settings['visitor']=install(sc,a.step)
    sc['settings']=json.dumps(settings,ensure_ascii=False)
    meta=dict(args=sys.argv[1:],scene=sc.name,blender=bpy.app.version_string,
              build=bpy.app.build_hash.decode(),input_sha256=sha(a.base),settings={})
    with (folder/'frames.jsonl').open('x') as log:
        for key in a.shots:
            sc.camera=sc.objects[key]
            if key in SHOTS:
                dof=sc.camera.data.dof
                dof.use_dof=True
                dof.aperture_fstop=6.4
                dof.aperture_blades=9
                dof.focus_distance=24.
            sc.frame_set(a.frame)
            bpy.context.view_layer.update()
            if a.snow:
                from types import SimpleNamespace
                from snowfall import passes,layer,soften
                cell=passes(sc,a.snow,w['key'],1,sc.render.fps,0,1.75)
                layer(sc,cell,SimpleNamespace(sky=w['key'],blur=0))
                soften(sc)
                settings.update(flakes=a.snow,still_snow=True)
                sc['settings']=json.dumps(settings,ensure_ascii=False)
            if a.save:sc=save(sc,a,meta,folder)
            meta['settings'][key]=settings
            meta.setdefault('build_seconds',round(time.perf_counter()-t,3))
            (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
            print('READY',key,meta['build_seconds'],flush=True)
            capture(sc,folder,key,log)


if __name__=='__main__':
    main()
