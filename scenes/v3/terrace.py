"""White marble ceremonial stair. Jointed risers, carved ramp and balustrades."""
from meshkit import bpy, V, X, Y, Z, Mesh, group, TAU, pi, sin, cos
from random import Random
from palette import finish

def seal(mesh,p,u,z,r,m):
    def pnt(a,s):
        return p+r*s*(u*cos(a)+z*sin(a))
    for k in range(6):
        a=k*TAU/6
        mesh.rod(pnt(a,.247),pnt(a,.857),(.028,.012),m,5)
    mesh.tube([pnt(TAU*k/18,1) for k in range(19)],.016,m,5,caps=False)

class Screen:
    def __init__(self,g,m,detailed=True):
        self.g,self.m,self.detail=g,m,detailed
        self.body,self.posts,self.snow=Mesh(),Mesh(),Mesh()
        self.seen=set()

    def post(self,o):
        o=V(o)
        key=tuple(round(x,2) for x in o)
        if key in self.seen: return
        self.seen.add(key)
        m=self.m
        for w,t,h,mat in [(.436,.153,.082,'alabaster'),(.391,.103,.178,'stone'),(.321,1.04,.706,'stone'),
                          (.355,.064,1.148,'alabaster'),(.401,.081,1.224,'stone')]:
            self.body.block(o+Z*h,(w,w,t),m[mat])
        self.posts.turn(o,[(.19,1.264),(.157,1.317),(.118,1.34),(.16,1.38),(.178,1.467),
                           (.163,1.55),(.086,1.612),(.012,1.636)],m['alabaster'],12)
        self.snow.turn(o,[(.157,1.521),(.17,1.54),(.141,1.601),(.078,1.639),(.0,1.656)],m['snow'],12)
        if self.detail:
            for i in range(8):
                n=V((cos(i*pi/4),sin(i*pi/4),0))
                self.posts.rod(o+.129*n+1.37*Z,o+.162*n+1.518*Z,(.031,.022),m['stone'],6)
            for s in (-1,1):
                self.body.block(o+Z*.699+Y*.159*s,(.123,.014,.666),m['alabaster'])
                for h in (.36,1.04):
                    self.posts.ball(o+Z*h+Y*.16*s,(.063,.029,.062),m['stone'],6,4)

    def rail(self,a,b,step=2.13):
        a,b=V(a),V(b)
        u=b-a
        u.z=0
        n=max(1,round(u.length/step))
        u.normalize()
        normal=u.cross(Z)
        m=self.m
        zshift=(b.z-a.z)/n
        for i in range(n+1): self.post(a.lerp(b,i/n))
        for i in range(n):
            start=a.lerp(b,i/n)
            end=a.lerp(b,(i+1)/n)
            axis=end-start
            center=(end+start)*.5
            def run(d0,d1,h0,h1,key,margin=.05,drift=0):
                mesh=self.snow if key=='snow' else self.body
                mesh.strip([[o+normal*(dx+drift)+Z*dh for dx,dh in
                             [(-d0,h0),(d0,h0),(d1,h1),(-d1,h1)]]
                            for o in (start+axis*margin,end-axis*margin)],m[key],True)
            run(.157,.157,0,.168,'stone')
            run(.145,.071,.162,.241,'stone')
            run(.071,.071,.237,.586,'alabaster')
            run(.084,.118,.562,.604,'stone')
            run(.121,.121,.603,.658,'stone')
            run(.086,.086,.652,.735,'alabaster')
            run(.114,.114,.734,.833,'stone')
            run(.112,.065,.832,.871,'snow')
            for sign in (-1,1):
                for h in (.293,.524):
                    run(.014,.014,h-.013,h+.013,'stone',.07,.077*sign)
                if self.detail:
                    seal(self.posts,center+normal*sign*.091+Z*.409,u,Z,.109,m['stone'])
            for f in (.26,.74):
                o=start+axis*f
                self.body.block(o+Z*.916,(.116,.116,.192),m['stone'])
            # A gap between the rail and panel prevents a solid white stripe.
            run(.096,.096,.981,1.074,'stone')
            run(.098,.082,1.073,1.108,'snow')

    def finish(self,label):
        self.body.finish(label+' · 栏板与寻杖',self.g,.009)
        self.posts.finish(label+' · 莲苞望柱',self.g)
        self.snow.finish(label+' · 望柱积雪',self.g)

