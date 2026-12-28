"""Procedural skies and deterministic path-length haze for the desert exteriors."""
from math import sqrt

import bpy
import numpy as np
from scipy.ndimage import map_coordinates

from scenes.dunhuang import stage
from scenes.snow.meshkit import V, group

# RGB radiance in scene-linear space. The painted sky is a direction lookup.
# The sun and the upper-hemisphere fill drive incident light separately.
SKIES = {
    'dunes': {
        'zenith': (.017, .095, .206), 'belt': (.242, .136, .16), 'horizon': (2.4, .356, .065),
        'fill': (.119, .217, .487), 'source': (1., .465, .155), 'energy': 12.4,
        'veil': (1.37, .448, .113), 'mist': .0093, 'az': .189, 'alt': .147, 'radius': .032,
    },
    'oasis': {
        'zenith': (.063, .212, .285), 'belt': (.34, .49, .535), 'horizon': (1.9, .973, .444),
        'fill': (.26, .349, .484), 'source': (1., .674, .38), 'energy': 9.1,
        'veil': (1.2, .75, .405), 'mist': .0036, 'az': -.645, 'alt': .38, 'radius': .017,
    },
    'night': {
        'zenith': (.0034, .018, .052), 'belt': (.024, .117, .171), 'horizon': (.304, .15, .12),
        'fill': (.043, .079, .139), 'source': (.347, .733, 1.), 'energy': 2.65,
        'veil': (.118, .205, .286), 'mist': .006, 'az': .245, 'alt': .176, 'radius': .033,
    },
}


def smooth(x):
    t = np.clip(x, 0., 1.)
    return t*t*(3.-2.*t)


def _sky_field(shot, preview):
    """Paint the dome from directions, not film coordinates; no external texture."""
    p = SKIES[shot]
    night = shot == 'night'
    w = 1152 if preview else 2560
    h = w//2
    rng = np.random.default_rng(407)
    x, z = np.meshgrid((np.arange(w, dtype='f')+.5)/w*1.6-.8,
                       (np.arange(h, dtype='f')+.5)/h*.8-.22)

    def field(a, b, u=x, v=z):
        data = rng.standard_normal((int(.8*b)+8, int(1.6*a)+8), dtype='f')
        return map_coordinates(data, [(v+.22)*b+2, (u+.8)*a+2], order=1, mode='reflect')

    # Three superimposed ranges of frequency, stretched and offset in the wind.
    warp = field(3, 9)*.011 + field(12, 4)*.004 + field(34, 15)*.0013
    y = z + warp + .014*np.sin(12*x+2.3)
    broad = field(2, 32, x, y) + field(11, 72, x, y)*.42 + field(34, 144, x, y)*.27
    whisps = field(85, 318, x, y)*.155 + field(168, 455, x, y)*.068 + field(383, 830, x, y)*.032
    clouds = smooth((broad+whisps-.108)*.59)
    clouds *= smooth((z-.025)/.14)*smooth((.5-z)/.29)

    def gradient(a, b, u):
        return np.asarray(a, dtype='f') + u[..., None]*(np.asarray(b, dtype='f')-np.asarray(a, dtype='f'))

    sky = gradient(p['horizon'], p['belt'], smooth((z-.016)/.156))
    sky = gradient(sky, p['zenith'], smooth((z-.111)/.224))
    dx, dz = x-p['az'], z-p['alt']
    dist = np.sqrt(dx*dx+dz*dz)
    glow = np.exp(-dist*(15. if night else 8.5))
    tint = np.array((.087, .173, .242) if night else (1.93, .54, .117), dtype='f')
    sky += glow[..., None]*tint
    shadow = np.array((.021, .029, .049) if night else (.292, .131, .134), dtype='f')
    lit = np.array((.044, .069, .082) if night else (1.38, .475, .105), dtype='f')
    cloud = shadow + lit*(.72+glow*1.5+whisps)[..., None]
    sky = gradient(sky, cloud, clouds*(.42 if night else .54))
    if night:
        # Lunar limb and marbling from an independent, non-photographic field.
        maria = field(135, 124) + field(420, 379)*.44 + field(800, 777)*.235
        sphere = np.sqrt(np.maximum(0, 1.-(dist/p['radius'])**2))
        disk = np.maximum(.04, (.9 + sphere*.07 + dx/p['radius']*.205 + .114*maria))
        k = smooth((z-.085)/.104)
        scatter = np.exp(-((z-.289+.362*x+.024*warp)**2)/.0083)
        mist = np.maximum(0., .48+field(7, 15)*.19+field(28, 33)*.13+whisps*.44)
        sky += (k*scatter*mist)[..., None]*np.array((.063, .049, .094), dtype='f')
        for _ in range(1250):
            sx, sy = rng.uniform(-.74, .74), rng.uniform(.073, .533)
            if (sx-p['az'])**2+(sy-p['alt'])**2 < .049**2:
                continue
            ix, iy = int((sx+.8)/1.6*w), int((sy+.22)/.8*h)
            span = slice(iy-4, iy+5), slice(ix-4, ix+5)
            radius = rng.uniform(.00018, .00057)
            d = ((x[span]-sx)**2+(z[span]-sy)**2)/radius**2
            star = np.exp(-d)*rng.uniform(.26, 2.33)+.096*np.exp(-.20*d)
            sky[span] += (star*k[span]*(1.-clouds[span]*.66))[..., None]
        # Earthshine is retained on the dark limb of the waxing moon.
        phase = smooth((dx*.848-dz*.365-.492*sphere*p['radius'])*w*.65+.5)
        earth = (.066, .167, .228)
        sunlit = (3.81, 3.54, 2.61)
        source = disk[..., None]*gradient(earth, sunlit, phase)
    else:
        source = np.array((5.9, 4.56, 2.43), dtype='f')
        sky += np.exp(-dist*21)[..., None]*np.array((2.82, 1.179, .334), dtype='f')
    limb = smooth(.5+(p['radius']-dist)*w/1.8)
    sky = gradient(sky, source, limb*(1.-clouds*.32))
    rgba = np.ones((h, w, 4), dtype='f')
    # Use bounded data and gamma encoding to keep the packed image lean.
    scale = 4. if night else 6.
    rgba[:, :, :3] = np.sqrt(np.clip(sky/scale, 0, 1))
    return rgba, scale


