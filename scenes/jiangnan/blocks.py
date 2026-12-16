"""The first physical layout of the quay, arched crossing and bolted wooden boat."""
from math import atan2,cos,sin,pi,sqrt
from meshkit import Mesh,V,X,Y,Z,TAU,group,attach,bpy
from palette import finish


def catalogue():
    return {
        'wall':finish('石灰白垩',(.656,.613,.537),.84),
        'tile':finish('黛瓦',(.034,.043,.048),.49),
        'stone':finish('水巷 · 青砖',(.231,.224,.206),.74),
        'cap':finish('桥石 · 白麻',(.373,.352,.303),.62),
        'timber':finish('临河杉木',(.087,.033,.012),.61),
        'black':finish('乌木船壳',(.032,.017,.009),.47),
        'mat':finish('船篷 · 油布',(.023,.031,.029),.49),
        'rope':finish('竹篾',(.291,.153,.056),.68),
        'window':finish('旧窗纸',(.367,.268,.147),.69),
        'water':finish('沄水',(.042,.116,.111),.185,.26),
        'shade':finish('虚室',(.011,.007,.005),.86),
    }


# y, west edge, east edge. The land continues behind the visible houses.
QUAYS=[
    (-37.,-5.1,6.9),(-25.,-7.8,4.05),(-17.,-8.24,3.62),
    (-10.5,-7.16,4.73),(-4.25,-5.95,5.76),(1.86,-5.36,5.34),
    (7.86,-5.36,5.34),(14.8,-4.77,6.65),(20.92,-2.33,8.39),
    (27.,.61,9.28),(32.,2.34,10.46),(39.,2.78,11.92),(48.,2.95,12.8),(69.,3.84,14.99)]
SPAN=5.
RADIUS=3.42
RISE=3.06
CROWN=3.887
HALFDECK=1.22
WATER=0.


def bank(side,index):
    y,w,e=QUAYS[index]
    return V((e if side>0 else w,y,0.))


class Bay:
    """An orthonormal section of embankment. Local x along front, y into the house."""
    def __init__(self,side,i):
        first,last=bank(side,i),bank(side,i+1)
        if side==1:first,last=last,first
        self.span=(last-first).length
        self.o=(first+last)/2
        self.u=(last-first).normalized()
        self.v=Z.cross(self.u)
        self.side=side
        self.i=i
        self.angle=atan2(self.u.y,self.u.x)

    def pt(self,x,y,z):
        return self.o+x*self.u+y*self.v+Z*z

    def place(self,ob):
        if ob:
            ob.location=self.pt(*ob.location)
            ob.rotation_euler.z=self.angle
            ob['bank']=self.side
            ob['plot']=self.i
        return ob


def stamp(mesh,pts,offset,key):
    # Extrude a profile, closing the ends and the complete perimeter.
    idx=len(mesh.v)
    n=len(pts)
    mesh.strip([pts,[V(p)+offset for p in pts]],key,True)
    mesh.face(tuple(reversed(range(idx,idx+n))),key)
    mesh.face(tuple(range(idx+n,idx+2*n)),key)


def embankment(g,m):
    for side in (-1,1):
        k=Mesh()
        for i in range(len(QUAYS)-1):
            a=bank(side,i)
            b=bank(side,i+1)
            delta=X*19*side
            ring=[a,b,b+delta,a+delta]
            stamp(k,ring if side<0 else ring[::-1],Z*1.604,m['stone'])
        ob=k.finish('西埠' if side<0 else '东埠',g)
        ob.location.z-=.524


def deck(x):
    return max(1.081,CROWN-2.81*(abs(x)/7.43)**1.48)


def arch(x):
    return .218+(RISE-.218)*sqrt(max(0.,1.-(x/RADIUS)**2))


def crossing(g,m):
    curve=Mesh()
    pier=Mesh()
    n=42
    xx=[RADIUS*sin(pi*(i/n-.5)) for i in range(n+1)]
    y=SPAN-HALFDECK
    def piece(a,b,z0,z1):
        stamp(curve,[(a,y,z0),(a,y,deck(a)),(b,y,deck(b)),(b,y,z1)],Y*(2*HALFDECK),m['cap'])
    for a,b in zip(xx,xx[1:]):piece(a,b,arch(a),arch(b))
    for side in (-1,1):
        pier.block((side*(RADIUS+.932),SPAN,-.125),(1.868,2*HALFDECK,.686),m['stone'])
        for i in range(10):
            a,b=sorted([side*(RADIUS+.401*i),side*(RADIUS+.401*(i+1))])
            piece(a,b,.218 if i==0 and side>0 else -.22,.218 if i==0 and side<0 else -.22)
        for s in (-1,1):
            yy=SPAN+s*(HALFDECK-.09)
            pos=[V((i*.288*side,yy,deck(i*.288))) for i in range(27)]
            for a,b in zip(pos,pos[1:]):
                stamp(pier,[a-Y*.087,a-Y*.087+Z*.672,b-Y*.087+Z*.672,b-Y*.087],Y*.174,m['stone'])
            for point in pos[::5]:pier.block(point+Z*.444,(.224,.255,.888),m['cap'])
    curve.finish('初形 · 月洞桥',g)
    pier.finish('初形 · 分水与栏墙',g,.015)


