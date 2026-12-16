"""Bent reed baskets, hemp lines and gathered cabin screens. Dimensions in metres."""
from math import cos,pi,sin
from random import Random
from meshkit import Mesh,TAU,V,X,Y,Z
from .skiff import arch,SHELTERS,plank
from palette import finish


def basket(k,m,base,r,h,handle=True):
    base=V(base)
    def profile(t):return r*(.734+.292*t+.069*sin(pi*t))
    count=32
    def here(a,t,d=0):
        return base+(X*cos(a)+Y*sin(a))*(profile(t)+d)+Z*t*h
    k.turn(base,[(.001,0),(.727*r,0),(profile(.52),h*.52),(1.012*r,h),
                 (.98*r,h),(.88*r,h*.5),(.681*r,.034*h),(.001,.034*h)],m['reed'],32)
    for j in range(count):
        a=TAU*j/count
        k.rod(here(a,0),here(a,1),r*.021,m['joint'],5)
    for i in range(14):
        t=.032+.068*i
        path=[here(j*TAU/count,t,(-1)**(i+j)*.023*r) for j in range(count+1)]
        k.tube(path,r*.029,m['rope'] if i%3 else m['joint'],5)
    for t in (.055,.898,1.):
        k.tube([here(j*TAU/count,t) for j in range(count+1)],.044*r,m['reed'],6)
    if handle:
        for t in [-.035,.035]:
            k.tube([base+X*(r*1.001*cos(pi*i/20))+Y*r*t+Z*(.85*h+.946*r*sin(pi*i/20))
                    for i in range(21)],.042*r,m['joint'],6)


def curtain(k,m,y,revision,hooks):
    # Side folds are tied back with a narrow ochre stripe, leaving a deliberate breathing gap.
    for s in (-1,1):
        def pt(t,u):
            half=.693
            edge=.016+.26*(sin(pi*t*.895+.367)**4)+.104*(1.-t)
            x=edge+(half-edge)*u
            z=.266+1.13*t-.248*(x/half)**3*t**6+.013*cos(u*26+.23)
            w=.032+.026*(t-.49)**2
            fold=y+w*(sin(44.1*u+.836*t)+.47*sin(17*u+1.3*t))
            if revision>=22:
                _,_,rise,inset,_=SHELTERS[1]
                edge=plank(fold/3.06,1)
                inside=edge.x-inset-.052
                top=edge.z+.015+(rise-.052)*max(0.,1.-(x/inside)**2)**.477
                z=.26+(top-.26)*t+.007*cos(u*26+.23)*(1-t)
            return V((s*x,fold,z))
        rows=[[pt(i/28,j/66) for j in range(67)] for i in range(29)]
        k.strip(rows,m['linen'],False,True)
        if revision>=23:
            hooks.tube(rows[-1],.0072,m['rib'],6)
            for q in rows[-1][::6]:
                # Rise to the inner curved hoop, which crosses the cabin at y = -0.321.
                p=plank(-.321/3.06,1)
                z=p.z+.015+(.935-.029)*max(0.,1.-(q.x/(p.x-.138-.029))**2)**.477
                hooks.rod(q,(q.x,-.321,z),.0047,m['joint'],6)
        for j in (0,4):
            k.tube([r[j]+Y*.003 for r in rows],.004,m['edge'],4)
        for t in (.027,.064):
            k.tube([pt(t,j/66)+Y*.005 for j in range(67)],.005,m['edge'],4)
        k.rod(pt(.426,0)+Y*.045,pt(.426,1)+Y*.052,.016,m['rope'],7)


def stage(g,m,revision):
    m['linen']=finish('蓝印花布 · 靛青',(.027,.087,.124),.762)
    m['edge']=finish('窗帘边 · 象牙',(.627,.546,.417),.772)
    m['lotus']=finish('藕尖 · 叶',(.072,.134,.027),.601)
    m['pomelo']=finish('果皮 · 姜黄',(.768,.221,.008),.541)
    k,drape,net,cargo=Mesh(),Mesh(),Mesh(),Mesh()
    hooks=Mesh()
    curtain(drape,m,-.261,revision,hooks)
    hooks.finish('船舱 · 吊帘绳',g)
    for idx,parent in ((0,1),(2,1)):
        a,b,rise,inset,col=SHELTERS[idx]
        _,_,r,inner,_=SHELTERS[parent]
        y=(b-.018 if idx==0 else a+.017)
        def line(rise,inset,offset):
            return [arch(y,j*pi/48,rise,inset,offset) for j in range(49)]
        drape.strip([line(r,inner,.0),line(rise,inset,-.018)],m['mat'])
    p=V((-.041,2.19,.46))
    basket(cargo,m,p,.228,.213)
    rng=Random(115)
    for i in range(13):
        a=i*TAU/10
        radius=.146 if i<10 else rng.uniform(.016,.091)
        q=p+V((radius*cos(a),radius*sin(a),.214+rng.uniform(-.035,.026)))
        if i>=10:q.z+=.062
        cargo.ball(q,(.058,.059,.049),m['pomelo'],10,6)
        leaf=q+Z*.051
        cargo.rod(leaf,leaf+Z*.008,.005,m['reed'],5)
        if i%2==0:cargo.ball(leaf+X*.028,(.044,.016,.008),m['lotus'],8,4)
    # A low mooring eye in the timber crosspiece, lashings, coiled free end.
    base=plank(1,1,-1)
    head=V((0,base.y-.169,base.z-.027))
    k.block(head,(.447,.134,.148),m['plank'][3])
    k.rod(head-Z*.084,head+Z*.146,.045,m['rib'],10)
    k.rod(head-X*.153+Z*.11,head+X*.153+Z*.11,.024,m['cleat'],10)
    net.tube([head+V((.056*cos(j*TAU/16),.056*sin(j*TAU/16),.078+.00127*j))
              for j in range(43)],.011,m['rope'],6)
    coil=[]
    for j in range(131):
        r=.13+.00079*j
        coil.append(V((.111+cos(j*TAU/20)*r,1.535+sin(j*TAU/20)*r*.86,.18+.004*sin(1.53*j))))
    net.tube(coil,.009,m['rope'],6)
    net.tube([coil[-1],(.03,1.237,.203),(-.266,1.343,.198),(-.429,1.547,.337),(-.57,1.852,.545),
              (-.524,2.137,.575),(-.446,2.406,.612),(-.321,2.682,.738),head+Z*.079],.016,m['rope'],8)
    for s in (-1,1):
        q=plank(.861,1,s,-.023)
        k.rod(q+Y*.063-Z*.164,q-Y*.056-Z*.148,.029,m['cleat'],9)
        eye=q-Z*.083
        k.tube([eye+X*s*.016+V((0,.059*cos(i*TAU/18),.051*sin(i*TAU/18))) for i in range(19)],
               .009,m['rivet'],6)
    drape.finish('船舱 · 布帘与挡风',g)
    k.finish('船首 · 系缆横桩与铜环',g,.003)
    net.finish('船首 · 麻绳',g)
    cargo.finish('渡口 · 一筐秋橘',g)
