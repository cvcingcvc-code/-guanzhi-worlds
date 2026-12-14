"""Courtyard buildings and lightweight prototypes for linked repeats."""
from meshkit import *
from vaulted import canopy

def hall(g,m,name,w,d,height,bays,depth_bays,double,level,gable):
    # w and d use the outer column centres. floor is local z=0.
    r=height/26.92
    over=3.82*r
    e=10.03*r if double else 12.6*r
    body=Mesh()
    poles=Mesh()
    doors=Mesh()
    trim=Mesh()
    core=w-5*r
    core_d=d-5*r
    body.block((0,0,(e-1.08*r)/2),(core,core_d,e-1.08*r),m['red'])
    body.block((0,0,.44*r),(core+.29*r,core_d+.29*r,.88*r),m['stone'])
    def frame(width,depth,z,count,nside,first):
        for i in range(4):
            a,b,N,rot=[(width,depth,bays,0),(depth,width,nside,pi/2),
                       (width,depth,count,pi),(depth,width,nside,-pi/2)][i]
            normal=V((sin(rot),-cos(rot),0))
            axis=V((cos(rot),sin(rot),0))
            def loc(x,y,h):
                return normal*(b*.5+y)+axis*x+Z*h
            def box(x,y,h,L,D,H,M):
                trim.block(loc(x,y*r,z+h*r),(L,D*r,H*r),m[M],rot)
            for j in range(N):
                x=a*(j/N-.5)
                floor=0 if first else e+.55*r
                foot=loc(x,0,floor)
                poles.rod(foot,loc(x,0,z-1.34*r),(.544*r,.465*r),m['red'],12)
                if first:
                    poles.turn(foot,[(rr*r,zz*r) for rr,zz in [(.814,0),(.814,.25),(.68,.37),(.65,.51),(.553,.55)]],m['stone'],12)
                poles.rod(loc(x,0,z-2.83*r),loc(x,0,z-2.69*r),.538*r,m['gold'],12)
            for h,L,D,H,paint in [(-2.33,1.1,.75,.24,'wood'),(-1.91,1.2,.91,.71,'green'),
                                  (-1.54,1.39,1.24,.12,'gold'),(-1.35,1.52,1.33,.25,'wood'),
                                  (-.68,4.36,.72,.38,'green')]:
                box(0,1.6 if h>-.7 else 0,h,a+L*r,D,H,paint)
            if level:
                sets=3 if level==2 else 2
                for j in range(N*sets):
                    x=a*(j/(N*sets)-.5)
                    for k in range(3):
                        off=.25+k*.72
                        box(x,off/2,-1.25+.275*k,.44*r,off+.6,.29,'green' if k!=1 else 'wood')
                        box(x,off,-1.14+.27*k,(.79+.34*k)*r,.37,.231,'wood' if k!=1 else 'green')
                        if level==2:
                            for sign in [-1,1]:
                                box(x+sign*(.288+.16*k)*r,off,-1.02+.277*k,.217*r,.43,.175,'gold')
                if level==2:
                    for j in range(N*4):
                        box(a*((j+.5)/(N*4)-.5),.503,-1.9,r*.43,.072,.271,'teal')
            if not first or level==0 or i==2:
                continue
            # Windows sit behind the columns. Lintels, rails and stiles are separate solids.
            for j in range(N):
                span=(a-5*r)/N
                x=(j-(N-1)/2)*span
                tall=(e/r-3.11)*r
                opening=i==0 and abs(x)<a*.236
                h0=r*.25 if opening else r*1.43
                top=h0+tall-(h0-.22*r)
                hh=top-h0
                doors.block(loc(x,-2.482*r,h0+hh*.5),(span*.926,r*.13,hh),m['door' if opening else 'teal'],rot)
                parts=6 if level==2 else 4
                for k in range(parts+1):
                    xx=x+span*.879*(k/parts-.5)
                    doors.block(loc(xx,-2.387*r,h0+hh*.5),(.121*r,.156*r,hh),m['wood'],rot)
                for t in (0,.26,.78,1):
                    doors.block(loc(x,-2.365*r,h0+hh*t),(span*.96,.171*r,.143*r),m['wood'],rot)
                if level==2:
                    for k in range(1,12):
                        xx=x+span*.873*(k/12-.5)
                        doors.block(loc(xx,-2.391*r,h0+hh*.521),(.057*r,.071*r,hh*.50),m['wood'],rot)
                    for k in range(1,8):
                        doors.block(loc(x,-2.389*r,h0+hh*(.261+k*.064)),(span*.886,.082*r,.054*r),m['wood'],rot)
                    if opening:
                        for side in (-1,1):
                            doors.ball(loc(x+side*.29*r,-2.265*r,2.03*r),r*.128,m['gold'],9,5)
    frame(w,d,e,bays,depth_bays,True)
    body.block((0,0,e-.71*r),(w+2.31*r,d+2.31*r,.88*r),m['soffit'])
    if double:
        canopy(g,m,(0,0,e),w+2*over,d+2*over,12.43*r,name+' · 下檐',level,True)
        uw,ud=w-6.15*r,d-6.15*r
        high=16.22*r
        body.block((0,0,(e+high)/2),(uw-.17*r,ud-.17*r,high-e),m['red'])
        frame(uw,ud,high,bays,depth_bays,False)
        body.block((0,0,high-.72*r),(uw+2.55*r,ud+2.55*r,.934*r),m['soffit'])
        canopy(g,m,(0,0,high),uw+7.9*r,ud+7.9*r,height-high-1.32*r,name+' · 上檐',level,False,gable)
        if level:
            plaque=Mesh()
            for y,W,H,mat in [(-ud*.5-.76*r,4.92,2.04,'gold'),(-ud*.5-.835*r,4.61,1.77,'teal')]:
                plaque.block((0,y,12.88*r),(W*r,.137*r,H*r),m[mat])
            plaque.finish(name+' · 匾额留位',g)
    else:
        canopy(g,m,(0,0,e),w+2*over,d+2*over,height-e-1.2*r,name+' · 单檐',level,False,gable)
    body.finish(name+' · 殿身',g)
    poles.finish(name+' · 收分柱与柱础',g)
    doors.finish(name+' · 槅扇及槛窗',g)
    trim.finish(name+' · 梁枋与出挑',g)

def repeat(g,m,title,spots,w,d,height,bays,depth_bays=3,double=False,level=0,gable=True):
    # Linked data per part retains editability across distant roof groups.
    sample=group(title)
    hall(sample,m,title,w,d,height,bays,depth_bays,double,level,gable)
    originals=[(o,o.location.copy()) for o in sample.objects]
    for j,(x,y,z,angle) in enumerate(spots):
        rot=Matrix.Rotation(angle,3,'Z')
        for original,p in originals:
            if j:
                ob=original.copy()
                g.objects.link(ob)
            else:
                ob=original
            ob.rotation_euler[2]=angle
            ob.location=rot@p+V((x,y,z))
