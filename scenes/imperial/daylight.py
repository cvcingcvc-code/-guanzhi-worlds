"""Diffuse winter light and first material swatches. No image textures."""
from meshkit import *

colors=dict(ground=(.52,.59,.65),water=(.104,.16,.17),arch=(.09,.055,.045),
            powder=(.883,.923,.973),snow=(.785,.838,.914),court=(.714,.765,.849),
            road=(.178,.185,.212),stone=(.515,.525,.531),ashlar=(.267,.256,.237),
            red=(.291,.028,.021),wood=(.251,.029,.018),green=(.021,.111,.102),
            teal=(.018,.077,.093),bronze=(.066,.061,.047),door=(.135,.019,.011),
            tile=(.33,.124,.012),soffit=(.063,.036,.023),gold=(.514,.241,.049))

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
    def op(name,x,y,*values):
        node=add('Math',x,y)
        node.operation=name
        for socket,v in zip(node.inputs,values):
            if isinstance(v,(int,float)):
                socket.default_value=v
            else:
                link(v,socket)
        return node.outputs[0]
    if k=='powder':
        # Expose glaze on steep and wind-facing surfaces with a broken contour.
        dot=add('VectorMath',-1090,-185)
        dot.operation='DOT_PRODUCT'
        dot.inputs[1].default_value=(.029,-.018,1)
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
        noise.inputs['Scale'].default_value=.221
        noise.inputs['Roughness'].default_value=.605
        coord=add('TexCoord',-2100,-350)
        split=add('SeparateXYZ',-1900,-350)
        link(coord.outputs['UV'],split.inputs[0])
        phase=op('MULTIPLY',-1690,-415,split.outputs['X'],TAU/.312)
        wave=op('COSINE',-1520,-411,phase)
        rib=op('MULTIPLY_ADD',-1340,-410,wave,.5,.5)
        crest=op('POWER',-1166,-410,rib,2.6)
        # Snow recedes around the crowns and in a wind-scoured strip near the eave.
        inner=op('MULTIPLY',-1668,-656,split.outputs['Y'],.71)
        edge=op('SUBTRACT',-1477,-665,.411,inner)
        wind=op('MAXIMUM',-1256,-647,edge,0)
        scoured=op('MULTIPLY_ADD',-891,-545,crest,.088,wind)
        mask=op('SUBTRACT',-309,-392,t.outputs[0],scoured)
        link(mask,ramp.inputs[0])
        stops[0].position=.508
        stops[0].color=(0,0,0,1)
        stops[1].position=.625
        stops[1].color=(1,1,1,1)
        glaze=add('MixRGB',-672,-716)
        link(crest,glaze.inputs[0])
        glaze.inputs[1].default_value=(.218,.074,.006,1)
        glaze.inputs[2].default_value=(.63,.302,.036,1)
        cover=add('MixRGB',-79,-445)
        link(ramp.outputs[0],cover.inputs[0])
        link(glaze.outputs[0],cover.inputs[1])
        cover.inputs[2].default_value=(*rgb,1)
        link(cover.outputs[0],bs.inputs['Base Color'])
        shield=op('MULTIPLY_ADD',-644,-898,ramp.outputs[0],-.807,1)
        bump=add('Bump',-324,-919)
        bump.inputs['Strength'].default_value=.635
        bump.inputs['Distance'].default_value=.078
        link(op('MULTIPLY',-493,-881,crest,shield),bump.inputs['Height'])
        link(bump.outputs['Normal'],bs.inputs['Normal'])
        link(op('MULTIPLY_ADD',-473,-1090,ramp.outputs[0],.48,.318),bs.inputs['Roughness'])
        bs.location=(245,-100)
        tree.nodes.get('Material Output').location=(604,-100)
        return
    else:
        link(noise.outputs[0],ramp.inputs[0])
        factor={'road':.48,'ashlar':.78,'court':.875,'red':.742,'snow':.883}[k]
        stops[0].position=.268
        stops[0].color=(*(v*factor for v in rgb),1)
        stops[1].position=.727
        stops[1].color=(*(v*(2-factor) for v in rgb),1)
    link(ramp.outputs[0],bs.inputs['Base Color'])
    if k=='road':
        brick=add('TexBrick',-774,-290)
        link(geo.outputs['Position'],brick.inputs['Vector'])
        brick.inputs['Scale'].default_value=1
        brick.inputs['Brick Width'].default_value=1.926
        brick.inputs['Row Height'].default_value=1.118
        brick.inputs['Mortar Size'].default_value=.016
        brick.inputs['Mortar Smooth'].default_value=.56
        brick.inputs['Color1'].default_value=(.119,.136,.149,1)
        brick.inputs['Color2'].default_value=(.257,.271,.286,1)
        brick.inputs['Mortar'].default_value=(.535,.57,.61,1)
        frost=add('MixRGB',-108,102)
        link(ramp.outputs[0],frost.inputs[0])
        link(brick.outputs[0],frost.inputs[1])
        frost.inputs[2].default_value=(.586,.625,.69,1)
        link(frost.outputs[0],bs.inputs['Base Color'])
    b=add('Bump',-272,-138)
    b.inputs['Strength'].default_value=.23
    b.inputs['Distance'].default_value=.062 if k!='court' else .144
    link(noise.outputs[0],b.inputs['Height'])
    link(b.outputs['Normal'],bs.inputs['Normal'])

def depth(sc,eye):
    mist=sc.world.mist_settings
    mist.start,mist.depth={'A':(407,413),'B':(186,287),'C':(62,362),'B2':(204,289)}[eye]
    mist.falloff='QUADRATIC'

def daylight(sc):
    for k in colors:
        surface(bpy.data.materials[k],k)
    sc.camera=bpy.data.objects['A']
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
