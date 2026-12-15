"""Wet coursed revetments, staggered stone landings and mooring timbers."""
from math import pi,sin,cos
from random import Random
from meshkit import Mesh,V,X,Y,Z,TAU,group
from palette import finish
from .village import Lot,HOUSES


def build(g,m,revision):
    tones=[(.125,.137,.131),(.213,.209,.186),(.274,.265,.238),(.187,.195,.198),(.145,.135,.129)]
    m['bank']=[finish('驳岸石 · '+str(i),c,.478) for i,c in enumerate(tones)]
    m['wet']=[finish('浸润石 · '+str(i),tuple(v*.566 for v in c),.294) for i,c in enumerate(tones)]
    m['slate']=[finish('铺地 · '+str(i),tuple(v*1.31 for v in c),.351) for i,c in enumerate(tones)]
    m['shoe']=finish('桩头 · 锻铁',(.054,.032,.018),.445,.54)
    landing={
        (-1,3):(-.11,-1,1.556),(-1,7):(-.5,-1,1.125),
        (1,4):(-.2,1,1.247),(1,8):(.4,1,1.126),(-1,10):(.28,1,.984)}
    for side in HOUSES:
        for i in HOUSES[side]:
            b=Lot(side,i)
            rng=Random(921+b.seed)
            bank,pavers,stairs,posts=Mesh(),Mesh(),Mesh(),Mesh()
            half=b.span*.5
            for j,z in enumerate([-.415,-.102,.169,.392,.658,.936]):
                dz=[.303,.19,.225,.26,.277,.163][j]
                xx=-half
                while xx<half:
                    end=min(half,xx+rng.uniform(.516,1.334))
                    if end+.21>half:end=half
                    a=rng.uniform(.113,.163)
                    bank.block(((xx+end)*.5,-.04,z),(end-xx-.009,a,dz-.009),rng.choice(m['wet' if j<4 else 'bank']))
                    xx=end
            for j in range(7):
                xx=-half
                while xx<half:
                    h=.156 if j==0 else .089
                    end=min(half,xx+rng.uniform(.735,1.552))
                    if end+.24>half:end=half
                    py=-.032+.39*j
                    pavers.block(((xx+end)*.5,py,1.101-h*.5+rng.uniform(-.002,.002)),
                                (end-xx-.007,.384,h),rng.choice(m['slate']))
                    xx=end
            b.place(bank.finish(b.prefix+'水脚 · 压岸石',g,.011))
            b.place(pavers.finish(b.prefix+'青石条与望砖',g,.007))
            def peg(x,y,z=1.308,wide=.112):
                centre=V((x,y,z))
                posts.rod((x-.021,y+.042,-.433),centre,(wide*1.14,wide),m['black'],12)
                for d in (.077,.323):
                    posts.rod(centre-Z*d,centre-Z*(d+.046),wide*1.061,m['shoe'],14)
                if z<1.:return
                wrap=[centre+V((cos(j*TAU/13)*wide*1.071,sin(j*TAU/13)*wide*1.071,-.116-.0024*j))
                      for j in range(54)]
                posts.tube(wrap,.014,m['rope'],6)
            if b.key in landing:
                centre,s,depth=landing[b.key]
                low=-.265
                for k in range(9):
                    height=1.102-(8-k)*.164
                    period=.325
                    x=centre+s*(k-4)*period
                    y=-.143-depth*.5
                    mat=rng.choice(m['wet'] if k<5 else m['bank'])
                    stairs.block((x,y,(height-.158-.54)*.5),(.324,depth-.016,height-.158+.54),mat)
                    stairs.block((x,y,height-.082),(.318,depth+rng.uniform(.032,.092),.164),mat)
                x=centre+s*1.841
                stairs.block((x,-depth*.5-.105,.382),(.758,depth+.042,1.266),rng.choice(m['bank']))
                stairs.block((x,-depth*.5-.11,1.059),(.826,depth+.154,.095),rng.choice(m['slate']))
                peg(x+s*.203,-depth-.278,1.41)
                peg(centre-s*1.397,-depth-.315,.816,.083)
                if b.key==(-1,3):
                    peg(centre-s*1.631,-depth-.338,.652,.062)
                    peg(centre-s*1.591,-depth-.441,.713,.051)
                b.place(stairs.finish(b.prefix+'河埠 · 入水八级',g,.013))
            elif i in (3,6,9):
                peg(-half+.477,-.382,1.57)
                peg(-half+.685,-.444,1.27,.078)
            if b.gallery:
                edge=b.front-b.jetty-.77*b.gallery
                from .gallery import stations
                xs=stations(b) if revision>=30 else [(k/5-.5)*(b.w-.18) for k in range(6)]
                for k,x in enumerate(xs):
                    mat=m['bank'][1 if k%2 else 0]
                    posts.block((x,edge,.804),(.27,.285,.692),mat)
                    posts.block((x,edge,1.132),(.293,.316,.126),m['cap'])
                    if edge<.11:
                        posts.block((x,edge-.052,.303),(.33,.387,1.189),mat)
            b.place(posts.finish(b.prefix+'系舟 · 桩与墩',g,.003))
