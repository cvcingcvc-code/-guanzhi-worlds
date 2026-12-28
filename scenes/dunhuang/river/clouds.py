"""Cloud scrolls travel behind the first two ranges. The amber disc sits on the horizon."""
from math import pi,cos,sin
from scenes.dunhuang import stage
from .stroke import Mesh,V,X,Y,Z,rgb,steps,line,flat,bands


def disc(ink):
    k=Mesh()
    centre=V((-2.31,62.,12.31))
    ring=[X*cos(t*2*pi)+Z*sin(t*2*pi) for t in steps(88)]
    rows=[[centre+r*d for d in ring] for r in (.006,2.117,2.24,2.369,2.437)]
    bands(k,rows,[ink(c) for c in ('d76b40','efa355','ffd996','ebaa64')])
    ink.put(k,'朱轮 · 日华')


def curl(k,ink,centre,sign,r,offset=0.):
    def tip(t):
        a=pi*(.49+2.65*t)
        v=r*(1.013-.94*t)**1.27
        return centre+(X*(sign*1.08*cos(a))+Z*sin(a))*v+Y*(.018*t)
    top=tip(.0)
    lead=[]
    for t in steps(31):
        lead.append(top+X*(sign*r*(1.-t)*5.671)+Z*(r*(.269*sin(pi*t*2.+offset)*(1.-t)-.657*(1.-t)**1.4)))
    pts=lead[:-1]+[tip(t) for t in steps(45)]
    for i,(c,w) in enumerate((('b8734a',.29),('fff0c6',.225),('ebcd92',.096))):
        ribbon=[p-Y*(.087*i*r) for p in pts]
        line(k,ribbon,r*w,ink(c),offset,n=6)
    tail=[p-Z*(.572*r*sin(pi*t)**.777) for p,t in zip(lead,steps(31))]
    flat(k,tail,.183*r,Z,ink('f6e2bf'),offset)


def sky(sc,ink):
    stage.sky(sc,rgb('e9cea1'),1.).cycles.sampling_method='NONE'
    disc(ink)
    for j,(x,y,z,r,s) in enumerate(((-6.24,39.,8.31,.702,-1),(7.,36.,6.84,.572,1),
                                  (17.2,38.,8.8,.872,-1),(-21.,41.,11.78,1.04,1),
                                  (28.,43.,11.38,1.11,-1),(1.5,53.,14.15,.896,1))):
        k=Mesh()
        c=V((x,y,z))
        curl(k,ink,c,s,r,.573*j)
        curl(k,ink,c+X*(s*1.87*r)-Y*.27-Z*(.713*r),s,r*.663,2.16)
        for i in range(2):
            span=(15.+2.*cos(j))*(1.-.162*i)
            path=[c+X*(span*(t-(.071 if j==0 else .21))*s)+Y*.163+
                  Z*(r*(.925+.347*i+.271*sin(t*6.)+.426*t)) for t in steps(44)]
            flat(k,path,.137 if i else .267,Z,ink(('fff0cd','dfaa71')[i]))
        ob=ink.put(k,'长风 · 卷云 '+str(j+1),True)
        for f,dx in ((1,0.),(216,1.8+.21*j)):
            ob.location.x=dx
            ob.keyframe_insert('location',frame=f)
