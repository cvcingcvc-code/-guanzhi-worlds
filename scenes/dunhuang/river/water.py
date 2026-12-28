"""The camera travels up a painted current. Widths are measured along world X."""
from math import cos,sin,pi
from random import Random
from .stroke import Mesh,V,X,Y,Z,steps,bands,line,flat


def midline(y):
    a=pi*y/24.
    return 4.43*sin(a)+.56*sin(2.*a)


def edge(side,y):
    w=4.58+.59*sin(.48*y+.86)+.331*cos(.952*y)+.22*sin(1.37*y+side)
    w+=side*(.36*sin(.593*y)-.074*cos(1.94*y))
    return midline(y)+side*w


def stream(ink):
    k=Mesh()
    yvals=[-26.+70*t for t in steps(341)]
    for s in (-1.,1.):
        def bed(y,t):
            a=midline(y)
            d=edge(s,y)-a
            q=t+.079*sin(1.42*y+s)*sin(t*pi)+.058*cos(.58*y)*sin(t*2*pi)
            return V((a+d*q,y,.0))
        stops=(0.,.531,.7,.813,.912,.941,.983,1.)
        bands(k,[[bed(y,t) for y in yvals] for t in stops],
              [ink(c) for c in ('588d89','639e92','75afa0','90beaa','d9dfb9','8fbaa1','e9c385')])
        def shore(y,q,z):
            q*=1.+(.274*sin(1.97*y+s)+.291*cos(1.1*y))*min(1.,1.91/(.01+q))
            return V((edge(s,y)+s*q,y,z))
        levels=((0.,.0),(.031,.009),(.114,.026),(.131,.049),(.367,.078),
                (.497,.162),(.567,.178),(.915,.215),(2.,.25),(27.,.237))
        bands(k,[[shore(y,q,z) for y in yvals] for q,z in levels],
              [ink(c) for c in ('724733','c36a42','85412f','e6a55c','a75130','703f35','eace88','cfa970','e5cb9a')])
    ink.put(k,'水石之间 · 两岸丹砂')
    # Ripples grow and retreat along the bends without translating a whole picture.
    g=Random(814)
    for band in range(3):
        k=Mesh()
        for j in range(15):
            y=g.uniform(-12.,38.)
            x=midline(y)+g.uniform(-2.99,2.99)
            span=g.uniform(1.06,2.77)
            offset=g.uniform(-.39,.36)
            for i in range(g.randrange(2,4)):
                trail=[V((x+span*(v-.5)+.13*i,
                        y+.22*i+offset*sin(pi*v)+.073*sin(8.8*v+i*.36),.011+.002*i)) for v in steps(26)]
                flat(k,trail,.066 if i else .084,Y,ink(('e4e4bd','acceae','3d7d7b')[i]),.9*j)
        for j,(y,x0,r) in enumerate((
                (-5.64,1.241,.891),(5.82,-1.38,.84),(11.2,.73,.96),
                (17.71,-1.65,.76),(22.83,1.44,.98),(27.48,-1.24,.8))):
            if j%3!=band:
                continue
            for i in (0,1):
                pts=[]
                for u in steps(46):
                    a=pi*(.32+3.45*u)+.16*i
                    q=r*(1.-.892*u)
                    pts.append(V((midline(y)+x0+q*cos(a)*1.119,y+q*sin(a)+.125*i,.031+i*.005)))
                line(k,pts,.033 if i==0 else .023,ink(('ede9c2','2e6f73')[i]),phase=i+1.411*j)
        ob=ink.put(k,'水行 · 涌波 '+str(band+1),True)
        ob.shape_key_add(name='初')
        ebb=ob.shape_key_add(name='溪水下行')
        for p in ebb.data:
            dy=1.16+.43*band
            p.co.x+=midline(p.co.y-dy)-midline(p.co.y)
            p.co.y-=dy
        for f,v in ((1,0.),(216,1.)):
            ebb.value=v
            ebb.keyframe_insert('value',frame=f)
