"""Vermilion blossoms, hanging willow leaves and miniature groves along the river."""
from math import pi,cos,sin
from random import Random
from .stroke import Mesh,V,X,Y,Z,steps,line,bands
from .banks import BARS
from .water import edge

LEAVES=('173e3c','255951','438366','689f72','9abb77')
WARM=('683926','914931','bc7941','deaa65','ecce83')


def leaf(k,b,e,lift,width,m,curve=.08):
    """Give one painted leaf a shallow midrib and two unequal vanes."""
    control=(b+e)*.5+Z*curve
    a=b.lerp(control,.672)
    c=e.lerp(control,.672)
    t=lift*width
    k.strip([[b-.02*t,b+.02*t],[a-t*.86,a+t],[c-t*.75,c+t*.61],
             [e-.021*t,e+.021*t]],m)


def spot(k,ink,centre,size,c,lean=.0):
    # Six unequal sides cover one daub of colour.
    side=X+Y*lean
    r=size
    a=Z*r
    b=side*r
    k.strip([[centre-a-b*.56,centre-a+b*.44],
             [centre-b,centre+b],
             [centre+a-b*.39,centre+a+b*.58]],ink(c))


def flower(k,ink,p,r,phase,cream=False):
    c=('f8ddac','f3eed0') if cream else ('c44833','e97952')
    for j in range(5):
        a=phase+2*pi*j/5.
        u=Z*cos(a)+X*sin(a)+Y*.436
        v=Z*sin(a)-X*cos(a)
        m=p+u*(r*.686)
        top=p+u*r
        k.strip([[p-v*(r*.105),p+v*(r*.105)],
                 [m-v*(r*.386),m+v*(r*.386)],
                 [top-v*(r*.184),top+v*(r*.184)]],ink(c[j%2]))
    spot(k,ink,p-Y*.044*r,r*.298,'f2b759')


def canopy(k,ink,g,p,w,h,blue=False):
    """Broad leaf-shaped tree masses, with accents on the shaded face."""
    c=LEAVES if not blue else ('1c3944','235363','357076','498986','6ba38c')
    lean=g.uniform(-.443,.524)
    ring=[]
    for t in steps(11)[:-1]:
        a=t*2*pi
        wave=1.+.146*sin(3.*a+.2)+.097*cos(5.*a+2.*lean)
        q=cos(a)*wave*(1.-.301*sin(a))
        ring.append(V((q*w+.126*w*sin(a)*lean,lean*q*w,sin(a)*h*wave)))
    rows=[]
    for r,z in ((.036,.66),(.783,.53),(1.,.0),(.895,-.135),(.776,-.36),(.57,-.49),(.035,-.62)):
        rows.append([p+v*r+V((.0,w*z,.21*h*(1.-r))) for v in ring+[ring[0]]])
    bands(k,rows,[ink(c[j]) for j in (0,1,0,1,2,3)])
    for j in range(6):
        q=g.uniform(-.634,.661)
        spot(k,ink,p+V((q*w,w*(lean*q-.698),g.uniform(-.357,.537)*h)),
             w*g.uniform(.045,.165),c[g.choice((1,3,4))],lean)


def root(index):
    s,y,L,w,h,c=BARS[index]
    return V((edge(s,y)+s*.574*w,y,h-.032))


def breeze(ob,weights,phase,dx,cycle):
    """Wind displacement grows with distance below each branch attachment."""
    ob.shape_key_add(name='初')
    sway=ob.shape_key_add(name='东风')
    sway.slider_min=-1.
    assert len(sway.data)==len(weights)
    for p,u in zip(sway.data,weights):
        q=.678+.263*sin(2.3*p.co.x+phase)
        p.co.x+=u*dx*q
        p.co.y+=u*dx*.325*cos(4.27*p.co.x+phase)
        p.co.z+=u*u*dx*.098
    for frame in [*range(1,216,8),216]:
        t=2.*pi*frame/cycle+phase
        sway.value=.682*sin(t)+.226*sin(t*1.74+.277)
        sway.keyframe_insert('value',frame=frame)


