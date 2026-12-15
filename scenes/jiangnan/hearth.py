"""Sparse eave lights. All placements measured against the gallery beams of the saved houses."""
from meshkit import Mesh,V,Z,X,Y,group,lamp,bpy
from .village import Lot
from .firelight import paper


def chandlers():
    g=group('07 · 灯市')
    data=bpy.data.materials
    m={key:data[full] for key,full in [('lac','灯骨 · 黑漆'),('knot','绛穗'),('hoop','灯骨 · 旧黄铜'),
        ('joint','箍篾 · 淡竹'),('reed','箍篾 · 老竹'),('rope','竹篾'),('stile','旧杉 · 扇梃')]}
    m['silk']=[data['灯衣 · '+s] for s in ('蜜黄','浅杏','红笺')]
    for side,i,x,r,z,hue,power,reach in [
        (1,3,1.827,.181,2.922,2,42.74,.33),
        (1,4,-1.627,.152,3.046,0,19.527,.17),
        (-1,3,-2.162,.172,3.211,1,21.11,.186),
        (-1,6,-2.232,.133,3.328,2,17.357,.22),
        (1,6,-1.869,.167,2.923,1,27.316,.29),
        (-1,9,.715,.158,3.143,0,16.04,.257)]:
        b=Lot(side,i)
        y=-b.jetty-b.gallery*.77
        start=V((x,y,b.split-.149))
        tip=start-Y*reach
        p=V((x,tip.y,z))
        k,w,rod=Mesh(),Mesh(),Mesh()
        eye=paper(k,w,p,r,2.36*r,m,hue)
        rod.rod(start+Y*.041,tip-Y*.073,.024,m['stile'],10)
        rod.rod(eye,tip,.008,m['rope'],6)
        rod.ball(tip,.029,m['hoop'],9,6)
        b.fit(rod,'挑灯 · 悬臂',g)
        b.fit(k,'挑灯 · 褶纸',g).visible_shadow=False
        b.fit(w,'挑灯 · 竹丝',g).visible_shadow=False
        lamp(g,b.prefix+'檐下',b.point(*p),(1.,.257 if hue==2 else .396,.091),power,r*1.01)
    # Put the warmth on the adjacent wall and on the wet edges of the stone sill.
    for side,i,j,power in [(1,3,1,11.7),(-1,4,0,8.4),(1,6,1,17.2),(-1,6,2,6.21)]:
        b=Lot(side,i)
        x=(b.w-.406)*(j-1)/3
        start=b.point(x,-.207,2.581)
        lamp(g,b.prefix+'隔扇余光',start,(1.,.417,.124),power,1.429,target=b.point(x,-1.86,1.61))
