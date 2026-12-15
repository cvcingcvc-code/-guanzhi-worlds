"""Stools and a tray for the empty shop, skin-on bamboo and curved aspidistra leaves."""
from random import Random
from math import pi,sqrt,cos,sin
from meshkit import Mesh,V,X,Y,Z,TAU
from palette import finish
from .tea import ware


def foliage(m):
    m['leaf']=[finish('湿叶 · '+str(i),v,.365) for i,v in enumerate([
        (.017,.053,.022),(.043,.099,.032),(.063,.121,.021),(.044,.104,.056),(.103,.153,.042)])]
    m['clay']=finish('釉陶 · 黑褐',(.056,.026,.015),.316)
    m['soil']=finish('盆栽 · 湿土',(.019,.009,.004),.841)


def plant(k,m,p,r,h,rng,ware_mat):
    pot=V(p)
    ware(k,m,p,r,h,ware_mat,False)
    k.rod(pot+Z*.846*h,pot+Z*h*.901,r*.582,m['soil'],24)
    for j in range(23):
        a=TAU*j*.61803
        start=pot+(Y*cos(a)+X*sin(a))*r*rng.uniform(.15,.494)+Z*h*.892
        d=Y*sin(a)+X*cos(a)
        other=Z.cross(d)
        length=rng.uniform(1.676,3.874)*r
        rise=length*rng.uniform(.872,1.469)
        spread=length*rng.uniform(.304,.913)
        fall=spread*rng.uniform(.64,1.37)
        width=rng.uniform(.125,.208)*r
        rows,vein=[],[]
        for t in [0,.16,.281,.43,.566,.716,.822,.916,1.]:
            q=start+d*(spread*t*t)+Z*(rise*t-fall*t*t*t)+other*.069*length*t
            w=width*(.089+sin(pi*t)**1.57+.027*sin(j))
            rows.append([q-other*w-Z*.24*w,q+Z*w*.098,q+other*w-Z*.31*w])
            vein.append(q+Z*.106*w)
        k.strip(rows,rng.choice(m['leaf']),False,True)
        k.tube(vein,[r*(.013-.011*u/8) for u in range(9)],m['leaf'][4],4)


def furniture(k,m,p,w,d,h,stool=False):
    origin=V(p)
    for s in (-1,1):
        x=s*(w*.5-.064)
        for t in (-1,1):
            y=t*(d*.5-.067)
            base=origin+X*(x+.023*s)+Y*(y+.014*t)
            top=origin+X*x+Y*y+Z*(h-.061)
            k.rod(base,top,(.023,.027),m['stile'],8)
            k.rod(base,base+Z*.029,.027,m['hinge'],8)
            if s>0:
                for z in (.133,h-.104):
                    k.block(origin+Y*y+Z*z,(2*x+.023,.042,.046 if z==.133 else .067),m['panel'])
            if t>0:
                k.block(origin+X*x+Z*(h-.093),(.036,2*y,.063),m['panel'])
                k.block(origin+X*(x+s*.016)+Z*.101,(.042,2*y+.024,.026),m['stile'])
    k.block(origin+Z*(h-.041),(w-.042,d-.034,.043),m['stile'])
    count=3 if stool else 5
    for j in range(count):
        k.block(origin+Y*((.5+j)/count-.5)*d+Z*(h-.015),(w,d/count-.002,.03),m['panel'])


def terrace(b,g,m):
    foliage(m)
    rng=Random(b.seed+451)
    v,plants,tea=Mesh(),Mesh(),Mesh()
    z=1.102
    plant(plants,m,(-2.12,-.514,z),.252,.461,rng,m['sage'])
    plant(plants,m,(-1.784,-.735,z),.156,.271,rng,m['clay'])
    plant(plants,m,(2.696,-.246,z),.204,.285,rng,m['jar'])
    c=V((1.802,-.339,z))
    furniture(v,m,c,1.024,.482,.741)
    furniture(v,m,c+V((.254,-.477,.0)),.481,.308,.413,True)
    top=c+Z*.744
    v.block(top+Z*.023,(.679,.297,.046),m['oil'])
    for s in (-1,1):
        v.block(top+X*s*.326+Z*.052,(.021,.303,.039),m['lath'])
        v.block(top+Y*s*.134+Z*.052,(.676,.019,.039),m['lath'])
    centre=top+Z*.046+X*.034
    ware(tea,m,centre,.079,.103,m['tea'],False)
    tea.turn(centre,[(.077,.081),(.062,.098),(.054,.107),(.01,.119),(.001,.121)],m['tea'],22)
    tea.ball(centre+Z*.121,(.016,.016,.014),m['jar'],11,7)
    tea.tube([centre+V((.092*cos(pi*j/22),0,.047+.157*sin(pi*j/22))) for j in range(23)],.008,m['joint'],8)
    tea.tube([centre+X*x+Z*a for x,a in [(-.051,.042),(-.083,.051),(-.112,.094),(-.136,.108)]],
             [.027,.021,.011,.012],m['tea'],9)
    for i in range(3):
        q=top+V((-.228 if i==0 else .229,.069 if i==2 else -.058,.049))
        tea.turn(q,[(.018,.0),(.019,.01),(.031,.017),(.038,.046),(.039,.051),
                    (.035,.05),(.028,.024),(.001,.011)],m['porcelain'],22)
        tea.turn(q,[(.038,.038),(.039,.042)],m['blue'],22)
    b.fit(v,'雨歇 · 榉木凳与茶托',g,.003)
    b.fit(tea,'雨歇 · 提梁壶与三盏',g)
    b.fit(plants,'阶前 · 一叶兰',g)
