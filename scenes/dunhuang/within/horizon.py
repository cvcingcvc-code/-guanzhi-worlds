"""Layered mineral hills, a red sun and streaming three-colour clouds."""
from math import sin,cos,pi,exp
from random import Random

import numpy as np
from .colour import Mesh,X,Y,Z,V,path
from .colour import TWO,bez,thread,paint,beads
from ..stage import group
from ..earth import linear,place,curve,noise


def skywash(sc,m):
    nt=sc.world.node_tree
    bg=nt.nodes['Background']
    geo=place(nt,'NewGeometry',-1104,120)
    sep=place(nt,'SeparateXYZ',-851,120)
    nt.links.new(geo.outputs['Incoming'],sep.inputs[0])
    zenith=place(nt,'Math',-627,141)
    zenith.operation='MULTIPLY'
    nt.links.new(sep.outputs['Z'],zenith.inputs[0])
    zenith.inputs[1].default_value=-1.
    night=getattr(m,'night',False)
    stops=(((0.,'934839'),(.066,'a55c3b'),(.16,'343752'),(.29,'173246'),(.58,'0f1d34')) if night
           else ((0.,'e2b475'),(.19,'f0d2a0'),(.32,'d1c498'),(.499,'739d88'),(.793,'20505e')))
    hue=curve(nt,zenith.outputs[0],[(u,linear(c)) for u,c in stops],-357,142,'金霞与青霭')
    wash=noise(nt,geo.outputs['Incoming'],8.23,4.6,-542,-115,.532,.241)
    r=place(nt,'MapRange',-277,-167,'浅斑')
    nt.links.new(wash,r.inputs[0])
    r.inputs['To Min'].default_value=.7
    r.inputs['To Max'].default_value=1.18
    nt.links.new(r.outputs['Result'],bg.inputs['Strength'])
    nt.links.new(hue,bg.inputs[0])


def mountains(m,g):
    rng=Random(271)
    far=[]
    night=getattr(m,'night',False)
    tints=(('394461','434f6c','596780','234959','325f68','54747a',
            '193747','204856','385c61','2b2638','392837','724135') if night else
           ('b59c76','c0aa86','dbc895','7d9c86','83af97','acd1ac',
            '528c82','68a689','8bb295','efd399','c07b52','944532'))
    for j,colour in enumerate(tints):
        far.append(paint('岱色'+str(j),colour,flat=True))
    for i,(y,peak) in enumerate(((93.,35.),(69.,24.),(46.,16.),(31.,7.36))):
        k=Mesh()
        summits=[]
        x=-120.
        while x<120.:
            w=rng.uniform(8.,15.)*(1.23-i*.187)
            h=rng.uniform(.34,1.)*(.59 if abs(x)<13.+i*1.63 else 1.)
            summits.append((x,w,h,rng.choice((1,-1))))
            x+=w*rng.uniform(.968,2.1)
        def elevation(x):
            crest=max(h*exp(-abs((x-u)/(w*(1.+sign*.226*np.sign(x-u))))**1.8)
                      for u,w,h,sign in summits)
            return peak*(crest+.061*cos(.636*x)+.028*sin(1.13*x)+
                         .012*sin(2.6*x+.63*cos(3*x))+.14)
        rows=[]
        for j,t in enumerate((0.,.12,.368,.62,.79,.931,1.)):
            row=[]
            for q in range(561):
                x=q*.412-115.14
                u=x-.81*(1.-t)*sin(x*.48)
                z=-.784+(elevation(x)+.784)*t+(1.-t)*1.33*sin(.754*x+2.81*t)
                v=y-(1-t)*7.29+2.18*sin(.31*x+i)+.59*sin(.762*x)
                row.append(V((u,v,z)))
            rows.append(row)
        for j in range(len(rows)-1):
            k.strip(rows[j:j+2],far[[0,3,6,9][i]+(0,0,0,1,1,2)[j]],smooth=True)
        for idx,factor in ((-1,1.),(-2,.644),(-4,.45)):
            line=[v-Y*.162 for v in rows[idx]]
            path(k,line,.064*factor,m['brown' if i<2 else 'pine'],.14)
        k.finish('群峰 · '+str(i+1),g)
    if night:
        return
    sun=Mesh()
    c=V((-34.,100.,32.83))
    for j,(r,key) in enumerate(((10.41,'plaster'),(10.23,'ivory'),(9.99,'earth'),
                                (9.74,'sun'),(9.33,'red'),(9.10,'coral'))):
        center=c-Y*.07*j
        circle=[center+r*(cos(a*TWO/116)*X+sin(a*TWO/116)*Z) for a in range(116)]
        start=len(sun.v)
        sun.v.extend(circle)
        sun.face(tuple(range(start,start+116)),m[key])
    for j in range(80):
        p=c-.63*Y+(X*cos(TWO*j/80)+Z*sin(TWO*j/80))*9.61
        sun.ball(p,(.096,)*3,m['ivory'],5,3)
    sun.finish('日想 · 朝阳',g)


