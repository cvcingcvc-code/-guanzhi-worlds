"""Review either physical tray mitres or the soft edges of distant apertures at full display scale."""
import sys,json,time,resource
from pathlib import Path
from PIL import Image
from river import bpy,sha,ROOT
from studio import reopen
from restore import catalog,verify
from jiangnan.kettle import mitre
from jiangnan.steam import out_of_focus
from jiangnan.village import town_plan


def render(folder,step,area):
    project=ROOT/'checkpoints/J72.blend'
    entry,=catalog()['J72']
    verify(project,entry)
    sc=reopen(project)
    town_plan()
    sc.frame_set(84)
    if step>=79:mitre(sc)
    if step>=80:out_of_focus(sc)
    bpy.context.view_layer.update()
    sc.render.use_motion_blur=False
    sc.render.resolution_x,sc.render.resolution_y=1920,1080
    sc.cycles.samples=36
    sc.cycles.max_bounces=4
    sc.render.use_border=sc.render.use_crop_to_border=True
    x,y,w,h={'lip':(947,780,324,248),'pier':(12,0,512,184)}[area]
    sc.render.border_min_x=x/1920.
    sc.render.border_max_x=(x+w)/1920.
    sc.render.border_min_y=1.-(y+h)/1080.
    sc.render.border_max_y=1.-y/1080.
    folder.mkdir(parents=True,exist_ok=False)
    out=folder/(area+'.png')
    sc.render.filepath=str(out.resolve())
    settings=dict(scene=sc.name,revision=step,project=sha(project),args=sys.argv[1:],
             blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),size=[1920,1080],
             crop_xywh=[x,y,w,h],origin='top left',dof=sc.camera.data.dof.aperture_fstop,
             mist_samples=sc.view_layers[1].samples,exposure=sc.view_settings.exposure)
    (folder/'run.json').write_text(json.dumps(settings,ensure_ascii=False,indent=2)+'\n')
    start=time.perf_counter()
    bpy.ops.render.render(write_still=True)
    elapsed=time.perf_counter()-start
    with Image.open(out) as im:size=list(im.size)
    row=dict(image=out.name,size=size,sha256=sha(out),bytes=out.stat().st_size,camera=sc.camera.name,
          frame=84,lens=sc.camera.data.lens,samples=sc.cycles.samples,seed=sc.cycles.seed,bounces=4,
          seconds=round(elapsed,3),rss_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,2))
    with (folder/'frames.jsonl').open('x') as fp:print(json.dumps(row),file=fp)
    print('FRAME',area,step,size,round(elapsed,3))

if __name__=='__main__':render(Path(sys.argv[1]),int(sys.argv[2]),sys.argv[3])
