"""Static portrait. A small heterogeneous scattering field above the actual tea surface."""
from meshkit import Mesh,bpy,group,X,Y,Z,V
from .kettle import TRAY
from .village import Lot


def steam(sc,strength=4.16,drift=False):
    m=bpy.data.materials.new('白气 · 水汽')
    m.use_nodes=True
    t=m.node_tree
    t.nodes.clear()
    def node(kind,x,y):
        n=t.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    def feed(n,k,x):
        if isinstance(x,(float,int,tuple)):n.inputs[k].default_value=x
        else:t.links.new(x,n.inputs[k])
    def math(op,a,b,x,y):
        n=node('Math',x,y)
        n.operation=op
        feed(n,0,a)
        feed(n,1,b)
        return n.outputs[0]
    def vector(op,a,b,x,y):
        n=node('VectorMath',x,y)
        n.operation=op
        feed(n,0,a)
        if b is not None:feed(n,1,b)
        return n.outputs['Value'] if op=='LENGTH' else n.outputs[0]
    def ramp(v,lo,hi,x,y):
        n=node('MapRange',x,y)
        n.interpolation_type='SMOOTHERSTEP'
        n.clamp=True
        for i,value in enumerate([v,lo,hi,1.,0.]):feed(n,i,value)
        return n.outputs[0]
    p=node('TexCoord',-2234,160).outputs['Object']
    comp=node('SeparateXYZ',-2000,-491)
    feed(comp,0,p)
    z=comp.outputs[2]
    field=node('TexNoise',-1722,222)
    feed(field,0,vector('MULTIPLY',p,(.956,1.127,.736),-2007,412))
    for key,val in [('Scale',17.67),('Detail',3.67),('Roughness',.57),('Distortion',1.36)]:feed(field,key,val)
    offset=vector('SUBTRACT',field.outputs[1],(.5,.5,.5),-1405,323)
    offset=vector('MULTIPLY',offset,(.054,.047,.03),-1197,317)
    centre=vector('ADD',p,offset,-899,353)
    sway=node('CombineXYZ',-1326,-434)
    feed(sway,0,math('MULTIPLY',z,-.241 if drift else -.143,-1718,-502))
    feed(sway,1,math('MULTIPLY',math('SINE',math('MULTIPLY',z,51.36 if drift else 42.,-1752,-747),0.,-1538,-726),.0172 if drift else .014,-1313,-731))
    centre=vector('ADD',centre,sway.outputs[0],-711,295)
    axis=vector('MULTIPLY',centre,(1.,1.,0.),-510,231)
    radius=vector('LENGTH',axis,None,-284,314)
    size=math('ADD',math('MULTIPLY',z,.0394 if drift else .054,-902,-224),.0183 if drift else .021,-608,-213)
    body=ramp(radius,.002,size,-77,288)
    lift=ramp(z,.056,.235,-227,-316)
    falloff=math('MULTIPLY',body,lift,178,86)
    density=math('MULTIPLY',falloff,strength,397,29)
    n=node('VolumeScatter',643,55)
    feed(n,'Density',density)
    feed(n,'Color',(.891,.924,1.,1.))
    feed(n,'Anisotropy',.278)
    t.links.new(n.outputs[0],node('OutputMaterial',950,48).inputs['Volume'])
    g=group('49 · 茶烟')
    k=Mesh()
    k.block((0,0,.121),(.184,.166,.242),m)
    ob=k.finish('一盏新茶 · 白气',g,center=False)
    ob.location=Lot(-1,4).point(*(TRAY+V((-.213,-.043,.0377))))
    ob['air_effect']=True
    ob['origin']='tea surface 33.7 mm above cup foot + 4 mm saucer'
    ob.display_type='WIRE'


def separate_mist(sc):
    # An event on a volume path has no valid solid surface for the depth pass.
    # Use the same camera, with *only* this near-field volume excluded from the range measurement.
    layer=sc.view_layers.new('雾距 · 茶烟之后')
    layer.layer_collection.children['49 · 茶烟'].exclude=True
    layer.use_pass_mist=True
    layer.samples=3
    layer.cycles.use_denoising=False
    tree=sc.node_tree
    source=next(n for n in tree.nodes if n.type=='R_LAYERS')
    reference=tree.nodes.new('CompositorNodeRLayers')
    reference.layer=layer.name
    reference.label=layer.name
    reference.location=(-1267,645)
    links=list(source.outputs['Mist'].links)
    if not links:raise ValueError('No foreground distance')
    for link in links:tree.links.new(reference.outputs['Mist'],link.to_socket)


def out_of_focus(sc):
    """Stabilize the opacity of distant openings without filtering the image or the tea."""
    tree=sc.node_tree
    mix=next(n for n in tree.nodes if n.type=='MIX_RGB' and n.location.x==464)
    signal=mix.inputs[0].links[0].from_socket
    blur=tree.nodes.new('CompositorNodeBlur')
    blur.label='焦外 · 空气透视权重'
    blur.location=(268,788)
    blur.filter_type='GAUSS'
    # The still is composed at 1920 pixels. This filter acts on the weight after the nonlinear fog ramp.
    socket=blur.inputs['Size']
    if socket.type=='VECTOR':socket.default_value=(7.,7.)
    else:
        blur.size_x=blur.size_y=7
        socket.default_value=1.
    tree.links.new(signal,blur.inputs[0])
    tree.links.new(blur.outputs[0],mix.inputs[0])
