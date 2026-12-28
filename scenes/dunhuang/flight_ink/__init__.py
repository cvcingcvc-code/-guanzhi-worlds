"""A reversible mineral wash for the camera-visible clay in the F19 relief."""
from ..flight.form import color

BODY = '飞天 · 彩塑细泥'
ROBE = '飞天 · 平纹绫'
INK = '803d2b'
# Core and falloff are cosines of the angle between the normal and the view.
PROFILES = {
    '脸': dict(material=BODY, meshes=['脸'], start=.085, end=.19, amount=.50, wash=.155),
    '颈': dict(material=BODY, meshes=['颈'], start=.085, end=.19, amount=.25, wash=.102),
    '臂': dict(material=BODY, meshes=['手臂与指 L','手臂与指 R'],
              start=.12, end=.24, amount=.60, wash=.145),
    '衣缘': dict(material=ROBE, meshes=['短袖 L','短袖 R','石绿领'],
               start=.10, end=.21, amount=.45, wash=.125),
}
# This is a small shift on top of the existing warm window light. The colours
# are in linear light, multiplied into the original skin or textile point dye.
WASH = ((.0,(.68,.395,.31)), (.414,(.84,.59,.49)), (.546,(1.0,.957,.879)),
        (.91,(1.058,1.03,1.012)))
KEY = (-.482,-.548,.684)
HALO = .15


def branch(m):
    """Read the saved material's wall/clay switch. Fail on a different tree."""
    output = m.node_tree.nodes.get('Material Output')
    arc = output.inputs['Surface'].links[0].from_node
    cover = arc.inputs[0].links[0].from_node
    clay = arc.inputs[1].links[0].from_node
    wall = arc.inputs[2].links[0].from_node
    camera = cover.inputs[0].links[0].from_socket
    assert arc.type=='MIX_SHADER' and cover.type=='MATH' and cover.operation=='MULTIPLY'
    assert clay.type=='BSDF_PRINCIPLED' and wall.type=='EMISSION'
    assert camera.node.type=='LIGHT_PATH' and camera.name=='Is Camera Ray'
    return clay, camera, cover


def pigment(mat, params):
    nt = mat.node_tree
    connect = nt.links.new
    clay, camera, cover = branch(mat)
    colour = clay.inputs['Base Color']
    old = colour.links[0].from_socket

    def node(kind, label, col, row):
        n = nt.nodes.new('ShaderNode'+kind)
        n.location = (-2825+col*224,-880-row*360)
        n.label = label
        return n

    def assign(socket, source):
        if hasattr(source, 'node'):
            connect(source, socket)
        else:
            socket.default_value = source

    def calc(op, label, col, row, *args):
        n = node('Math', label, col, row)
        n.operation = op
        for i,a in enumerate(args):
            assign(n.inputs[i],a)
        return n.outputs[0]

    def mix(mode, label, col, row, fac, a, b):
        n = node('MixRGB', label, col, row)
        n.blend_type = mode
        for i, v in enumerate((fac,a,b)):
            assign(n.inputs[i],v)
        return n.outputs[0]

    # Secondary rays see the original cloth and clay. The old camera-only
    # emission remains in charge until that part of the relief comes free.
    leave = calc('SUBTRACT','离壁',3,0,1.,cover.outputs[0])
    gate = calc('MULTIPLY','只染近眼',4,0,camera,leave)
    geom = node('NewGeometry','光滑面',0,1)

    def dot(label, other, row):
        n = node('VectorMath',label,1,row)
        n.operation = 'DOT_PRODUCT'
        connect(geom.outputs['Normal'],n.inputs[0])
        assign(n.inputs[1],other)
        return n.outputs['Value']

    view = dot('随视角',geom.outputs['Incoming'],2)
    facing = calc('ABSOLUTE','掠射',2,2,view)

    def falloff(label, stop, row):
        n = node('MapRange', label, 3, row)
        n.interpolation_type = 'SMOOTHSTEP'
        connect(facing,n.inputs[0])
        for j,value in enumerate((params['start'],stop,1.,0.),1):
            n.inputs[j].default_value = value
        return n.outputs['Result']

    inner = falloff('勾勒', params['end'],2)
    outer = falloff('浅晕', params['end']*1.91,3)
    broad = calc('MULTIPLY','晕色',4,3,outer,HALO)
    line = calc('MULTIPLY_ADD','红赭线',5,2,inner,1.-HALO,broad)
    depth = calc('MULTIPLY','落笔轻重',6,2,line,params['amount'])
    alpha = calc('MULTIPLY','随出画渐显',7,2,depth,gate)
    key = dot('微分明暗',KEY,1)
    gain = calc('MULTIPLY_ADD','转入暖色',2,1,key,.5,.5)
    shade = node('ValToRGB','蛤粉与赭',3,1)
    ramp = shade.color_ramp
    ramp.interpolation = 'EASE'
    ramp.elements.remove(ramp.elements[1])
    for i,(position,rgb) in enumerate(WASH):
        stop = ramp.elements.new(position) if i else ramp.elements[0]
        stop.position = position
        stop.color = (*rgb,1.)
    connect(gain,shade.inputs['Fac'])
    tint = calc('MULTIPLY','薄染',5,1,gate,params['wash'])
    under = mix('MULTIPLY','留原绫与胭脂',6,1,tint,old,shade.outputs['Color'])
    ink = mix('MIX','赭线',8,1,alpha,under,(*color(INK),1.))
    connect(ink,colour)
    # Leave both the old base colour socket and the entire wall layer in place.
    assert branch(mat)[2]==cover


def apply(sc):
    changed = {}
    for name, profile in PROFILES.items():
        targets = [sc.objects['持莲 · '+mesh] for mesh in profile['meshes']]
        original = targets[0].data.materials[0]
        assert original.name==profile['material']
        variant = original.copy()
        variant.name = '持莲墨 · '+name
        assert variant.node_tree!=original.node_tree
        pigment(variant,profile)
        for obj in targets:
            assert len(obj.data.materials)==1 and obj.data.users==1
            assert obj.data.materials[0]==original
            obj.data.materials[0] = variant
            changed[obj.name] = [original.name,variant.name]
    return changed
