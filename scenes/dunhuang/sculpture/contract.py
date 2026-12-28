"""Test the additive sculpture interface against a small pre-existing animated scene."""
import argparse
import json

import bpy
from scenes.dunhuang import stage, access
from scenes.snow.meshkit import Mesh, group, lamp
from . import build
from .audit import inspect, validate


def snapshot(sc):
    return dict(
        camera=sc.camera.as_pointer(), lens=sc.camera.data.lens, world=sc.world.as_pointer(),
        background=list(sc.world.node_tree.nodes['Background'].inputs[0].default_value),
        timeline=[sc.frame_start,sc.frame_end,sc.frame_current,sc.render.fps],
        output=[sc.render.filepath,sc.render.engine,sc.render.resolution_x,sc.render.resolution_y],
        before=[dict(name=o.name,kind=o.type,data=o.data.as_pointer(),
                     matrix=[list(row) for row in o.matrix_world],
                     light=(o.data.energy,tuple(o.data.color)) if o.type=='LIGHT' else None,
                     action=(o.animation_data.action.as_pointer() if o.animation_data else None))
                     for o in sc.objects if not o.get('dh_sculpture')])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--preview',action='store_true')
    args = p.parse_args()
    access.check_cloud()
    sc = stage.fresh('clay-contract',216)
    sc.render.threads_mode, sc.render.threads = 'FIXED',1
    g = group('原有 · 测试')
    stage.sky(sc)
    stage.camera(sc,g,'原有 · 摄影机',(.21,-1.,1.915),(0.,7.22,3.2),43.)
    sc.camera.keyframe_insert('location',frame=1)
    sc.camera.location.z += 1.
    sc.camera.keyframe_insert('location',frame=216)
    lamp(g,'原有 · 灯',(1.,1.,3.),(1.,.8,.5),72.,1.3)
    k = Mesh()
    k.block((0.,6.8,.3),(6.4,3.8,.6),stage.paint('原有 · 土',(.34,.15,.06)))
    k.finish('原有 · 台',g)
    sc.frame_set(88)
    before = snapshot(sc)
    files = set(im.filepath for im in bpy.data.images)
    build(sc,preview=args.preview)
    bpy.context.view_layer.update()
    assert snapshot(sc)==before
    assert files==set(im.filepath for im in bpy.data.images)
    result = inspect(sc)
    validate(result)
    print(json.dumps(dict(additive=True,preview=args.preview,
          preserved_camera=sc.camera.name,objects=result['objects'],triangles=result['triangles'],
          figures=list(result['statues']),frame=sc.frame_current),ensure_ascii=False))


if __name__=='__main__':
    main()
