"""A narrow white cascade threaded through the right-hand jade scarp."""
from math import pi,sin,cos
from random import Random
import numpy as np
from scipy.interpolate import PchipInterpolator

from .stroke import V,X,Y,Z,Mesh,bands,line,flat,steps
from .banks import coloured_stone

# X, Y, height and half-width. Stations were set by measuring the actual crest and ledge.
ROUTE=np.array([
    (11.79,24.13,5.02,.297),(11.43,23.796,4.875,.36),(11.14,23.40,4.832,.413),
    (10.91,23.15,4.45,.356),(10.74,23.06,3.83,.287),(10.48,22.85,3.31,.313),
    (10.12,22.67,3.018,.469),(9.46,22.22,2.88,.391),(9.23,21.94,2.68,.327),
    (9.08,21.72,2.14,.361),(8.88,21.59,.864,.419),(8.46,21.30,.456,.616),
    (7.69,20.74,.402,.622),(6.38,20.05,.419,.432),(5.86,19.795,.411,.387),
    (5.41,19.61,.053,.423),(5.17,19.57,.008,.735)])
LENGTH=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(ROUTE[:,:3],axis=0),axis=1))]
FLOW=PchipInterpolator(LENGTH/LENGTH[-1],ROUTE)
ACROSS=X*.539-Y*.842
LIFT=V((-.54,-.645,.54))


def at(t,q):
    x,y,z,w=FLOW(t)
    w*=1.+.087*sin(t*44.6+.35)
    return V((x,y,z))+ACROSS*(w*q)+LIFT*(.057*(1.-q*q))


def build(ink):
    k=Mesh()
    g=Random(391)
    along=steps(72)
    # Carry a shallow rock shelf under the wetter coloured bands to the crook of the river.
    for s in (-1.,1.):
        rows=[]
        for w,h in ((.0,.216),(.431,.084),(.642,.031),(.731,.008),(.982,.012),
                    (1.153,.017),(1.499,.028),(1.723,.034),(1.836,.123),(2.12,.89)):
            row=[]
            for t in along:
                off=w*(1.+.192*sin(t*22.+s)*sin(pi*t))
                p=at(t,s*off)-LIFT*h
                if w>1.:
                    p.z+=.072*sin(w*3.+34.*t)
                if w>2.:
                    p.z=-.118
                row.append(p)
            rows.append(row)
        bands(k,rows,[ink(c) for c in ('4b7465','699977','547964','afd5b8','598f76','2b6559',
                                        'a9b97c','527557','335851')])
    lanes=(-1.,-.743,-.63,-.483,-.33,-.147,.49,.69,.923,1.)
    bands(k,[[at(t,q) for t in along] for q in lanes],
          [ink(c) for c in ('376e6a','fbeac2','84bba9','a6d4c0','fff4d3','b9dcc5',
                             '85bfae','f8edc6','458379')])
    for j in range(9):
        a=g.uniform(.067,.84)
        width=g.uniform(.074,.145)
        off=g.uniform(-.89,.89)
        path=[at(a+width*t,off+.123*sin(t*pi))+LIFT*.015 for t in steps(12)]
        line(k,path,.024,ink(('fdf5d8','649886')[j%2]))
    for i in range(18):
        t=g.uniform(.329,.919)
        p=at(t,g.choice((-1.,1.))*g.uniform(1.436,2.06))
        r=g.uniform(.177,.48)
        coloured_stone(k,ink,g,p-Z*r*.678,r*.869,r*1.24,r,True)
    # Widening rings where the water meets the channel.
    for j in range(3):
        p=V((5.11,19.57,.024))
        pts=[p+V(((.632+.196*j)*cos(1.686*pi*t),(.375+.19*j)*sin(1.686*pi*t),0.))
             for t in steps(32)]
        line(k,pts,.031,ink(('f8edc6','9cd095','faf1c7')[j]))
    ink.put(k,'玉练 · 两折入溪')
    # Animate separate glints in material coordinates, holding the rock and banks still.
    for j,(a,b) in enumerate(((.056,.349),(.381,.748),(.731,1.))):
        def trail(u):
            c=a+u*(b-a)
            m=Mesh()
            for i in (-1.,1.):
                pts=[at(c+.073*t,i*.316+.13*sin(t*pi))+LIFT*.029 for t in steps(14)]
                flat(m,pts,.095*max(.01,sin(pi*u))**.57,ACROSS,ink('ffffe5'))
            return m
        ob=ink.put(trail(0.),'银波 · '+str(j+1),True)
        ob.shape_key_add(name='初')
        for i in range(1,11):
            key=ob.shape_key_add(name='流 '+str(i))
            for v,p in zip(key.data,trail(i/10.).v):
                v.co=p
            for f in range(-40+j*13,256,40):
                beat=min(i*4,39)
                for q,w in ((4*(i-1),0.),(beat,1.),(min(beat+4,40 if i==10 else 39),0.)):
                    key.value=w
                    key.keyframe_insert('value',frame=f+q)
