"""Small-angle, forced, damped pendulum rig for hanging lamps, with delayed tassel flexion."""
from math import sin,cos,sqrt
from mathutils import Quaternion
from meshkit import bpy, V, X, Y, Z
from collections import defaultdict


def gust(time,x):
    t=time-x/9.64
    return .32+.68*sin(1.79*t+.387)+.364*sin(t*3.727-.15)+.181*sin(4.811*t+1.328)


def response(x,scale,fps,count):
    """Semi-implicit integration, five seconds of presimulation, all distances in metres."""
    dt=1/(fps*6)
    angle=velocity=tilt=spin=string=speed=0.
    omega=sqrt(9.81/(scale*1.19))
    w2=sqrt(9.81/(scale*.409))
    result=[]
    for i in range(-5*fps*6,(count+4)*6):
        t=i*dt
        a=gust(t,x)
        u=.445*sin(t*1.234-x*.391)+.165*a
        acceleration=omega**2*(.0154*a-sin(angle))-2*.39*omega*velocity
        velocity+=dt*acceleration
        angle+=dt*velocity
        spin+=dt*(omega**2*(.021*u-sin(tilt))-2*.49*omega*spin)
        tilt+=dt*spin
        speed+=dt*(w2**2*(.16*gust(t-.068,x)-sin(string))-
                   2*.418*w2*speed-2.11*acceleration)
        string+=dt*speed
        frame=1+i//6
        if i%6==0 and frame>=-2 and (frame%3==1 or frame in (count,count+3)):
            result.append((frame,angle,tilt,string))
    return result


def fringe(ob):
    ob.data=ob.data.copy()
    ob.shape_key_add(name='Basis',from_mix=False)
    # Mesh local Y can differ from world, transform the crosswind once in the resting frame.
    keep=ob.rotation_euler.to_quaternion().inverted()@X
    samples=[]
    for sign in (-1,1):
        key=ob.shape_key_add(name='顺风' if sign>0 else '回摆',from_mix=False)
        for q in key.data:
            v=q.co
            central=(v.x*v.x+v.y*v.y)<.044
            root=1.772 if central else 1.590
            length=.73 if central else .46
            distance=max(0.,-v.z-root)
            # The knots flex less than the loose vermilion threads.
            angle=.349*(.5+.5*min(1,distance/length))
            if not central:angle*=.783
            q.co=v+keep*(distance*sin(angle)*sign)+Z*(distance*(1-cos(angle)))
        samples.append(key)
    return samples


def smooth(data):
    if not data.animation_data:return
    for fc in data.animation_data.action.fcurves:
        for point in fc.keyframe_points:
            point.interpolation='BEZIER'
            point.handle_left_type=point.handle_right_type='AUTO_CLAMPED'


def sway(sc):
    sets=defaultdict(list)
    for name in ['22 · 六方梅花宫灯','23 · 宫灯实光']:
        for ob in bpy.data.collections[name].objects:
            if ob.location.y>-50:sets[round(ob.location.x,3)].append(ob)
    reports=[]
    for x,items in sorted(sets.items()):
        light,=[o for o in items if o.type=='LIGHT']
        lamp=[o for o in items if o.type=='MESH']
        assert len(lamp)==3
        pin=lamp[0].location.copy()
        initial=light.location-pin
        assert max((o.location-pin).length for o in lamp)<.0001
        rests={o:o.rotation_euler.to_quaternion() for o in lamp}
        silk,=[o for o in lamp if '璎珞' in o.name]
        keys=fringe(silk)
        for obj in lamp:obj.rotation_mode='QUATERNION'
        curve=response(x,lamp[0].scale.x,sc.render.fps,sc.frame_end)
        disp=0.
        tangent=0.
        for frame,angle,side,flutter in curve:
            q=Quaternion(Y,-angle)@Quaternion(X,side)
            for obj in lamp:
                obj.rotation_quaternion=q@rests[obj]
                obj.keyframe_insert('rotation_quaternion',frame=frame)
            light.location=pin+q@initial
            light.keyframe_insert('location',frame=frame)
            for key,sign in zip(keys,[-1,1]):
                key.value=max(0,sign*(flutter-angle))/.349
                if key.value>=.998:raise ValueError('Tassel beyond validated travel')
                key.keyframe_insert('value',frame=frame)
            disp=max(disp,(q@initial-initial).length)
            tangent=max(tangent,(q@Z-Z).length)
        for ob in items:smooth(ob)
        smooth(silk.data.shape_keys)
        margin=lamp[0]['minimum_clearance_m']
        # The archived margin already subtracts the old 0.79 m rest envelope.
        # Recompute an enclosing swept cylinder from each vertex, including shape extremes.
        reach=0.
        for ob in lamp:
            clouds=([k.data for k in ob.data.shape_keys.key_blocks] if ob==silk else [ob.data.vertices])
            for verts in clouds:
                for vert in verts:
                    v=vert.co
                    radius=(sqrt(v.x*v.x+v.y*v.y)+abs(v.z)*tangent)*ob.scale.x
                    reach=max(radius,reach)
        free=margin+.79*lamp[0].scale.x-reach
        if free<=0:raise ValueError('Bracket clearance')
        reports.append(dict(x=x,pin=list(pin),size=lamp[0].scale.x,max_light_travel=disp,
                       rest_lateral_clearance=margin,swept_radius_m=reach,conservative_gap_m=free,lamps=[o.name for o in lamp],
                       light=light.name,rest_offset=list(initial),rest_quat=list(rests[lamp[0]])))
    sc.frame_set(1)
    return reports
