"""Hand-directed dune crests, multiscale relief and the fading track."""
from math import sin, cos, sqrt, pi
import bpy
import numpy as np

from scenes.snow.meshkit import group, attach
from scenes.dunhuang import stage
from .atmosphere import haze, smooth


def surface(g, name, x, y, z, mat):
    """Array-built quad patches. Row direction is +Y, columns follow +X."""
    xyz = np.ascontiguousarray(np.stack((x, y, z), axis=-1), dtype='f')
    h, w = z.shape
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(h*w)
    mesh.vertices.foreach_set('co', xyz.ravel())
    ids = np.arange(h*w, dtype='i').reshape(h, w)[:-1, :-1].reshape(-1, 1)
    loops = ids + np.array((0, 1, w+1, w), dtype='i')
    size = len(ids)
    mesh.loops.add(size*4)
    mesh.loops.foreach_set('vertex_index', loops.ravel())
    mesh.polygons.add(size)
    mesh.polygons.foreach_set('loop_start', 4*np.arange(size, dtype='i'))
    mesh.polygons.foreach_set('use_smooth', np.ones(size, dtype=bool))
    mesh.materials.append(mat)
    mesh.update(calc_edges=True)
    return attach(name, mesh, g)


def sand(shot):
    """Erosion, oxide and the fine wind ripples share one absolute scale."""
    base = (.583, .322, .134) if shot != 'night' else (.378, .324, .255)
    mat = stage.paint('石英砂 · 滑移与涟痕', base, .88)
    tree = mat.node_tree
    link = tree.links.new
    shader = tree.nodes['Principled BSDF']
    shader.location = (-230, 52)
    shader.inputs['Specular IOR Level'].default_value = .25

    def node(kind, x, y):
        item = tree.nodes.new('ShaderNode'+kind)
        item.location = (x, y)
        return item

    pos = node('NewGeometry', -1570, 290).outputs['Position']
    strata = node('TexNoise', -1305, 260)
    strata.inputs['Scale'].default_value = .493
    strata.inputs['Detail'].default_value = 5.5
    strata.inputs['Roughness'].default_value = .61
    link(pos, strata.inputs[0])
    tone = node('MixRGB', -1040, 315)
    link(strata.outputs[0], tone.inputs[0])
    tone.inputs[1].default_value = (*[v*c for v, c in zip(base, (.72, .58, .42))], 1)
    tone.inputs[2].default_value = (*[v*c for v, c in zip(base, (1.26, 1.34, 1.55))], 1)
    fine = node('TexNoise', -1306, 608)
    fine.inputs['Scale'].default_value = 84.
    fine.inputs['Detail'].default_value = 2.
    link(pos, fine.inputs[0])
    flecks = node('MixRGB', -779, 528)
    flecks.blend_type = 'OVERLAY'
    flecks.inputs[0].default_value = .568
    link(tone.outputs[0], flecks.inputs[1])
    link(fine.outputs[0], flecks.inputs[2])
    link(flecks.outputs[0], shader.inputs['Base Color'])

    grain = node('TexNoise', -1328, -526)
    grain.inputs['Scale'].default_value = 155.
    grain.inputs['Detail'].default_value = 1.5
    link(pos, grain.inputs[0])
    ripple = node('TexWave', -1315, -111)
    ripple.wave_type, ripple.bands_direction = 'BANDS', 'X'
    ripple.inputs['Scale'].default_value = 5.6
    ripple.inputs['Distortion'].default_value = 11.
    ripple.inputs['Detail Scale'].default_value = .36
    ripple.inputs['Detail Roughness'].default_value = .45
    ripple.inputs['Detail'].default_value = 2.5
    link(pos, ripple.inputs[0])
    grained = node('MixRGB', -1046, -209)
    grained.inputs[0].default_value = .245
    link(ripple.outputs[0], grained.inputs[1])
    link(grain.outputs[0], grained.inputs[2])
    bump = node('Bump', -612, -194)
    bump.inputs['Distance'].default_value = .0021
    link(grained.outputs[0], bump.inputs['Height'])
    length = node('CameraData', -1056, -499)
    fade = node('MapRange', -849, -414)
    link(length.outputs['View Distance'], fade.inputs[0])
    fade.inputs['From Min'].default_value = 2.
    fade.inputs['From Max'].default_value = 30.
    fade.inputs['To Min'].default_value = .69
    fade.inputs['To Max'].default_value = .03
    link(fade.outputs[0], bump.inputs['Strength'])
    link(bump.outputs['Normal'], shader.inputs['Normal'])
    return haze(mat, shot, 22., .51)


