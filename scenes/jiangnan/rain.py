"""Expanding capillary ripples in metre coordinates. All animation is native to the saved material."""
from math import pi
import bpy
from pigments import Surface
from .soak import remap
from .stream import CURRENT


def wavelet(a,xy,seconds,anchor,period,scale,radius,width,offset):
    # A restrained Voronoi jitter keeps a wave inside its own cell until it fades.
    y=anchor
    m=a.math
    pos=a.create('VectorMath',-908,y)
    pos.operation='ADD'
    a.feed(pos,0,xy)
    a.feed(pos,1,(offset,-offset,0))
    dots=a.create('TexVoronoi',-677,y)
    dots.voronoi_dimensions='2D'
    dots.feature='F1'
    dots.distance='EUCLIDEAN'
    a.feed(dots,'Vector',pos.outputs[0])
    a.feed(dots,'Scale',scale)
    a.feed(dots,'Randomness',.444)
    d=m('DIVIDE',dots.outputs['Distance'],scale,-396,y+361)
    color=a.create('SeparateColor',-398,y-133)
    a.feed(color,0,dots.outputs['Color'])
    rate=m('DIVIDE',seconds,period,-399,y-447)
    phase=m('ADD',rate,color.outputs[0],-164,y-146)
    age=m('FRACT',phase,0,92,y-172)
    impact=remap(a,age,.004,.057,0.,1.,361,y-265)
    fall=remap(a,age,.104,.906,1.,0.,358,y-585)
    release=m('MULTIPLY',impact,fall,616,y-323)
    # Leading ridge plus two progressively weaker troughs, measured from each individual impact.
    r=m('MULTIPLY_ADD',age,radius,346,y+64)
    r.node.inputs[2].default_value=.021
    dr=m('SUBTRACT',d,r,602,y+144)
    osc=m('MULTIPLY',dr,2*pi/width,834,y+264)
    phasecos=m('COSINE',osc,0,1059,y+293)
    front=remap(a,dr,-1.692*width,.0,0.,1.,859,y-92)
    back=remap(a,dr,.0,.472*width,1.,0.,898,y-463)
    width_mask=m('MULTIPLY',front,back,1144,y-245)
    damp=m('MULTIPLY',release,width_mask,1363,y-164)
    return m('MULTIPLY',damp,phasecos,1562,y+196)


def rings(sc,shower=False):
    mat=bpy.data.materials['沄水']
    a=Surface(mat,extend=True)
    clock=a.create('Value',-2138,1998)
    clock.label='雨圈 · 秒'
    clock.name='雨圈时标'
    for frame in (0,169):
        clock.outputs[0].default_value=(frame-1)/24
        clock.outputs[0].keyframe_insert('default_value',frame=frame)
    for f in a.tree.animation_data.action.fcurves:
        for p in f.keyframe_points:p.interpolation='LINEAR'
    seconds=clock.outputs[0]
    drift=a.create('CombineXYZ',-1511,1591)
    a.feed(drift,1,a.math('MULTIPLY',seconds,-CURRENT,-1729,1610))
    flow=a.create('VectorMath',-1221,1714)
    flow.operation='ADD'
    a.feed(flow,0,a.pt)
    a.feed(flow,1,drift.outputs[0])
    pattern=wavelet(a,flow.outputs[0],seconds,1694,1.291,1.463,.262,.047,0.)
    if shower:
        fine=wavelet(a,flow.outputs[0],seconds,3168,.979,2.637,.147,.037,81.64)
        coarse=a.math('MULTIPLY',pattern,.912,1748,2207)
        fine=a.math('MULTIPLY',fine,.627,1750,3044)
        pattern=a.math('ADD',coarse,fine,2046,2532)
    n=a.bs.inputs['Normal'].links[0].from_socket
    bump=a.create('Bump',1882,1379)
    bump.name='落水微澜'
    a.feed(bump,'Height',pattern)
    a.feed(bump,'Normal',n)
    a.feed(bump,'Distance',.000884)
    a.feed(bump,'Strength',.76)
    a.bs.location.x=2173
    next(n for n in a.nodes if n.type=='OUTPUT_MATERIAL').location.x=2551
    a.feed(a.bs,'Normal',bump.outputs['Normal'])
    mat['rain']='wavefront in metres, seconds keyed at 24 fps'


