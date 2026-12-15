"""Cast broad shadows from a fixed, partially transparent cloud bank onto the snowfield."""
from math import radians, cos, sin
from meshkit import bpy, V, Mesh, group, Z


def cast(sc,w,angle=.378,centre=-24.7,span=88,attenuation=.274):
    # Project a shaft of sunlight to an 18 m reference plane over the palace.
    sun=bpy.data.objects['Winter key'].location.normalized()
    height=286
    loc=sun*((height-18)/sun.z)+Z*18
    g=group('32 · 云隙')
    mat=bpy.data.materials.new('低冬阳 · 层云透度')
    mat.use_nodes=True
    tree=mat.node_tree
    tree.nodes.clear()
    link=tree.links.new
    def node(key,x,y):
        n=tree.nodes.new('ShaderNode'+key)
        n.location=(x,y)
        return n
    def math(op,a,b,x,y):
        n=node('Math',x,y)
        n.operation=op
        for i,v in enumerate([a,b]):
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:link(v,n.inputs[i])
        return n.outputs[0]
    geo=node('NewGeometry',-1577,110)
    ground=node('VectorMath',-1355,115)
    ground.operation='SUBTRACT'
    link(geo.outputs['Position'],ground.inputs[0])
    ground.inputs[1].default_value=loc
    long=node('VectorMath',-1136,127)
    long.operation='DOT_PRODUCT'
    link(ground.outputs[0],long.inputs[0])
    long.inputs[1].default_value=(-sin(angle),cos(angle),0)
    axis=math('SUBTRACT',long.outputs[1],centre,-922,172)
    cloud=node('TexNoise',-1084,-187)
    cloud.inputs['Scale'].default_value=.01023
    cloud.inputs['Detail'].default_value=5
    cloud.inputs['Roughness'].default_value=.659
    cloud.inputs['Distortion'].default_value=.217
    link(ground.outputs[0],cloud.inputs[0])
    displacement=math('MULTIPLY',math('SUBTRACT',cloud.outputs[0],.511,-857,-186),span*1.89,-649,-162)
    width=math('ADD',axis,displacement,-449,51)
    distance=math('ABSOLUTE',width,0,-274,51)
    normal=math('DIVIDE',distance,span*1.458,-68,51)
    gradient=node('ValToRGB',128,107)
    gradient.color_ramp.interpolation='EASE'
    link(normal,gradient.inputs[0])
    dark=attenuation
    for el,pos,warm in zip(gradient.color_ramp.elements,[.148,.889],[1,dark]):
        el.position=pos
        el.color=(warm,warm*1.007,warm*1.063,1.)
    bright=node('BsdfTransparent',453,171)
    link(gradient.outputs[0],bright.inputs[0])
    out=node('OutputMaterial',668,112)
    link(bright.outputs[0],out.inputs['Surface'])
    panel=Mesh()
    panel.v=[tuple(loc+V((x*926,y*926,0))) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    panel.face((0,1,2,3),mat)
    ob=panel.finish('天光 · 云影',g)
    ob.visible_camera=ob.visible_diffuse=ob.visible_transmission=ob.visible_glossy=False
    ob.visible_volume_scatter=False
    ob.display_type='WIRE'
    ob['reference_height_m']=18.
    ob['sun']=list(sun)
    return dict(height=height,angle=angle,center=centre,span=span,edge_transmittance=attenuation)
