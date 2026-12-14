"""North is +Y. The axis crosses the gate, bridges, terraces and upper court."""
from meshkit import *
from halls import repeat
from vaulted import canopy
from random import Random

def railing(mesh,m,a,b,step=2.12):
    a,b=V(a),V(b)
    length=(a-b).length
    n=max(1,round(length/step))
    angle=math.atan2(b.y-a.y,b.x-a.x)
    for j in range(n+1):
        p=a.lerp(b,j/n)
        key=tuple(round(v,3) for v in p)
        if not hasattr(mesh,'posts'):
            mesh.posts=set()
        if key in mesh.posts:
            continue
        mesh.posts.add(key)
        mesh.block(p+Z*.62,(.28,.28,1.24),m['stone'],angle)
        for z,w,h in [(.16,.366,.24),(.322,.316,.055),(1.075,.337,.056),(1.165,.358,.086)]:
            mesh.block(p+Z*z,(w,w,h),m['stone'],angle)
        mesh.turn(p,[(.22,1.16),(.16,1.26),(.115,1.30),(.194,1.43),(.152,1.50),(.0,1.56)],m['snow'],8)
    normal=V((-sin(angle),cos(angle),0))
    for z,w,h,M in [(.024,.137,.16,'stone'),(.18,.084,.414,'stone'),(.58,.121,.075,'stone'),
                    (.65,.062,.13,'stone'),(.774,.105,.115,'stone'),(.888,.10,.092,'snow')]:
        mesh.strip([[p+normal*dx+Z*(z+dz) for dx,dz in [(-w,0),(w,0),(w,h),(-w,h)]]
                    for p in [a,b]],m[M],True)
    for j in range(n):
        p=a.lerp(b,(j+.5)/n)
        for s in (-1,1):
            p0=p+Z*.39+s*.09*normal
            mesh.ball(p0,(.13,.13,.142),m['stone'],7,4)

def stairs(g,m):
    for i in range(3):
        base,stone=Mesh(),Mesh()
        h=2.7*(i+1)
        w,d=52-4*i,39-7.2*i
        base.block((0,0,h-1.37),(2*w,d*2,2.73),m['ashlar'])
        for z,a,b,mat in [(-2.48,.27,.42,'stone'),(-2.19,.1,.18,'stone'),(-.44,.13,.14,'stone'),
                          (-.235,.35,.31,'stone'),(-.044,.39,.088,'snow')]:
            base.block((0,0,h+z),(2*(w+a),2*(d+a),b),m[mat])
        for s in [-1,1]:
            railing(stone,m,(s*(w-.34),-d,h),(s*(w-.34),d,h))
            railing(stone,m,(s*(w-.34),d,h),(s*6,d,h))
            for a,b in [(10,25),(35,w-.34)]:
                railing(stone,m,(s*a,-d,h),(s*b,-d,h))
        for x,half in [(-30,5),(0,10),(30,5)]:
            for k in range(18):
                p=(x,-d-(k+.5)*.32,h-.15*k-.11)
                base.block(p,(half*2,.341,.22),m['ashlar' if k%3==0 else 'stone'])
                base.block((x,p[1]-.148,p[2]+.101),(half*2,.102,.039),m['snow'])
            for s in [-1,1]:
                x1=x+s*(half-.16)
                railing(stone,m,(x1,-d-5.76,h-2.7),(x1,-d,h),1.55)
                if x==0:
                    railing(stone,m,(s*2.66,-d-5.76,h-2.7),(s*2.66,-d,h),1.55)
        base.strip([[(-2.58,y,z),(2.58,y,z)] for y,z in [(-d-5.76,h-2.53),(-d,h+.15)]],m['snow'])
        # Stylised cloud scrolls on the snow-filled ramp. Raised above the inclined plane.
        def relief(u,v):
            return V((u,-d-5.76+v,h-2.53+v*2.68/5.76+.052))
        for s in [-1,1]:
            for u in [2.15,2.32]:
                base.rod(relief(s*u,0),relief(s*u,5.76),.074,m['stone'],7)
            for j in range(3):
                ans=[]
                for l in range(34):
                    t=l/33
                    r=.805*(1-t)+.032
                    ans.append(relief(s*(1.091+r*cos(9.78*t)),j*1.78+1.07+r*sin(9.78*t)))
                base.tube(ans,.066,m['stone'],7)
        base.finish('须弥座与阶道 %d'%(i+1),g)
        stone.finish('望柱栏板 %d'%(i+1),g)
    vessels=Mesh()
    for s in (-1,1):
        for x in (15,39):
            p=V((s*x,-22,8.1))
            vessels.turn(p,[(1,0),(1,.3),(.87,.42),(.86,.71)],m['stone'])
            vessels.turn(p,[(.66,.68),(.44,1.09),(.65,1.18),(1.03,1.76),(1,1.98),
                            (1.15,2.1),(.97,2.21),(.72,2.48),(.27,2.6),(.17,2.97),(.0,3.07)],m['bronze'])
            vessels.turn(p,[(1.02,2.2),(.72,2.54),(.28,2.66)],m['snow'])
            for side in (-1,1):
                vessels.tube([p+side*X*a+Z*b for a,b in [(.9,1.8),(1.32,1.8),(1.42,2.48),(1.27,2.52)]],.065,m['bronze'])
    vessels.finish('台上铜炉',g)

