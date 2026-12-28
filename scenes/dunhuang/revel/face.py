"""Shell-white, kohl, fluttering eyelids and a cloud-shaped bun. Measurements in mm."""
from math import sin,cos,pi,exp,sqrt
from .paint import (V, X,Y,Z, HAIR, HAIR2, SKIN, BLUSH, SHADE, PEARL,
                    RED, PEACH, SUN, GOLD, JADE, BROWN, RUST, OCHRE, ts, angles, ramp, blend, shape_keys)
from .dance import SIDES, BODY
from ..flight.head import section as portrait_section


def section(z):
    a,b,c = portrait_section(z)
    return a*.91, b*(1.023+.083*exp(-((z+51)/31)**2)), c*.926


def details(x,z):
    x = abs(x)
    def pad(a,b,u,v):
        return exp(-((x-a)/u)**2-((z-b)/v)**2)
    return (-12.4*pad(0,-12,12,32)-9.2*pad(0,-23,13,11.6)-5.1*pad(12,-27,7,7.8)
            +3.52*pad(32,5,24,15)-3.33*pad(32,16,24,9)-5.13*pad(39,-21,24,17)
            -4.6*pad(0,-56,27,18)-3.1*pad(2,-88,24,17)+1.91*pad(0,-71,24,7))


def front(x,z,h=0.):
    a,r,b = section(z)
    c = sqrt(max(0.,1.-(x/r)**2))
    y = .5*(a+b-(b-a)*c)+c*details(x,z)-h
    return V((x,y,z))*.001


def face(paint):
    p = paint.form('Head')
    rings, colours = [], []
    for t in ts(96):
        z = -112.+233.*t
        a,r,b = section(z)
        ring, tones = [], []
        for theta in angles(116):
            x,c = r*sin(theta),cos(theta)
            y = .5*(a+b-(b-a)*c)+max(0.,c)*details(x,z)
            ring.append(V((x,y,z))*.001)
            cheek = exp(-((abs(x)-49)/21)**2-((z+24)/14.5)**2)
            eye = exp(-((abs(x)-32)/26)**2-((z-4)/11)**2)
            jaw = ramp((-72.-z)/31.)
            tone = blend('fae4c3',BLUSH,max(0.,c)*(.97*cheek+.66*eye+.26*jaw))
            tones.append(tone)
        rings.append(ring)
        colours.append(tones)
    p.sheet(rings,lambda j,i:colours[j][i],loop=True,caps=True)
    for sign,_ in SIDES:
        s = sign
        p.oval((s*.079,-.001,-.017),(.015,.012,.027),SKIN,n=20,k=14)
        p.stroke([(s*.081,-.010,-.016),(s*.087,-.011,.002),(s*.093,-.009,-.009),
                  (s*.085,-.013,-.029)], [.0004,.0019,.0014,.00022],RUST,'ink',n=6)
    paint.finish(p,'蛤粉面')


def marks(paint):
    p = paint.form('Head','ink')
    for s,_ in SIDES:
        for dz, tint, radius in ((1.4,PEACH,3.9),(0,HAIR2,2.87)):
            q = ts(48)
            arch = [front(s*(11+48*t),19.4+10.9*sin(pi*t**1.23)-3.7*t+dz+1.27*s,.97-.27*dz)
                    for t in q]
            p.pipe(arch,[(.00012+.001*radius*sin(pi*t)**.62*(1.61-t),.00083) for t in q],
                   tint,axis=Z,n=8)
        p.pipe([front(s*(5+9.4*t),-32.+1.9*t+1.49*sin(pi*t),.74) for t in ts(20)],
               [.00016+.000849*sin(t*pi)**.61 for t in ts(20)],'b95c4b',n=5)
        p.pipe([front(s*(50+9.*t),-10+6.*t,1.) for t in ts(19)],
               [.00013+.00144*sin(pi*t)**.64 for t in ts(19)],RED,n=6)
        for j in range(2):
            p.oval(front(s*(54.+2.9*j),-12.2+2.1*j,.67),.00097,PEARL,n=6,k=4)
    # A line over one wing of the nose, picked up at the inner brow.
    path = [front(x,z,.91) for x,z in ((-12,21),(-9,17),(-7,10),(-7.,4),(-7.6,-8))]
    p.stroke(path,[.00088,.00087,.00064,.00051,.000076],'c58468',n=6)
    p.stroke([front(x,z,.94) for x,z in ((-9,-17),(-10,-22),(-9,-25),(-5,-27),(0,-26))],
             [.00012,.00062,.00074,.00059,.00013],SHADE,n=6)
    def edge(t):
        return -56.+3.71*(2*t-1)**2-.53*sin(pi*t)+.74*(2*t-1)
    def lip(t,v):
        x = 35*t-17.5
        weight = max(0.,sin(t*pi))**.61
        thick = 4.11+2.55*exp(-((abs(x)-5.8)/4.7)**2) if v>.5 else 6.13
        return front(x,edge(t)+(2*v-1)*thick*weight,.46+1.43*weight*abs(sin(2*pi*v)))
    p.sheet([[lip(t,v) for t in ts(48)] for v in ts(12)],
            lambda j,i:blend('e24834','831e23',ramp((j-2)/8.)))
    line = [front(t*43-21.5,edge((t-.5)*43/35+.5),.995) for t in ts(50)]
    p.pipe(line,[.00017+.00061*sin(t*pi)**.86 for t in ts(50)],'7e292a',n=6)
    p.pipe([front(-6.+10.*t,-59.6+.43*sin(pi*t),2.41) for t in ts(13)],
           [.00008+.00071*sin(t*pi) for t in ts(13)],'ffaf7a',n=5)
    p.pipe([front(18.*t-9.,-67.2+.75*(2*t-1)**2,.49) for t in ts(20)],
           [.000064+.00073*sin(pi*t)**.57 for t in ts(20)],'e4a37c',n=6)
    for s in (-1,0,1):
        p.stroke([front(s*1.,30,.87),front(s*5.,36,.88),front(s*7.,40+6*(s==0),.82)],
                 [.00024,.00251,.00014],RED,n=8)
    p.oval(front(0,26.2,.7),.00112,GOLD,n=8,k=5)
    paint.finish(p,'朱唇与花钿')