def light(scene, shot, preview):
    p = SKIES[shot]
    g = group("风 · 光和机位")
    world = stage.sky(scene, p['fill'])
    world.name = "沙海 · 方向天幕"
    world.cycles.sampling_method = 'NONE'
    tree = world.node_tree
    link = tree.links.new

    def node(kind, x, y):
        item = tree.nodes.new('ShaderNode'+kind)
        item.location = (x, y)
        return item

    bg = tree.nodes['Background']
    bg.location = (1090, 0)
    tree.nodes['World Output'].location = (1330, 0)
    incoming = node('NewGeometry', -1020, 140).outputs['Incoming']
    axis = node('SeparateXYZ', -775, 140)
    link(incoming, axis.inputs[0])
    pair = node('CombineXYZ', -578, 140)
    link(axis.outputs[0], pair.inputs[0])
    link(axis.outputs[2], pair.inputs[1])
    uv = node('VectorMath', -370, 140)
    uv.operation = 'MULTIPLY_ADD'
    link(pair.outputs[0], uv.inputs[0])
    uv.inputs[1].default_value = (-1/1.6, -1/.8, 0)
    uv.inputs[2].default_value = (.5, .22/.8, 0)

    field, scale = _sky_field(shot, preview)
    h, w = field.shape[:2]
    plate = bpy.data.images.new("天幕 · " + shot, width=w, height=h, alpha=False)
    plate.colorspace_settings.name = 'Non-Color'
    plate.pixels.foreach_set(field.ravel())
    plate.update()
    plate.pack()
    tex = node('TexImage', -150, 140)
    tex.image = plate
    tex.extension = 'EXTEND'
    link(uv.outputs[0], tex.inputs[0])
    linear = node('VectorMath', 180, 140)
    linear.operation = 'MULTIPLY'
    link(tex.outputs[0], linear.inputs[0])
    link(tex.outputs[0], linear.inputs[1])
    tint = node('VectorMath', 387, 140)
    tint.operation = 'SCALE'
    link(linear.outputs[0], tint.inputs[0])
    tint.inputs['Scale'].default_value = scale
    rays = node('LightPath', 180, -110)
    direct = node('Math', 475, -190)
    direct.operation = 'MAXIMUM'
    link(rays.outputs['Is Camera Ray'], direct.inputs[0])
    link(rays.outputs['Is Glossy Ray'], direct.inputs[1])
    mix = node('MixRGB', 771, 10)
    link(direct.outputs[0], mix.inputs[0])
    mix.inputs[1].default_value = (*p['fill'], 1.)
    link(tint.outputs[0], mix.inputs[2])
    link(mix.outputs[0], bg.inputs[0])
    x, z = p['az'], p['alt']
    y = sqrt(1.-x*x-z*z)
    beam = stage.sun(g, V((x, y, z))*130, p['energy'], 1.5, p['source'])
    beam.name = '月华' if shot == 'night' else '晨曦'
    if shot == 'night':
        beam.data.angle = .047
        edge = stage.sun(g, (-28., -2., 4.), .295, 7., (.338, .517, 1.))
        edge.name = '月下 · 青光'
    if shot == 'dunes':
        bounce = stage.sun(g, (16., -24., 9.), .49, 18., (1., .664, .425))
        bounce.name = '沙坡反照'
    return g


