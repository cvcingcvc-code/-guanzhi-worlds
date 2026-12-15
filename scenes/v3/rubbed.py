"""Second look at lacquer and brushed door rails, at arm's length."""
from meshkit import bpy

def lacquer():
    m=bpy.data.materials['朱髹']
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    geo=next(n for n in nodes if n.type=='NEW_GEOMETRY')
    pigment=bs.inputs['Base Color'].links[0].from_socket
    previous=bs.inputs['Normal'].links[0].from_socket
    def add(kind,x,y):
        n=nodes.new('ShaderNode'+kind)
        n.location=x,y
        return n
    def field(scale,x,y,co):
        n=add('TexNoise',x,y)
        n.inputs['Scale'].default_value=scale
        n.inputs['Detail'].default_value=5
        n.inputs['Roughness'].default_value=.608
        n.inputs['Distortion'].default_value=.263
        link(co,n.inputs['Vector'])
        return n.outputs['Fac']
    stretch=add('VectorMath',-1537,-962)
    stretch.operation='MULTIPLY'
    link(geo.outputs['Position'],stretch.inputs[0])
    stretch.inputs[1].default_value=(1.,1.,.212)
    broad=field(6.879,-1240,-918,stretch.outputs[0])
    grain=field(39.737,-1240,-1364,stretch.outputs[0])
    veins=add('MixRGB',-997,-1009)
    veins.inputs[0].default_value=.182
    link(broad,veins.inputs[1])
    link(grain,veins.inputs[2])
    shade=add('ValToRGB',-736,-1024)
    shade.label='漆面深浅与刷痕'
    stops=shade.color_ramp.elements
    for i,(pos,col) in enumerate([(.246,(.541,.527,.493)),(.73,(1.03,.968,.881)),(.461,(.89,.786,.754))]):
        stop=stops[i] if i<2 else stops.new(pos)
        stop.position=pos
        stop.color=(*col,1)
    link(veins.outputs[0],shade.inputs[0])
    paint=add('MixRGB',-351,-1096)
    paint.blend_type='MULTIPLY'
    paint.inputs[0].default_value=.885
    link(pigment,paint.inputs[1])
    link(shade.outputs[0],paint.inputs[2])
    link(paint.outputs[0],bs.inputs['Base Color'])
    wear=add('MapRange',-241,-1349)
    wear.inputs['From Min'].default_value=.226
    wear.inputs['From Max'].default_value=.802
    wear.inputs['To Min'].default_value=.392
    wear.inputs['To Max'].default_value=.627
    link(veins.outputs[0],wear.inputs[0])
    link(wear.outputs[0],bs.inputs['Roughness'])
    bs.inputs['Coat Weight'].default_value=.116
    bs.inputs['Coat Roughness'].default_value=.371
    bump=add('Bump',372,-1058)
    bump.inputs['Distance'].default_value=.0023
    bump.inputs['Strength'].default_value=.49
    link(previous,bump.inputs['Normal'])
    link(veins.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],bs.inputs['Normal'])
