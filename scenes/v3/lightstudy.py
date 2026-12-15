"""True 3D winter lighting rig. Values and spectra in scene linear units."""
from math import radians, pi, exp, cos, sin
from meshkit import bpy, V, group, attach, aim, Mesh, X, Y, Z, lamp
from mathutils import noise
from palette import finish

# Only one sky and sun rig, so each preset can also be edited in the saved .blend.
def weather(key,sky,el,az,color,power,size,exp,veil,strength,light,paper,gate,high,low):
    return dict(key=key,sky=sky,elevation=el,azimuth=az,direct=color,power=power,
                size=size,EV=exp,veil=veil,depth=strength,lantern=light,windows=paper,gate=gate,
                high=high,horizon=low)

MOODS={w['key']:w for w in (
    weather('Vesper',(.273,.361,.561),13.7,123.48,(1,.724,.511),5.166,3.76,.403,
            (.558,.661,.837),.00396,1.3,.821,.58,(.082,.213,.413),(.967,.876,.733)),
    weather('Frost',(.607,.745,.957),22,146,(1,.868,.714),2.726,11.6,.369,
            (.751,.893,1.082),.00235,.71,.478,.379,(.289,.531,.767),(.965,1.046,1.174)),
    weather('Twilight',(.083,.165,.381),8,-56,(1,.475,.231),1.042,4.69,.641,
            (.201,.289,.528),.00375,6.51,4.582,2.897,(.012,.048,.157),(.654,.433,.369)),
    weather('Squall',(.326,.473,.685),27,-121,(.723,.807,1),1.328,22.79,.217,
            (.596,.748,.934),.00633,2.622,1.73,1.12,(.096,.197,.325),(.787,.844,.926)),
    weather('Sun',(.209,.372,.649),12,-112,(1,.653,.339),6.632,2.006,.064,
            (.789,.692,.598),.00256,.784,1.149,.756,(.072,.199,.443),(.982,.739,.537)),
)}
def sky(sc,w,key=None):
    el,az=map(radians,(w['elevation'],w['azimuth']))
    sun=V((sin(az)*cos(el),cos(az)*cos(el),sin(el)))
    if key is None:key=bpy.data.objects['Winter key']
    key.location=sun*162
    key.data.energy=w['power']
    key.data.color=w['direct']
    key.data.angle=radians(w['size'])
    aim(key,(0,0,0))
    tree=sc.world.node_tree
    tree.nodes.clear()
    link=tree.links.new
    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=x,y
        return n
    out=node('OutputWorld',1240,0)
    bg=node('Background',991,0)
    link(bg.outputs[0],out.inputs[0])
    rays=node('LightPath',308,691)
    coords=node('TexCoord',-1739,51)
    separate=node('SeparateXYZ',-1468,102)
    link(coords.outputs['Normal'],separate.inputs[0])
    # Ray through the sky dome, with two broad scales of cirrostratus.
    project=node('VectorMath',-1512,561)
    project.operation='MULTIPLY'
    project.inputs[1].default_value=(1,1,4.186)
    link(coords.outputs['Normal'],project.inputs[0])
    cloud=node('TexNoise',-1263,719)
    link(project.outputs[0],cloud.inputs['Vector'])
    cloud.inputs['Scale'].default_value=4.31
    cloud.inputs['Detail'].default_value=7
    cloud.inputs['Roughness'].default_value=.637
    cloud.inputs['Distortion'].default_value=.173
    values=node('ValToRGB',-927,622)
    link(cloud.outputs[0],values.inputs[0])
    a,b=values.color_ramp.elements
    a.position=.276
    a.color=(.519,.569,.641,1)
    b.position=.69
    b.color=(1.22,1.189,1.076,1)
    ramp=node('ValToRGB',-1043,47)
    link(separate.outputs[2],ramp.inputs[0])
    a,b=ramp.color_ramp.elements
    a.position=0
    a.color=(*w['horizon'],1)
    b.position=.654
    b.color=(*w['high'],1)
    c=ramp.color_ramp.elements.new(.206)
    c.color=(*(h*.585+l*.415 for h,l in zip(w['high'],w['horizon'])),1)
    haze=node('MixRGB',-604,125)
    haze.blend_type='MULTIPLY'
    haze.inputs[0].default_value=.786
    link(ramp.outputs[0],haze.inputs[1])
    link(values.outputs[0],haze.inputs[2])
    dot=node('VectorMath',-1271,-461)
    dot.operation='DOT_PRODUCT'
    dot.inputs[1].default_value=sun
    link(coords.outputs['Normal'],dot.inputs[0])
    burn=node('ValToRGB',-954,-331)
    link(dot.outputs[1],burn.inputs[0])
    a,b=burn.color_ramp.elements
    a.position=.849
    a.color=(0,0,0,1)
    b.position=1
    b.color=(15,10.621,5.713,1)
    for u,power in [(.964,.31),(.995,1.462),(.9998,2.22)]:
        c=burn.color_ramp.elements.new(u)
        c.color=(*(q*power for q in w['direct']),1)
    flare=node('MixRGB',-277,-106)
    flare.blend_type='ADD'
    flare.inputs[0].default_value=.187 if w['key']=='Squall' else .932
    link(haze.outputs[0],flare.inputs[1])
    link(burn.outputs[0],flare.inputs[2])
    camera=node('MixRGB',677,76)
    camera.inputs[1].default_value=(*w['sky'],1)
    link(flare.outputs[0],camera.inputs[2])
    link(rays.outputs['Is Camera Ray'],camera.inputs[0])
    link(camera.outputs[0],bg.inputs[0])
    bg.inputs[1].default_value=1.
    sc.view_settings.exposure=w['EV']
    sc.view_settings.look='AgX - Medium High Contrast'

