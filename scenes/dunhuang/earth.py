"""Materials in local metres. No downloaded textures or object dependencies."""
from math import pi
import bpy

from .stage import paint, sky, sun, lamp, V


def linear(hex_code):
    h = hex_code.lstrip('#')
    if len(h) != 6:
        raise ValueError(hex_code)
    def channel(i):
        v = int(h[i:i+2], 16)/255.
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    return tuple(channel(i) for i in (0,2,4))


def tint(rgb, factor):
    return tuple(min(1., v*factor) for v in rgb)


def place(tree, kind, x, y=0, label=''):
    n = tree.nodes.new('ShaderNode'+kind)
    n.location = (x,y)
    n.label = label
    return n


def curve(tree, source, steps, x, y=0, label=''):
    ramp = place(tree,'ValToRGB',x,y,label)
    table = ramp.color_ramp.elements
    for i,(position,colour) in enumerate(steps):
        el = table[i] if i<2 else table.new(position)
        el.position = position
        el.color = (*colour,1.)
    tree.links.new(source, ramp.inputs[0])
    return ramp.outputs[0]


def noise(tree, vec, scale, detail, x, y=0, rough=.54, distortion=.12):
    node = place(tree,'TexNoise',x,y)
    tree.links.new(vec, node.inputs['Vector'])
    for label, value in [('Scale',scale),('Detail',detail),('Roughness',rough),('Distortion',distortion)]:
        node.inputs[label].default_value = value
    return node.outputs[0]


def grains(label, key, kind='mud', *, rough=.74, metal=0., detail=1):
    """Pigment loss follows the grain. Dense pores use a separate octave."""
    rgb = linear(key)
    mat = paint(label, rgb, rough, metal)
    if not detail:
        return mat
    tree = mat.node_tree
    main = tree.nodes.get('Principled BSDF')
    main.location = (270, 120)
    tree.nodes.get('Material Output').location = (610, 120)
    tex = place(tree,'TexCoord',-1280,210)
    # Raw object coordinates retain physical frequencies when a piece moves.
    axis, rate, bump, var = {
        'wood': ((.53, 4.2, 7.8), 2.65, .005, .71),
        'post': ((6.7, 5.7, .53), 2.85, .0047, .63),
        'metal': ((1, 1, 1), 12.8, .00048, .42),
        'tile': ((2.6, .63, 3.), 5., .0025, .37),
        'mud': ((1, 1., 1.4), .98, .006, .36),
        'rock': ((.77, 1., 4.6), .87, .043, .48),
        'silk': ((1, .44, 2), 4.9, .0007, .24),
        'plaster': ((.93, .99, 1.4), 1.54, .0025, .38),
        'ground': ((.27, .46, 1), 1.13, .009, .48),
    }[kind]
    mul = place(tree, 'VectorMath',-1060,210,'米制 · 纹向')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = axis
    tree.links.new(tex.outputs['Object'],mul.inputs[0])
    val = noise(tree,mul.outputs[0], rate, 4.8 if detail>1 else 2.8,-850,210)
    worn = linear('b49167') if kind in ('wood','post') else tint(rgb,1.7)
    if kind=='metal':
        worn = linear('357568')
    steps = [(.24, tint(rgb,1-var)), (.51, rgb), (.68, tint(rgb,1+var)), (.78, worn)]
    if kind in ('wood','post'):
        steps = [(.31,tint(rgb,.35)),(.47,tint(rgb,.82)),(.573,tint(rgb,1.31)),
                 (.63,tint(rgb,.74)),(.653,linear('684a37')),(.72,linear('c59661'))]
    elif kind=='metal':
        steps=[(.32,tint(rgb,.35)),(.466,rgb),(.573,tint(rgb,1.13)),
               (.641,linear('59412b')),(.682,worn)]
    elif kind=='rock':
        steps=[(.30,tint(rgb,.33)),(.471,tint(rgb,.86)),(.572,tint(rgb,1.19)),
               (.619,linear('ad835a')),(.67,linear('dec494'))]
    ramp = curve(tree, val, steps, -516,224, '本色 · 落髹')
    tree.links.new(ramp,main.inputs['Base Color'])
    gloss = place(tree,'MapRange',-453,-13, '磨蚀处散光')
    gloss.inputs['To Min'].default_value = max(.09,rough-.23)
    gloss.inputs['To Max'].default_value = min(1.,rough+.22)
    tree.links.new(val,gloss.inputs[0])
    tree.links.new(gloss.outputs[0],main.inputs['Roughness'])
    if detail>=2:
        fine = noise(tree,tex.outputs['Object'], (41 if kind in ('rock','mud','ground') else 172),
                     2.1,-818,-235,rough=.58,distortion=0)
        comp = place(tree,'MixRGB',-534,-295,'砂砾与底层')
        comp.inputs[0].default_value = .45
        tree.links.new(val,comp.inputs[1])
        tree.links.new(fine,comp.inputs[2])
        n = place(tree, 'Bump', -115, -175)
        n.inputs['Strength'].default_value = .37
        n.inputs['Distance'].default_value = bump
        tree.links.new(comp.outputs[0],n.inputs['Height'])
        tree.links.new(n.outputs[0],main.inputs['Normal'])
    return mat