def ramp(g,m,d,h,level):
    # A single ascending dragon changes its body line on each successive stone.
    mass,carve=Mesh(),Mesh()
    def p(x,t,u=0):
        return V((x,-d-5.76+t,h-2.55+t*2.70/5.76+u))
    def slab(left,right,z0,z1,mat):
        mass.strip([[p(a,t,b) for a,b in [(right,z0),(right,z1),(left,z1),(left,z0)]]
                     for t in (0,5.76)],m[mat],True)
        i=len(mass.v)
        for ids in [(8,7,6,5),(1,2,3,4)]: mass.face(tuple(i-k for k in ids),m[mat])
    slab(-2.581,2.581,-.26,.0,'alabaster')
    for s in (-1,1):
        for c,w,z,mat in [(2.094,.069,.076,'stone'),(2.289,.159,.045,'ashlar'),
                           (2.48,.062,.132,'stone'),(2.491,.042,.15,'snow')]:
            slab(s*c-w,s*c+w,-.05,z,mat)
        for i in range(16):
            a=p(s*2.283,(i+.5)*.36,.052)
            seal(carve,a,X,Y+.469*Z,.107,m['stone'])
    # Carved clouds are linked by tendrils to avoid isolated spirals.
    def cloud(x,y,r,mirror):
        for j in (-1,1):
            pts=[]
            for i in range(29):
                t=i/28
                a=(1-t)*TAU*1.21+j*.22
                pts.append(p(x+r*(mirror*(cos(a)*t*.508+.13)),
                             y+r*j*(.34+.366*t*sin(a)),.047))
            for i in range(1,17):
                t=i/16
                pts.append(p(x+r*mirror*(.636-.99*t),y+r*j*(.423+.566*sin(t*pi)*.318-.284*t),.041))
            carve.tube(pts,[.043*(.28+.82*sin(pi*i/45)**.54) for i in range(45)],m['stone'],6)
    # Three different registers share the same borders. Carved crests below,
    # a pair of ascending dragons and a sun disc amid clouds at the summit.
    def pearl(x,y,r):
        c=p(x,y,.067)
        carve.ball(c,(r,r,r*.47),m['stone'],18,8)
        for rad in (r*1.21,r*1.49):
            carve.tube([p(x+rad*cos(t*TAU/40),y+rad*sin(t*TAU/40),.064) for t in range(41)],.033,m['stone'],6)
        for j in range(17):
            a=j*TAU/17
            carve.tube([p(x+r*(1.48+t*.78)*cos(a+t*.16),y+r*(1.48+t*.78)*sin(a+t*.16),.058)
                        for t in (0,.37,.7,1)],[.018,.063,.042,.007],m['stone'],7)
    def scroll(x,y,r,s,shift):
        paths=[]
        for j in range(4):
            pts=[]
            for k in range(47):
                t=k/46
                a=t*1.63*pi+shift
                rad=r*(.137+.63*t+.061*j*t)
                pts.append(p(x+s*rad*cos(a),y+rad*sin(a),.039+j*.012))
            carve.tube(pts,.037,m['stone'],6)
            paths.append(pts)
        carve.ball(p(x,y,.041),(.111,.119,.082),m['stone'])
    if level==1:
        for j in range(6):
            for s in (-1,1):
                for k in range(4):
                    pts=[]
                    for i in range(34):
                        t=i/33
                        pts.append(p(s*(.019+1.958*t),.13+.113*k+.849*j+.653*(1-t)**2+
                                     .195*sin(8*t+.7*j),.026+.014*k))
                    carve.tube(pts,.045,m['stone'],7)
                scroll(s*(1.37-.58*(j%2)),.707+.84*j,.47,s,.46)
        pearl(0,4.96,.276)
        for j in range(3):
            for s in (-1,1):
                path=[p(s*(1.022-.2*j)*t,.232+j*.172+(1-t)**1.4*1.09,.123) for t in [k/17 for k in range(18)]]
                carve.tube(path,.066,m['stone'],6)
    if level==2:
        pearl(0,4.912,.328)
        for sign in (-1,1):
            def spine(t):
                return p(sign*(1.036-.517*sin(t*11.67-.215)-.538*max(0,(t-.77)/.23)**2),.284+4.134*t,.07)
            path=[spine(j/91) for j in range(92)]
            carve.tube(path,[.031+.162*min(1,j/29) for j in range(92)],m['stone'],10)
            for j in range(8,91,2):
                a=path[j]
                forward=(path[j+1]-path[j-1]).normalized()
                across=Z.cross(forward).normalized()
                r=.037+.159*min(1,j/28)
                carve.tube([a+(across*cos(pi*t/8)+Z*sin(pi*t/8))*r-forward*.042*sin(pi*t/8)
                            for t in range(9)],.021,m['alabaster'],5)
                if j%4==0:
                    carve.rod(a+Z*r,a+Z*r*1.51-forward*.124,(.06,.009),m['snow'],6)
            for j in [19,41,62,76]:
                a=path[j]
                s=(-1 if j in (19,62) else 1)*sign
                arm=[a+X*s*x+Y*y+Z*(.469*y+.047) for x,y in [(.0,0),(.259,-.106),(.426,.173),(.664,.262)]]
                carve.tube(arm,[.106,.084,.075,.053],m['stone'],7)
                for k in (-1,0,1):
                    b=arm[-1]
                    carve.tube([b,b+Y*.145+X*.133*k+Z*.067,b+Y*.211+X*.11*k+Z*.102],[.05,.029,.005],m['stone'],6)
            c=path[-1]+Y*.227
            carve.ball(c,(.294,.336,.237),m['stone'],16,8)
            carve.ball(c-X*sign*.206+Y*.176+Z*.124,(.212,.23,.164),m['stone'],14,8)
            for s in (-1,1):
                carve.ball(c+X*.153*s+Z*.209,(.087,.113,.069),m['alabaster'])
                for j in range(4):
                    carve.tube([c+X*u*s+Y*(y+.113*j)+Z*(.469*(y+.113*j)+.093) for u,y in
                                [(.112,-.171),(.278,-.273),(.408,-.226),(.522,-.102)]],
                               [.094,.075,.054,.007],m['stone'],7)
            for y in (1.114,2.176,3.344):
                scroll(sign*(1.68 if y!=2.176 else .45),y,.331,sign,1.2)
    if level==3:
        pearl(0,3.644,.72)
        for s in (-1,1):
            for x,y,r in [(.452,.664,.588),(1.49,.753,.469),(.883,1.738,.638),
                          (1.64,2.451,.427),(1.643,4.826,.41),(.734,5.222,.4)]:
                scroll(x*s,y,r,s,pi*.328)
            for j in range(4):
                carve.tube([p(s*(1.85-.097*k),1.26+.127*j+.307*cos(.335*k),.086) for k in range(20)],.047,m['stone'],6)
            for j in range(4):
                cloud(s*(1.685-.242*(j%2)),1.58+j*1.147,.391,s)
    mass.finish('云龙丹陛 · 台心石 '+str(level),g,.012)
    carve.finish('云龙丹陛 · 浮雕 '+str(level),g)