def border(x):
    return 21.5 + .265*x + 1.01*np.sin(.193*x + .31)


def crest(x):
    return 3.4 + .069*x + .426*np.sin(.162*x - .32)


def fore(x, y):
    ridge = -2.14 + 1.58*np.sin((y+8)*.25) + .111*(y+10)
    dx = x - ridge
    h = 1.036 + .044*(y+8) + .334*np.cos((y+7)*.337)
    return h - .304*np.sqrt(dx*dx+.008) - .111*dx - .013*np.maximum(y+5, 0)**2


def _union(a, b, width):
    d = np.maximum(width-np.abs(a-b), 0.)
    return np.maximum(a, b)+.25*d*d/width


def crossings(x, y):
    dy = y - border(x)
    main = crest(x) - .367*np.sqrt(dy*dy+.494) - .116*dy
    bank = y + 4.135 + .321*x + 3.*np.sin(x*.162)
    left = .79-.14*x-.254*np.sqrt(bank*bank+.06)-.069*bank
    side = x-6.66+.373*y + 2.31*np.cos(y*.31)
    right = .64 + .128*y - .321*np.sqrt(side*side+.04) - .087*side
    flank = y - 6.38 + .561*x + 1.62*np.sin(.37*x)
    spur = .916 - .073*x + .487*np.sin(.37*x-.73) - .322*np.sqrt(flank*flank+.065) - .144*flank
    floor = _union(fore(x, y), left, 2.8)
    floor = _union(floor, spur, 1.12)
    floor = _union(floor, right, 2.2)
    # Diminish the wing where the convoy crosses the main ridge.
    floor -= .065*np.maximum(y-8., 0.)**2
    return _union(floor, main, 2.35)


def near(x, y):
    return (crossings(x, y)+.015*np.cos(1.49*x-.802*y+1.43*np.sin(.53*y)) +
            .007*np.sin(3.38*x+.48*y+.97*np.sin(.59*y)))


def walking_line(x):
    return border(x)-.384


def tracks(x, y, old=False):
    """Toe separation, compressed pad and raised windward lip, in metres."""
    z = np.zeros_like(x)
    for j in range(27):
        cy = -10.12+j*.624
        cx = -2.4+.38*np.sin(.394*(cy+9))+.196*(cy+10) + (-1)**j*.137
        a = -.27-.276*cos(.4*(cy+8))+.09*(-1)**j
        m = (abs(x-cx)<.35) & (abs(y-cy)<.35)
        u = ((x[m]-cx)*cos(a)+(y[m]-cy)*sin(a))/.121
        v = ((y[m]-cy)*cos(a)-(x[m]-cx)*sin(a))/.151
        r = np.sqrt(u*u+v*v)
        pad = smooth((1.04-r)*3.5)
        toes = np.exp(-((np.abs(u)-.411)/.305)**2-((v-.637)/.346)**2)
        lip = np.exp(-((r-1.116)/.215)**2)*(.8-.24*u)
        if old:
            # Weathered impressions retain a double toe and a wider heel.
            heel = smooth((.971-np.sqrt((u/.956)**2+(v+.056)**2)) * 1.73)
            cleft = np.exp(-(u/.117)**2-((v-.68)/.365)**2)
            z[m] += .0064*lip-.021*heel-.010*toes+.008*cleft
        else:
            z[m] += .0125*lip-.036*pad-.013*toes
    return z