def palette(detail=1, clay=False):
    stems = {
        'red': ('枣木 · 燕脂','85392b','wood', .65),
        'post': ('檐柱 · 赭朱','924630','post', .58),
        'cinnabar': ('飞头 · 朱砂','b15131','wood', .57),
        'dark': ('旧木 · 深栗','4b221b','wood', .66),
        'door': ('门扇 · 栗壳','743421','post', .55),
        'pine': ('杉木 · 椽','77412a','wood', .69),
        'indigo': ('石青 · 黛','224247','wood', .6),
        'jade': ('青绿 · 灰绿','488577','wood', .64),
        'gold': ('鎏金 · 旧','d39a4f','metal', .38,.67),
        'copper': ('风铎 · 熟铜','a86b43','metal', .41,.74),
        'ceramic': ('灰陶 · 当','82786a','tile', .73),
        'tile': ('筒瓦 · 柴灰','685f56','tile', .67),
        'pan': ('板瓦 · 灰青','4d4f50','tile', .74),
        'ash': ('瓦垄 · 积尘','998977','tile', .78),
        'cream': ('土墙 · 罩面','e2bb83','plaster', .89),
        'plinth': ('砂石 · 台基','b99977','mud', .79),
        'base': ('青灰石 · 柱础','827669','mud', .74),
        'back': ('洞影 · 深褐','392824','mud', .96),
        'bed': ('含砾 · 崖','aa855e','rock', .86),
        'paving': ('尘沙 · 院','c5a172','ground', .89),
        'cloth': ('穗 · 丹黄','d18032','silk', .61),
        'silk': ('行者 · 石青','255258','silk', .72)
    }
    if clay:
        neutral = paint('中灰', (.48,.48,.48))
        return dict.fromkeys(stems,neutral)
    return {key: grains(*spec[:3],rough=spec[3],metal=(spec[4] if len(spec)>4 else 0.),
                        detail=detail) for key,spec in stems.items()}


def studio(sc, g, target=(0.,0.,2.85)):
    world = sky(sc, (.73, .81, 1.), .48)
    nt = world.node_tree
    backdrop = nt.nodes.new('ShaderNodeBackground')
    backdrop.inputs[0].default_value = (*linear('26535a'),1)
    camera = nt.nodes.new('ShaderNodeLightPath')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(camera.outputs['Is Camera Ray'],mix.inputs[0])
    nt.links.new(nt.nodes['Background'].outputs[0],mix.inputs[1])
    nt.links.new(backdrop.outputs[0],mix.inputs[2])
    nt.links.new(mix.outputs[0],nt.nodes['World Output'].inputs[0])
    camera.location=(-415,330)
    backdrop.location=(-422,-216)
    mix.location=(48,83)
    nt.nodes['World Output'].location=(340,83)
    sun(g,(-5,-5,4.3), 3.75, 6., (1.,.785,.56))
    lamp(g,'篷光 · 正面',(4.3,-9.68,8.99), (1.,.82,.67), 925, 8., target)
    lamp(g,'冷边 · 西面',(-4.95,6.23,6.8), (.62,.81,1.), 630, 5., target)
    lamp(g,'地面 · 返光',(-.17,-3.,1.1), (1.,.73,.46), 180, 4.4, (0,0,5))
