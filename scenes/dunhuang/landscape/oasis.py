"""A pair of swept curves shapes a wind-rippled spring at the foot of Mingsha."""
from math import cos, pi, sin, sqrt
import numpy as np

from scenes.dunhuang import stage
from scenes.snow.meshkit import group
from .atmosphere import smooth, haze
from .terrain import surface, ranges, _union

# Wavelength in metres, direction from +X, amplitude in metres, initial phase.
WAVES = ((3.617, 23., .0235, .683), (2.073, -37., .0127, 1.33),
         (1.27, 59., .00563, .175), (.94, -12., .00325, .35))


def ordinate(x, inner, shift=0.):
    a = (x/93.)**2
    bank = -26.+28.41*a if inner else -67.+55.21*a+14.2*a*a
    return bank*1.043+.092*x+3.82*np.sin(.039*x)+shift


def shore(x, y):
    """Positive on dry land. Both banks sweep out towards the canyon ends."""
    slope = .092+.149*np.cos(.039*x)
    u = x/93.
    da = .637*u+slope
    db = (1.238+.637*u*u)*u+slope
    outer = (ordinate(x,False)-y)/np.hypot(1.,db)
    inner = (y-ordinate(x,True))/np.hypot(1.,da)
    wind = .433*np.sin(.167*x+.211*y)+.223*np.cos(.33*x-.37*y)+.094*np.sin(.724*x+.312*y)
    return np.maximum(inner,outer)+wind*(1.-smooth((np.abs(x)-86.)/7.))


def hills(x, y):
    """The lee faces turn across the wind. Keep the central island below the roofs."""
    a = y-62.+.284*x+17.79*np.sin(.038*x)
    h = 15.151 + 5.581*np.sin(.037*x-.17) + 1.546*np.cos(.061*x-1.9)
    front = h-.356*np.sqrt(a*a+.109)+.172*a
    b = y-144.-.315*x-18.91*np.sin(.028*x)
    h = 45.835+8.548*np.sin(.027*x+.077)+3.624*np.cos(.007*x)
    middle = h-.365*np.sqrt(b*b+.077)+.169*b
    c = x-138.+.169*y+12.129*np.sin(.037*y)
    east = 22.26+.068*y-.324*np.sqrt(c*c+.254)+.144*c
    d = x+133.-.111*y-8.083*np.sin(.034*y)
    west = 18.16-.095*y-.357*np.sqrt(d*d+.388)-.159*d
    e = y+129.-.287*x+14.42*np.cos(.034*x-.47)
    shoulder = 14.81+4.81*np.sin(.024*x+.639)-.372*np.sqrt(e*e+.977)-.111*e
    return _union(_union(_union(east, west, 8.), shoulder, 6.), _union(front, middle, 6.), 8.)


def height(x, y):
    d = shore(x, y)
    sand = .125*np.clip(d, -19., 11.)
    sand += smooth(d*.526)*(1.-.834*smooth((d-9.)/15.))*(.146*np.sin(.231*x-.084*y+.37)+.095*np.cos(.303*x+.49*y)+
                           .038*np.sin(.773*x-.654*y))
    rise = _union(hills(x, y), 0., 6.87)
    ridge = .069*np.sin(.557*x+.146*y+1.14*np.cos(.189*y))+.12*np.sin(.242*x-.099*y)
    # Leave a level footprint under the rear courtyards and the tip of the east wall.
    court = np.maximum((np.abs(x)-56.)/18., (y-13.85)/24.)
    return sand+(rise+ridge)*smooth((d-3.)/28.)*smooth(court)


