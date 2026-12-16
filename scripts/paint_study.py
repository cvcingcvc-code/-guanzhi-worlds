"""Reopen the plaque shot and compare carving and polychromy at the recorded focal length."""
import argparse,json,sys
from pathlib import Path
from studio import bpy,sha,reopen,capture
from cinema import save
from restore import catalog,verify


def run(args):
    source=Path('checkpoints/S56P.blend')
    entry,=catalog()['S56P']
    verify(source,entry)
    scene=reopen(source.resolve())
    scene.frame_set(1)
    camera=scene.camera
    if camera.name!='C-plaque' or 'aux_scene' in scene:raise ValueError('Expected daylight lintel')
    check=json.loads(Path('showcase/stills/snow/P/frames.jsonl').read_text())
    if (list(camera.location)!=check['eye'] or camera.data.lens!=check['lens'] or
        scene.cycles.seed!=check['seed'] or scene.view_settings.exposure!=check['exposure']):
        raise ValueError('Initial camera, sun shot or sampling seed has changed')
    sculpture={}
    for ob in scene.objects:
        if ob.name.startswith(('一层 · 心 · ','上层 · ')) and not ob.name.startswith(('上层 · 东','上层 · 西')):
            if ob.type!='MESH' or abs(ob.location.x)>3.12:continue
            sculpture[ob.name]=dict(base=list(ob.location),dimensions=list(ob.dimensions),
                materials=[q.name for q in ob.data.materials])
    if not sculpture:raise ValueError('Missing facade')
    cfg=json.loads(scene.get('settings','{}'))
    if args.revision:
        from painted import apply
        cfg['finish']=apply(scene,args.revision)
        scene.name=args.id+' · 雪落京华'
        scene['settings']=json.dumps(cfg,ensure_ascii=False)
    r=scene.render
    r.resolution_percentage=100
    r.resolution_x=args.width
    r.resolution_y=round(args.width*9/16)
    r.threads_mode='FIXED'
    r.threads=4
    scene.cycles.device='CPU'
    scene.cycles.samples=args.samples
    scene.cycles.max_bounces=args.bounces
    args.out.mkdir(parents=True,exist_ok=False)
    meta=dict(args=sys.argv[1:],scene=scene.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              input_sha256=entry['sha256'],inspection=sculpture,settings=cfg,post=r.use_compositing)
    if args.save:
        args.shots=[camera.name]
        scene=save(scene,args,meta,args.out)
    if args.crop:
        x,y,w,h=args.crop
        r=scene.render
        W,H=r.resolution_x,r.resolution_y
        if min(x,y,W-x-w,H-y-h)<0 or min(w,h)<=0:raise ValueError('Crop outside frame')
        r.use_border=r.use_crop_to_border=True
        r.border_min_x=x/W
        r.border_max_x=(x+w)/W
        r.border_min_y=1.-(y+h)/H
        r.border_max_y=1.-y/H
        meta.update(crop_xywh=args.crop,origin='top left',film_size=[W,H])
    (args.out/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (args.out/'frames.jsonl').open('x') as fp:capture(scene,args.out,scene.camera.name,fp,crop=args.crop)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--id',required=True)
    cli.add_argument('--revision',type=int,default=0)
    cli.add_argument('--width',type=int,default=1152)
    cli.add_argument('--samples',type=int,default=6)
    cli.add_argument('--bounces',type=int,default=3)
    cli.add_argument('--crop',nargs=4,type=int)
    cli.add_argument('--save',action='store_true')
    args=cli.parse_args()
    args.out=args.out.resolve()
    run(args)
