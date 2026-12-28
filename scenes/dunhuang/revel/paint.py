"""Body-colour, graduated shadow and a narrow, inked edge on curved surfaces."""
from math import sin,cos
import bpy
import numpy as np
from mathutils import Vector as V
from ..flight.form import Clay, X,Y,Z,TAU, ts, angles, blend, color, ramp, collection

# Warm shell white and reduced chroma with an ochre ground in mind.
SKIN, PEACH, BLUSH, SHADE = 'f7d7ae','f3bd8f','e18062','ce7756'
INK, HAIR, HAIR2, BROWN, RUST = '3d2020','24232b','443038','713830','914131'
RED, LIP, CORAL, APRICOT = 'bf4934','b32b28','e36c43','f49d66'
TEAL, GREEN, JADE, MINT, BLUE = '23575b','368775','51ae91','a1c9a5','2f676e'
LAPIS, SUN, GOLD, OCHRE, PEARL = '244656','f9da82','e4a643','bc733d','fff1d4'


def pigment(name, outline, base, shade, lining=False):
    m = bpy.data.materials.new('反弹 · '+name)
    m.use_nodes = True
    m.diffuse_color = (*color(base),1.)
    m['dh_color'] = list(color(base))
    m.cycles.emission_sampling = 'NONE'
    nt = m.node_tree
    nt.nodes.clear()
    def node(kind, x, y):
        n = nt.nodes.new('ShaderNode'+kind)
        n.location = (x,y)
        return n
    connect = nt.links.new
    dye = node('VertexColor',-703,337)
    dye.layer_name = 'Dye'
    light = node('Emission',765,124)
    target = node('OutputMaterial',1005,124)
    connect(light.outputs[0],target.inputs['Surface'])
    if not shade:
        connect(dye.outputs[0],light.inputs[0])
        return m
    geom = node('NewGeometry',-1156,-84)
    key = node('VectorMath',-895,119)
    key.operation = 'DOT_PRODUCT'
    key.inputs[1].default_value = (-.482,-.548,.684)
    connect(geom.outputs['Normal'],key.inputs[0])
    scale = node('Math',-689,113)
    scale.operation = 'MULTIPLY_ADD'
    scale.inputs[1].default_value = .5
    scale.inputs[2].default_value = .5
    connect(key.outputs['Value'],scale.inputs[0])
    wash = node('ValToRGB',-470,15)
    wash.label = '赭影 · 蛤粉'
    ramp_ = wash.color_ramp
    ramp_.interpolation = 'EASE'
    ramp_.elements.remove(ramp_.elements[1])
    for i,(t,c) in enumerate(((.0,(.63,.445,.399)),(.467,(.822,.66,.583)),
                              (.529,(.935,.889,.841)),(.91,(1.044,1.028,.98)))):
        e = ramp_.elements.new(t) if i else ramp_.elements[0]
        e.position=t
        e.color=(*c,1)
    connect(scale.outputs[0],wash.inputs[0])
    shade_tone = node('MixRGB',-83,196)
    shade_tone.blend_type='MULTIPLY'
    shade_tone.inputs[0].default_value=shade
    connect(dye.outputs[0],shade_tone.inputs[1])
    connect(wash.outputs[0],shade_tone.inputs[2])
    # The width of the contour follows the curvature. Long brush strokes and
    # garment seams are independent meshes and retain their own stroke widths.
    falloff = node('VectorMath',-903,-194)
    falloff.operation = 'DOT_PRODUCT'
    connect(geom.outputs['Normal'],falloff.inputs[0])
    connect(geom.outputs['Incoming'],falloff.inputs[1])
    signed = node('Math',-692,-196)
    signed.operation='ABSOLUTE'
    connect(falloff.outputs['Value'],signed.inputs[0])
    edge = node('MapRange',-466,-289)
    edge.interpolation_type='SMOOTHSTEP'
    edge.inputs[1].default_value=.72*outline
    edge.inputs[2].default_value=outline
    connect(signed.outputs[0],edge.inputs[0])
    stroke = node('MixRGB',193,126)
    stroke.inputs[1].default_value=(*color(INK),1.)
    connect(edge.outputs[0],stroke.inputs[0])
    connect(shade_tone.outputs[0],stroke.inputs[2])
    pigment=stroke.outputs[0]
    if lining:
        # The underside of the pleated panel lies in the shadow of the hem.
        back=node('MixRGB',493,78)
        back.label='裙里 · 赭影'
        back.blend_type='MULTIPLY'
        back.inputs[2].default_value=(.395,.278,.236,1.)
        connect(geom.outputs['Backfacing'],back.inputs[0])
        connect(pigment,back.inputs[1])
        pigment=back.outputs[0]
    connect(pigment,light.inputs[0])
    return m


def materials():
    return {'body':pigment('肌理',.342,SKIN,.85), 'silk':pigment('朱绿',.385,GREEN,.92),
            'ink':pigment('勾墨',0,INK,0), 'gold':pigment('贴金',.298,GOLD,.62),
            'wood':pigment('紫檀',.371,BROWN,.92),
            'dress':pigment('朱裙',.307,RED,.84,lining=True)}


class Painter:
    def __init__(self,scene, tracks, rig, group):
        self.materials = materials()
        self.group = group
        self.rig = rig
        self.base = tracks[0][1]
        self.tracks = tracks

    def form(self,name,mat='body'):
        return Clay(name,mat,self.base[name])

    def finish(self,part,title,*,animate=False):
        ob = part.finish(self.group,'反弹 · '+title,self.materials,self.rig)
        if animate:
            ob['dh_motion']=1
        return ob


def shape_keys(ob, tracks, prefix):
    keys = None
    for i,(f,coords) in enumerate(tracks):
        key = ob.shape_key_add(name=f'{prefix} · {f:03}',from_mix=False)
        if not i:
            keys = ob.data.shape_keys
            keys.use_relative = False
        key.interpolation = 'KEY_CARDINAL'
        key.data.foreach_set('co',np.asarray(coords,dtype='f').ravel())
        keys.eval_time = key.frame
        keys.keyframe_insert('eval_time',frame=f)
    for curve in keys.animation_data.action.fcurves:
        for k in curve.keyframe_points:
            k.interpolation = 'LINEAR'


def lozenges(k, centre, u,v, a,b, tint, rim=None, direction=-Y, radius=.0018):
    c = V(centre)
    path = [c+u*(a*sin(theta)*max(.02,abs(sin(theta)))**.41)
              +v*(b*cos(theta)) for theta in angles(28)]
    base = k.vertex(c+direction*min(a,b)*.29,tint)
    ids = [k.vertex(p,tint) for p in path]
    for i in range(len(ids)):
        k.face((base,ids[i-1],ids[i]))
    if rim:
        k.pipe(path+[path[0]],radius,rim,'ink',n=6,caps=False)
