"""Directional light over the cliff, with high streaks in the sky and a warm distant veil."""
from .stage import sky, sun, lamp
from .earth import linear, place, noise, curve


def arithmetic(tree, op, u, v, x, y, clamp=False):
    node = place(tree, 'Math', x, y)
    node.operation = op
    node.use_clamp = clamp
    for i, arg in enumerate((u,v)):
        if isinstance(arg,(int,float)):
            node.inputs[i].default_value = arg
        else:
            tree.links.new(arg,node.inputs[i])
    return node.outputs[0]


def outdoor(sc, group, *, macro=False):
    world = sky(sc,(.323,.433,.64),1.)
    world.name = '崖上 · 晴岚'
    world.cycles.sampling_method = 'NONE'
    nt = world.node_tree
    link = nt.links.new
    source = place(nt,'NewGeometry',-1440,120)
    incoming = source.outputs['Incoming']
    sep = place(nt,'SeparateXYZ',-1200,180)
    link(incoming,sep.inputs[0])
    z = arithmetic(nt,'MULTIPLY',sep.outputs['Z'],-1.,-950,210)
    colour = curve(nt,z,[(0,(1.71,1.242,.818)),(.231,(.52,.773,.971)),
                         (.489,(.088,.285,.586)),(.773,(.058,.204,.507)),
                         (.99,(.086,.204,.458))],-660,290,'逆光色带')
    v = place(nt,'VectorMath',-1180,-208)
    v.operation = 'MULTIPLY'
    link(incoming,v.inputs[0])
    v.inputs[1].default_value = (1.6,2.7,8.4)
    mass = noise(nt,v.outputs[0],1.47,5.,-902,-148,.56,.43)
    haze = arithmetic(nt,'SUBTRACT',mass,.51,-605,-97)
    cover = arithmetic(nt,'MULTIPLY',haze,3.67,-394,-90,True)
    cloud = place(nt,'MixRGB',-178,197,'向东吹开的云')
    link(cover,cloud.inputs[0])
    link(colour,cloud.inputs[1])
    cloud.inputs[2].default_value = (1.23,1.184,1.047,1.)
    rays = place(nt,'LightPath',-140,-187)
    mix = place(nt,'MixRGB',105,156)
    link(rays.outputs['Is Camera Ray'],mix.inputs[0])
    mix.inputs[1].default_value = (.309,.386,.541,1.)
    link(cloud.outputs[0],mix.inputs[2])
    bg = nt.nodes['Background']
    bg.location = (372,126)
    nt.nodes['World Output'].location=(625,126)
    link(mix.outputs[0],bg.inputs[0])
    key = sun(group,(-6.,-4.77,3.76),5.71,1.21,(1.,.753,.47))
    key.name='东面 · 斜阳'
    if macro:
        lamp(group,'照壁 · 反光',(-13.7,-14.4,3.58),(1.,.697,.442),316,6.,
             (-13.65,-13.16,6.53))
    return world


def dust(mat, near=26., amount=.0035, tone=(.825,.605,.417)):
    """Camera-distance veil only. Shadowing and reflection keep the original BSDF."""
    nt=mat.node_tree
    link=nt.links.new
    output=nt.nodes['Material Output']
    original=output.inputs[0].links[0].from_socket
    eye=place(nt,'CameraData',-161,-527)
    dist=arithmetic(nt,'SUBTRACT',eye.outputs['View Distance'],near,44,-539)
    fac=arithmetic(nt,'MULTIPLY',dist,amount,266,-529,True)
    path=place(nt,'LightPath',291,-794)
    weight=arithmetic(nt,'MULTIPLY',fac,path.outputs['Is Camera Ray'],513,-503)
    emission=place(nt,'Emission',526,-245)
    emission.inputs[0].default_value=(*tone,1.)
    mix=place(nt,'MixShader',775,0,'远处散射')
    link(weight,mix.inputs[0])
    link(original,mix.inputs[1])
    link(emission.outputs[0],mix.inputs[2])
    output.location=(1028,80)
    link(mix.outputs[0],output.inputs[0])
    # The camera-only airlight must not turn every cliff triangle into a mesh light.
    mat.cycles.emission_sampling='NONE'
    return mat
