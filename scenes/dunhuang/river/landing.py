"""A first glimpse of the next scene's hall beyond the low central river valley."""
from math import sin,cos,pi
from random import Random
from ..within import court
from ..within.colour import Palette,bez
from ..within.pool import lily
from .stroke import Mesh,V,X,Z,line,steps


def build(sc,ink,preview):
    m=Palette(preview)
    lilies(sc,ink,m)
    court.hall(ink.group,m,'水殿 · 山口',0.,30.2,.663,.404,tiers=1,kind='hall',fine=not preview)
    k=Mesh()
    # Six shallow steps and a pair of curving handrails meet the water.
    for j in range(6):
        p=V((0.,27.434+.207*j,.059+j*.11))
        k.block(p,(1.294,.228,.132),m['coral'])
        k.block(p+Z*.049,(1.351,.241,.039),m['ivory'])
        for side in (-1.,1.):
            k.block(p+X*(side*.696),( .116,.229,.189),m['wine'])
    for side in (-1.,1.):
        a=V((side*.682,27.41,.139))
        b=V((side*.682,28.558,.714))
        k.rod(a,b,.05,m['ink'],7)
        k.rod(a+Z*.026,b+Z*.026,.045,m['gold'],7)
        for i in range(4):
            q=a.lerp(b,i/3.)
            k.rod(q,q+Z*.264,.044,m['wine'],6)
            k.ball(q+Z*.297,(.065,.065,.077),m['sun'],7,4)
        k.rod(a+Z*.232,b+Z*.232,.037,m['ink'],6)
        k.rod(a+Z*.249,b+Z*.249,.026,m['amber'],6)
    ink.put(k,'水殿 · 六级登临')


def lilies(sc,ink,m):
    # Hand-positioned groups with an open channel from the viewer to the steps.
    locations=(
        (-4.786,-7.543,.458,.594,True),(-.992,-3.14,.251,.398,False),
        (5.631,7.917,.384,.459,True),(6.958,14.541,.274,.396,False),
        (1.192,16.67,.374,.551,True),(-.964,21.964,.264,.331,False),
        (-1.769,25.447,.465,.647,True),(3.061,26.042,.349,.387,False),
        (1.793,27.63,.291,.516,True),(-2.757,27.533,.241,.317,False))
    g=Random(494)
    k=Mesh()
    for i,(x,y,r,h,white) in enumerate(locations):
        angle=1.127*i+.27
        flower=lily(m,ink.group,(x,y,.0),r,h,angle,sc,flower=True,white=white,
                    near=not m.preview and i in (0,2,4,6,7),moving=True)
        # At this distance the fine stalk can vanish. Widen the two existing brush
        # strokes along their centreline, keeping their original wind animation.
        tip=V((.115*r*cos(angle),.149*r*sin(angle),h))
        centres=bez([(0,0,-.062),(.124*r,-.153*r,h*.46),(-.081*r,0,h*.842),tip],7)
        for v in flower.data.vertices:
            if v.co.z<h-.018:
                p=min(centres,key=lambda q:(v.co-q).length_squared)
                v.co=p+(v.co-p)*min(3.4,.02/(.019*r))
        flower.data.update()
        for j in range(3):
            a=angle+1.99*j
            d=r*(1.27+.198*cos(j*4.677))
            size=r*g.uniform(.783,1.4)
            at=(x+cos(a)*d,y+sin(a)*d,0.)
            lily(m,ink.group,at,size,size*g.uniform(.27,.55),a-.59,sc,
                near=not m.preview and j==0,moving=j==0)
        for j in (0.,1.):
            q=.86+1.42*j
            path=[V((x+(1.87+.311*j)*r*cos(t+q),y+1.083*r*sin(t+q),.019))
                  for t in (pi*v for v in steps(19))]
            line(k,path,r*.043,ink('d7e2af' if j else '436f66'),i)
    for i in range(9):
        y=26.174+i*.192
        x=g.uniform(-1.53,1.86)
        path=[V((x+1.051*t-.641,y+.057*sin(2*pi*t),.028)) for t in steps(13)]
        line(k,path,.012,ink(('f7cb77','b0caae','e2a15f')[i%3]),i)
    ink.put(k,'莲影 · 微澜')