def terrace(m):
    g=group('16 · 三重丹陛')
    rng=Random(153)
    m['alabaster']=finish('云石',(.374,.385,.402),.645)
    m['lion']=finish('青白石',(.445,.452,.436),.734)
    for i in range(3):
        for title in ['须弥座与阶道 ','望柱栏板 ']:
            old=bpy.data.objects[title+str(i+1)]
            old.hide_render=old.hide_viewport=True
        h=2.7*(i+1)
        w,d=52-4*i,39-7.2*i
        seat,steps=Mesh(),Mesh()
        rail=Screen(g,m)
        seat.block((0,0,h-1.371),(2*w-.126,2*d-.135,2.689),m['ashlar'])
        for z,t,over,mat in [(-2.546,.308,.316,'lion'),(-2.318,.153,.179,'alabaster'),
                             (-2.169,.134,.264,'stone'),(-2.037,.131,.192,'alabaster'),
                             (-.745,.206,.13,'lion'),(-.567,.154,.198,'stone'),
                             (-.412,.154,.301,'lion'),(-.193,.273,.422,'stone'),(-.03,.06,.406,'snow')]:
            seat.block((0,0,h+z),(2*(w+over),2*(d+over),t),m[mat])
        cells=round(w*2/2.87)
        unit=w*2/cells
        for j in range(cells):
            u=unit*(j-(cells-1)/2)
            seat.block((u,-d,h-1.407),(unit-.022,.124,1.162),m[rng.choice(['lion','alabaster','alabaster'])])
            seat.block((u,-d-.074,h-1.396),(unit-.206,.055,.898),m['alabaster'])
            seat.block((u,-d-.134,h-1.396),(unit-.355,.094,.706),m['lion'])
            if j%2==0:
                seat.block((u,-d-.302,h-.589),(.436,.63,.275),m['stone'])
                seat.block((u,-d-.615,h-.599),(.296,.19,.146),m['alabaster'])
        for s in (-1,1):
            # Rear and return rails share a much lighter post vocabulary.
            rail.detail=False
            rail.rail((s*(w-.34),-d,h),(s*(w-.34),d,h))
            rail.rail((s*(w-.34),d,h),(s*6,d,h))
            rail.detail=True
            for a,b in [(9.84,25.16),(34.84,w-.34)]:
                rail.rail((s*a,-d,h),(s*b,-d,h))
        for cx,half in [(-30,5),(0,10),(30,5)]:
            for k in range(18):
                y=-d-(k+.5)*.32
                nth=round(half*.92)
                for j in range(nth):
                    length=half*2/nth
                    pos=cx-half+length*(j+.5)
                    top=h-.15*k
                    steps.block((pos,y,top-.122),(length-.013,.339,.244),
                                m[rng.choice(['alabaster','stone','lion','lion'])])
                    steps.block((pos,y-.145,top-.042),(length-.012,.074,.089),m['stone'])
            for s in (-1,1):
                for u in ([half-.16,2.66] if cx==0 else [half-.16]):
                    x=cx+s*u
                    rail.rail((x,-d-5.76,h-2.7),(x,-d,h),1.52)
                    steps.strip([[(x+dx,y0,z0+t) for dx,t in [(-.246,-.437),(.246,-.437),(.246,.067),(-.246,.067)]]
                                 for y0,z0 in [(-d-5.76,h-2.7),(-d,h)]],m['lion'],True)
        seat.finish('须弥座 · '+str(i+1),g,.019)
        steps.finish('阶石 · '+str(i+1),g,.009)
        rail.finish('台基 '+str(i+1))
        ramp(g,m,d,h,i+1)