def gates(g,m):
    wall,trim=Mesh(),Mesh()
    y=-156
    h=8.65
    # Arches are open from front to back. Side walls continue out of frame.
    spans=[(-13,2.74,3.75),(0,3.38,4.06),(13,2.74,3.75)]
    start=-33
    for x,r,k in spans:
        a=x-r
        wall.block(((start+a)/2,y,h/2),(a-start,21,h),m['red'])
        arc=[(x-r*cos(j*pi/24),k+r*sin(j*pi/24)) for j in range(25)]
        wall.strip([[(u,y-10.5,z),(u,y+10.5,z)] for u,z in arc],m['arch'],smooth=True)
        for s in [-1,1]:
            v=y+s*10.5
            wall.strip([[(u,v,z),(u,v,h)] for u,z in arc],m['red'])
            trim.tube([(x-r,v,.01)]+[(u,v,z) for u,z in arc]+[(x+r,v,.01)],.25,m['stone'],8)
        start=x+r
    wall.block(((start+33)/2,y,h/2),(33-start,21,h),m['red'])
    trim.block((0,y,h-.11),(67,21.8,.32),m['stone'])
    railing(trim,m,(-33,y-10.55,h),(33,y-10.55,h))
    for s in [-1,1]:
        for x,z,w,d,t in [(89,7.62,112,12,0),(67,8.65,24,22,0),(66,7.65,11,43,-26),
                          (66,8.3,21,20,-48),(186,6.03,82,7,0)]:
            p=(s*x,y+t)
            wall.block((*p,z/2),(w,d,z),m['red'])
            trim.block((*p,z),(w+.61,d+.61,.44),m['snow'])
            trim.block((*p,.47),(w+.42,d+.43,.94),m['ashlar'])
        railing(trim,m,(s*33,y-5.7,7.83),(s*55,y-5.7,7.83))
        railing(trim,m,(s*71.56,y-11,7.88),(s*71.56,y-39,7.88))
    for s in (-1,1):
        for y0 in (-160.1,-151.9):
            for x0 in (22.9,27.2,31.6):
                trim.rod((s*x0,y0,8.73),(s*x0,y0,12.85),.25,m['red'])
        trim.block((s*27.25,y,12.78),(13,9.25,.52),m['green'])
        canopy(g,m,(s*27.25,y,13.12),14.6,10.8,3.09,'掖廊',0,False,True)
    wall.finish('三券门与折翼城台',g)
    trim.finish('券石与雉堞',g)
    repeat(g,m,'阙门',[(0,y,8.68,0)],38,15,15.15,7,4,True,1)
    repeat(g,m,'雁翼楼',[(s*67,y,8.85,0) for s in [-1,1]],18,14,14.3,5,3,True,1)
    repeat(g,m,'前阙',[(s*66,y-48,8.5,0) for s in [-1,1]],16,14,15.2,5,3,True,1)
    repeat(g,m,'折廊',[(s*66,y-26,7.8,pi*.5) for s in [-1,1]],24,6.8,6.56,7)
    repeat(g,m,'城廊',[(s*44,y,7.82,0) for s in [-1,1]],20,6.8,6.8,5)
    repeat(g,m,'城垣',[(s*110,y,7.83,0) for s in [-1,1]],64,6.2,7.36,17)

