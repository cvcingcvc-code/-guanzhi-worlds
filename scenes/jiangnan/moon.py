"""The arch is built from individual radial voussoirs, with rough backing and a stepped saddle."""
from math import pi,sin,cos,sqrt
from random import Random
from meshkit import Mesh,V,X,Y,Z
from .blocks import RADIUS,SPAN,RISE,HALFDECK,CROWN,stamp
from palette import finish

spring=.218
thick=.396
step=.151
walk=1.084
pad=.563
reach=7.353
steps=19


def top(x):
    t=max(0.,min(1.,(abs(x)-pad)/(reach-pad)))
    return walk+(CROWN-walk)*(1-t**1.16)


def arch_point(a,r=0.):
    return ((RADIUS+r)*sin(a),spring+(RISE-spring+r)*cos(a))


def arch_x(z,r=0.):
    return (RADIUS+r)*sqrt(max(0.,1.-max(0.,(z-spring)/(RISE-spring+r))**2))


def pier_at(z):
    return pad+(reach-pad)*(max(0.,min(1.,(CROWN-z)/(CROWN-walk))))**(1/1.16)


def stone(mesh,points,front,depth,mat):
    # clockwise when seen in X,Z axes, so the extrusion travels towards +Y
    area=sum(x0*z1-z0*x1 for (x0,z0),(x1,z1) in zip(points,points[1:]+points[:1]))
    if area>0:points=points[::-1]
    stamp(mesh,[(x,front,z) for x,z in points],Y*depth,mat)


