"""Tapered winter boughs. Keep snow only on the upward side of flatter stretches."""
import random
from meshkit import *

def tree(g,M,origin,scale,seed,mirror=1,far=False):
    rng=random.Random(seed)
    trunk=Mesh()
    snow=Mesh()
    def twig(start,direction,length,r,depth):
        d=V(direction).normalized()
        pts=[start]
        count=6 if depth>2 else 4
        for j in range(count):
            d=(d+V((rng.uniform(-.31,.31),rng.uniform(-.36,.36),rng.uniform(-.16,.26)))).normalized()
            pts.append(pts[-1]+d*(length/count)*rng.uniform(.74,1.2))
        radii=[r*(1-(.64 if depth else .93)*j/count) for j in range(count+1)]
        trunk.tube(pts,radii,M['far' if far else 'bark'],9 if r>.086 else 5)
        if not far and r>.018:
            for j in range(count):
                a=pts[j]
                b=pts[j+1]
                v=(b-a).normalized()
                if abs(v.z)>.88 or rng.random()<.12:
                    continue
                up=(Z-v*v.z).normalized()
                a=a+up*radii[j]*.89
                b=b+up*radii[j+1]*.89
                snow.tube([a,a.lerp(b,.37)+Z*.013*scale,b],
                          [radii[j]*.57,radii[j]*.759,radii[j+1]*.568],M['snow'],6)
        if depth<1:
            return
        for j in range(3 if depth>1 else rng.choice([2,3])):
            t=(count if not j else count-1 if j==1 else rng.randint(1,count-2))
            ang=rng.random()*TAU
            v=(pts[t]-pts[t-1]).normalized()
            v=(v*(1.25 if not j else .46)+V((cos(ang),sin(ang),rng.uniform(-.34,.93)))).normalized()
            twig(pts[t],v,length*rng.uniform(.51,.8),r*rng.uniform(.36,.56),depth-1)
    def pt(x,y,z):
        return V(origin)+V((x*mirror,y,z))*scale
    main=[pt(0,0,0),pt(-.15,-.06,.85),pt(-.06,.19,1.73),pt(-.22,.16,2.72),
          pt(-.07,.23,3.31),pt(-.49,.27,4.36),pt(-.38,.45,5.41),pt(-.64,.49,6.06)]
    trunk.tube(main,[x*scale for x in (.52,.427,.34,.321,.293,.21,.157,.097)],
               M['far' if far else 'bark'],13)
    for j in range(8):
        t=j*TAU/8
        trunk.tube([main[1],pt(cos(t)*.342,sin(t)*.342,.212),pt(cos(t)*.816,sin(t)*.816,.027)],
                   [.145*scale,.167*scale,.044*scale],M['bark'],7)
    for j,(i,a,b,h,length,r) in enumerate([(3,1,-.3,.72,2.31,.192),(3,-1,-.6,.44,2.46,.194),
        (4,.12,1,.7,2.26,.148),(5,-1,.4,.82,2.08,.16),(5,-.35,-1,1,2.01,.143),
        (6,1,.18,.32,2.38,.151),(6,.85,-.18,1.42,1.82,.121),(7,-.48,-.23,1.16,2,.104),
        (7,.55,.9,.84,1.61,.097)]):
        twig(main[i],(a*mirror,b,h),length*scale,r*scale,2 if far else 4)
    trunk.finish('远树 · '+str(seed) if far else '冬树 · 盘枝 '+str(seed),g)
    if not far:
        snow.ball(pt(0,0,.12),(1.06*scale,.92*scale,.31*scale),M['snow'],12,6)
        snow.finish('枝头雪 · '+str(seed),g)

def garden(g,M,back):
    for x,y,h,seed,sign in [(-5.58,-10.32,1.32,79,1),(9.5,-7.1,1.04,25,-1),
                             (-10.5,-2.7,.845,91,1),(11.3,-13.3,1.39,154,-1)]:
        tree(g,M,(x,y,.05),h,seed,sign)
    rng=random.Random(171)
    for j in range(20):
        x=rng.uniform(6.7,23.1)*(-1 if j%2 else 1)
        tree(back,M,(x,rng.uniform(3,19),.02),rng.uniform(.81,1.49),j+500,1,True)

def flakes(g,M,cfg):
    rng=random.Random(cfg['seed']+49)
    # The entire swept volume exists before the take. No resampling or respawning per frame.
    for layer in range(7):
        B=Mesh()
        for i in range(cfg['snow_count']//7):
            x=rng.uniform(-15,14)
            y=rng.uniform(-23.3,2.1)
            if y>-4.8 and abs(x)<9.45:
                continue
            z=rng.uniform(.02,18)
            r=rng.uniform(.005,.017)*(1.72 if layer==0 else 1)
            p=V((x,y,z))
            k=len(B.v)
            B.v.extend([tuple(p+di*r) for di in (X,Y,-X,-Y,Z*1.31,-Z*1.31)])
            for j in range(4):
                b=k+(j+1)%4
                B.face((k+j,b,k+4),M['flake'])
                B.face((k+j,k+5,b),M['flake'])
        obj=B.finish('飘雪 · 风层 %02d'%layer,g,center=False)
        obj['weather']=True
        obj.visible_shadow=False
        obj.visible_diffuse=False
        obj.visible_glossy=False
        phase=rng.uniform(0,TAU)
        for frame in list(range(1,cfg['last'],12))+[cfg['last']]:
            t=(frame-1)/cfg['fps']
            obj.location=(.249*t+.195*sin(1.42*t+phase),.202*cos(t+phase),-(.744+.092*layer)*t)
            obj.keyframe_insert('location',frame=frame)
        for fc in obj.animation_data.action.fcurves:
            for kf in fc.keyframe_points:
                kf.interpolation='BEZIER' if fc.array_index!=2 else 'LINEAR'
