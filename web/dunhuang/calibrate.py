"""Create non-production fixtures for both paths. No archive input is required."""
import argparse
import json
from math import sin, cos, pi
from pathlib import Path

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view


def make_fixture(path, study=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 480, 270, 100
    sc.render.fps = 24
    sc.render.engine = 'CYCLES'
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = 2
    sc.cycles.samples = 2
    sc.cycles.max_bounces = 1
    sc.cycles.use_denoising = True
    sc.world = bpy.data.worlds.new('天光')
    sc.world.color = (.46, .54, .65)
    sc.camera = cam = bpy.data.objects.new('尺 · 透视', bpy.data.cameras.new('尺 · 透视'))
    sc.collection.objects.link(cam)
    cam.location = Vector((3.2, -4.7, 2.8) if not study else (4., -6.8, 3.15))
    target = Vector((0, 0, 1.12 if study else .77))
    cam.rotation_euler = (target-cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = 43.
    cam.data.dof.focus_distance = (target-cam.location).length
    key = bpy.data.lights.new('日', type='SUN')
    key.energy = 4.0
    key.angle = .21
    sun = bpy.data.objects.new('日', key)
    sc.collection.objects.link(sun)
    sun.rotation_euler = Vector((3., 4., -5.)).to_track_quat('-Z', 'Y').to_euler()

    # Linear scene values, recorded separately so display conversions cannot affect the test.
    def paint(name, rgb, rough=.65, metal=0.):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        m.diffuse_color = (*rgb, 1.)
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value = (*rgb, 1.)
        b.inputs['Roughness'].default_value = rough
        b.inputs['Metallic'].default_value = metal
        return m

    red = paint('丹砂', (.45, .051, .022))
    blue = paint('石青', (.045, .235, .244))
    wood = paint('乌木', (.083, .032, .019))
    gold = paint('铜', (.76, .42, .12), .31, .58)
    rock = paint('赭石', (.51, .363, .213))
    cream = paint('地仗', (.72, .577, .382))
    ink = paint('墨', (.018, .029, .025))

    def block(label, material, xyz, size, layer=0, sides=0, bevel=.008):
        count = sides or 4
        angles = [(k+.5)*2*pi/count for k in range(count)]
        ring = (1. if sides else 2**.5) * .5
        points = [(ring*cos(a)*size[0], ring*sin(a)*size[1], z*size[2]) for z in (-.5, .5) for a in angles]
        faces = [tuple(reversed(range(count))), tuple(range(count, 2*count))]
        faces.extend((k, (k+1)%count, (k+1)%count+count, k+count) for k in range(count))
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(points, [], faces)
        obj = bpy.data.objects.new(label, mesh)
        sc.collection.objects.link(obj)
        obj.location = xyz
        obj.data.materials.append(material)
        if study:
            obj['dh_layer'] = layer
        if bevel:
            mod = obj.modifiers.new('边', type='BEVEL')
            mod.width = min(min(size)*.15, bevel)
            mod.segments = 2
        return obj

    if not study:
        block('沙台', rock, (0, 0, -.055), (8, 8, .1))
        block('圆台', cream, (0, 0, .06), (3.4, 3.4, .12), sides=96)
        for i, (material, direction) in enumerate(zip((red, blue, gold), ((1,0,0),(0,1,0),(0,0,1)))):
            center = Vector((0,0,.2)) + Vector(direction)*.5
            block('米尺' + str(i), material, center, tuple(1. if x else .095 for x in direction), bevel=0)
        for k in range(11):
            block('分度', ink, (k/10, -.145, .135), (.009, .13 if k%5 == 0 else .064, .024))
        block('原点', wood, (0,0,.2), (.16,.16,.16))
        block('承环', wood, (0,0,1.22), (.28,.28,.04), sides=24)
        # A negative determinant checks winding after the axis change.
        block('试镜', ink, (0,0,1.37), (.09,.18,.25)).scale.x = -1.
    else:
        for x in (-.87, .87):
            block('柱础', rock, (x, 0, .1), (.5, .5, .2))
            block('覆盆', cream, (x, 0, .24), (.36, .36, .09), sides=20)
            block('柱', red, (x, 0, .93), (.236,.236,1.32), 1, 32)
            for z in (.31,.37,1.51):
                block('柱箍', gold, (x, 0, z), (.245,.245,.023), 1, 32)
            block('栌斗', wood, (x,0,1.65), (.31,.37,.12), 2)
            block('栱', blue, (x,0,1.78), (.62,.17,.14), 2)
            for shift in (-.22,.22):
                block('散斗', red, (x+shift,0,1.9), (.148,.244,.12), 2)
        block('额枋', blue, (0,0,2.05), (2.64,.26,.18), 3)
        for z in (1.983, 2.116):
            block('饰', gold, (0,-.133,z), (2.59,.011,.018), 3)
        for q in range(-8,9):
            block('椽', red, (.15*q,0,2.18), (.096,.96,.08), 4)
        block('望板', wood, (0,0,2.25), (2.7,1.04,.06), 4)
        for q in range(-10,11):
            block('筒瓦', blue, (.126*q,0,2.31), (.105,1.13,.061), 4)
    bpy.context.view_layer.update()
    stem = 'study' if study else 'rule'
    if not study:
        markers = {}
        for q in ((0,0,.2),(1,0,.2),(0,1,.2),(0,0,1.2)):
            p = world_to_camera_view(sc, cam, Vector(q))
            markers[str(q)] = dict(blender=q, pixel=[480*p.x, 270*(1-p.y)])
        (path/'targets.json').write_text(json.dumps(markers, indent=2)+'\n')
    sc.render.filepath = '//'+stem+'.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(path/(stem+'.blend')), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(path/(stem+'.blend')), load_ui=False, use_scripts=False)
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out', type=Path)
    args = cli.parse_args()
    assert bpy.app.version == (4, 5, 17)
    p = args.out.resolve()
    p.mkdir(exist_ok=False, parents=True)
    for obj in (False, True):
        make_fixture(p, obj)