def build(g,m):
    rng=Random(2618)
    colors=[finish('桥石 · '+s,c,.66) for s,c in
            [('鱼肚',(.373,.344,.289)),('浅黛',(.218,.235,.238)),('潮青',(.147,.169,.16)),
             ('沙褐',(.288,.259,.221)),('霜白',(.425,.407,.36))]]
    dark=finish('石缝 · 湿泥',(.048,.053,.047),.86)
    ring,band,heart,fill=Mesh(),Mesh(),Mesh(),Mesh()
    first=SPAN-HALFDECK
    count=27
    # The back course spans behind the cut stone. Separate keystone projects at the crown.
    for k in range(count):
        a=pi*(k/count-.5)
        b=pi*((k+1)/count-.5)
        x,z=arch_point(a,thick-.041)
        u,h=arch_point(b,thick-.041)
        stone(heart,[(x,z),(x,top(x)-.079),(u,top(u)-.079),(u,h)],first+.122,2*HALFDECK-.244,dark)
        stone(heart,[arch_point(a,.021),arch_point(a,thick-.018),arch_point(b,thick-.018),
                    arch_point(b,.021)],first+.035,2*HALFDECK-.07,dark)
        key=k==count//2
        mat=colors[4] if key else rng.choice([colors[i] for i in [0,1,3,0,3,4]])
        width=HALFDECK+.089+rng.uniform(0,.021)+(.071 if key else 0.)
        ends=[a+.0011,b-.0011]
        aa,bb=ends
        outer=thick+(.047 if key else rng.uniform(-.005,.007))
        stone(ring,[arch_point(aa),arch_point(aa,outer),arch_point(bb,outer),arch_point(bb)],
              SPAN-width,width*2,mat)
        for r,d in [(.032,.044),(.368,.061)]:
            for s in [-1,1]:
                extra=.029 if r<.1 else .05
                stone(band,[arch_point(aa,r),arch_point(aa,r+d),arch_point(bb,r+d),arch_point(bb,r)],
                      SPAN+s*(width+.012)-extra/2,extra,mat)
    # Jamb blocks continue below water. The first vertical course shares the spring height.
    for side in [-1,1]:
        for level in range(3):
            z=spring-.371*(level+.5)
            ring.block((side*(RADIUS+thick*.5),SPAN,z),(thick,2.626,.363),colors[1])
        a=RADIUS+thick-.065
        stone(heart,[(side*a,-1),(side*a,top(a)-.109),(side*reach,walk-.109),(side*reach,-1)],
              first+.111,2*HALFDECK-.222,dark)
        heart.block((side*(RADIUS+.64),SPAN,-.417),(.979,2.328,1.251),dark)
    # Scribed cuts of the front masonry against both curves.
    for j in range(15):
        z0=spring+(j-3)*.303
        z1=z0+.303
        if z0>CROWN-.145:continue
        for side in [-1,1]:
            lo=arch_x(z1,thick+.001)
            hi=pier_at(z0+.12)
            if hi<lo:continue
            end=lo
            while end<hi:
                begin=end
                end=min(hi,end+rng.uniform(.58,1.26))
                if hi-end<.27:end=hi
                heights=[]
                for k in range(10):
                    z=z0+.006+.291*k/9
                    a=max(begin+.004,arch_x(z,thick+.006))
                    b=min(end-.004,pier_at(z+.112))
                    if b-a>.008:heights.append((a,b,z))
                if len(heights)<2:continue
                section=[(side*a,z) for a,b,z in heights]+[(side*b,z) for a,b,z in heights[::-1]]
                for s in (-1,1):
                    depth=rng.uniform(.135,.178)
                    stone(fill,section,SPAN+s*(HALFDECK-.132+depth*.5)-depth*.5,depth,
                          rng.choice([colors[k] for k in (1,1,2,3,0)]))
    heart.finish('桥心 · 叠砌承托',g)
    ring.finish('合拢石与券石',g,.008)
    band.finish('券眉与压线',g,.006)
    fill.finish('拱肩 · 顺砌围石',g,.003)
    rail,posts,tread=Mesh(),Mesh(),Mesh()
    tread.block((0,SPAN,CROWN-.097),(pad*2,2*HALFDECK,.194),colors[0])
    for sign in [-1,1]:
        for i in range(steps):
            a,b=[pad+(reach-pad)*(j/steps)**(1/1.16) for j in (i,i+1)]
            z=CROWN-(CROWN-walk)*(i+1)/steps
            tread.block((sign*(a+b)*.5,SPAN,z-.124),(b-a-.004,2.46,.248),rng.choice(colors[:2]))
    for s in [-1,1]:
        y=SPAN+s*(HALFDECK-.091)
        xx=[x*1.239 for x in range(-6,7)]
        for i,x in enumerate(xx):
            z=top(x)
            h=.905+(.084 if i in (0,6,12) else 0.)
            posts.block((x,y,z+h*.5-.081),(.207,.249,h+.178),colors[1])
            posts.block((x,y,z+h-.057),(.254,.294,.096),colors[0])
            posts.turn((x,y,z+h),[(.105,-.011),(.113,.029),(.073,.062),(.104,.097),(.111,.141),
                                    (.084,.197),(.051,.219),(.004,.232)],colors[0],16)
        for a,b in zip(xx,xx[1:]):
            def slab(z0,z1,width,mat,trim=.0):
                x0,x1=a+trim,b-trim
                section=[(x0,top(x0)+z0),(x0,top(x0)+z1),(x1,top(x1)+z1),(x1,top(x1)+z0)]
                stone(rail,section,y-width*.5,width,mat)
            slab(-.18,.102,.342,colors[0],.003)
            slab(.08,.229,.224,colors[1],.099)
            slab(.572,.733,.163,colors[0],.1)
            slab(.722,.783,.208,colors[0],.099)
            m0=(a+b)*.5
            for delta in (-.392,0,.392):
                x=m0+delta
                rail.block((x,y,top(x)+.415),(.121,.147,.465),colors[1])
    rail.finish('桥身 · 镂空扶栏',g,.012)
    posts.finish('望柱 · 石榴头',g,.013)
    tread.finish('桥面 · 缓台与雁齿',g,.009)