def court(g,m):
    p=Mesh()
    # Winding stream cuts through the stone apron. Three segmental bridge decks.
    def bed(x):
        return -75+.00236*max(0,abs(x)-20)**2
    p.block((0,90,-2.45),(1400,1500,.5),m['ground'])
    p.block((0,-73,-1.4),(176,55,.6),m['water'])
    for s in [-1,1]:
        p.block((0,(-282 if s<0 else 232.3),-1.123),(1600,(357 if s<0 else 575),2.20),m['court'])
        p.block((s*444,-79.5,-1.135),(720,52,2.20),m['court'])
        edge=[(x,bed(x)+s*8) for x in range(-84,85)]
        p.strip([[(x,y,0),(x,(-105 if s<0 else -55),0)] for x,y in edge],m['court'])
        p.strip([[(x,y,-1.16),(x,y,.04)] for x,y in edge],m['ashlar'])
        for a,b in [(-81,-25),(-15,-7),(7,15),(25,81)]:
            for x in range(a,b,4):
                v=min(x+4,b)
                railing(p,m,(x,bed(x)+s*8,.04),(v,bed(v)+s*8,.04))
        for a,b,half in [(-278,-158,6),(-158,-85,6),(-65,-44.7,6)]:
            for x in [0,s*20] if s<0 else [s*20]:
                wide=half if x==0 else 3.95
                xa,xb=(x*.65,x*.65) if b<-100 else (x*.65,x) if a<-100 else (x,1.5*x)
                def slab(lo,hi,z,material):
                    p.strip([[(xx+lo,yy,z),(xx+hi,yy,z)] for xx,yy in [(xa,a),(xb,b)]],m[material])
                slab(-wide,wide,.035,'road' if x==0 else 'snow')
                for dx in [-wide,wide]:
                    slab(dx-.145,dx+.145,.093,'stone')
    p.finish('雪庭 · 水道与御路',g)
    for x,w in [(0,6.74),(-20,4.7),(20,4.7)]:
        bridge=Mesh()
        def point(s,j):
            return V((x+w*s,-75+10*j,1.46*(1-j*j)**1.28+.045))
        for s in [-1,1]:
            path=[point(s,j/10) for j in range(-10,11)]
            bridge.strip([[v,v-Z*.92] for v in path],m['stone'])
            for j in range(0,20,2):
                railing(bridge,m,path[j],path[j+2],2.6)
        bridge.strip([[point(-1,j/48),point(1,j/48)] for j in range(-48,49)],m['snow'],smooth=True)
        bridge.strip([[point(-.855,j/48)+.012*Z,point(.855,j/48)+.012*Z] for j in range(-48,49)],m['road'],smooth=True)
        for s in [-1,1]:
            bridge.block((x,-75+8.95*s,-.95),(2*w,2.23,2),m['stone'])
        bridge.finish('三桥 · %s'%x,g)

