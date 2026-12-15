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
    for s in (-1,1):
        for j in range(5):
            cloud(s*(1.58+.116*cos(j*5+level)),.496+1.16*j,.461+.062*sin(j*4+s),s)
    flip=(-1)**level
    def spine(t):
        return p(flip*(.797*sin(t*10.8-.58)+.147*cos(t*17)),.307+4.289*t,.05)
    path=[spine(j/90) for j in range(91)]
    carve.tube(path,[.037+.139*min(1,j/28) for j in range(91)],m['stone'],10)
    for j in range(8,90,2):
        a=path[j]
        forward=(path[j+1]-path[j-1]).normalized()
        across=Z.cross(forward).normalized()
        r=.037+.139*min(1,j/28)
        carve.tube([a+(across*cos(pi*t/8)+Z*sin(pi*t/8))*r-forward*.041*sin(pi*t/8)
                    for t in range(9)],.018,m['alabaster'],5)
        if j%4==0: carve.rod(a+Z*r,a+Z*r*1.53-forward*.131,(.042,.009),m['snow'],6)
    c=path[-1]+Y*.238
    carve.ball(c,(.328,.344,.25),m['stone'],16,8)
    carve.ball(c+Y*.286+Z*.179,(.241,.234,.158),m['stone'],14,8)
    for s in (-1,1):
        carve.ball(c+X*.147*s+Z*.207,(.078,.106,.069),m['alabaster'])
        carve.tube([c+X*u*s+Y*y+Z*(.469*y+.093) for u,y in [(.172,.111),(.376,-.053),(.53,-.113),(.721,-.018)]],
                   [.097,.076,.044,.008],m['stone'],7)
        for j in range(2):
            carve.tube([c+X*s*u+Y*y+Z*(.469*y+.099) for u,y in [(.15,.29),(.376,.24+j*.084),
                         (.512,.397+j*.084),(.613,.29+j*.084),(.729,.427)]],.029,m['stone'],6)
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
