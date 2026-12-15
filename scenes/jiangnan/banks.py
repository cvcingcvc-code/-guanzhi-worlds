"""Ribbon-leaved sweet flag taking root in wet coursing and at the foot of the landings."""
from math import sin,cos,pi
from random import Random
from meshkit import V,X,Y,Z,Mesh,group,bpy,TAU
from palette import finish
from .village import Lot
from .quay import LANDINGS


def fan(k,root,sz,rng,colors):
    # The leaf is folded along the midrib. The outer blades droop most.
    base=rng.random()*TAU
    for j in range(rng.randint(12,23)):
        angle=base+2.399*j+rng.uniform(-.203,.203)
        direction=X*cos(angle)+Y*sin(angle)
        normal=Z.cross(direction)
        lean=rng.uniform(.116,1.)
        length=rng.uniform(.618,1.174)*sz
        half=rng.uniform(.012,.025)*sz**.701
        attachment=root+direction*(.039*lean)+normal*rng.uniform(-.019,.019)
        rows=[]
        for n in range(8):
            t=n/7
            u=angle+.53*t**2
            side=Z.cross(X*cos(u)+Y*sin(u))
            p=attachment+direction*length*(.174*t+.787*lean*t**1.576)+Z*length*(t-.893*t**2.612*lean**1.467)
            w=half*(1.-.997*t**3.31)
            rows.append((p-side*w,p+direction*(w*.39),p+side*w))
        k.strip(rows,rng.choices(colors,(2,4,6,6,4,3,1,2))[0],False,True)


def plant():
    g=group('46 · 汀草')
    colors=[bpy.data.materials['垂柳 · 叶'+str(i)] for i in range(7)]
    colors.append(finish('菖蒲 · 旧叶',(.248,.137,.041),.52))
    for key,(centre,sign,depth) in LANDINGS.items():
        b=Lot(*key)
        rng=Random(257+b.seed)
        k=Mesh()
        for x,y,z,h in [
            (centre-sign*1.174,-.144,.017,.476),(centre-sign*1.351,-.175,-.046,.325),
            (centre-sign*1.683,-.129,.256,.243),(centre+sign*2.307,-.179,.014,.432),
            (centre+sign*2.196,-depth-.226,.033,.316),
            (centre+sign*1.371,-.149,.936,.194),
            (centre+sign*.837,-.15,.768,.124),
            (centre+sign*.648,-depth-.168,.116,.19)]:
            fan(k,V((x,y,z-.045)),h*rng.uniform(.74,1.29),rng,colors)
        for n in range(2,7):
            x=centre+sign*(n-3.5)*.325
            fan(k,V((x,-depth-.181,1.102-(8-n)*.164-.047)),rng.uniform(.066,.138),rng,colors)
        b.place(k.finish(b.prefix+'石缝菖蒲',g))
    for side,i,clusters in [(-1,4,[(-1.871,.34),(1.787,.467)]),(1,3,[(.446,.281),(-1.078,.436)]),
                            (-1,6,[(-1.314,.48),(.47,.551)]),(1,7,[(1.41,.58)])]:
        b=Lot(side,i)
        rng=Random(799+b.seed)
        k=Mesh()
        for x,h in clusters:
            for j in range(6):
                fan(k,V((x+rng.uniform(-.528,.499),-.14,rng.choice((-.032,.261,.038)))),
                    h*rng.uniform(.294,1.),rng,colors)
        b.place(k.finish(b.prefix+'斜岸水草',g))
