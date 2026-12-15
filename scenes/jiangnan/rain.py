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