def fog(sc,w,cut,clear=False):
    if clear:
        sc.render.use_compositing=False
        return
    sc.use_nodes=True
    sc.render.use_compositing=True
    sc.view_layers[0].use_pass_mist=True
    ms=sc.world.mist_settings
    ms.start=0
    ms.depth=2030
    ms.falloff='LINEAR'
    tree=sc.node_tree
    tree.nodes.clear()
    def node(kind,x,y):
        n=tree.nodes.new('CompositorNode'+kind)
        n.location=x,y
        return n
    src=node('RLayers',-1230,126)
    def op(o,a,b,x):
        n=node('Math',x,461)
        n.operation=o
        for i,v in enumerate([a,b]):
            if isinstance(v,(int,float)):
                n.inputs[i].default_value=v
            else:
                tree.links.new(v,n.inputs[i])
        return n.outputs[0]
    # Beer-Lambert attenuation, with a direction-specific unattenuated foreground.
    meters=op('MULTIPLY',src.outputs['Mist'],ms.depth,-924)
    distance=op('MAXIMUM',op('SUBTRACT',meters,cut,-729),0,-534)
    if 'roll' in w:
        d=op('ADD',distance,w['roll'],-520)
        t=op('DIVIDE',distance,d,-286)
        distance=op('MULTIPLY',distance,t,-124)
    optical=op('MULTIPLY',distance,-w['depth'],-332)
    trans=op('EXPONENT',optical,0,-136)
    amount=op('SUBTRACT',1,trans,48)
    # Let real sky be visible beyond the far veil.
    fade=node('MapRange',-155,-354)
    fade.use_clamp=True
    tree.links.new(meters,fade.inputs[0])
    for sock,value in zip(list(fade.inputs)[1:],[1746,2028,1.,.08]):
        sock.default_value=value
    opacity=op('MULTIPLY',amount,fade.outputs[0],244)
    mix=node('MixRGB',464,90)
    mix.inputs[2].default_value=(*w['veil'],1.)
    tree.links.new(opacity,mix.inputs[0])
    tree.links.new(src.outputs['Image'],mix.inputs[1])
    out=node('Composite',706,52)
    tree.links.new(mix.outputs[0],out.inputs[0])

def illuminate(sc,w):
    # The main lanterns are bright from within, windows are dimmed selectively.
    silk=bpy.data.materials['柿绢 · 六方灯']
    def shader(m):
        return next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader(silk).inputs['Emission Strength'].default_value=w['lantern']
    for ob in bpy.data.collections['23 · 宫灯实光'].objects:
        ob.data.energy=w['lantern']*39.116*ob['size']**2
        ob.data.color=(1,.282,.057)
    for tag,power in [('窗纱',1.184),('茶绢',.722),('青纱',.078),('素纱',.326),('门楼 · 心',.85),
                      ('门楼 · 次',.182),('暮纱 · ',.238)]:
        for m in bpy.data.materials:
            if m.name.startswith(tag):
                bs=shader(m)
                inc=bs.inputs['Emission Color']
                for link in list(inc.links):m.node_tree.links.remove(link)
                inc.default_value=((1,.381,.094,1) if power>.2 else (.891,.391,.129,1))
                bs.inputs['Emission Strength'].default_value=power*(w['windows'] if '门楼' not in tag else w['gate'])
    if '26 · 窗前暖意' not in bpy.data.collections:
        spill=group('26 · 窗前暖意')
        for i,(x,y,z,sz) in enumerate([(0,-16.232,11.682,1),(-6.425,-16.232,11.816,.56),
                (6.425,-16.232,11.816,.56),(0,-162.748,10.399,.49)]):
            ob=lamp(spill,'透光',(x,y,z),(1,.372,.116),181,4.59*sz,(x,y-5.26,z-2.167))
            ob.data.shape='RECTANGLE'
            ob.data.size_y=3.28*sz
            ob['factor']=sz
    for ob in bpy.data.collections['26 · 窗前暖意'].objects:
        ob.data.energy=193.1*w['windows']*ob['factor']

def apply(sc,w,cut,clear):
    if sc.world.get('mood')!=str(w):
        sky(sc,w)
        illuminate(sc,w)
        sc.world['mood']=str(w)
    fog(sc,w,cut,clear)