def curl(k,m,points,width,body,line,second='ivory'):
    """Vertical brush in the cloud's plane, narrower than its outline at the tip."""
    rows=[]
    for i,p in enumerate(points):
        n=i/(len(points)-1.)
        v=points[min(len(points)-1,i+1)]-points[max(0,i-1)]
        up=v.cross(Y).normalized()
        radius=width*(.027+.973*sin(n*pi)**.84)
        rows.append([p+up*(radius*x)+Y*(.067*radius*(x*x-1)) for x in (-1.,-.69,.69,1.)])
    for j,col in enumerate((line,body,second)):
        k.strip([r[j:j+2] for r in rows],m[col])
    path(k,[r[0]-.008*Y for r in rows],.026,m['brown'],.82)


def cloud(g,m,at,size,phase,inv,frames):
    k=Mesh()
    long='ivory' if phase%2 else 'sun'
    line='gold' if phase%2 else 'plaster'
    for j,(x0,z0,r) in enumerate(((-1.06,.146,1.113),(.291,-.128,.813),(1.29,.003,.541))):
        pts=[]
        for i in range(38):
            t=i/37
            h=pi*.5-(1.-t)*TWO*1.19
            arm=r*(.081+.919*t**1.029)
            pts.append(V((x0+arm*cos(h),-.076*j,z0+arm*sin(h))))
        a=pts[-1]
        pts+=bez([a,a+1.54*X*r,a+1.815*X*r-Z*1.482*r,
                  a+4.36*X*r-Z*.816*r],18)[1:]
        curl(k,m,pts,.242*r,long,line)
    for j in range(3):
        pts=bez([(-2.94+.133*j,-.36,-.21-.279*j),(-1.76,-.36,-1.24-.334*j),
                 (1.381,-.36,.43-.283*j),(3.21,-.36,-.454-.18*j)],20)
        p=pts[-1]
        pts+=bez((p,p+3.11*X-Z*1.18,p+5.27*X+Z*.316,
                  p+X*(8.65-j*.83)-Z*.911),24)[1:]
        curl(k,m,pts,.136-j*.029,long,line)
    ob=k.finish('云尾 · '+str(phase),g,center=False)
    ob.scale=((-size if inv else size),size,size)
    ob['dh_motion']=1
    for f in sorted(set(range(1,frames+1,6))|{frames}):
        t=(f-1)/24.
        p=V(at)+X*size*(.135*t+.121*sin(1.39*t+phase))+Z*.114*sin(t*.596+phase)
        ob.location=p
        ob.keyframe_insert('location',frame=f)


def build(sc,m):
    g=group('遥山 · 一水来处')
    skywash(sc,m)
    mountains(m,g)
    for j,(x,y,z,r,inv) in enumerate([(-29.,41.,16.6,2.,False),
                                      (27.,46.,17.31,1.67,True),
                                      (-13.25,22.4,14.48,.877,False),
                                      (23.2,19.67,10.48,.96,True),
                                      (5.74,35.1,18.02,.883,True),
                                      (-21.26,17.3,8.24,1.14,True)]):
        cloud(g,m,(x,y,z),r,j,inv,sc.frame_end)
