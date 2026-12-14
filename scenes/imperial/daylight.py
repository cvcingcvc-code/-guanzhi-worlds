"""Diffuse winter light and first material swatches. No image textures."""
from meshkit import *

colors=dict(ground=(.52,.59,.65),water=(.104,.16,.17),arch=(.09,.055,.045),
            powder=(.883,.923,.973),snow=(.785,.838,.914),court=(.714,.765,.849),
            road=(.178,.185,.212),stone=(.515,.525,.531),ashlar=(.267,.256,.237),
            red=(.397,.034,.022),wood=(.251,.029,.018),green=(.021,.111,.102),
            teal=(.018,.077,.093),bronze=(.066,.061,.047),door=(.135,.019,.011),
            tile=(.507,.21,.021),soffit=(.063,.036,.023),gold=(.651,.337,.066))

def surface(mat,k):
    rgb=colors[k]
    tree=mat.node_tree
    bs=tree.nodes.get('Principled BSDF')
    mat.diffuse_color=(*rgb,1)
    bs.inputs['Base Color'].default_value=mat.diffuse_color
    bs.inputs['Roughness'].default_value=.42 if k in ('tile','gold','bronze','water') else .79
    if k in ('gold','bronze'):
        bs.inputs['Metallic'].default_value=.64
    if k not in ('court','red','powder','road','snow','ashlar'):
        return
    def add(kind,x,y=0):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    link=tree.links.new
    geo=add('NewGeometry',-1350)
    noise=add('TexNoise',-1080,220)
    noise.inputs['Scale'].default_value=.345 if k!='ashlar' else .85
    noise.inputs['Detail'].default_value=5.3
    noise.inputs['Roughness'].default_value=.678
    link(geo.outputs['Position'],noise.inputs['Vector'])
    ramp=add('ValToRGB',-365,272)
    stops=ramp.color_ramp.elements
    if k=='powder':
        # Expose glaze on steep and wind-facing surfaces with a broken contour.
        dot=add('VectorMath',-1090,-185)
        dot.operation='DOT_PRODUCT'
        dot.inputs[1].default_value=(.091,-.03,1)
        link(geo.outputs['Normal'],dot.inputs[0])
        scale=add('Math',-853,-162)
        scale.operation='MULTIPLY'
        scale.inputs[1].default_value=1.47
        link(dot.outputs['Value'],scale.inputs[0])
        n=add('Math',-661,112)
        n.operation='ADD'
        link(scale.outputs[0],n.inputs[0])
        link(noise.outputs[0],n.inputs[1])
        # Remap 1.65..1.9 into a colour ramp interval for tuneable snow.
        t=add('Math',-521,-63)
        t.operation='SUBTRACT'
        t.inputs[1].default_value=1.0
        link(n.outputs[0],t.inputs[0])
        link(t.outputs[0],ramp.inputs[0])
        stops[0].position=.681
        stops[0].color=(.474,.205,.025,1)
        stops[1].position=.768
        stops[1].color=(*rgb,1)
    else:
        link(noise.outputs[0],ramp.inputs[0])
        factor={'road':.48,'ashlar':.78,'court':.875,'red':.742,'snow':.883}[k]
        stops[0].position=.268
        stops[0].color=(*(v*factor for v in rgb),1)
        stops[1].position=.727
        stops[1].color=(*(v*(2-factor) for v in rgb),1)
    link(ramp.outputs[0],bs.inputs['Base Color'])
    b=add('Bump',-272,-138)
    b.inputs['Strength'].default_value=.23
    b.inputs['Distance'].default_value=.062 if k!='court' else .144
    link(noise.outputs[0],b.inputs['Height'])
    link(b.outputs['Normal'],bs.inputs['Normal'])

def depth(sc,eye):
    mist=sc.world.mist_settings
    mist.start,mist.depth={'A':(347,404),'B':(143,285),'C':(62,362),'B2':(172,285)}[eye]
    mist.falloff='QUADRATIC'

def daylight(sc):
    for k in colors:
        surface(bpy.data.materials[k],k)
    sc.render.filepath='//A-day.png'
    bg=sc.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.762,.867,1,1)
    bg.inputs[1].default_value=.957
    key=bpy.data.objects['Winter key']
    key.data.energy=1.84
    key.data.angle=.32
    key.data.color=(1,.937,.835)
    key.location=(-72,-28,57)
    aim(key,(0,0,0))
    sc.view_settings.exposure=.41
    sc.view_layers[0].use_pass_mist=True
    sc.use_nodes=True
    tree=sc.node_tree
    tree.nodes.clear()
    src=tree.nodes.new('CompositorNodeRLayers')
    src.location=(-530,50)
    mix=tree.nodes.new('CompositorNodeMixRGB')
    mix.location=(-190,30)
    mix.inputs[2].default_value=(.96,1.061,1.213,1)
    end=tree.nodes.new('CompositorNodeComposite')
    end.location=(90,0)
    tree.links.new(src.outputs['Mist'],mix.inputs[0])
    tree.links.new(src.outputs['Image'],mix.inputs[1])
    tree.links.new(mix.outputs[0],end.inputs[0])
    depth(sc,'A')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.clip_end=2700
                view.shading.color_type='MATERIAL'
                view.overlay.show_overlays=False
                view.region_3d.view_perspective='CAMERA'
