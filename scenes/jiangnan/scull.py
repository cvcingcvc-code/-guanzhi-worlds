"""One bearing, one roll axis and two edit-friendly poses for the change of weight."""
from math import sin,cos,pi
from mathutils import Matrix
import numpy as np
from meshkit import V,X,Y,Z,TAU,attach
from breeze import smooth
from .ferryman import PIN,GRIPS,staff

ARC=.194
PERIOD=2.47


def phase(f):
    t=(f-84)/24
    angle=t*TAU/PERIOD+.083*sin(1.81*t)
    return angle,ARC*sin(angle),-.502*cos(angle)


def bend(p):
    return np.minimum(1,np.maximum(0,p))


def shape(ob,sign):
    origin=np.array(ob.location)
    coords=np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get('co',coords)
    points=coords.reshape(-1,3)+origin
    x,y,z=points.T
    # The weight transfer is transmitted through the pelvis. Both soles stay planted.
    weight=bend((z-.548)/.82)
    drift=np.stack((-.038*weight-.023*bend((z-1.065)/.84),
                    .014*weight+.027*weight*(x-.14),-.024*weight),axis=1)*sign
    if ob.name in ('舟子 · 衣袖','舟子 · 袖褶','舟子 · 挽袖'):
        # Forearm roll follows the actual hand at the same y, the elbow only partially.
        angle=sign*ARC
        delta=points-np.array(PIN)
        rotation=np.asarray(Matrix.Rotation(angle,3,'Z'))
        change=delta@rotation.T-delta
        u=bend((-x+.021)/.188)*bend((1.67-z)/.154)
        # Smooth the transition to the upper arm.
        a=(u*u*(3.-2.*u))[:,None]
        drift=drift*(1.-a)+change*a
    key=ob.shape_key_add(name='回橹' if sign>0 else '推橹',from_mix=False)
    key.data.foreach_set('co',np.asarray(points-origin+drift,dtype=np.float32).ravel())
    return key


def rig(g,root):
    pin=attach('摇橹 · 支点',None,g)
    pin.parent=root
    pin.location=PIN
    shaft=g.objects['摇橹 · 长柄与橹叶']
    hands=g.objects['摇橹 · 把手']
    for ob in (shaft,hands):
        ob.data.transform(Matrix.Translation(ob.location-PIN))
        ob.parent=pin
        ob.location=(0,0,0)
    shaft.rotation_mode='AXIS_ANGLE'
    axis=staff(1)-PIN
    pin['grips']=[list(staff(t)-PIN) for t in GRIPS]
    pin['blade']=list(staff(-2.246)-PIN)
    pin['unit_axis']=list(axis.normalized())
    pairs=[]
    for ob in g.objects:
        if ob.name.startswith('舟子 · '):
            ob.shape_key_add(name='静止',from_mix=False)
            pairs.append((shape(ob,-1),shape(ob,1)))
    for f in range(0,170):
        a,yaw,twist=phase(f)
        pin.rotation_euler.z=yaw
        pin.keyframe_insert('rotation_euler',index=2,frame=f)
        shaft.rotation_axis_angle=(twist,*axis.normalized())
        shaft.keyframe_insert('rotation_axis_angle',frame=f)
        for p,q in pairs:
            p.value=max(0,-sin(a))
            q.value=max(0,sin(a))
            p.keyframe_insert('value',frame=f)
            q.keyframe_insert('value',frame=f)
    for ob in g.objects:
        if ob.type=='MESH' and ob.data.shape_keys:smooth(ob.data.shape_keys)
    smooth(pin)
    smooth(shaft)