def desert(g, shot, preview):
    fx = 166 if preview else 356
    fy = 380 if preview else 787
    x, y = np.meshgrid(
        np.r_[-91, -68, -56, -46, -37, -31, -26, np.linspace(-24., -4.1, 85, endpoint=False),
              np.linspace(-4.1, 2., fx, endpoint=False), np.linspace(2., 24., 138), 32, 45, 65, 92],
        np.r_[np.linspace(-13.5, 6.5, fy, endpoint=False), np.linspace(6.5, 16., 87, endpoint=False),
              np.linspace(16., 27., 181), 29., 32., 36., 39., 44., 50.])
    relief = (.0065*np.sin(27*x-1.563*y+1.806*np.sin(.81*y+2.58*x)+np.sin(2.83*y-1.17*x))+
              .0022*np.cos(55.3*x+.572*y-4.958*np.sin(.47*y+1.38*x)))
    sweep = 43.6*x + 3.91*np.sin(1.73*y+1.21*x) - 1.475*np.cos(3.15*y-.96*x)
    relief = .39*relief+.00457*np.sin(sweep)+.00102*np.sin(2.*sweep+.52)
    z = near(x, y)+relief*smooth((7.-y)/7.)*smooth((4.5-abs(x+.995))/2.1)
    impressions = tracks(x, y, old=shot=="night")
    ob = surface(g, '沙岗 · 近脊和商路', x, y, z+impressions, sand(shot))
    if shot == 'night':
        ob.shape_key_add(name='前尘', from_mix=False)
        release = smooth((x+2.89)/3.28)
        # The upper marks are the last to fade. Two keys form a travelling front.
        for n, weight in enumerate((1.-release, release)):
            key = ob.shape_key_add(name='风化 · '+str(n+1), from_mix=False)
            flat = np.stack((x, y, z+impressions*(1.-weight)), axis=-1).astype('f')
            key.data.foreach_set('co', flat.ravel())
            for value, f in [(0., 9+n*31), (1., 82+n*41)]:
                key.value = value
                key.keyframe_insert('value', frame=f)
    return ob


def ranges(g, shot, offset=0., scale=1.):
    """Folded dunes and a more broken volcanic silhouette beyond the valley."""
    colour = (.681, .301, .111) if shot != 'night' else (.18, .209, .253)
    mat = haze(stage.paint('沙脊 · 余照', colour, .89), shot, 15., .86, True)
    crag = haze(stage.paint('远岫 · 紫砾', (.158, .084, .082), .94), shot, 22., .64, True)
    bx, by = np.meshgrid(np.linspace(-310., 310., 105), np.linspace(33., 510., 44))
    surface(g, '谷底 · 接远山', bx*scale, by*scale+offset, np.full_like(bx, -5.1)*scale, mat)
    for j, (lead, peak) in enumerate([(42., 3.7), (66., 5.8), (86., 6.0), (121., 10.4),
                                      (156., 13.9), (205., 18.6), (255., 23.25)]):
        u, v = np.meshgrid(np.linspace(-1., 1., 672), np.linspace(-1., 1., 38))
        x = u*lead
        front = lead*(1.+.217*v+.114*np.sin(u*6.6+j*2.29)+.072*np.sin(u*14.14+j*1.891))
        h = peak*(.82+.322*np.sin(u*11.+j*1.689)+.172*np.cos(18*u+j*3.852))
        if j < 4:
            z = h-.217*lead*(.372*np.sqrt(v*v+.00034)+.112*v)
        else:
            jagged = (.083*np.sin(u*47+.528*v+j)+.038*np.sin(u*103.-v*2.31)+
                      .021*np.sin(u*272.+v*1.6)+.012*np.sin(u*552.+v*7.9))
            z = h+peak*(jagged-.826*v*v)-.082*lead*np.abs(v) + .028*peak*np.sin(68.*v + np.sin(35.*u)*7.)
        surface(g, '远丘 · %02d'%(j+1), x*scale, front*scale+offset, z*scale, mat if j<4 else crag)


def set_up(scene, shot, preview):
    g = group('西行 · 风积地形')
    desert(g, shot, preview)
    ranges(g, shot)
    from .wind import dust
    dust(shot)
    if shot == "dunes":
        from .caravan import convoy
        convoy(shot)

    def pose(t):
        p = t*t*(3.-2.*t)
        if shot == 'dunes':
            eye = (-3.51+1.99*t, -12.31+2.46*t, 1.412+3.185*p)
            target = (2.17-7.4*t, 20.85, 1.680+2.488*p)
        else:
            reveal = float(smooth((t-.241)/.714))
            eye = (-2.73+.728*t, -11.34+1.763*t, 2.461-.278*p+.21*reveal)
            target = (6.93-8.31*reveal, 20.85, -8.42+13.848*reveal)
        return eye, target, 0.

    return pose, 40. if shot == 'dunes' else 35.
