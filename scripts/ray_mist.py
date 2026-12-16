"""Measure the town's transfer curve once per path. Compare subpixel willow and stone against the original frame."""
import argparse,json,resource,sys,time
from pathlib import Path
from studio import bpy,sha,reopen
from PIL import Image


sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scenes'))
from jiangnan.air import sample


def run(project,dest,frames,crop,width,samples,premix,keep_lights):
    sc=reopen(project.resolve())
    sc.frame_set(frames[0])
    r=sc.render
    r.threads_mode='FIXED'
    r.threads=4
    sc.cycles.device='CPU'
    sc.cycles.samples=samples
    sc.cycles.max_bounces=3
    r.resolution_x,r.resolution_y=width,width*9//16
    r.resolution_percentage=100
    x,y,w,h=crop
    if not (0<=x<x+w<=r.resolution_x and 0<=y<y+h<=r.resolution_y):raise ValueError(crop)
    r.use_border=r.use_crop_to_border=True
    r.border_min_x=x/r.resolution_x
    r.border_min_y=1.-(y+h)/r.resolution_y
    r.border_max_x=(x+w)/r.resolution_x
    r.border_max_y=1.-y/r.resolution_y
    if keep_lights and not premix:raise ValueError('Only meaningful on the camera closure')
    count,signals=sample(sc,premix,keep_lights)
    if premix:signals=dict(ray=signals['weighted'],sky=signals['alpha'],hit=signals['hit'])
    dest.mkdir(exist_ok=False,parents=True)
    for k,sig in signals.items():
        o=sc.node_tree.nodes.new('CompositorNodeOutputFile')
        o.base_path=str(dest.resolve())
        o.format.file_format='PNG'
        o.format.color_mode='RGB'
        o.file_slots[0].path=k+'-'
        sc.node_tree.links.new(sig,o.inputs[0])
    meta=dict(scene=sc.name,input_sha256=sha(project),blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
              camera=sc.camera.name,materials=count,seed=sc.cycles.seed,samples=samples,frames=frames,width=width,
              rect=crop,argv=sys.argv[1:],dof=sc.camera.data.dof.use_dof,settings=json.loads(sc['settings']))
    (dest/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (dest/'frames.jsonl').open('x') as log:
        for f in frames:
            sc.frame_set(f)
            t=time.perf_counter()
            bpy.ops.render.render()
            elapsed=round(time.perf_counter()-t,3)
            for i,k in enumerate(signals):
                path=dest/f'{k}-{f:04d}.png'
                with Image.open(path) as img:size=img.size
                row=dict(image=path.name,sha256=sha(path),bytes=path.stat().st_size,frame=f,seed=sc.cycles.seed,
                         samples=samples,camera=sc.camera.name,size=size,eye=list(sc.camera.location),
                         rotation=list(sc.camera.rotation_euler),lens=sc.camera.data.lens,
                         rss_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024.,2),
                         seconds=elapsed if not i else 0.,shared_render=True)
                print(json.dumps(row,ensure_ascii=False),file=log,flush=True)
            print('Frame',f,elapsed,flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project',type=Path)
    parser.add_argument('dest',type=Path)
    parser.add_argument('--frames',nargs='+',type=int,default=[155])
    parser.add_argument('--crop',nargs=4,type=int,default=[320,0,448,192])
    parser.add_argument('--width',type=int,default=1280)
    parser.add_argument('--samples',type=int,default=12)
    parser.add_argument('--premix',action='store_true',help='Test an atmospheric contribution on camera hits only')
    parser.add_argument('--keep-lights',action='store_true',help='Preserve sampling for real emitters only')
    run(**vars(parser.parse_args()))
