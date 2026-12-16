"""Arc-length reparameterized passage through the arch. Local bow points along +Y."""
from math import pi,atan2,sin,cos,tan
import numpy as np
from meshkit import V
from breeze import smooth

SPEED=.837
HANDOVER=2.37


def route():
    u=np.linspace(-25.,20.,18001)
    slope=tan(2.58)
    # Bend out to collect a passenger by the east landing, then carry into open water.
    def ease(t):
        t=np.clip(t,0.,1.)
        return t*t*(3-2*t)
    tangent=.355*ease((u+12.7)/5.)*(1.-ease((u+7.7)/(7.7-HANDOVER)))
    tangent+=slope*ease((u+HANDOVER)/HANDOVER)*(1.-ease((u-.418)/4.357))
    x=np.cumsum(tangent)*.0025-.00125*tangent
    x+=.78-x[10000]
    y=-3.23-u
    length=np.r_[0.,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]
    length-=length[10000]
    return length,(x,y,pi+np.arctan(tangent))


def set_boat(sc,offset=0.):
    centre=sc.objects['乌篷 · 船体轴']
    l,data=route()
    centre['speed_mps']=SPEED
    centre['arc_offset_m']=offset
    for f in range(0,170):
        t=(f-84)/24
        s=offset+SPEED*t+.019*sin(4.911*t)
        x,y,yaw=[np.interp(s,l,v) for v in data]
        z=.009*sin(3.294*t)+.0035*sin(5.84*t)
        centre.location=(x,y,z)
        centre.rotation_euler=(.0044*sin(3.124*t),.0132*sin(2.526*t)+.0041*sin(3.88*t),yaw)
        centre.keyframe_insert('location',frame=f)
        centre.keyframe_insert('rotation_euler',frame=f)
    smooth(centre)
