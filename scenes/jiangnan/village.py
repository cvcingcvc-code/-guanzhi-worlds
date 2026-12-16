"""Frontages along the water. Individual lots use a bank tangent and an inward vector."""
from math import pi,sin,cos,sqrt
from random import Random
from meshkit import Mesh,V,X,Y,Z,group
from .blocks import Bay,QUAYS,stamp

# Eave above water, setback from quay, depth, width correction, size of upper-floor gallery.
HOUSES={
    -1:{1:(5.83,1.86,5.9,-1.08,.88),2:(6.46,.86,4.63,-.43,.69),
        3:(7.62,2.42,6.81,-.83,1.35),4:(4.33,1.51,5.08,-.91,.0),
        6:(7.87,.82,5.92,-.54,1.06),7:(5.93,1.23,5.29,-1.57,0),
        8:(4.44,1.69,5.5,-.69,0),9:(7.53,1.21,5.36,-.83,1.03),
        10:(6.21,1.23,4.86,-.72,0),11:(7.41,.92,5.71,-.77,.86)},
    1:{1:(4.37,1.43,6.1,-1.14,0),2:(7.12,1.84,5.15,-.67,.72),
       3:(5.92,.61,5.42,-.81,.94),4:(7.32,1.91,4.94,-1.3,.66),
       6:(6.93,.52,6.19,-.54,.51),7:(4.12,1.57,4.27,-1.28,.0),
       8:(7.13,.814,4.86,-.59,.89),9:(5.48,.86,4.33,-.91,.56),
       10:(4.56,1.88,5.4,-.67,0),11:(6.31,.72,4.38,-1.2,.36)}
}
# The sides of a few gables are raised above the adjoining roofs.
FIREWALL={(-1,2):(-1,),(-1,3):(1,),(-1,6):(-1,1),(-1,8):(-1,),
          (1,2):(-1,1),(1,4):(1,),(1,6):(-1,1),(1,8):(1,),(-1,11):(-1,1)}


def town_plan():
    QUAYS[8:]=[(20.92,-2.63,8.51),(26.71,-1.96,8.08),(32.27,-4.27,6.12),
               (39.,-9.44,2.34),(48.,-12.8,-2.38),(69.,-11.4,-.41)]


class Lot(Bay):
    def __init__(self,side,i):
        super().__init__(side,i)
        self.key=side,i
        self.h,self.front,self.depth,extra,self.gallery=HOUSES[side][i]
        self.w=self.span+extra
        self.jetty=.365 if self.h>5.4 and self.gallery else 0.
        self.rise=self.depth*.264
        self.floor=1.081
        self.split=4.051 if self.h>=6.65 else 3.67
        self.two=self.h>5.24
        self.wings=FIREWALL.get(self.key,())
        self.prefix=('西' if self.side<0 else '东')+str(i)+' · '
        self.seed=(int(self.side>0)+3)*108+i*23

    def point(self,x,y,z):
        return self.pt(x,y+self.front,z)

    def fit(self,mesh,part,g,bevel=0.):
        ob=mesh.finish(self.prefix+part,g,bevel)
        if ob:
            ob.location.y+=self.front
            self.place(ob)
        return ob

    def height(self,q,xx=0):
        return (
            self.h+.077+self.rise*(1.-q/(.5*self.depth))*(1.-.358*q/(.5*self.depth))
            +.118*(abs(xx)/(.5*self.w))**3*(2*q/self.depth)**2)


def party(b,shell,roof,m,x):
    w=.236
    reach=b.depth*.5
    # Stepped firewall follows the eave line, with short horizontal tile returns.
    for side in (-1,1):
        for j,(lo,hi,z) in enumerate([(0,.25,1.),(.25,.61,.743),(.61,1.09,.448)]):
            a,d=sorted([reach+side*reach*lo,reach+side*reach*hi])
            h=b.h+b.rise*z+.625
            shell.block((x,(a+d)*.5,(h+b.h-.4)*.5),(w,d-a,h-b.h+.4),m['wall'])
            roof.block((x,(a+d)*.5,h-.105),(.317,d-a+.036,.081),m['stone'])
            roof.block((x,(a+d)*.5,h+.014),(.438,d-a+.104,.143),m['tile'])
            if j:
                roof.block((x,reach+side*reach*hi,h-.236),(.31,.221,.25),m['tile'])


def slab_roof(b,shell,roof,m,revision):
    # The undersides extend beyond the front plaster; the pitch eases at the eave.
    for s in (-1,1):
        off=b.w*.5
        half=b.depth*.5
        if s in b.wings:party(b,shell,roof,m,s*off)
        for i in range(5):
            q=half*i/5
            q1=half*(i+1)/5
            l=-off
            verts=[(l,half+s*q,b.h-.21),(l,half+s*q,b.height(q)-.121),
                   (l,half+s*q1,b.height(q1)-.121),(l,half+s*q1,b.h-.21)]
            stamp(shell,verts if s==-1 else verts[::-1],X*b.w,m['wall'])
        extra=(.79+b.gallery*.61+b.jetty if s==-1 else .54)
        span=half+extra
        for i in range(8):
            a,c=span*i/8,span*(i+1)/8
            start=-off-((-.036 if revision>=10 else .05) if -1 in b.wings else .252)
            end=off+((-.036 if revision>=10 else .05) if 1 in b.wings else .252)
            verts=[(start,half+s*a,b.height(a)-.16),(start,half+s*c,b.height(c)-.16),
                   (start,half+s*c,b.height(c)),(start,half+s*a,b.height(a))]
            stamp(roof,verts if s>0 else verts[::-1],X*(end-start),m['tile'])
    if revision>=3:return
    roof.rod((-b.w*.5-.32,b.depth*.5,b.height(0)+.033),(b.w*.5+.32,b.depth*.5,b.height(0)+.033),
             .136,m['tile'],12)


