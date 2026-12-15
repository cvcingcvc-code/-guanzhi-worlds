"""Render once through a cropped region with alternate depth passes on identical camera samples."""
from pathlib import Path
import argparse,json,sys,time,resource
from studio import reopen,sha,ROOT,bpy
from PIL import Image


def use_depth(sc):
    sc.view_layers[0].use_pass_z=True
    t=sc.node_tree
    src=next(n for n in t.nodes if n.type=='R_LAYERS')
    end=next(n for n in t.nodes if n.type=='COMPOSITE')
    mix=end.inputs[0].links[0].from_node
    def op(action,arg,value,x,y):
        node=t.nodes.new('CompositorNodeMath')
        node.operation=action
        node.location=(x,y)
        t.links.new(arg,node.inputs[0])
        node.inputs[1].default_value=value
        return node.outputs[0]
    normalized=op('MINIMUM',op('DIVIDE',src.outputs['Depth'],2030.,-1183,-681),1.,-963,-681)
    for link in list(src.outputs['Mist'].links):
        t.links.new(normalized,link.to_socket)
    return mix.outputs[0]


def test(project,dest,samples):
    sc=reopen(project.resolve())
    sc.frame_set(84)
    sc.cycles.samples=samples
    dest.mkdir(exist_ok=False,parents=True)
    sc.render.use_border=sc.render.use_crop_to_border=True
    sc.render.border_min_x=.25
    sc.render.border_max_x=.55
    sc.render.border_min_y=.125
    sc.render.border_max_y=.875
    tree=sc.node_tree
    source=next(n for n in tree.nodes if n.type=='R_LAYERS')
    def output(key,signal):
        out=tree.nodes.new('CompositorNodeOutputFile')
        out.base_path=str(dest.resolve())
        out.format.file_format='PNG'
        out.format.color_mode='RGB'
        out.file_slots[0].path=key+'-'
        tree.links.new(signal,out.inputs[0])
    output('before-fog',source.outputs['Image'])
    output('mist',source.outputs['Mist'])
    output('depth',use_depth(sc))
    output('z-distance',source.outputs['Depth'])
    meta=dict(project=sha(project),args=sys.argv[1:],scene=sc.name,
              region=[.25,.125,.55,.875],normalized='xmin ymin xmax ymax from bottom left')
    (dest/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    start=time.perf_counter()
    bpy.ops.render.render()
    elapsed=round(time.perf_counter()-start,3)
    peak=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024,2)
    with (dest/'frames.jsonl').open('x') as log:
        for index,path in enumerate(sorted(dest.glob('*.png'))):
            with Image.open(path) as im:size=list(im.size)
            print(json.dumps(dict(image=path.name,size=size,sha256=sha(path),bytes=path.stat().st_size,
                  camera=sc.camera.name,frame=84,samples=samples,seed=sc.cycles.seed,seconds=elapsed if index==0 else 0,shared_render=True,
                  rss_mib=peak)),file=log)
    print([p.name for p in dest.glob('*.png')])


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('project',type=Path)
    p.add_argument('dest',type=Path)
    p.add_argument('samples',type=int)
    a=p.parse_args()
    test(a.project,a.dest,a.samples)
