"""Layered terrain beyond the last wall, in world coordinates, with a low saddle on the axis."""
from meshkit import Mesh, V, Z, sin, cos, group, bpy
from mathutils import noise
from math import exp
from palette import finish
from pigments import Surface

def land(wide=False):
    col=group('27 · 燕山余脉')
    for i,(distance,top,mean) in enumerate([(539,51,.091),(726,77,.076),(978,123,.079)]):
        mat=finish('山影 %02d'%i,(mean*.67,mean*.79,mean),.922)
        a=Surface(mat)
        shade=a.field(.071,521,6,(1.4,.93,.47),.37)
        tones=a.ramp(shade,[(.246,(.029,.04,.053)),(.756,(.217,.241,.277))],-731,481,'暗林')
        normal=a.create('SeparateXYZ',-714,96)
        a.feed(normal,0,a.geo.outputs['Normal'])
        dust=a.math('ADD',a.math('MULTIPLY',normal.outputs[2],.654,-481,72),
                    a.math('MULTIPLY',shade,.341,-494,-163),-219,21)
        mask=a.ramp(dust,[(.768,(0,)*3),(.884,(.79,)*3)],-15,-109)
        snow=a.mix(tones,(.561,.621,.729,1),mask,248,507)
        a.complete(snow,shade,shade,.813,1.384,.346)
        mesh=Mesh()
        def hill(u,v):
            x=u*(distance+v*121)
            y=distance+v*148-(u*u)*distance*.138
            saddle=1-.412*exp(-((u+.04)/.27)**2)
            mass=top*saddle*(.774+.201*cos(10.418*u-1.57*i)+.167*sin(u*21+1.114*i))
            def f(scale):
                return noise.noise((x*scale,y*scale,5854+i*.162))
            z=mass*(1+.791*f(.008)+.361*f(.023)+.164*f(.074)+.071*f(.156))
            if wide:
                z*=.697
                y+=max(0,abs(u)-1.083)**2*122
            return (x,y,-12.6+z*(1-v*v))
        nx=394 if wide else 240
        rows=[[hill((j-nx)/155,(k-20)/20) for j in range(nx*2+1)] for k in range(41)]
        mesh.strip(rows,mat,smooth=True)
        mesh.finish('山岗 · '+str(i+1),col)