def willow(ink,index,height):
    g=Random(index*131+105)
    k,tips=Mesh(),Mesh()
    p=root(index)
    s=-BARS[index][0]
    inward=X*s
    weights=[]
    reach={8:.886,13:.678}.get(index,1.)
    def local(q,y,z):
        drift=.094*sin(index*.683)*z*z+.049*sin(6.3*z)*z
        return p+height*(inward*(q+drift)*reach+Y*y+Z*z)
    trunk=[local(*q) for q in ((0.,0.,-.011),(.021,.0,.173),(.132,.014,.369),
           (.148,.018,.578),(.211,.036,.704),(.334,.098,.807),(.474,.081,.883))]
    k.tube(trunk,[height*x for x in (.058,.039,.036,.031,.024,.014,.002)],ink('63382b'),8)
    line(k,[q-Y*w*height for q,w in zip(trunk,(.052,.038,.036,.031,.024,.014))],
         height*.0069,ink('ac6c3b'),index)
    # Exposed roots join the tapering trunk to the bar.
    for j in (-1.,1.):
        k.tube([p+Z*(height*.088),local(.024*j,-.037,.039),local(j*.135,-.06,-.018)],
               [.084,.071,.018],ink('653927'),7)
    for j,(start,u,y,z) in enumerate(((2,-.21,.064,.64),(3,-.206,.015,.85),
            (3,.059,.167,1.039),(4,.24,.082,.949),(4,.516,-.021,.839),
            (3,.68,-.027,.71),(2,.48,-.054,.536),(5,.694,.096,.977))):
        b=trunk[start]
        end=local(u+g.uniform(-.093,.073),y,z+g.uniform(-.093,.077))
        arc=[]
        for t in steps(9):
            arc.append(b.lerp(end,t)+Z*(height*(.086*sin(pi*t)+.019*sin(pi*t*2)))+
                       inward*(.196*sin(pi*t*1.65)*sin(pi*t))+Y*(.081*sin(3.*t)))
        k.tube(arc,[height*(.018-.016*t) for t in steps(9)],ink('643e2b'),6)
        for h in range(4):
            first=len(tips.v)
            at=arc[6+h]
            head=at+inward*(height*(.056+.037*h))+Z*(height*g.uniform(-.036,.051))
            length=height*g.uniform(.218,.445)
            path=[]
            for t in steps(12):
                a=pi*.88*t
                drift=height*(.071*sin(a)+.052*t+.049*sin(5.*t+.47*j)*sin(t*pi))
                path.append(at.lerp(head,min(1.,t*4.))+X*drift-Z*(length*t**1.4))
            path[0]=at
            line(tips,path,.0187,ink('354e36'),h,end=.29,n=4)
            for ai in range(1,12):
                sign=1. if (ai+h)%2 else -1.
                q=path[ai]
                end=q+V((.129*sign+.079,g.uniform(-.085,.079),-.167*height*.31))
                leaf(tips,q,end,X,.061,ink(g.choice(LEAVES[1:])),.027)
            weights.extend(min(1.,max(0.,(at.z-u[2]-.025)/length)) for u in tips.v[first:])
    ink.put(k,'柳骨 · '+str(index))
    ob=ink.put(tips,'柳丝 · '+str(index),True)
    breeze(ob,weights,index,.355,g.randint(82,118))


def blossom(ink,index,h):
    g=Random(1041+index)
    p=root(index)
    inward=-BARS[index][0]*X
    k=Mesh()
    trunk=[p+Z*(h*z)+inward*(h*u)+Y*y for u,y,z in
           ((0.,0.,-.01),(-.032,.0,.142),(.079,.03,.314),(.104,.064,.491),
            (.191,.012,.63),(.143,-.044,.86),(.18,.02,.924))]
    k.tube(trunk,[h*q for q in (.057,.048,.045,.032,.024,.009,.004)],ink('5a3a2d'),7)
    for j,(x,z) in enumerate(((-.26,.518),(-.219,.74),(-.157,.891),(.057,.889),
                                (.189,.917),(.413,.822),(.592,.689),(.349,.551))):
        b=trunk[2+(j%3)]
        tip=p+inward*h*x+Z*h*z+Y*g.uniform(-.39,.418)
        middle=b.lerp(tip,.458)-Z*.115
        k.tube([b,middle,tip],[h*.023,h*.016,.006],ink('673828'),6)
        canopy(k,ink,g,tip,h*g.uniform(.096,.19),h*g.uniform(.087,.163),j%2==0)
        for m in range(4):
            c=tip+V((g.uniform(-.168,.16),-.122,g.uniform(-.109,.129)))*h
            k.tube([tip,c],[.021,.004],ink('763c29'),5)
            flower(k,ink,c,h*g.uniform(.021,.057),j+m*.443,m%3==0)
    ink.put(k,'春花 · '+str(index))


def understory(ink):
    k=Mesh()
    g=Random(217)
    for i,(s,y,L,w,h,c) in enumerate(BARS):
        for j in range(g.randint(4,8)):
            t=g.uniform(-.67,.71)
            yy=y+t*L
            q=g.uniform(.149,.89)*w
            if i==6 and t<.49:
                continue
            p=V((edge(s,yy)+s*q,yy,h-.037))
            r=g.uniform(.18,.491)
            if j%3:
                for l in range(6):
                    a=2*pi*l/6.+.57*t
                    end=p+V((cos(a),sin(a),g.uniform(.72,1.73)))*r
                    leaf(k,p,end,X+Y*.268,r*.178,ink(g.choice(LEAVES)),r*.69)
                if j%2==0:
                    flower(k,ink,end,.1,.15*j,False)
            else:
                for a in (-1,0,1):
                    u=p+V((a*r*.547,abs(a)*.032,.04))
                    dx=g.uniform(-.382,.43)
                    for l in range(4):
                        tip=u+V((dx+.436*cos(l*2.),.256*sin(l),g.uniform(.66,1.9)))*r
                        leaf(k,u,tip,X+Y*.317,r*.276,ink(g.choice(LEAVES)),r*.143)
                if g.random()<.45:
                    blossom_at=p+Z*r*1.423
                    line(k,[p,blossom_at],.011,ink('426049'))
                    flower(k,ink,blossom_at,.093,j+.482,True)
    ink.put(k,'溪畔 · 岸草')


def build(ink):
    for i,h in ((0,4.62),(8,4.33),(13,4.68)):
        willow(ink,i,h)
    for i,h in ((3,2.58),(7,2.92),(10,2.411),(12,1.94)):
        blossom(ink,i,h)
    understory(ink)
