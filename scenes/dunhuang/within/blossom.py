"""A lotus in the morning. Each petal has a double curvature, veins and a basal hinge."""
from math import pi,cos,sin
from random import Random
from ..stage import group,camera,track
from .colour import V,X,Y,Z,TWO,Mesh,path,thread,bez,ease,paint
from .pool import key_sway,lily

ROOT=V((.72,-6.495,0.))
HEIGHT=.677
TIP=V((-.068,.012,HEIGHT))


def petal(m,shades,g,layer,j):
    k=Mesh()
    seed=layer*.734+j*2.39
    size=(.681-layer*.092)*(1.+.053*sin(seed*3.))
    broad=.41-.016*layer
    def surface(t,v):
        w=sin(pi*(t**.856))**.708
        curve=.108+.018*layer
        rise=-curve*w+.19*w*v*v+.061*t**5+.044*t*sin(3.8*t+seed)
        return size*V((t+.029*v*w,.04*t*sin(seed)+v*w*broad,rise))
    ts=(.001,.052,.128,.233,.394,.56,.72,.849,.925,.976,1.)
    rows=[[surface(t,v) for v in (-1.,-.732,-.478,-.202,0.,.202,.478,.732,1.)] for t in ts]
    for i,c in enumerate(((4,3,3,2,1,1,2,2,3,4),(3,2,1,1,0,0,1,2,3,3),
                          (4,2,1,0,0,0,0,1,2,2),(2,1,0,0,0,0,0,1,1,2))[layer]):
        k.strip(rows[i:i+2],shades[c],smooth=True)
    path(k,[q[0] for q in rows]+[q[-1] for q in rows[-2::-1]],.0062,m['wine'],.37,5)
    for v in (-.91,.91):
        path(k,[surface(t,v) for t in ts[1:]],.0043,m['sun'],.761,4)
    for v in (-.689,-.397,0.,.397,.689):
        for s in (-1,1):
            line=[surface(t,v*1.12*(1.-.267*t)) + Z*(.0017*s) for t in ts[1:-1]]
            path(k,line,.0028 if v==0 else .0019,shades[4] if v==0 else shades[3],.982,3)
    return k.finish(f'绽 · 第{layer+1}重 · {j+1}',g,center=False)


def bloom(sc,m,*,mini=False):
    g=group('一朵初开')
    for ob in sc.objects:
        if ob.name.startswith('莲华') and -3.61<ob.location.y<-3.17:
            ob.location.x+=2.35 if ob.location.x>0. else -1.76
    rng=Random(112)
    k=Mesh()
    stem=bez([(0,0,-.13),(-.079,-.042,.22),(.091,.071,.462),TIP])
    thread(k,stem,.025,m['pine'],m['green'],X)
    for i in range(7):
        phi=TWO*i/7
        u=cos(phi)*X+sin(phi)*Y
        v=Z.cross(u)
        pts=[TIP+u*.211*t-Z*.104*sin(t*pi*.9) for t in (0,.25,.5,.75,1.)]
        rim=[.079*sin(pi*j/4)*v for j in range(5)]
        k.strip([[q-w,q-.03*Z,q+w] for q,w in zip(pts,rim)],m['jade'])
        path(k,pts,.006,m['gold'],.972)
    center=TIP+Z*.123
    k.turn(center,[(.053,-.123),(.13,-.026),(.139,.006),(.116,.024),(.001,.029)],m['amber'],24)
    for i in range(37):
        a=TWO*i/37.
        u=cos(a)*X+sin(a)*Y
        q=TIP+.058*Z+.121*u
        end=TIP+rng.uniform(.173,.251)*Z+rng.uniform(.152,.189)*u
        path(k,bez([q,q+u*.031,q+u*.021+.111*Z,end],6),.006,m['gold'],.24)
        k.ball(end,(.011,.011,.021),m['sun'],7,4)
        if i%3==0:
            k.ball(center+Z*.028+u*.089,(.017,.017,.011),m['brown'],7,4)
            k.ball(center+Z*.034+u*.089,(.013,.013,.008),m['sun'],7,4)
    root=k.finish('莲房 · 逐风',g,center=False)
    root.location=ROOT
    key_sway(root,sc,.724,.044)
    shades=[paint('莲色 · '+str(j+1),h) for j,h in enumerate(
            ['fff1cf','ffdbb4','f6ae91','e57460','ad403c'])]
    for l,num in enumerate((11,9,7,6)):
        for j in range(num):
            angle=TWO*j/num+.35*l+rng.uniform(-.04,.04)
            ob=petal(m,shades,g,l,j)
            ob.parent=root
            ob['dh_motion']=1
            ob.location=TIP+Z*l*.023+(.135-.014*l)*V((cos(angle),sin(angle),0.))
            lag=rng.random()*.115
            accent=rng.uniform(-.081,.081)
            for f in sorted(set(range(1,sc.frame_end+1,4))|{sc.frame_end}):
                t=1.+(f-1)/143. if mini else (f-1)/(sc.frame_end-1.)
                opened=1. if mini else ease((t-.157-.071*l-lag)/(.572-.039*l))
                lift=1.372-((1.218-.271*l)+accent)*opened+.018*sin(11.23*t+angle)
                ob.rotation_euler=(.146*sin(l*3.11+j*.86)+.042*sin(angle-12.48*t),-lift,angle)
                ob.keyframe_insert('rotation_euler',frame=f)
    for j,(x,y,h,r) in enumerate(((-.408,-6.417,.173,.598),(1.66,-6.18,.178,.868),
                                  (.505,-5.785,.378,.759),(1.884,-6.71,.146,.466))):
        lily(m,g,(x,y,0.),r,h,.329+j*2.63,sc,near=True,moving=True)


def close(sc,g):
    def rail(t):
        a=ease(t*1.691-.141)
        b=ease((t-.29)*1.893)
        eye=(-1.934+3.065*t,-11.836+.912*t+.719*b,1.769+1.342*b+.512*sin(b*pi))
        target=(-2.552+1.268*t+1.966*a+.281*sin(pi*t),-8.15+1.655*a,
                .29+.397*a+.122*b-.047*sin(pi*t))
        return eye,target,.021*sin(4.53*t-.79)
    cam=camera(sc,g,'花底 · 随双鸳',*rail(0.)[:2],49)
    track(sc,cam,rail,step=3)
    for f in (1,47,94,144):
        cam.data.lens={1:43.,47:39.,94:53.,144:65.}[f]
        cam.data.keyframe_insert('lens',frame=f)
    sc.frame_set(1)