def house(b,g,m):
    w=b.span-.24
    d=5.92
    h=6.98
    z=1.08
    y0=1.48
    box,roof=Mesh(),Mesh()
    box.block((0,y0+d*.5,(z+h)*.5),(w,d,h-z),m['wall'])
    for base in [1.24,4.31]:
        for s in (-1,0,1):
            x=s*w*.293
            dy=2.15 if base<2 else 1.646
            box.block((x,y0-.015,base+1.363),(w*.251,.116,dy),m['timber'])
            box.block((x,y0-.078,base+1.456),(w*.199,.036,dy*.69),m['window'])
    for height in (4.08,6.94):
        box.block((0,y0-.118,height),(w+.08,.415,.238),m['timber'])
    ring=[(-w/2,y0,h),(-w/2,y0+d,h),(-w/2,y0+d/2,h+1.606)]
    stamp(box,ring,X*w,m['wall'])
    for a,s in enumerate((-1,1)):
        dh=.143
        u=w*.5+.213
        v=y0+d*.5
        pts=[(-u,v,h+1.66),(-u,v,h+1.66-dh),(-u,v+s*(d*.5+.878),h-.34-dh),(-u,v+s*(d*.5+.878),h-.34)]
        stamp(roof,pts if s==1 else pts[::-1],X*(u*2),m['tile'])
    b.place(box.finish('民居 · 坯',g))
    b.place(roof.finish('民居 · 两坡',g))


def section(t,z=.0):
    return (.92*max(.0001,1.-t*t)**.54,.39+.38*abs(t)**3+z)


def prototype(g,m):
    hull=Mesh()
    count=36
    rows=[]
    for j in range(count+1):
        t=(j-count*.5)/(count*.51)
        width,height=section(t)
        rows.append([V((x*width,3.03*t,z)) for x,z in [(-1,height),(-.81,-.18),(-.44,-.302),(.44,-.302),(.81,-.18),(1,height)]])
    hull.strip(rows,m['black'],True)
    n=len(rows[0])
    hull.face(tuple(reversed(range(n))),m['black'])
    hull.face(tuple(range(len(hull.v)-n,len(hull.v))),m['black'])
    for side in (0,-1):hull.tube([row[side] for row in rows],.047,m['rope'],10)
    hull.finish('小篷 · 舷',g)


def old_cover(g,m):
    canopy=Mesh()
    for i in range(2):
        def arc(y):
            return [V((.858*cos(a),y,.474+1.225*sin(a))) for a in [pi*j/32 for j in range(33)]]
        start=-1.795+1.42*i
        canopy.strip([arc(start),arc(start+1.347)],m['mat'],False,True)
        for k in range(5):canopy.tube(arc(start+.33675*k),.026,m['rope'],8)
    canopy.finish('小篷 · 双扇',g)


def hull(g,m,revision):
    if revision>=11:
        from .skiff import palette,keel
        palette(m)
        keel(g,m)
    else:prototype(g,m)
    if revision>=12:
        from .skiff import shelter
        shelter(g,m)
    else:old_cover(g,m)
    if revision>=13:
        from .firelight import bow
        bow(g,m)
    if revision>=14:
        from .provisions import stage
        stage(g,m,revision)
    if revision>=15:
        from .oil import wet
        wet(m)
    if revision>=16:
        from .ferryman import install
        install(g,m,revision)
    root=attach('乌篷 · 船体轴',None,g)
    for ob in g.objects:
        if ob!=root:ob.parent=root
    root.location=(.78,-3.23,0)
    root.rotation_euler.z=2.58
    if revision>=18:
        from .scull import rig
        rig(g,root)
    return root


def compose(sc,revision,m):
    quay=group('01 · 岸石')
    crossing_set=group('02 · 桥')
    homes=group('03 · 水阁')
    boat=group('04 · 舟')
    wave=group('05 · 水')
    if revision>=2:
        from .village import town_plan,village
        town_plan()
    embankment(quay,m)
    if revision>=1:
        from .moon import build
        build(crossing_set,m)
    else:crossing(crossing_set,m)
    if revision>=2:village(homes,m,revision)
    else:
        for side in [-1,1]:
            for i in range(1,len(QUAYS)-2):
                if i==5:continue
                house(Bay(side,i),homes,m)
    if revision>=10:
        from .hinterland import distant
        distant(group("06 · 里巷"),m)
    if revision>=4:
        from .quay import build as stones
        stones(quay,m,revision)
    hull(boat,m,revision)
    if revision>=5:
        from .stream import river
        surface=river(wave,m)
        if revision>=20:
            from .stream import travel
            travel(surface)
        return
    k=Mesh()
    k.block((0,9,-.142),(38,116,.284),m['water'])
    k.finish('水面 · 高水位',wave)
