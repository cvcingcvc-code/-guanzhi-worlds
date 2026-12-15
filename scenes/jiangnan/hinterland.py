"""Second courtyards and the small wharf far upriver, beyond the second bend."""
from math import pi
from random import Random
from meshkit import Mesh,X,Y,Z,V
from .blocks import stamp


def distant(g,m):
    rng=Random(13257)
    def row(x,y,rot,heights,label):
        k=Mesh()
        start=0
        for i,h in enumerate(heights):
            w=rng.uniform(4.21,7.314)
            d=rng.uniform(4.1,6.62)
            py=rng.uniform(.281,1.591)
            a,b=start,start+w
            mid=a+.5*w
            k.block((mid,py+.5*d,h*.5),(w,d,h),m['wall'])
            k.block((mid,py+.5*d,.334),(w+.01,d+.09,1.563),m['stone'])
            dz=.252*d
            rim=[(a,py,h-.1),(a,py+d,h-.1),(a,py+d*.5,h+dz)]
            stamp(k,rim,X*w,m['wall'])
            for s in (-1,1):
                edge=py+.5*d+s*(.5*d+.655)
                r=[(a-.081,edge,h-.361),(a-.081,py+d*.5,h+dz),
                   (a-.081,py+.5*d,h+dz+.145),(a-.081,edge,h-.216)]
                stamp(k,r if s<0 else r[::-1],X*(w+.162),m['tile'])
            k.rod((a-.22,py+.5*d,h+dz+.217),(b+.22,py+.5*d,h+dz+.217),.168,m['tile'],6)
            for z in ([2.614,h-1.45] if h>5.64 else [2.34]):
                k.block((mid,py-.097,z+1.13),(w,.248,.171),m['timber'])
                for j in range(3):
                    u=mid+(j-1)*.287*w
                    k.block((u,py-.036,z),(w*.26,.112,1.684),m['timber'])
                    warm=rng.random()<.086
                    for s in (-1,1):
                        k.block((u+.057*w*s,py-.12,z+.153),(.092*w,.084,1.02),
                                m['lit'][2] if warm else rng.choice(m['paper']))
            if i%3==1:
                k.block((a+.321,py+.75*d,h+.742),(.468,.479,2.803),m['stone'])
                k.block((a+.321,py+.75*d,h+2.08),(.598,.611,.176),m['tile'])
            start=b+.022
        k.block((start*.5,2.986,.257),(start,6.19,1.456),m['stone'])
        ob=k.finish(label,g,center=False)
        ob.location=(x,y,0)
        ob.rotation_euler.z=rot
    row(-20,57.94,-.124,[6.3,8.92,7.61,5.946,8.547,6.782,7.278,6.31],'转湾 · 北埠')
    row(19,-29.5,pi+.047,[7.16,6.11,4.36,7.88,8.126,6.61,6.05],'下塘 · 南岸')
    for side,heights in ((-1,[6.14,7.23,8.376,5.15,6.852,7.89,5.26,9.82,6.43,8.41,6.24,5.729]),
                         (1,[7.29,5.57,7.864,9.21,6.1,4.183,7.42,5.9,8.21,9.643,7.11,5.74])):
        row(side*17.7,11.7+side*31.,-side*pi*.5,heights,('东' if side>0 else '西')+' · 后街')
