"""Matched Cycles crops of the rising tea steam in the moving shot. Pixel coordinates from top left."""
import json,argparse,sys,time,resource
from pathlib import Path
from PIL import Image
from river import bpy,sha,create
from bpy_extras.object_utils import world_to_camera_view


def detail(dest,revision,frames,samples=12):
    variant='J'+str(revision)
    opts=argparse.Namespace(revision=revision,id=variant,base='J83',shots=['J-after'],station=None,
        width=1280,samples=samples,sky='brook',grey=False,bounces=3)
    sc=create(opts)
    c=sc.camera
    r=sc.render
    r.use_border=r.use_crop_to_border=True
    r.use_persistent_data=True
    cup=sc.objects['一盏新茶 · 白气']
    dest.mkdir(parents=True,exist_ok=False)
    run=dict(args=sys.argv[1:],scene=sc.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
        settings=json.loads(sc['settings']),full_size=[r.resolution_x,r.resolution_y],
        motion_blur=r.use_motion_blur,samples=sc.cycles.samples,seed=sc.cycles.seed,origin='top left',
        bounces=sc.cycles.max_bounces,exposure=sc.view_settings.exposure,view=sc.view_settings.view_transform)
    (dest/'run.json').write_text(json.dumps(run,indent=2,ensure_ascii=False)+'\n')
    with (dest/'frames.jsonl').open('x') as fp:
        for f in frames:
            if not 1<=f<=168:raise ValueError(f)
            sc.frame_set(f)
            bpy.context.view_layer.update()
            p=world_to_camera_view(sc,c,cup.matrix_world.translation)
            cx,cy=round(p.x*1280),round((1.-p.y)*720)
            # One fixed aperture relative to the actual projection of the tea.
            x,y,w,h=cx-120,cy-356,240,424
            if min(x,y,1280-x-w,720-y-h)<0:raise ValueError((cx,cy))
            r.border_min_x=x/1280
            r.border_min_y=1.-(y+h)/720
            r.border_max_x=(x+w)/1280
            r.border_max_y=1.-y/720
            png=dest/('vapour-%04d.png'%f)
            r.filepath=str(png.resolve())
            start=time.perf_counter()
            cpu=time.process_time()
            bpy.ops.render.render(write_still=True)
            with Image.open(png) as im:size=list(im.size)
            if size!=[w,h]:raise ValueError(size)
            row=dict(frame=f,image=png.name,sha256=sha(png),bytes=png.stat().st_size,size=size,
                crop_xywh=[x,y,w,h],cup=[cx,cy],camera=c.name,lens=c.data.lens,eye=list(c.location),
                rotation=list(c.rotation_euler),focus=c.data.dof.focus_distance,fstop=c.data.dof.aperture_fstop,
                seconds=round(time.perf_counter()-start,3),cpu_seconds=round(time.process_time()-cpu,3),
                rss_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,2))
            print(json.dumps(row),file=fp,flush=True)
            print(variant,f,png,flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('dest',type=Path)
    cli.add_argument('revision',type=int)
    cli.add_argument('frames',nargs='+',type=int)
    cli.add_argument('--samples',type=int,default=12)
    detail(**vars(cli.parse_args()))
