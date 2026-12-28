"""Streaks of drift sand above the moving surface, plus rim-lit windborne grit."""
from math import pi, cos, sin
from random import Random

import bpy
import numpy as np

from scenes.snow.meshkit import Mesh, group
from scenes.dunhuang import stage
from .terrain import border, near, surface


def drift(shot):
    """Optically thin dust on curved crest strips. Additive single-scattering approximation."""
    mat = bpy.data.materials.new('风里 · 飞沙')
    mat.use_nodes = True
    mat.cycles.emission_sampling = 'NONE'
    tree = mat.node_tree
    tree.nodes.clear()
    link = tree.links.new

    def node(kind, x, y):
        item = tree.nodes.new('ShaderNode'+kind)
        item.location = (x, y)
        return item

    def maths(op, x, y, a, b):
        q = node('Math', x, y)
        q.operation = op
        for socket, value in zip(q.inputs, (a, b)):
            if isinstance(value, (float, int)):
                socket.default_value = value
            else:
                link(value, socket)
        return q.outputs[0]

    incoming = node('NewGeometry', -1430, -300)
    offset = node('VectorMath', -1210, -300)
    offset.operation = 'ADD'
    link(incoming.outputs['Position'], offset.inputs[0])
    # Linear advection. Ground-attached wisps move slower than the ambient wind.
    for frame in (1, 216):
        offset.inputs[1].default_value = (-2.46*(frame-1)/24, 0, -.083*(frame-1)/24)
        offset.inputs[1].keyframe_insert('default_value', frame=frame)
    for curve in tree.animation_data.action.fcurves:
        for key in curve.keyframe_points:
            key.interpolation = 'LINEAR'
    stripe = node('VectorMath', -988, -300)
    stripe.operation = 'MULTIPLY'
    link(offset.outputs[0], stripe.inputs[0])
    stripe.inputs[1].default_value = (.537, .993, 9.31)
    broad = node('TexNoise', -771, -250)
    broad.inputs['Scale'].default_value = 1.
    broad.inputs['Roughness'].default_value = .565
    broad.inputs['Detail'].default_value = 3.7
    link(stripe.outputs[0], broad.inputs[0])
    wisps = maths('SUBTRACT', -544, -275, broad.outputs[0], .282)
    wisps.node.use_clamp = True
    mask = node('Attribute', -514, 20)
    mask.attribute_name = '载沙量'
    strength = maths('MULTIPLY', -297, 37, mask.outputs['Fac'], wisps)
    glow = node('Emission', -77, 0)
    glow.inputs[0].default_value = ((.107, .257, .457, 1.) if shot=='night'
                                    else (2.95, 1.136, .348, 1.))
    link(strength, glow.inputs['Strength'])
    air = node('BsdfTransparent', -111, 196)
    add = node('AddShader', 178, 186)
    link(air.outputs[0], add.inputs[0])
    link(glow.outputs[0], add.inputs[1])
    end = node('OutputMaterial', 413, 206)
    link(add.outputs[0], end.inputs['Surface'])
    return mat


def sheet(g, name, x, y, altitude, weight, mat):
    ob = surface(g, name, x, y, near(x, y)+altitude, mat)
    alpha = ob.data.attributes.new('载沙量', 'FLOAT', 'POINT')
    alpha.data.foreach_set('value', np.asarray(weight, dtype='f').ravel())
    ob.visible_diffuse = ob.visible_glossy = ob.visible_shadow = False
    ob.visible_volume_scatter = ob.visible_transmission = False
    return ob


def dust(shot):
    g = group('沙海 · 风里')
    mat = drift(shot)
    for j, (dy, h, amount) in enumerate([(-.77, .488, .228), (.043, .689, .243),
                                         (.633, 1.217, .128)]):
        x, v = np.meshgrid(np.linspace(-21., 23., 222), np.linspace(0., 1., 17))
        y = border(x) + dy + .269*np.sin(.89*x+j) + .234*v
        height = h*(.872+.242*np.sin(1.06*x+j)+.207*np.cos(.68*x+j))
        factor = .47+.29*np.sin(1.401*x+j*.9)+.18*np.cos(.772*x-j*.795)
        sheet(g, '越脊 · '+str(j+1), x, y, height*v-.038,
              amount*factor*np.sin(v**.72*pi)**2, mat)

    # Streamers flow from the lip of the near dune and decay with distance downstream.
    for j in range(6):
        cy = -7.58 + j*.58
        u, v = np.meshgrid(np.linspace(-.36, 4.4, 77), np.linspace(0., 1., 19))
        y = cy+.267*v+.123*np.sin(1.61*u+j)
        lip = -2.14+1.58*np.sin((cy+8)*.25)+.111*(cy+10)
        x = lip+u
        lift = .03+.278*np.sin((u+.36)*.635)**2
        band = v*(.099+.053*np.sin(2.73*u+j)+.106*np.maximum(u, 0.)/4.)
        opacity = np.clip(.75-.114*j+.096*np.sin(3.08*u), .1, .72)
        weight = np.sin(np.pi*v)**2*np.sin((u+.36)*np.pi/4.76)**2
        sheet(g, '近地 · '+str(j+1), x, y, band+lift-.076, opacity*weight*.742, mat)
    if shot == 'night':
        for j in range(3):
            cy = -9.72+j*.862
            u, v = np.meshgrid(np.linspace(-1., 1., 84), np.linspace(-1., 1., 23))
            x = u*2.77-2.248+j*.239
            y = cy+.273*v+.181*np.sin(3.66*u+j)
            z = .047+.019*np.sin(8.51*u+j)+.026*v
            weight = (.84+.519*np.sin(4.27*u))*(1-v*v)**2*(1-u*u)**2
            sheet(g, '拂痕 · '+str(j+1), x, y, z, weight*.226, mat)
    grit(g, shot)


def grit(g, shot):
    rng = Random(407)
    m = stage.paint('风粒 · 云母', (.74, .487, .179), .62)
    shader = m.node_tree.nodes['Principled BSDF']
    shader.inputs['Emission Color'].default_value = ((.15, .325, .571, 1.) if shot=='night'
                                                     else (1., .544, .202, 1.))
    shader.inputs['Emission Strength'].default_value = .44 if shot=='night' else 1.22
    m.cycles.emission_sampling = 'NONE'
    for j in range(4):
        mesh = Mesh()
        for _ in range(570):
            x = rng.uniform(-16.5, 6.2)
            y = rng.uniform(-9.89, -4.55) if shot=='night' else rng.uniform(-7.8, -3.75)
            # Travel across the envelope of the near crest. The sand occludes grains
            # moving below the surface, so no per-frame culling is needed.
            z = rng.gauss(1.33+.131*sin((y+6)*1.2), .104)
            r = rng.uniform(.0011, .0034)
            mesh.strip([[(x-r*2.6, y, z), (x, y, z+r)], [(x, y, z-r), (x+r*2.6, y, z)]], m)
        ob = mesh.finish('微尘 · '+str(j+1), g, center=False)
        ob.visible_diffuse = ob.visible_glossy = ob.visible_shadow = False
        for f in range(1, 217, 5):
            t = (f-1)/24
            ob.location = (t*(.986+.227*j), 0., .048*sin(3.2*t+j*2.386))
            ob.keyframe_insert('location', frame=f)
