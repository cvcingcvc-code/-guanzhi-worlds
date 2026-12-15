"""Ice suspended from the actual low point of a tile. No streak cards."""
from random import Random
from math import cos,sin
from meshkit import Mesh,X,Y,Z,group,TAU
from roof import Pitch
from palette import finish
from pigments import Surface


def freeze(seed=1765):
    glass=finish('檐冰 · 融结',(.605,.727,.762),.195)
    a=Surface(glass)
    bands=a.field(23.4,410,4,(.7,.7,3.23),.36)
    frost=a.field(227.,-158,2)
    fog=a.ramp(bands,[(.269,(.372,.524,.613)),(.711,(.858,.908,.923))],-646,465,'气泡与冰亮边')
    rough=a.mix(bands,frost,.416,-593,-349)
    a.complete(fog,rough,rough,.223,.00075,.247,.18)
    a.feed(a.bs,'Transmission Weight',.658)
    a.feed(a.bs,'IOR',1.312)
    a.feed(a.bs,'Coat IOR',1.328)
    inside=finish('冰心',(.537,.679,.816),.375)
    g=group('42 · 檐冰与水珠')
    rng=Random(seed)
    crystal,slush=Mesh(),Mesh()
    p=Pitch()
    n=round(p.length/.313)*2
    pitch=2*p.length/n
    def icicle(o,h,r):
        k=rng.uniform(0,TAU)
        lean=X*rng.uniform(-.026,.026)+Y*rng.uniform(-.032,.024)
        rows=[]
        for j in range(14):
            t=j/13
            taper=((1-t)**1.264*.926+.061)*r*(1.+.093*sin(5.462*j+k))
            mid=o-Z*h*t+lean*(h*t*t)+X*.00073*sin(6*t+k)
            rows.append([mid+(X*cos(q)+Y*sin(q))*taper*(.92+.108*cos(3*q+k)+.031*sin(j+q))
                         for q in [TAU*i/11 for i in range(11)]])
        crystal.strip(rows,glass,True,True)
        crystal.ball(mid-Z*.0012,(.0029,.0029,.0047),glass,9,6)
        if h>.081:crystal.rod(o-Z*.01,o-Z*(h*.687),(r*.284,.00071),inside,7)
    for i in range(n):
        s=pitch*(i+.5-n*.5)
        if abs(s)>37.:continue
        wind=.29*cos(1.481*s+.73)+.206*sin(2.29*s)
        if rng.random()>.278+wind:continue
        q=p.pt(s,-.254,-.073)
        L=.021+rng.random()**1.58*.165
        radius=rng.uniform(.0091,.014)+.041*L
        icicle(q,L,radius)
        if L>.083 and rng.random()<.767:
            for j in range(rng.randrange(1,4)):
                side=rng.choice((-1,1))
                m=side*rng.uniform(.013,.047)
                icicle(q+X*m+Z*(abs(m)*1.018)+Y*rng.uniform(-.016,.012),L*rng.uniform(.143,.671),radius*.582)
        slush.ball(q+Z*.006,(radius*1.371,.026,radius*.612),glass,11,6)
    crystal.finish('滴水 · 冰锥',g)
    slush.finish('滴水 · 凝珠',g)