def horizon(g,m):
    bases=Mesh()
    def row(title,spots,w,d,h,bays,double=False,level=0,gable=True):
        for x,y,z,a in spots:
            bases.block((x,y,z/2-.03),(w+5,d+5,z+.042),m['ashlar'],a)
            bases.block((x,y,z-.11),(w+5.64,d+5.64,.25),m['snow'],a)
        repeat(g,m,title,spots,w,d,h,bays,4,double,level,gable)
    pair=lambda x,y,z,angle=0:[(s*x,y,z,-s*angle) for s in (-1,1)]
    row('朝房',pair(76,-108,1.42,pi/2)+pair(76,-38,1.42,pi/2),40,15,11.16,9,False,1,False)
    row('配殿',pair(76,9,3.1),29,17,16.35,7,True,1)
    row('通廊',pair(89,-62,.81,pi/2),151,6.54,7.38,35)
    row('轴门 · 二进',[(0,62,1.7,0)],27,12,11.5,7,False,0,False)
    row('轴殿 · 三进',[(0,225,4.5,0)],48,23,21.3,9,True)
    row('后殿',[(0,393,7,0)],63,30,25.03,11,True,0,False)
    row('夹庑',pair(58,43,2.2)+pair(53,137,1.7)+pair(61,211,1.84),34,10,9.63,9)
    row('角亭',pair(91,44,3.6)+pair(105,162,5)+pair(71,282,5.8),16,14.8,17.3,5,True)
    row('回廊',pair(91,111,1.,pi/2)+pair(98,245,1.,pi/2),94,6.3,7.74,23)
    row('东西别殿',pair(125,-108,2.5)+pair(137,-9,1.6)+pair(130,85,4.34)+pair(142,189,3.5),43,20,19.61,7,True)
    row('侧院',pair(119,-58,1.6)+pair(66,94,1.84,pi/2)+pair(62,174,2)
        +pair(142,35,2.7)+pair(147,252,1.93),42,13.2,12.74,7,False,0,False)
    rng=Random(476)
    for j,(w,d,h) in enumerate([(41,17,16),(31,19,18.7),(47,16,13.3)]):
        spots=[]
        for k in range(13):
            for x in [193,252,318,381]+([66,129] if k>9 else []):
                for side in [-1,1]:
                    if rng.randrange(4)!=j: continue
                    spots.append((x*side+rng.uniform(-4,4),-111+43*k+rng.uniform(-5,5),rng.uniform(1,5),0))
        row('远脊 %d'%j,spots,w,d,h,7)
    bases.finish('外朝与内廷台基',g)
    fence=Mesh()
    for x,y,w,d,h in [(0,55,425,2,5),(0,151,388,2,5.18),(0,270,520,2,4.89),
                      (0,355,643,2.4,5.4),(0,493,834,3,7.1)]:
        for s in [-1,1]:
            a=(w-16)*.5
            fence.block((s*(8+a/2),y,h/2),(a,d,h),m['red'])
            fence.block((s*(8+a/2),y,h),(a,d+.56,.53),m['snow'])
    fence.finish('分院朱垣',g)

def markers(g,m):
    # Removable 1.72 m mannequins. No downloaded figures.
    for x,y,z in [(-8,-96,0),(-7,-98,0),(7.1,-49,0),(24,-46,0),(-9,-23,8.1),(18,-22,8.1)]:
        ob=Mesh()
        p=V((x,y,z))
        for s in (-1,1):
            ob.rod(p+X*s*.102,p+X*s*.1+Z*.68,.084,m['bronze'],7)
        ob.turn(p,[(.265,.31),(.156,1.15),(.204,1.36),(.147,1.47),(.06,1.52)],m['bronze'],8)
        ob.ball(p+Z*1.59,(.107,.113,.13),m['bronze'])
        ob.finish('尺度 1.72 m',g)

def winter(g,m):
    from garden import tree
    rng=Random(63)
    # Two rows of trees just outside the ceremonial axis, plus staggered groups.
    for i in range(5):
        tree(g,dict(far=m['bronze'],bark=m['bronze']),(0,0,0),1,908+i,1,True)
    originals=[(o,o.location.copy()) for o in g.objects]
    spots=[]
    for side in (-1,1):
        for x,y,n,s in [(56,-121,4,1.27),(48,-94,3,1.12),(57,-23,2,1.04),(60,27,3,1.59),
                        (27,61,5,1.24),(97,-40,4,1.6),(99,-127,4,1.22),(83,75,4,1.79),
                        (32,103,5,1.48),(88,173,4,1.9),(55,237,6,2.06),(120,128,6,1.89),
                        (157,-65,7,1.77),(177,27,7,1.36),(34,324,5,2.24)]:
            for j in range(n):
                spots.append((side*(x+rng.uniform(-3.3,3.3)),y+(j-n/2)*4.32+rng.uniform(-1,1),s*rng.uniform(.83,1.34)))
    for j,(x,y,sz) in enumerate(spots):
        src,origin=originals[j%len(originals)]
        ob=src if j<len(originals) else src.copy()
        if ob!=src:
            g.objects.link(ob)
        a=rng.random()*TAU
        ob.scale=(sz,sz,sz)
        ob.rotation_euler[2]=a
        ob.location=(Matrix.Rotation(a,3,'Z')@origin)*sz+V((x,y,0))

def build(m):
    g=group('01 · 皇极台')
    stairs(g,m)
    repeat(g,m,'02 · 承霁殿',[(0,0,8.1,0)],68,35.8,26.92,11,5,True,2,False)
    gates(group('03 · 宫城南门'),m)
    court(group('04 · 桥与御道'),m)
    horizon(group('05 · 配殿及远景联动件'),m)
    markers(group('06 · 尺度参照'),m)
    winter(group('07 · 冬林'),m)