def streak_material(sc,strength,short):
    from palette import finish
    mat=finish('雨丝 · 水天',(.454,.56,.61),.24)
    mat.cycles.emission_sampling='NONE'
    a=Surface(mat)
    tree=a.tree
    out=next(n for n in a.nodes if n.type=='OUTPUT_MATERIAL')
    a.nodes.remove(a.bs)
    sky=a.create('Emission',615,258)
    a.feed(sky,0,(.635,.851,.93,1.))
    a.feed(sky,1,1.04)
    transparent=a.create('BsdfTransparent',625,512)
    shade=a.create('MixShader',908,211)
    a.feed(shade,1,transparent.outputs[0])
    a.feed(shade,2,sky.outputs[0])
    a.feed(out,'Surface',shade.outputs[0])
    z=a.create('SeparateXYZ',-1360,551)
    a.feed(z,0,a.pt)
    camera=a.create('CameraData',-1710,-416)
    # Let individual drops disappear at the water, before the lens and inside the cabin.
    ground=remap(a,z.outputs[2],.041,.235,0.,1.,-1098,644)
    close=remap(a,camera.outputs['View Distance'],1.669 if short else .946,3.613 if short else 2.481,.0,1.,-1061,-266)
    far=remap(a,camera.outputs['View Distance'],14.71,31.,1.,0.,-1055,-583)
    bounds=a.math('MULTIPLY',close,far,-689,-482)
    boat=a.create('TexCoord',-1940,1300)
    boat.object=sc.objects['乌篷 · 船体轴']
    positive=a.create('VectorMath',-1678,1379)
    positive.operation='ABSOLUTE'
    a.feed(positive,0,boat.outputs['Object'])
    local=a.create('SeparateXYZ',-1455,1386)
    a.feed(local,0,positive.outputs[0])
    hold=remap(a,local.outputs[0],.713,.915,0,1,-1218,1210)
    length=remap(a,local.outputs[1],2.74,2.964,0,1,-1218,1671)
    sail=remap(a,local.outputs[2],1.803,1.934,0,1,-815,1513)
    edge=a.math('MAXIMUM',hold,length,-809,991)
    shelter=a.math('MAXIMUM',edge,sail,-542,1273)
    level=a.math('MULTIPLY',ground,shelter,-268,756)
    power=a.math('MULTIPLY',level,bounds,88,402)
    a.feed(shade,0,a.math('MULTIPLY',power,strength,334,657))
    return mat


def drizzle(sc,short=False):
    """An open-air curtain downriver and beyond the bridge. No film-plane overlay."""
    from meshkit import X,Y,Z,V,group,Mesh
    from random import Random
    from math import sin,cos
    g=group('93 · 细雨')
    rng=Random(45508)
    strength,density,exposure=(.106,.478,(.0096,.0167)) if short else (.176,.279,(.015,.024))
    mat=streak_material(sc,strength,short)
    for i,(vx,vz) in enumerate([(.537,-3.46),(.438,-4.311),(.664,-4.62)]):
        velocity=V((vx,0.,vz))
        k=Mesh()
        for lo,hi,reach in ((-18.47,3.472,4.426),(6.531,18.35,4.181)):
            height=11.-7.12*vz
            count=round((hi-lo)*reach*2*height*density/3)
            for j in range(count):
                y=rng.uniform(lo,hi)
                ground=rng.uniform(-reach,reach)
                z=rng.uniform(0.,height)
                p=V((ground+z*vx/vz,y,z))
                tail=velocity*rng.uniform(*exposure)
                theta=rng.uniform(-1.026,1.16)
                side=(X*cos(theta)+Y*sin(theta))*rng.uniform(.0027,.0059)
                k.strip([[p+tail*t-side*w,p+tail*t+side*w] for t,w in
                        ((-.5,.06),(-.24,.891),(.235,1.),(.5,.153))],mat)
        ob=k.finish('余雨 · 斜丝 '+str(i+1),g,center=False)
        ob['air_effect']=True
        ob['speed_mps']=list(velocity)
        ob['exposure_approx_s']=list(exposure)
        ob.visible_diffuse=False
        ob.visible_glossy=False
        ob.visible_shadow=False
        ob.visible_transmission=False
        ob.visible_volume_scatter=False
        for f in (0,169):
            ob.location=velocity*((f-1)/24)
            ob.keyframe_insert('location',frame=f)
        for fc in ob.animation_data.action.fcurves:
            for point in fc.keyframe_points:point.interpolation='LINEAR'


def fine_mist(sc):
    """Keep the same falling paths. Narrow both sides about each projected ribbon centre."""
    import numpy as np
    for ob in sc.objects:
        if not ob.get('air_effect') or not ob.name.startswith('余雨 · '):continue
        mesh=ob.data
        vertices=np.empty(len(mesh.vertices)*3,dtype='float32')
        mesh.vertices.foreach_get('co',vertices)
        pair=vertices.reshape(-1,2,3)
        centres=pair.mean(axis=1,keepdims=True)
        pair[:]=centres+(pair-centres)*.438
        mesh.vertices.foreach_set('co',vertices)
        mesh.update()
        ob['width_ratio']=.438
    mat=bpy.data.materials['雨丝 · 水天']
    mix=next(n for n in mat.node_tree.nodes if n.type=='MIX_SHADER')
    power=mix.inputs[0].links[0].from_node
    if power.operation!='MULTIPLY':raise ValueError('No streak opacity')
    power.inputs[1].default_value=.0746
