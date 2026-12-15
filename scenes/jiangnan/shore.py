"""A boat hire's drying rail, reed baskets and hand-twisted mooring line."""
from math import pi,sin,cos
from random import Random
from meshkit import Mesh,V,X,Y,Z,TAU,group,bpy
from palette import finish
from .village import Lot
from .quay import LANDINGS
from .provisions import basket


def towel(k,m,start,reach):
    # Folds follow a wooden rail over the wash tub and spill around the bend.
    radius=.033
    cloth,trim=m['blue'],m['cotton']
    previous=None
    for j in range(58):
        u=j/57
        if j<=23:
            z=.328*(j/23-1)
            y=-radius
        elif j<=34:
            a=(j-23)*pi/11
            y=-radius*cos(a)
            z=radius*sin(a)
        else:
            z=-.245*(j-34)/23
            y=radius
        row=[]
        for i in range(37):
            x=i/36
            t=TAU*x
            fold=(.024*sin(3*t+.7*u)+.016*cos(t-.2)+.016*sin(5*t-.51*u))*max(0,-z)**.692
            pos=start+X*((x-.5)*reach+.026*z)+Y*(y+fold+.13*z*sin(t))
            pos.z+=z+.004*(1+sin(4*t+u))+.066*x*z
            row.append(pos)
        if previous:
            k.strip([previous,row],trim if j in (2,4,5,16,48,52) else cloth,False,True)
        previous=row


def goods():
    g=group('47 · 埠上人家')
    data=bpy.data.materials
    m={key:data[name] for key,name in [('reed','箍篾 · 老竹'),('joint','箍篾 · 淡竹'),('rope','竹篾'),
                                       ('wood','旧杉 · 扇梃'),('pin','桩头 · 锻铁')]}
    m['blue']=finish('蓝印 · 花布',(.012,.052,.094),.771)
    m['cotton']=finish('蓝印 · 棉线',(.452,.557,.513),.647)
    hemp=finish('苎麻缆',(.207,.115,.046),.723)
    citrus=[finish('柑'+str(j),color,.419) for j,color in enumerate(
        [(.433,.112,.011),(.782,.236,.014),(.461,.213,.028),(.636,.17,.005)])]
    for key in ((1,4),(-1,3)):
        b=Lot(*key)
        k,w,cord=Mesh(),Mesh(),Mesh()
        x,s,depth=LANDINGS[key]
        edge=x+s*1.841
        c=V((edge,-depth-.11,1.1065))
        if key==(-1,3):
            tub=c+Y*.745
            k.turn(tub,[(.012,.0),(.251,.0),(.304,.298),(.279,.303),(.224,.036),(.001,.036)],m['reed'],36)
            for j in range(26):
                a=j*TAU/26
                v=X*cos(a)+Y*sin(a)
                k.rod(tub+v*.252,tub+v*.305+Z*.298,.003,m['wood'],5)
            for z in (.079,.257):
                size=.255+.18*z
                k.turn(tub,[(size,z-.013),(size,z+.013)],m['pin'],36)
            for i in (-1,1):
                foot=tub+X*.341*i
                k.rod(foot,foot+Z*.822,.023,m['reed'],10)
                k.block(foot+Z*.033,(.079,.424,.066),m['wood'])
            p=tub+Z*.81
            k.rod(p-X*.427,p+X*.418,.025,m['joint'],10)
            towel(w,m,p+X*.041,.422)
            basket(k,m,c+Y*1.293,.195,.147)
        else:
            box=c+Y*.552
            basket(k,m,box,.266,.244)
            basket(k,m,c+Y*1.016+X*.099,.148,.266,False)
            rng=Random(3991)
            for n,r,z in [(12,.201,.232),(7,.126,.283),(3,.053,.326)]:
                for j in range(n):
                    t=j*TAU/n-.21*n
                    rad=rng.uniform(.045,.058)
                    k.ball(box+V((r*cos(t),r*sin(t),z+rng.uniform(-.014,.014))),(rad,rad,rad*.916),
                           rng.choice(citrus),11,7)
        pile=c+X*(s*.203)-Y*.168
        # Continue from the last existing turn above the water onto the bullnose of the quay.
        path=[pile+V((.126*cos(t),.126*sin(t),.128+.006*t)) for t in (TAU*j/21 for j in range(22))]
        catch=c-X*.056*s+Y*.204
        path.extend([c+V((.127,.008,.092)),c+V((.082,.091,.036)),c+V((.069,.182,.019))])
        for j in range(297):
            t=TAU*j/37
            r=.092+.00325*t
            path.append(catch+V((r*cos(t),r*.738*sin(t),.015+.003*sin(3*t))))
        cord.tube(path,.0091,hemp,7)
        b.place(k.finish(b.prefix+'扁担、盆箍与笸箩',g))
        b.place(w.finish(b.prefix+'蓝布手巾',g))
        b.place(cord.finish(b.prefix+'桩脚盘缆',g))
