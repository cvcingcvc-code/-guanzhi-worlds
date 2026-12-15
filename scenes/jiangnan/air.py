"""Sample camera-path air weight separately from the sky coverage on the same Cycles pass."""
import json
from meshkit import bpy


def sample(sc):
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
    for mat in sorted(materials,key=lambda m:m.name):
        g=mat.node_tree
        def node(kind,step):
            n=g.nodes.new('ShaderNode'+kind)
            n.location=(-1950+step*202,-1400)
            return n
        def op(kind,arg,value,i):
            n=node('Math',i)
            n.operation=kind
            for j,v in enumerate([arg,value]):
                if isinstance(v,(float,int)):n.inputs[j].default_value=v
                else:g.links.new(v,n.inputs[j])
            return n.outputs[0]
        length=node('LightPath',0).outputs['Ray Length']
        d=op('MAXIMUM',op('SUBTRACT',length,cfg['cut'],1),0.,2)
        denom=op('ADD',d,sky['roll'],3)
        t=op('DIVIDE',d,denom,4)
        optical=op('MULTIPLY',op('MULTIPLY',d,t,5),-sky['depth'],6)
        amount=op('SUBTRACT',1.,op('EXPONENT',optical,0.,7),8)
        for i,k in enumerate(names):
            out=node('OutputAOV',9)
            out.aov_name=k
            out.location.y-=i*220
            if i:out.inputs['Value'].default_value=1.
            else:g.links.new(amount,out.inputs['Value'])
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
    air=op('ADD',opac,op('MULTIPLY',op('SUBTRACT',1,coverage,-708),.08,-511),-310)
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
