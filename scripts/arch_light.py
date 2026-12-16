"""Test the travelling bounce light against the physical opening on the J70 dolly."""
from pathlib import Path
import sys,argparse,json,time,resource
from math import pi,sin,cos,sqrt
from PIL import Image
from studio import bpy,reopen,sha
from restore import ROOT,catalog,verify
from meshkit import aim,V
sys.path.insert(0,str(ROOT/'scenes'))
from jiangnan.blocks import SPAN,HALFDECK,RADIUS,RISE
from jiangnan.moon import spring

NAME='船尾 · 对岸漫反光'

def adjust(sc,revision):
    light=sc.objects[NAME]
    if light.parent.name!='乌篷 · 船体轴' or light.data.shape!='DISK':raise ValueError('Unexpected rig')
    light.hide_render=False
    if revision==81:
        light.hide_render=True
    elif revision>=82:
        light.location=(-.978,-1.574,1.846)
        light.data.size=.923
        light.data.energy=5.844
        aim(light,(0.,-2.21,1.375))
    return light


def sweep(sc,light):
    # Sample the emitter inside the bridge slab, use conservative ellipse radii to allow the 27 flat chords.
    rim=light.data.size*.5
    points=[V((0,0,0))]+[V((rim*r*cos(2*pi*k/96),rim*r*sin(2*pi*k/96),0))
        for r in (.25,.5,.75,1.) for k in range(96)]
    frames=[]
    for f in range(1,169):
        sc.frame_set(f)
        m=light.matrix_world.copy()
        hits=[]
        for q in points:
            x,y,z=m@q
            if abs(y-SPAN)>HALFDECK+.224:continue
            height=max(z-spring,0.)
            width=RADIUS-.035
            arch=RISE-spring-.035
            d=sqrt((x/width)**2+(height/arch)**2)
            hits.append((1.-d)*min(width,arch))
        frames.append(dict(frame=f,centre=list(m.translation),points_in_slab=len(hits),
                      contacts=sum(d<0 for d in hits),conservative_margin_m=min(hits,default=None)))
    active=[r for r in frames if r['points_in_slab']]
    return dict(method='385 points on emitter, expanded slab and contracted ellipse per integer frame',
        limits='Conservative proxy, includes a 0.224 m margin around the bridge and 0.035 m inward on the two opening radii',
        frames=frames,inside_slab=len(active),contact_count=sum(bool(x['contacts']) for x in active),
        minimum_m=min((x['conservative_margin_m'] for x in active),default=None))


def run(folder,variants,frames,source):
    entry,=catalog()[source]
    path=ROOT/'checkpoints'/(source+'.blend')
    verify(path,entry)
    sc=reopen(path)
    sc.render.resolution_percentage=100
    sc.render.resolution_x=1280
    sc.render.resolution_y=720
    sc.cycles.samples=12
    sc.cycles.max_bounces=3
    sc.render.use_persistent_data=True
    sc.render.use_border=sc.render.use_crop_to_border=True
    for step in variants:
        light=adjust(sc,step)
        stats=sweep(sc,light) if step!=81 else None
        meta=dict(scene=sc.name,source=source,input_sha256=sha(path),revision=int(source[1:]) if step==70 else step,args=sys.argv[1:],
            blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),full_size=[1280,720],
            exposure=sc.view_settings.exposure,emitter=light.name,hidden=light.hide_render,diameter=light.data.size,
            local=list(light.location),power=light.data.energy,motion_blur=sc.render.use_motion_blur)
        dest=folder/(source if step==70 else 'J'+str(step))
        dest.mkdir(parents=True,exist_ok=False)
        (dest/'run.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
        if stats:
            (dest/'sweep.json').write_text(json.dumps(stats,indent=1)+'\n')
            print(source,step,'clipped',stats['contact_count'],'minimum',stats['minimum_m'],flush=True)
        if not frames:continue
        with (dest/'frames.jsonl').open('x') as fp:
            for frame in frames:
                sc.frame_set(frame)
                light.hide_render=step==81
                x,y,w,h=(492,174,433,269) if frame>=84 else (406,179,512,267)
                sc.render.border_min_x=x/1280.
                sc.render.border_max_x=(x+w)/1280.
                sc.render.border_min_y=1.-(y+h)/720.
                sc.render.border_max_y=1.-y/720.
                png=dest/('arch-%04d.png'%frame)
                sc.render.filepath=str(png.resolve())
                start=time.perf_counter()
                bpy.ops.render.render(write_still=True)
                with Image.open(png) as img:size=list(img.size)
                row=dict(image=png.name,size=size,bytes=png.stat().st_size,sha256=sha(png),camera=sc.camera.name,
                    frame=frame,crop_xywh=[x,y,w,h],origin='top left',eye=list(sc.camera.location),
                    lens=sc.camera.data.lens,seed=sc.cycles.seed,samples=sc.cycles.samples,
                    bounces=sc.cycles.max_bounces,seconds=round(time.perf_counter()-start,3),
                    rss_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,2))
                print(json.dumps(row),file=fp,flush=True)
                print('FRAME',step,frame,size,flush=True)


if __name__=='__main__':
    app=argparse.ArgumentParser(description=__doc__)
    app.add_argument('folder',type=Path)
    app.add_argument('--variants',nargs='+',type=int,choices=[70,81,82],default=[70,81,82])
    app.add_argument('--frames',type=int,nargs='*',default=[103])
    app.add_argument('--source',choices=['J70','J56'],default='J70')
    args=app.parse_args()
    if (args.variants!=sorted(set(args.variants)) or
        (args.source=='J56' and args.variants!=[70])):
        app.error('Select unique variants in shooting order. J56 is the separate unmodified control (--variants 70).')
    if any(not 1<=f<=168 for f in args.frames) or len(args.frames)!=len(set(args.frames)):
        app.error('Choose individual frames from the 168-frame take')
    run(args.folder,args.variants,args.frames,args.source)