def basin(g, preview):
    nx, ny = (369, 198) if preview else (842, 412)
    x, y = np.meshgrid(
        np.r_[np.linspace(-380., -96., 101, endpoint=False), np.linspace(-96., 96., nx, endpoint=False),
              np.linspace(96., 380., 101)],
        np.r_[np.linspace(-281., -85., 77, endpoint=False), np.linspace(-85., 26., ny, endpoint=False),
              np.linspace(26., 287., 146)])
    h = height(x, y)
    bank = shore(x, y)
    surf = stage.paint('浅岸 · 湿沙到高丘', (.614, .323, .129), .886)
    tree = surf.node_tree
    shader = tree.nodes['Principled BSDF']
    shade = tree.nodes.new('ShaderNodeVertexColor')
    shade.layer_name = '湿线'
    shade.location = (-518, 196)
    tree.links.new(shade.outputs[0], shader.inputs['Base Color'])
    haze(surf, 'oasis', 112., .61, ridges=True)
    land = surface(g, '月湾 · 沙水交界', x, y, h, surf)
    ground = np.ones((*x.shape, 4), dtype='f')
    dry = smooth((bank+.15)/3.06)
    tone = (.954+.014*np.cos(.381*x-.539*y+.971*np.sin(.198*y))+
            .013*np.sin(.264*x+.344*y+2.9*np.cos(.37*x))+.038*np.cos(.063*x+.023*y))
    # The garden soil spreads into the sand as an irregular band on the inner bank.
    island = smooth((y-ordinate(x,True)+1.)/2.)*smooth((97.-np.abs(x))/18.)
    texture = .392*np.sin(.454*x+.815*np.sin(.7*y))+.217*np.cos(.754*y+.29*x)
    texture += .176*np.cos(1.143*x+1.152*y)+.175*np.sin(1.772*x-.97*y)
    growth = smooth((bank+.86+texture*1.63)/3.)*smooth((31.-y+texture*9.)/17.)*island
    path = np.maximum(smooth((4.27-np.abs(x-4.69))/2.3),smooth((2.939-np.abs(x+14.11))/2.66))
    growth *= 1.-path*smooth((-y-14.)/4.)
    coverage = growth*(.831+.154*texture)
    tone += .048*texture+.038*np.sin(.174*x+.245*y)
    for channel, (wet, sand, moss) in enumerate(zip(
            (.226,.103,.041), (.627,.269,.084), (.163,.159,.031))):
        base = (wet+(sand-wet)*dry)*tone
        ground[:, :, channel] = base*(1.-coverage)+moss*coverage
    land.data.color_attributes.new(name='湿线', type='FLOAT_COLOR', domain='POINT').data.foreach_set(
        'color', ground.ravel())
    ranges(g, 'oasis', offset=128., scale=2.26)


