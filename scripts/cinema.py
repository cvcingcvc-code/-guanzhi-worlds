"""Light, block and render a winter still or a genuine Cycles camera move."""
import argparse, json, sys, time
from pathlib import Path
from studio import bpy, cameras, capture, reopen, sha, configure, ROOT

def arguments():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('shots',nargs='+')
    cli.add_argument('--id',required=True)
    cli.add_argument('--base',type=Path,default=Path('checkpoints/S30.blend'))
    cli.add_argument('--sky',default='Frost')
    cli.add_argument('--width',type=int,default=800)
    cli.add_argument('--samples',type=int,default=6)
    cli.add_argument('--bounces',type=int,default=2)
    cli.add_argument('--save',action='store_true')
    cli.add_argument('--clear',action='store_true')
    cli.add_argument('--replay',action='store_true',help='Render saved lighting and rig as-is')
    cli.add_argument('--flakes',type=float,default=0.)
    cli.add_argument('--snow-layer',action='store_true')
    cli.add_argument('--land',type=int,default=0)
    cli.add_argument('--test',type=int,default=0)
    cli.add_argument('--frames',default='1',help='comma-separated integers and inclusive first:last[:step]')
    cli.add_argument('--film',type=int,default=0,help='Length of the shot in frames')
    cli.add_argument('--fps',type=int,default=24)
    cli.add_argument('--refine',type=int,default=0,help='Build on the S70 animated axial set')
    cli.add_argument('--treads',action='store_true',help='Separate first stones from coping in restored shots')
    cli.add_argument('--grey',action='store_true')
    cli.add_argument('--breeze',action='store_true',help='Animate the pendants and the six main lamp rigs')
    cli.add_argument('--eave',type=int,default=0,help='Detail the eaves and hip ornaments')
    cli.add_argument('--scour',type=int,default=0,help='Differentiate the snow on the towers')
    cli.add_argument('--birds',type=int,default=0,help='Animated geese on a 168-frame axial shot')
    cli.add_argument('--blur',type=float,default=0.)
    return cli.parse_args()

def frames(spec):
    result=[]
    for token in spec.split(','):
        a,*args=map(int,token.split(':'))
        if args:
            result.extend(range(a,args[0]+1,args[1] if len(args)>1 else 1))
        else:result.append(a)
    if not result or len(result)!=len(set(result)) or min(result)<1: raise ValueError(spec)
    return result

def save(sc,opts,meta,folder):
    path=folder/(opts.id+'.blend')
    sc.render.filepath='//'+sc.camera.name+'.png'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    sc=reopen(path)
    assert sc.camera.name==opts.shots[0]
    meta.update(sha256=sha(path),bytes=path.stat().st_size,reopened=True,external_files=0)
    return sc

def main():
    opts=arguments()
    timeline=frames(opts.frames)
    if opts.grey and len(opts.shots)>1:
        raise ValueError('Use one scene at a time for a clay pass')
    if (opts.save or opts.film or opts.replay) and len(opts.shots)>1:
        raise ValueError('One camera for an editable take, sequence or replay')
    folder=opts.out.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    start=time.perf_counter()
    sc=reopen(opts.base.resolve())
    if opts.treads:
        if not opts.replay:raise ValueError('Use a stored project with --replay')
        from nosing import raise_lip
        raise_lip(sc)
        sc.name=opts.id+' · 雪落京华'
        (folder/'treads.json').write_text(sc['tread_clearance']+'\n')
    if opts.refine:
        if not opts.replay:raise ValueError('Use --replay with --refine to retain the exact S70 camera')
        from court_depth import refine
        refine(sc,opts.refine)
        sc.name=opts.id+' · 雪落京华'
    if not opts.replay:
        from direction import stage
        sc.name=opts.id+' · 雪落京华'
        stage(sc,opts)
        if opts.eave:
            import procession
            procession.install(sc,opts.eave)
        if opts.scour:
            from snowpatch import patch
            patch(sc,opts.scour)
            if opts.scour>=2 and opts.test<20:
                from abutment import install
                install()
    meta=dict(args=sys.argv[1:],scene=sc.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              input_sha256=sha(opts.base),settings={})
    log=(folder/'frames.jsonl').open('x')
    try:
        for key in opts.shots:
            if not opts.replay:
                from direction import take
                configure(sc,key,opts)
                sc.cycles.max_bounces=opts.bounces
                take(sc,opts,key)
                if opts.birds:
                    from passage import flight
                    if opts.film!=168 or key!='A-rise':raise ValueError('Use the axial 168-frame camera')
                    flight(sc,opts.birds)
                    meta['flight']=opts.birds
                if opts.blur:
                    sc.render.use_motion_blur=True
                    sc.render.motion_blur_shutter=opts.blur
                sc.frame_set(timeline[0])
                bpy.context.view_layer.update()
            else:
                if sc.camera.name!=key: raise ValueError(sc.camera.name)
                sc.render.resolution_x=opts.width
                sc.render.resolution_y=round(opts.width*9/16)
                sc.cycles.samples=opts.samples
                sc.cycles.max_bounces=opts.bounces
            if opts.grey:
                from plates import clay
                clay(sc)
                meta['mode']='clay'
            if 'aux_scene' in sc:
                aux=bpy.data.scenes[sc['aux_scene']]
                aux.render.resolution_x=sc.render.resolution_x
                aux.render.resolution_y=sc.render.resolution_y
            sc.render.use_persistent_data=True
            if opts.save: sc=save(sc,opts,meta,folder)
            meta['settings'][key]=json.loads(sc.get('settings','{}'))
            if 'build_seconds' not in meta:meta['build_seconds']=round(time.perf_counter()-start,3)
            (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
            print('READY',key,len(timeline),meta['build_seconds'],flush=True)
            for f in timeline:
                sc.frame_set(f)
                bpy.context.view_layer.update()
                stem=key if len(timeline)==1 and not opts.film else f'{key}-{f:04}'
                capture(sc,folder,stem,log)
    finally:
        log.close()

if __name__=='__main__':
    main()