def haze(mat, shot, cutoff=13., strength=1., ridges=False):
    """Analytic aerial perspective on camera rays. No volume sampling noise."""
    p = SKIES[shot]
    tree = mat.node_tree
    link = tree.links.new
    output = tree.nodes['Material Output']
    old = output.inputs['Surface'].links[0].from_socket
    output.location = (1280, 58)

    def node(kind, x, y):
        item = tree.nodes.new('ShaderNode'+kind)
        item.location = (x, y)
        return item

    path = node('LightPath', 124, -260)

    def math(op, x, a, b):
        key = node('Math', x, -290)
        key.operation = op
        for i, val in enumerate((a, b)):
            if isinstance(val, (int, float)):
                key.inputs[i].default_value = val
            else:
                link(val, key.inputs[i])
        return key.outputs[0]

    dist = math('SUBTRACT', 324, path.outputs['Ray Length'], cutoff)
    optical = math('MULTIPLY', 490, dist, -p['mist']*strength)
    transmission = math('EXPONENT', 678, optical, 0.)
    amount = math('SUBTRACT', 856, 1., transmission)
    amount.node.use_clamp = True
    camera = math('MULTIPLY', 1030, amount, path.outputs['Is Camera Ray'])
    glow = node('Emission', 1065, 274)
    glow.inputs['Color'].default_value = (*p['veil'], 1.)
    if ridges:
        geo = node('NewGeometry', 136, 480)
        sep = node('SeparateXYZ', 345, 471)
        link(geo.outputs['Position'], sep.inputs[0])
        height = node('MapRange', 551, 522)
        height.inputs['From Min'].default_value = 2.8
        height.inputs['From Max'].default_value = 24. if shot=='dunes' else 40.
        link(sep.outputs[2], height.inputs[0])
        colour = node('MixRGB', 811, 476)
        colour.inputs[1].default_value = (*p['veil'], 1.)
        colour.inputs[2].default_value = (.332, .156, .179, 1.) if shot=='dunes' else (.521, .423, .356, 1.)
        if shot == 'night':
            height.inputs['From Max'].default_value = 27.
            colour.inputs[1].default_value = (.154, .228, .294, 1.)
            colour.inputs[2].default_value = (.055, .067, .128, 1.)
        link(height.outputs[0], colour.inputs[0])
        link(colour.outputs[0], glow.inputs[0])
    mix = node('MixShader', 1306, 112)
    output.location = (1540, 96)
    link(camera, mix.inputs[0])
    link(old, mix.inputs[1])
    link(glow.outputs[0], mix.inputs[2])
    link(mix.outputs[0], output.inputs[0])
    mat.cycles.emission_sampling = 'NONE'
    return mat