def glance(paint, f):
    k = paint.form('Head','ink')
    gaze = float(BODY(f)[9])
    open_ = 1.-.947*sum(exp(-.5*((f-j)/1.86)**2) for j in (17,81,137,205,257))
    for s,_ in SIDES:
        def shape(t):
            q = max(0.,sin(t*pi))**.872
            middle = 3.95*t-2.+1.26*s
            bottom = middle-3.9*q
            return bottom, bottom+10.42*open_*q
        def lid(t,u,h):
            low,high = shape(t)
            return front(s*(13.91+38.2*t),low+(high-low)*u,h)
        p = ts(34)
        k.sheet([[lid(t,y,.67) for t in p] for y in (0,.25,.5,.75,1.)],'ffefd3')
        # Iris darkens beneath the upper lid. The bottom edge follows the blink.
        pupil = .447+.164*s*gaze
        for rad, h, tint in ((.148,1.15,HAIR),(.099,1.46,'20161a')):
            iris = []
            for y in ts(6):
                band = []
                for t in ts(22):
                    u = 2*t-1
                    height = sqrt(max(0.,1.-u*u))
                    band.append(lid(pupil+rad*u,.562+.436*height*(2*y-1.),h))
                iris.append(band)
            k.sheet(iris,tint)
        k.oval(lid(pupil-.042*s,.67,1.82),(.00113,.00066,.00124*open_),PEARL,n=7,k=5)
        up = [lid(t,1,1.87) for t in p]
        k.pipe(up,[.00024+.00152*max(0.,sin(pi*t))**.55 for t in p],HAIR,n=7)
        k.pipe([lid(t,0,1.06) for t in p],
               [.00016+.00062*max(0.,sin(pi*t))**.59 for t in p],BROWN,n=6)
        k.pipe([front(s*(13.91+38.2*t),shape(t)[1]+4.2*sin(pi*t)+1.6,.81) for t in p],
               [.00019+.00047*sin(pi*t) for t in p],RUST,n=5)
        k.stroke([lid(.78,1,1.82),lid(.96,1,1.62),front(s*55.8,3.66+1.26*s,1.2),
                  front(s*59,6.2+1.26*s,.81)],[.00122,.0017,.00117,.00014],HAIR,n=7,steps=3)
    return k


def eyes(paint):
    parts = []
    for f,_ in paint.tracks:
        eye = glance(paint,f)
        if not parts:
            ob = paint.finish(eye,'回眸',animate=True)
        parts.append((f,eye.points))
    shape_keys(ob,parts,'顾盼')