def jade():
    m = stage.paint('泉 · 石绿与天光', (.016, .216, .173), .132, .008)
    tree = m.node_tree
    shader = tree.nodes['Principled BSDF']
    shader.inputs['IOR'].default_value = 1.333
    shader.inputs['Specular IOR Level'].default_value = .51
    shade = tree.nodes.new('ShaderNodeVertexColor')
    shade.layer_name = '浅滩'
    shade.location = (-514, 412)
    tree.links.new(shade.outputs[0], shader.inputs['Base Color'])
    tree.links.new(shade.outputs[0], shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = .106
    p = tree.nodes.new('ShaderNodeNewGeometry')
    p.location = (-1498, 27)
    scale = tree.nodes.new('ShaderNodeVectorMath')
    scale.operation = 'MULTIPLY'
    scale.location = (-1281, 26)
    tree.links.new(p.outputs['Position'], scale.inputs[0])
    scale.inputs[1].default_value = (1.629, 2.782, .73)
    shift = tree.nodes.new('ShaderNodeVectorMath')
    shift.operation = 'ADD'
    shift.location = (-1060, 26)
    tree.links.new(scale.outputs[0], shift.inputs[0])
    for f in (1, 74, 135, 216):
        t = (f-1)/24
        shift.inputs[1].default_value = (-1.551*t+.236*sin(t*1.8), -.355*t, 0.)
        shift.inputs[1].keyframe_insert('default_value', frame=f)
    ripples = tree.nodes.new('ShaderNodeTexNoise')
    ripples.location = (-810, 24)
    ripples.inputs['Scale'].default_value = 1.8
    ripples.inputs['Detail'].default_value = 1.751
    tree.links.new(shift.outputs[0], ripples.inputs[0])
    bump = tree.nodes.new('ShaderNodeBump')
    bump.location = (-540, 20)
    bump.inputs['Distance'].default_value = .013
    bump.inputs['Strength'].default_value = .623
    tree.links.new(ripples.outputs[0], bump.inputs['Height'])
    tree.links.new(bump.outputs[0], shader.inputs['Normal'])
    m.cycles.emission_sampling = 'NONE'
    return m


def water(g, preview):
    # Restrict the mesh to a band around the spring. Density grows towards midstream.
    x, t = np.meshgrid(np.linspace(-93.56, 93.56, 358 if preview else 894),
                       np.linspace(0., 1., 83 if preview else 225))
    y = ordinate(x, False, -4.84)*(1.-t)+ordinate(x, True, 4.84)*t
    d = -shore(x, y)
    calm = surface(g, '月湾 · 四重行波', x, y, np.zeros_like(x), jade())
    wet = smooth((d+.343)/9.43)
    colour = np.ones((*x.shape, 4), dtype='f')
    patches = .927+.048*np.sin(.611*x+.463*y)+.134*np.sin(.074*x-.119*y)
    for channel, (shallow, deep) in enumerate(zip((.172, .319, .183), (.011, .112, .103))):
        colour[:, :, channel] = (shallow+(deep-shallow)*wet)*patches
    calm.data.color_attributes.new(name='浅滩', type='FLOAT_COLOR', domain='POINT').data.foreach_set(
        'color', colour.ravel())
    # Bake two spatial quadratures per wave, as in scenes/jiangnan/stream.py.
    calm.shape_key_add(name='泉眼 · 静水位', from_mix=False)
    xyz = np.stack((x, y, np.zeros_like(x)), axis=-1).astype('f')
    fade = smooth((d+.2)/2.53)
    for index, (length, degrees, height_m, phase) in enumerate(WAVES):
        k, direction = 2*pi/length, degrees*pi/180
        u = x+.882*np.sin(.269*y+phase+.178*x)+.479*np.sin(.437*y+.21*x)
        v = y+.795*np.cos(.324*x+phase-.126*y)+.611*np.sin(.476*x-.24*y)
        angle = k*(u*cos(direction)+v*sin(direction))+phase
        omega = sqrt(9.81*k)
        for name, field, dt in (('正弦', np.sin(angle), 0.), ('余弦', np.cos(angle), pi/2)):
            key = calm.shape_key_add(name=f'{index+1} · {length} m · {name}', from_mix=False)
            key.slider_min = -1.
            xyz[:, :, 2] = field*height_m*fade
            key.data.foreach_set('co', xyz.ravel())
            for frame in range(1, 217):
                t = (frame-1)/24
                key.value = cos(omega*t+dt)*(.837-.11*cos(1.38*t+.21*index))
                key.keyframe_insert('value', frame=frame)
    calm['wavelength_m'] = [w[0] for w in WAVES]
    calm['calm_z_m'] = 0.
    return calm


def set_up(scene, preview):
    g = group('月牙 · 沙泉')
    basin(g, preview)
    water(g, preview)
    from .pavilion import build
    build(preview)
    from .plants import grow
    grow()
    from scenes.snow.meshkit import V
    lit = group('沙岸 · 反照')
    bounce = stage.sun(lit, (12., -41., 17.), 1.073, 23.9, (1., .621, .321))
    bounce.name = '黄土 · 漫反照'
    key = scene.objects['晨曦']
    key.location = V((-.789, .471, .393))*131.
    stage.aim(key, (0.,0.,0.))
    key.data.color = (1., .529, .224)
    key.data.energy = 10.29
    key.data.angle = .035

    def pose(t):
        ease = t*t*(3.-2.*t)
        u = .16*t+.84*ease
        # Ease the last lateral drift so the pan does not reverse before the cut.
        s = max(0., (t-.87)/.13)
        drift = 7.82*sin(pi*t)-2.21*s*s*(1.-s)
        eye = (9.4+25.2*u+drift, -172.4+93.*u, 118.-109.54*u)
        target = (-1.2-1.42*u, -27.+13.11*u, 3.6+3.34*u)
        return eye, target, 0.
    return pose, 31.2
