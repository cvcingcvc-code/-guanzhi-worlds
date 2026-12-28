"""一梦飞天 — original apsara, returning to a mineral-colour relief."""
from math import sin, cos
import bpy
from .form import V, Z, attach, aim, collection, paints
from . import pose, head, figure, silk, ink, fresco, blossom


def light(g, name, position, target, rgb, watts, size):
    data = bpy.data.lights.new(name,'AREA')
    data.energy, data.color, data.shape, data.size = watts,rgb,'DISK',size
    ob = attach(g,name,data)
    ob.location = position
    aim(ob,target)
    return ob


def stage(scene,group):
    world=bpy.data.worlds.new('窟内 · 石青天光')
    world.use_nodes=True
    horizon=world.node_tree.nodes.get('Background')
    horizon.inputs['Color'].default_value = (.15,.21,.29,1.)
    horizon.inputs['Strength'].default_value=.46
    scene.world=world
    key=light(group,'光 · 西窗',(-2.15,-2.44,3.28),(-.35,-.52,1.7),(1,.68,.39),113,1.13)
    light(group,'光 · 石壁漫反射',(2.04,-2.05,1.8),(0,-.32,1.6),(.48,.75,1),59,1.65)
    rim=light(group,'光 · 轮廓',(.42,-.165,3.1),(-.22,-.61,1.8),(1,.54,.21),75,.73)
    data=bpy.data.cameras.new('F · 花欲离枝')
    data.lens=52.
    data.clip_start=.03
    cam=attach(group,'F · 花欲离枝',data)
    scene.camera=cam
    data.dof.use_dof=True
    for f in pose.FRAMES:
        u=pose.wave(f)
        a=pose.lift(f)
        near=pose.closeup(f)
        night=pose.night(f)
        key.data.energy=(97.+46.*a)*(1.-.63*night)
        rim.data.energy=34.+58.*a
        key.data.keyframe_insert('energy',frame=f)
        rim.data.keyframe_insert('energy',frame=f)
        wide=pose.origin(f)+V((.017+.044*a,0.,.107+.014*a))
        rig=pose.matrices(f)
        xf=pose.transform(f)
        flower=xf @ rig['Wrist.R'] @ pose.FLOWER
        face=xf @ rig['Face'] @ pose.HEAD
        port=face.lerp(flower,.235)-Z*.059
        centre=wide.lerp(port,near)
        azimuth=a*(.176*sin(u+.36)-.016)-.305*near
        radius=4.23-.351*a-1.602*near+.255*night
        cam.location=centre+V((radius*sin(azimuth),-radius*cos(azimuth),
                                .079*cos(u)+near*.13))
        aim(cam,centre)
        data.dof.focus_distance=(cam.location-centre.lerp(face,near*.75)).length-.089*a
        data.dof.aperture_fstop=3.5-2.41*a+1.1*near
        data.dof.keyframe_insert('focus_distance',frame=f)
        data.dof.keyframe_insert('aperture_fstop',frame=f)
        cam.keyframe_insert('location',frame=f)
        cam.keyframe_insert('rotation_euler',frame=f)


def build(scene, shot='flight', *, preview=False):
    if shot!='flight':
        raise ValueError(shot)
    scene.frame_start,scene.frame_end = 1,288
    scene.render.fps=24
    group=collection(scene,'飞天 · 摄影与布光')
    actor=collection(scene,'飞天 · 持莲')
    materials=paints()
    ink.adorn(materials)
    rig,root=pose.skeleton(actor)
    head.portrait(actor,materials,rig,root)
    figure.sculpt(actor,materials,rig,root)
    silk.sew(actor,materials,root)
    ref,cracks=fresco.wall(scene)
    fresco.pigment(materials,ref,cracks)
    blossom.scatter(collection(scene,'飞天 · 散华'),materials)
    stage(scene,group)
    scene.frame_set(scene.frame_start)
