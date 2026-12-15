"""Render a colour, effects-off or true clay pass from the actual camera and the same editable geometry."""
import argparse,json,sys,time
from pathlib import Path
from studio import bpy,reopen,capture,sha


def clear(sc):
    sc.render.use_compositing=False
    if 'aux_scene' in sc:del sc['aux_scene']
    for ob in sc.objects:
        if ob.get('weather') or ob.get('air_effect'):ob.hide_render=True


def clay(sc):
    clear(sc)
    mat=bpy.data.materials.new('校模 · 中灰')
    mat.use_nodes=True
    diffuse=mat.node_tree.nodes.get('Principled BSDF')
    diffuse.inputs['Roughness'].default_value=.778
    diffuse.inputs['Base Color'].default_value=(.467,.467,.467,1.)
    sc.view_layers[0].material_override=mat
    key=None
    for ob in sc.objects:
        if ob.type=='LIGHT':
            if ob.data.type=='SUN' and key is None and not ob.hide_render:key=ob
            else:ob.hide_render=True
        if ob.name.startswith('天光 · 云影'):ob.hide_render=True
    if not key:raise ValueError('Missing sun for matched shadow direction')
    key.data.energy=4.126
    key.data.color=(1.,1.,1.)
    key.data.angle=.092
    sc.view_settings.exposure=.254
    world=bpy.data.worlds.new('校模 · 漫反射天光')
    world.use_nodes=True
    world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.438,.438,.438,1.)
    sc.world=world


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('input',type=Path)
    cli.add_argument('folder',type=Path)
    cli.add_argument('--mode',choices=('beauty','clear','clay'),default='beauty')
    cli.add_argument('--frame',type=int,default=84)
    cli.add_argument('--width',type=int,default=1920)
    cli.add_argument('--samples',type=int,default=36)
    cli.add_argument('--bounces',type=int,default=4)
    cli.add_argument('--no-blur',action='store_true')
    a=cli.parse_args()
    start=time.perf_counter()
    sc=reopen(a.input.resolve())
    assert sc.frame_start<=a.frame<=sc.frame_end
    sc.frame_set(a.frame)
    if a.mode=='clear':clear(sc)
    elif a.mode=='clay':clay(sc)
    sc.render.resolution_x=a.width
    sc.render.resolution_y=round(a.width*9/16)
    sc.render.resolution_percentage=100
    sc.cycles.samples=a.samples
    sc.cycles.max_bounces=a.bounces
    if a.no_blur:sc.render.use_motion_blur=False
    if 'aux_scene' in sc:
        fx=bpy.data.scenes[sc['aux_scene']]
        fx.render.resolution_x=sc.render.resolution_x
        fx.render.resolution_y=sc.render.resolution_y
        if a.no_blur:fx.render.use_motion_blur=False
    bpy.context.view_layer.update()
    meta=dict(args=sys.argv[1:],scene=sc.name,blender=bpy.app.version_string,build=bpy.app.build_hash.decode(),
        input_sha256=sha(a.input),mode=a.mode,settings=json.loads(sc.get('settings','{}')),
        post=sc.render.use_compositing,motion_blur=sc.render.use_motion_blur,
        shutter=sc.render.motion_blur_shutter if sc.render.use_motion_blur else None,
        build_seconds=round(time.perf_counter()-start,3))
    folder=a.folder.resolve()
    folder.mkdir(exist_ok=False,parents=True)
    (folder/'run.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
    with (folder/'frames.jsonl').open('x') as fp:
        capture(sc,folder,sc.camera.name,fp)

if __name__=='__main__':
    main()
