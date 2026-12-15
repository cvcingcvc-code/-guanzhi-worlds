"""Finite cloud cells tied to the world. Seeds, wind and camera poses are saved for every take."""
import math
import random
import numpy as np
from meshkit import bpy, V, X, Y, Z, TAU, Mesh, group, cos, sin
from palette import finish

def advect(t,layer,gust,phi):
    # Slight phase differences between layers prevent repeated vertical stacks.
    return V((gust*(.276+.046*layer)*t+.34*sin(.86*t+phi)+.087*sin(1.92*t+phi),
              -.143*t+.314*cos(1.137*t+phi),-(.745+.076*layer)*t+.066*cos(1.84*t+phi)))

def passes(sc,density,key,nframes,fps,shutter):
    if density<=0:return
    cam=sc.camera
    path=[]
    base=sc.frame_current
    for frame in sorted(set(list(range(1,nframes+1,max(1,round(fps/5))))+[nframes])):
        sc.frame_set(frame)
        bpy.context.view_layer.update()
        path.append(((frame-1)/fps,cam.matrix_world.copy()))
    sc.frame_set(base)
    c=group('28 · 飞雪 · '+cam.name)
    bright=.394 if key=='Twilight' else .893
    levels=[finish('飘雪 · '+cam.name+str(i),(.911,.947,1.),.717,bright*k) for i,k in enumerate([.673,1.031,1.66])]
    rng=random.Random(5829)
    extent=18/cam.data.lens
    unit=cam.data.lens/36
    gust={'Squall':2.378,'Sun':.791,'Twilight':1.164}.get(key,1.52)
    first=path[0][1]
    inv=first.inverted()
    limits=[(1.34,8.5,36),(8.5,28,283),(28,67,1152)]
    for layer in range(11):
        phi=rng.random()*TAU
        mesh=Mesh()
        def travel(t):
            return advect(t,layer,gust,phi)-advect(0,layer,gust,phi)
        # Envelope of the moving camera frustum swept backwards through this layer's wind.
        # Generate once, no replenishment or reassignment between adjacent frames.
        for close,far,count in limits:
            corners=[]
            for t,mat in path:
                drift=travel(t)
                for d in close,far:
                    for x in (-1,1):
                        for y in (-1,1):
                            corners.append(inv@((mat@V((extent*x*d*1.075,extent*y*d*.607,-d)))-drift))
            lo,hi=np.min(corners,axis=0),np.max(corners,axis=0)
            # The closest pass selects one radial band, even across a long dolly.
            volume=np.prod(hi-lo)
            screen=(2*extent)**2*.5625*(far**3-close**3)/3
            amount=round(count*density*volume/screen/11)
            # Thin cells farther away. Travel through the swept shell is continuous.
            for i in range(amount):
                point=first@V(tuple(rng.uniform(a,b) for a,b in zip(lo,hi)))
                visible=False
                closest=1e6
                for t,mat in path:
                    rel=mat.inverted()@(point+travel(t))
                    closest=min(closest,rel.length)
                    d=-rel.z
                    if abs(rel.x)<extent*d*1.14 and abs(rel.y)<extent*d*.67:
                        visible=True
                if not visible or not close<=closest<far:continue
                if point.z<0 or (point.y>-21.262 and abs(point.x)<36.291 and point.z<21):continue
                r=rng.uniform(.0014,.00617)
                if rng.random()<.034:r*=1.485
                r=min(r,closest*.00235)
                # Hexahedral grains elongated only for the static shutter study.
                v=(travel(.01)-travel(0)).normalized()*max(r*1.18,(.0109 if not shutter else 0.))
                u=V((cos(phi),sin(phi),0))
                b=u.cross(v).normalized()
                a=v.cross(b).normalized()
                start=len(mesh.v)
                mesh.v.extend(tuple(point+offset) for offset in (a*r,b*r,-a*r,-b*r,v,-v))
                m=rng.choices(levels,weights=[1,4,1])[0]
                for j in range(4):
                    l=start+(j+1)%4
                    mesh.face((start+j,l,start+4),m,True)
                    mesh.face((start+j,start+5,l),m,True)
        if not mesh.v:continue
        ob=mesh.finish('雪阵 '+str(layer+1),c,center=False)
        ob['weather']=True
        ob['wind']=gust
        ob['phase']=phi
        ob['count']=len(mesh.v)//6
        ob.visible_shadow=ob.visible_diffuse=ob.visible_glossy=ob.visible_transmission=False
        if nframes>1:
            for frame in sorted(set(range(-2,nframes+8,6))|{1,nframes,nframes+3}):
                ob.location=travel((frame-1)/fps)
                ob.keyframe_insert('location',frame=frame)
            for fc in ob.animation_data.action.fcurves:
                for kf in fc.keyframe_points:
                    kf.interpolation='BEZIER'
                    kf.handle_left_type=kf.handle_right_type='AUTO_CLAMPED'
    sc.frame_set(base)
    return c
