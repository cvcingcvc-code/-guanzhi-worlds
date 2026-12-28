"""Small shared stage for the clay tests, timber and grotto sets."""
from math import radians
import bpy
from mathutils import Vector as V
from scenes.snow.meshkit import Mesh, attach, group, aim, lamp

SEED = 407
FPS = 24


def fresh(shot, frames=216):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.name = "敦煌 · " + shot
    sc.unit_settings.system = 'METRIC'
    sc.unit_settings.scale_length = 1
    sc.frame_start, sc.frame_end = 1, frames
    sc.render.fps, sc.render.fps_base = FPS, 1
    sc.render.engine = 'CYCLES'
    sc.render.resolution_percentage = 100
    sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc["dh_shot"] = shot
    return sc


def paint(label, colour, roughness=.78, metal=0.):
    m = bpy.data.materials.new(label)
    m.diffuse_color = (*colour, 1)
    m.roughness, m.metallic = roughness, metal
    m.use_nodes = True
    shader = m.node_tree.nodes['Principled BSDF']
    for key, val in [('Base Color', m.diffuse_color), ('Roughness', roughness), ('Metallic', metal)]:
        shader.inputs[key].default_value = val
    return m


def sky(sc, rgb=(.56, .56, .56), strength=.65):
    w = sc.world = bpy.data.worlds.new("天光")
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*rgb, 1.)
    bg.inputs[1].default_value = strength
    return w


def sun(g, origin=(-4, -3, 3), energy=4.2, angle=2.3, colour=(1., 1., 1.)):
    light = bpy.data.lights.new('侧日', 'SUN')
    ob = attach('侧日', light, g)
    ob.location = origin
    aim(ob, (0, 0, 0))
    light.angle = radians(angle)
    light.color = colour
    light.energy = energy
    return ob


def camera(sc, g, name, pos, target, lens=44, stop=0):
    data = bpy.data.cameras.new(name)
    data.lens, data.sensor_width = lens, 36
    data.clip_start, data.clip_end = .035, 3000
    cam = attach(name, data, g)
    cam.location = pos
    aim(cam, target)
    data.dof.focus_distance = (V(target)-V(pos)).length
    if stop:
        data.dof.use_dof = True
        data.dof.aperture_fstop, data.dof.aperture_blades = stop, 9
    sc.camera = cam
    return cam


def track(sc, cam, pose, step=6):
    """Sample a physical camera rail. Avoid Euler discontinuities on a vertical tilt."""
    previous = None
    for f in sorted(set(range(1, sc.frame_end+1, step)) | {sc.frame_end, (sc.frame_end+1)//2}):
        t = (f-1)/max(1, sc.frame_end-1)
        eye, target, roll = pose(t)
        cam.location = eye
        vec = V(target) - V(eye)
        q = vec.to_track_quat('-Z', 'Y')
        if roll:
            from mathutils import Euler
            q @= Euler((0, 0, roll)).to_quaternion()
        previous = q.to_euler('XYZ', previous) if previous else q.to_euler('XYZ')
        cam.rotation_euler = previous
        cam.data.dof.focus_distance = vec.length
        cam.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_euler', frame=f)
        cam.data.keyframe_insert('dof.focus_distance', frame=f)
    sc.frame_set(1)
    bpy.context.view_layer.update()


def figure(mesh, p, m, height=1.7):
    """A cloaked scale figure. All measurements relative to the soles."""
    def at(x, y, z):
        return V(p) + V((x, y, z))*height
    mesh.ball(at(0, -.01, .923), (.061*height, .07*height, .078*height), m)
    mesh.tube([at(0, 0, z) for z in (.1, .34, .7, .785, .84, .869)],
              [height*r for r in (.151, .122, .101, .123, .089, .037)], m, 14)
    for s in (-1, 1):
        mesh.rod(at(.055*s, .035*s, .012), at(.05*s, 0, .29), height*.034, m)
        mesh.tube([at(.085*s, 0, .78), at(.14*s, 0, .60), at(.072*s, -.078, .51)],
                  [height*r for r in (.056, .049, .04)], m)


def probe(sc):
    """One carved niche, a scale witness and a wind-bell. No external files."""
    g = group('D0 · 复开实测')
    clay = paint("泥", (.46, .32, .20))
    jade = paint("石青", (.034, .146, .14))
    bronze = paint("铜", (.68, .32, .066), .37, .68)
    mesh = Mesh()
    mesh.block((0, 0, -.1), (16, 16, .2), clay)
    mesh.block((0, 1.05, 1.44), (3.7, .23, 2.88), jade)
    for side in (-1, 1):
        mesh.block((side*1.46, .45, 1.44), (.81, 1., 2.88), clay)
        mesh.turn((side*1.06, -.56, 0), [(.185, 0), (.18, .17), (.125, .22),
                  (.104, 2.43), (.20, 2.48)], jade, 20)
    mesh.block((0, .1, 2.68), (3.85, 2.23, .4), clay)
    mesh.turn((0, -.36, 1.11), [(.012, .07), (.35, .07), (.33, .11),
              (.285, .18), (.21, .56), (.12, .65), (.04, .66), (.03, 1.37)], bronze, 48)
    mesh.ball((0, -.36, 1.11), .08, bronze, 18, 12)
    mesh.tube([(0, -.36, 1.14), (.04, -.38, .85), (.17, -.41, .68)], .011, bronze)
    figure(mesh, (-1.57, -.97, 0), jade)
    mesh.finish("试件 · 檐铃与行者", g)
    sky(sc, (.41, .49, .65))
    sun(g, (-3, -5, 4), 4.2, 4., (1., .73, .44))
    camera(sc, g, 'D0_probe', (3.25, -6., 2.32), (0., 0., 1.26), 43)