def hair(paint):
    k = paint.form('Head','ink')
    def lock(theta,t,swell=0.):
        a = theta+.21*sin(theta+.71)*sin(t*pi)
        temple = ramp((abs(sin(a*.5))-.35)/.45)
        z0 = 56.+8.*sin(a*4.)**2-127.*temple
        z = z0+(120.-z0)*t
        v,r,w = section(z)
        d = 4.67+(.5+cos(theta*4.)*.104)*29.*sin(pi*t)**.86+swell
        return .001*V(((r+d)*sin(a),.5*(v+w)-(d+.5*(w-v))*cos(a),z+13.*t))
    k.sheet([[lock(theta,t) for theta in angles(160)] for t in ts(24)],
            lambda j,i:blend(HAIR,HAIR2,.47+.27*cos(i*2.35)),loop=True,caps=True)
    k.pipe([lock(a,0.,-.3) for a in angles(160)+[0.]],.00196,HAIR,n=6)
    for j,theta in enumerate(angles(44)):
        p = ts(19)
        k.pipe([lock(theta,t,.85) for t in p],
               [.00008+(.00027+.00043*(j%5==0))*sin(pi*t)**.74 for t in p],
               '60433b' if j%4==0 else '32242c',n=5)
    for s,_ in SIDES:
        k.stroke([(.05*s,-.066,.058),(.07*s,-.05,.041),(.079*s,-.035,.014),
                  (.075*s,-.034,-.008),(.072*s,-.043,-.012)],
                 [.003,.007,.004,.002,.00015],HAIR,n=7)
        k.stroke([(.068*s,.03,.04),(.088*s,.041,-.049),(.108*s,.066,-.092),
                  (.107*s,.09,-.115),(.092*s,.087,-.118)],
                 [.011,.009,.0057,.0028,.00026],HAIR,n=7)
    k.oval((-.017,.048,.126),(.069,.062,.059),HAIR,n=24,k=15)
    # A folded cloud of hair turns back on itself, held by a long pin.
    for j in range(11):
        u = j/10.
        path = []
        for t in ts(34):
            a = 2*pi*t+.8
            path.append((-.011-.064*cos(a)-.027*sin(a),
                         .037+.011*sin(2*a)+.045*(u-.5),.156+.062*sin(a)+.017*u))
        k.pipe(path,[.023-.012*abs(2*u-1)+.003*sin(t*2*pi) for t in ts(34)],
               HAIR if j%3 else HAIR2,n=8)
    for i in range(9):
        path = []
        for t in ts(52):
            a = .19 + pi*(1.07*t + .007*i)
            path.append((-.011-(.071-.0017*i)*cos(a)-.027*sin(a),
                         .0031+.011*sin(2*a)-.003*sin(pi*t),.156+(.068-.0017*i)*sin(a)))
        k.pipe(path,[.00009+.00072*sin(pi*t)**.71 for t in ts(52)],
               '5f4041' if i%4==0 else HAIR2,n=6)
    paint.finish(k,'云绾')


def comb(paint):
    k = paint.form('Head','gold')
    for z,r,c in ((.074,.0039,BROWN),(.079,.0026,GOLD),(.084,.0033,RED)):
        k.pipe([(.093*sin(a),-.098*cos(a),z+.007*cos(3.*a)) for a in angles(56)+[0.]],r,c,n=7)
    for i in range(-6,7):
        a = i*.2
        k.oval((.094*sin(a),-.103*cos(a),.082+.007*cos(3*a)),.0022,PEARL,n=7,k=5)
    for j in (-2,-1,0,1,2):
        scale = 1.52 if j==0 else .81
        theta = .49*j
        origin = V((.096*sin(theta),-.103*cos(theta),.093+.014*(j==0)))
        u = V((cos(theta),sin(theta),0))
        d = u.cross(Z)
        for a in angles(8):
            arm = u*cos(a)+Z*sin(a)
            other = u*sin(a)-Z*cos(a)
            k.oval(origin+arm*.0117*scale,(.0059*scale,.0021,.0114*scale),
                   SUN if j%2==0 else JADE,axes=(other,d,arm),n=9,k=6)
            k.oval(origin+arm*.019*scale+d*.002,.00173,PEARL,n=7,k=4)
            k.pipe([origin+d*.003,origin+arm*.015*scale+d*.002],.00063,OCHRE,n=5)
        k.oval(origin+d*.002,.0082*scale,BROWN,n=16,k=10)
        k.oval(origin+d*.006,.0064*scale,RED,n=14,k=9)
        k.oval(origin+d*.012,.0027*scale,SUN,n=8,k=5)
    k.pipe([(-.133,.034,.112),(.127,.024,.168)],.00236,GOLD)
    for s in (-1,1):
        base = V((s*.117,.025,.14+s*.026))
        k.oval(base,.0091,JADE,n=15,k=10)
        for i in range(3):
            c=base+V((s*(.018+.007*i),-.002,.012*(i-1)))
            k.stroke([base,c+Z*.002,c+V((s*.006,0,-.011))],[.0019,.0034,.0003],GOLD)
    paint.finish(k,'缀珠花冠')
    for s,name in SIDES:
        e=paint.form('Ear.'+name,'gold')
        e.oval((0,0,0),.0086,RED)
        e.oval((0,-.004,0),.0059,SUN)
        c=V((s*.01,-.001,-.018))
        e.ring(c,.012*X-.006*s*Y,.016*Z,.00283,BROWN,sections=22,n=7)
        e.ring(c-Y*.0015,.012*X-.006*s*Y,.016*Z,.00174,GOLD,sections=22,n=6)
        e.oval(c-Z*.039,(.0061,.0058,.012),JADE)
        e.pipe([c-Z*.015,c-Z*.033],.00167,GOLD,n=6)
        for j in range(3):
            e.oval(c-Z*(.016+.0051*j),.00312,PEARL,n=7,k=4)
        paint.finish(e,'耳珰 '+name,animate=True)


def build(paint):
    face(paint)
    marks(paint)
    eyes(paint)
    hair(paint)
    comb(paint)
