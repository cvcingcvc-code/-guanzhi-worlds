"""Sample camera-path air weight separately from the sky coverage on the same Cycles pass."""
import json
from meshkit import bpy


def emitter(tree):
    # Only the existing emitters should participate in source selection. The blue
    # veil cannot light the river because its mix factor is zero for diffuse paths.
    for node in tree.nodes:
        if node.type=='EMISSION':return True
        if node.type=='GROUP' and node.node_tree and emitter(node.node_tree):return True
        if node.type!='BSDF_PRINCIPLED':continue
        energy=node.inputs['Emission Strength']
        color=node.inputs['Emission Color']
        if (energy.is_linked or energy.default_value>0) and (color.is_linked or max(color.default_value[:3])>0):
            return True
    return False


def sample(sc,premix=False,keep_lights=False):
    cfg=json.loads(sc['settings'])
    sky=cfg['weather']
    if sc.world.mist_settings.depth!=2030 or sky.get('key')!='Brook':
        raise ValueError('Only tested with Brook')
    names=['AirWeight','AirSurface']
    layer=sc.view_layers[0]
    for name in names:
        item=layer.aovs.add()
        item.name=name
        item.type='VALUE'
    layer.update_render_passes()
    materials=set(mat for o in sc.objects if o.type in ('MESH','CURVE','FONT') and not o.hide_render
                  for mat in o.data.materials if mat and mat.use_nodes and not o.get('air_effect'))
    count=0
    # Keep the material output and all its connections untouched. AOVs record camera paths.
    group=bpy.data.node_groups.new('从水面到远山 · 可见距离','ShaderNodeTree')
    group.interface.new_socket(name='雾量',in_out='OUTPUT',socket_type='NodeSocketFloat')
    def node(kind,step,y=0):
        n=group.nodes.new('ShaderNode'+kind)
        n.location=(step*196,y)
        return n
    def op(kind,arg,value,i):
        n=node('Math',i)
        n.operation=kind
        for j,v in enumerate([arg,value]):
            if isinstance(v,(float,int)):n.inputs[j].default_value=v
            else:group.links.new(v,n.inputs[j])
        return n.outputs[0]
    def setting(label,x,y,num):
        n=node('Value',x,y)
        n.label=label
        n.outputs[0].default_value=num
        return n.outputs[0]
    length=node('LightPath',0).outputs['Ray Length']
    d=op('MAXIMUM',op('SUBTRACT',length,setting('近景留白 · 米',0,-672,cfg['cut']),1),0.,2)
    denom=op('ADD',d,setting('过渡 · 米',2,-374,sky['roll']),3)
    denom.node.location.y=-160
    t=op('DIVIDE',d,denom,4)
    optical=op('MULTIPLY',op('MULTIPLY',d,t,5),setting('消光斜率 · 每米',5,-356,-sky['depth']),6)
    amount=op('SUBTRACT',1.,op('EXPONENT',optical,0.,7),8)
    sink=group.nodes.new('NodeGroupOutput')
    sink.location=(9*196,0)
    group.links.new(amount,sink.inputs[0])
    for mat in sorted(materials,key=lambda m:m.name):
        g=mat.node_tree
        def put(kind,x,y):
            n=g.nodes.new('ShaderNode'+kind)
            n.location=(x,y)
            return n
        cell=put('Group',-310,-1510)
        cell.node_tree=group
        cell.width=232
        for i,k in enumerate(names):
            out=put('OutputAOV',15,-1510-i*220)
            out.aov_name=k
            if i:out.inputs['Value'].default_value=1.
            else:g.links.new(cell.outputs[0],out.inputs['Value'])
        if premix:
            # Camera-only colour trial. Keep illumination and reflections on the old shader.
            if keep_lights and not emitter(g):mat.cycles.emission_sampling='NONE'
            sink=next(n for n in g.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output)
            surface=sink.inputs['Surface']
            original=surface.links[0].from_socket
            factor=put('Math',12,-2000)
            factor.operation='MULTIPLY'
            g.links.new(cell.outputs[0],factor.inputs[0])
            g.links.new(put('LightPath',-312,-2000).outputs['Is Camera Ray'],factor.inputs[1])
            glow=put('Emission',288,-2190)
            glow.inputs[0].default_value=(*sky['veil'],1.)
            mix=put('MixShader',560,-1850)
            g.links.new(factor.outputs[0],mix.inputs[0])
            g.links.new(original,mix.inputs[1])
            g.links.new(glow.outputs[0],mix.inputs[2])
            g.links.new(mix.outputs[0],surface)
        count+=1
    tree=sc.node_tree
    layers=next(n for n in tree.nodes if n.type=='R_LAYERS')
    end=next(n for n in tree.nodes if n.type=='COMPOSITE')
    mix=end.inputs[0].links[0].from_node
    if mix.type!='MIX_RGB' or any(abs(a-b)>1e-5 for a,b in zip(mix.inputs[2].default_value,sky['veil'])):
        raise ValueError('Mismatched atmosphere')
    def op(kind,a,b,x):
        n=tree.nodes.new('CompositorNodeMath')
        n.operation=kind
        n.location=(x,-960.)
        for j,v in enumerate((a,b)):
            if isinstance(v,(float,int)):n.inputs[j].default_value=v
            else:tree.links.new(v,n.inputs[j])
        return n.outputs[0]
    opac=layers.outputs[names[0]]
    coverage=layers.outputs[names[1]]
    remaining=op('MULTIPLY',op('SUBTRACT',1,coverage,-708),.08,-511)
    air=remaining if premix else op('ADD',opac,remaining,-310)
    new=tree.nodes.new('CompositorNodeMixRGB')
    new.name='柳梢 · 逐样雾色'
    new.location=(189,-711.)
    tree.links.new(air,new.inputs[0])
    tree.links.new(layers.outputs['Image'],new.inputs[1])
    new.inputs[2].default_value=mix.inputs[2].default_value
    return count,dict(clean=layers.outputs['Image'],old=mix.outputs[0],weighted=new.outputs[0],
                      previous=mix.inputs[0].links[0].from_socket,alpha=air,hit=coverage)


def link(sc):
    count,signals=sample(sc)
    tree=sc.node_tree
    end=next(n for n in tree.nodes if n.type=='COMPOSITE')
    tree.links.new(signals['weighted'],end.inputs[0])
    end.location=(777,-656)
    return dict(method='camera path AOV, sky at 8 percent',materials=count,
                passes=['AirWeight','AirSurface'],curve='1 - exp(-depth * d*d / (d+roll))')