def simple_bay(b,mesh,m,upper,front,floor,ceiling,revision):
    spans=3 if b.w<6.78 else 4
    width=(b.w-.32)/spans
    height=ceiling-floor
    for j in range(spans):
        xx=(j-(spans-1)*.5)*width
        dh=height*(.53 if upper else .655)
        zz=floor+height*(.583 if upper else .472)
        mesh.block((xx,front-.08,zz),(width*.849,.123,dh+.237),m['timber'])
        face=window(b,j,upper,m) if revision>=9 else m['window']
        mesh.block((xx,front-.157,zz+.055),(width*.677,.047,dh-.063),face)
        for i in (-1,0,1):mesh.block((xx+width*i*.194,front-.188,zz+.055),(.04,.048,dh),m['timber'])


def build(b,g,m,revision):
    shell,roof,wood=Mesh(),Mesh(),Mesh()
    w,h,f,d=b.w,b.h,b.floor,b.depth
    floor_levels=[(False,.0,f,b.split if b.two else h)]
    if b.two:floor_levels.append((True,-b.jetty,b.split,h))
    for upper,front,floor,ceiling in floor_levels:
        shop=revision>=26 and b.key==(-1,4)
        if shop:
            from .shan import passage
            passage(b,shell,g,m)
            if revision>=27:
                from .tea import inn
                inn(b,g,m)
            if revision>=28:
                from .stalls import terrace
                terrace(b,g,m)
        else:shell.block((0,.5*(front+d),.5*(ceiling+floor)),(w,d-front,ceiling-floor),m['wall'])
        wood.block((0,front-.037,ceiling-.214),(w+.11,.246,.228),m['timber'])
        if upper:
            wood.block((0,-b.jetty-.066,floor+.114),(w+.124,.263,.196),m['timber'])
        if not shop:
            if revision>=29 and b.i<=8:
                from .shan import frontage
                frontage(b,g,m,upper,front,floor,ceiling)
            else:simple_bay(b,wood,m,upper,front,floor,ceiling,revision)
    shell.block((0,d*.5,f+.166),(w+.097,d+.095,.366),m['stone'])
    if b.gallery and revision>=30:
        from .gallery import gallery
        gallery(b,g,m)
    elif b.gallery:
        near=-b.jetty-b.gallery*.77
        wood.block((0,near*.5,b.split-.12),(w+.272,-near+.303,.21),m['timber'])
        wood.block((0,near,b.split+.71),(w+.08,.086,.104),m['timber'])
        for k in range(6):
            u=(k/5-.5)*(w-.18)
            head=b.height(.5*d-near)-.113
            wood.block((u,near,(head+f)*.5),(.132,.147,head-f),m['timber'])
            if k<5:wood.block((u+(w-.18)*.1,near,b.split+.351),((w-.18)/5-.162,.072,.464),m['timber'])
    slab_roof(b,shell,roof,m,revision)
    if revision>=3:
        from .blacktiles import cover
        cover(b,g,m,revision)
    if revision>=24:
        from .gables import gables
        gables(b,g,m)
    exterior=b.fit(shell,'粉墙与封火山墙',g)
    if revision>=25:exterior.color=(b.h/12.,1.,1.,1.)
    b.fit(wood,'檐廊与牖',g)
    b.fit(roof,'屋瓦与长脊',g)


def window(b,j,upper,m):
    chosen={
      (-1,2):[(0,2),(1,1)],(-1,3):[(0,1),(0,2)],(-1,4):[(0,0),(0,1)],
      (-1,6):[(1,1),(0,2)],(-1,7):[(0,1)],(-1,9):[(1,1)],
      (1,2):[(1,2)],(1,3):[(0,1)],(1,4):[(1,1)],(1,6):[(0,0),(0,1),(0,2)],
      (1,8):[(0,1),(1,2)],(1,10):[(0,0),(0,1)]}
    if (int(upper),j) in chosen.get(b.key,[]):
        return m['lit'][(b.seed+j+int(upper))%len(m['lit'])]
    return m['paper'][(b.seed+j+int(upper))%len(m['paper'])]


def village(g,m,revision):
    if revision>=26:
        from .shan import paints
        paints(m)
    if revision>=25:
        from .lime import plaster
        plaster(m)
    if revision>=9:
        from palette import finish
        m['lit']=[finish('温纸 · '+str(i),(.996,.352+.062*i,.081+.021*i),.63,0,p)
                  for i,p in enumerate((.526,.838,1.014,.347))]
        m['paper']=[finish('纱格 · '+str(i),c,.57)
                  for i,c in enumerate([(.139,.113,.084),(.071,.058,.043),(.223,.198,.153)])]
    if revision>=3:
        from .blacktiles import materials
        materials(m)
    for side in [-1,1]:
        for i in HOUSES[side]:build(Lot(side,i),g,m,revision)
