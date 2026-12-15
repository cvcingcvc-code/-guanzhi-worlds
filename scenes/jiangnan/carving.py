"""Original bridge name and shallow scrolls clamped to the crown course."""
from meshkit import bpy,Mesh,V,X,Y,Z,TAU
from math import cos,sin,pi
from palette import finish
from .moon import SPAN,HALFDECK,top
from .tea import lettering


def cartouche():
    g=bpy.data.collections['02 · 桥']
    dark=bpy.data.materials['桥石 · 潮青']
    stone=bpy.data.materials['桥石 · 鱼肚']
    border=bpy.data.materials['桥石 · 浅黛']
    dry=bpy.data.materials['桥石 · 霜白']
    ink=finish('桥名 · 炭墨',(.018,.024,.022),.614)
    seat,cameo,rail=Mesh(),Mesh(),Mesh()
    for s in (-1,1):
        out=Y*s
        origin=V((0,SPAN+s*1.445,3.738))
        seat.block(origin-out*.096,(1.364,.312,.383),dark)
        seat.block(origin+out*.034,(1.306,.107,.371),stone)
        seat.block(origin+out*.087,(1.131,.048,.326),dry)
        for j in [-1,1]:
            seat.block(origin+out*.081+Z*.175*j,(1.32,.096,.043),border)
            seat.block(origin+out*.063+X*.621*j,(.061,.126,.362),border)
            for k in [-1,1]:
                seat.ball(origin+out*.114+X*.617*j+Z*.113*k,.019,dark,8,5)
            block=origin+X*.916*j-out*.04
            seat.block(block,(.506,.232,.283),border)
            for k in (-1,1):
                q=[block+out*.122+X*(j*(.067+.0084*a)*cos(pi*a/6))+
                          Z*(k*(.055+.0031*a)*sin(pi*a/6)) for a in range(19)]
                seat.tube(q,.012,stone,6)
        poses=[origin+out*.112+X*(j-1)*s*.331 for j in range(3)]
        lettering(cameo,g,'听雨桥',poses,.242,ink,-X*s)
        # A recessed edge cut below the parapet follows its true grade.
        y=SPAN+s*(HALFDECK-.091)
        for a in range(-6,6):
            start,end=a*1.239,(a+1)*1.239
            def at(x,v,d):
                z=top(start)+(top(end)-top(start))*(x-start)/(end-start)
                return V((x,y+s*d,z+v))
            for z in (.133,.192,.625,.689):
                depth=.11 if z<.2 else .084
                rail.rod(at(start+.12,z,depth),at(end-.12,z,depth),.009,dark,6)
            if a in [-2,-1,0,1]:
                for sign in (-1,1):
                    x=(end+start)*.5+.196*sign
                    ring=[at(x+.139*cos(j*TAU/28),.404+.18*sin(j*TAU/28),.007) for j in range(29)]
                    rail.tube(ring,.033,stone,9)
    seat.finish('听雨桥 · 合拢石题额',g,.007)
    cameo.finish('听雨桥 · 石刻填墨',g)
    rail.finish('听雨桥 · 压线与漏圈',g)
