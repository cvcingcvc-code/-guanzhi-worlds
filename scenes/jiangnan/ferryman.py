"""One original sculler. Blade, handle and grasp have a shared bearing on the stern."""
from math import pi,sin,cos,sqrt
from random import Random
from meshkit import Mesh,V,Z,Y,X,TAU,attach
from palette import finish
from .oil import coat

PIN=V((-.201,-2.86,.925))
GRIPS=(.523,.797)
SOLE=.461
CAP=V((-.142,-2.241,1.952))


def stains(m):
    m.update(
        indigo=finish('短褐 · 靛蓝',(.024,.072,.091),.694),
        shoe=finish('短靴 · 黑布',(.022,.016,.014),.773),
        cuff=finish('袖边 · 灰蓝',(.087,.153,.169),.696),
        turban=finish('裹头 · 乌纱',(.017,.015,.013),.719),
        skin=finish('舟子 · 肤色',(.302,.122,.061),.514),
        rush=finish('箬笠 · 箬叶',(.231,.126,.042),.764),
        thatch=[finish('蓑衣 · '+str(i),v,.758) for i,v in enumerate(
            [(.112,.073,.028),(.148,.102,.039),(.068,.044,.018),(.208,.135,.057)])])
    for key in ['indigo','cuff','turban']:coat(m[key],'cloth',.622,.02)
    for mat in m['thatch']+[m['rush']]:coat(mat,'wicker',.668,.081)


def staff(u):
    return PIN+V((-.098*u,u,.643*u))


def oar(g,m):
    base,rod,hands=Mesh(),Mesh(),Mesh()
    heel=V((-.168,-2.815,.523))
    base.block((.0,-2.793,.584),(.525,.161,.101),m['rib'])
    base.rod(heel,PIN-Z*.043,(.049,.036),m['plank'][2],12)
    base.ball(PIN-Z*.045,(.065,.055,.046),m['cleat'],16,10)
    for u in (.03,.21,.26):
        base.rod(heel+Z*u,heel+Z*(u+.018),.054,m['rivet'],10)
    base.finish('摇橹 · 舵枕',g,.004)
    rod.rod(staff(-1.93),staff(.978),(.045,.028),m['rib'],14)
    rod.rod(staff(.411),staff(.94),(.036,.031),m['plank'][3],14)
    for t in (.049,-.052,.361,.931):
        rod.rod(staff(t),staff(t+.026),.041,m['rivet'],14)
    rod.ball(staff(.98),.035,m['joint'],12,6)
    # Flatten the lower end and give the blade a slight angle of attack in the current.
    x=V((.962,-.169,.184)).normalized()
    n=(staff(1)-PIN).cross(x).normalized()
    stations=[(1.186,.043),(1.327,.082),(1.731,.116),(2.246,.124),(2.419,.101),(2.456,.012)]
    rod.strip([[staff(-s)+x*r*cos(a*TAU/14)+n*.021*sin(a*TAU/14) for a in range(14)]
               for s,r in stations],m['plank'][2],True,True)
    for s,t in zip((-1,1),GRIPS):
        p=staff(t)
        hands.ball(p+X*.03,(.045,.047,.056),m['skin'],16,10)
        for j in range(4):
            q=staff(t-.026+.018*j)
            path=[q+X*.017+Z*.044,q-X*.017+Z*.037,q-X*.034+Z*.008,q-X*.024-Z*.019]
            hands.tube(path,[.012,.011,.009,.008],m['skin'],7)
        hands.rod(p+X*.035-Z*.02,p-X*.012-Z*.034,(.016,.01),m['skin'],10)
    handle=rod.finish('摇橹 · 长柄与橹叶',g)
    fingers=hands.finish('摇橹 · 把手',g)
    return handle,fingers


def suit(g,m,revision):
    body,coat,limbs,collar=Mesh(),Mesh(),Mesh(),Mesh()
    for side,u in zip((-1,1),GRIPS):
        foot=V((.053+.064*side,-2.244+.188*side,SOLE-(.001 if revision>=18 else 0)))
        ankle=foot+X*.032+Z*.077
        knee=V((-.053+.035*side,-2.234+.168*side,.852))
        hip=V((.152,-2.244+.087*side,1.191))
        coat.tube([ankle,knee.lerp(ankle,.365),knee,hip],[.054,.084,.093,.126],m['indigo'],16)
        coat.rod(ankle,knee.lerp(ankle,.67),(.062,.083),m['shoe'],14)
        for t in (.294,.325):
            coat.rod(ankle.lerp(knee,t),ankle.lerp(knee,t+.017),.082,m['cuff'],16)
        body.ball(foot+V((-.037,.0,.046)),(.136,.057,.046),m['shoe'],20,11)
        body.ball(foot+V((-.037,0,.014)),(.14,.059,.014),m['rib'],20,8)
        shoulder=V((.023,-2.246+.178*side,1.627))
        elbow=V((.017-.057*side,-2.246+.221*side,1.349+.023*side))
        grip=staff(u)
        wrist=grip+X*.057
        towards=elbow.lerp(wrist,.829)
        limbs.tube([shoulder,elbow.lerp(shoulder,.438),elbow,towards,wrist],
                   [.103,.1,.101,.074,.055],m['indigo'],18)
        limbs.rod(towards,wrist,(.078,.062),m['cuff'],18)
    rows=[]
    for x,z,rx,ry in [(.142,.961,.185,.259),(.151,1.182,.146,.207),
                      (.093,1.299,.129,.185),(.069,1.467,.14,.207),
                      (.029,1.591,.135,.245),(.015,1.652,.114,.187),(-.027,1.723,.083,.099)]:
        row=[]
        for a in range(42):
            t=TAU*a/42
            v=1+.044*sin(t*12+z*5)
            row.append((x+v*rx*cos(t),-2.247+v*ry*sin(t),z+.014*sin(t*7+x)))
        rows.append(row)
    coat.strip(rows,m['indigo'],True,True)
    coat.strip([rows[2],[V(p)+Z*.053-X*.012 for p in rows[2]]],m['cuff'],True,True)
    throat=CAP+V((.043,0,-.195))
    body.rod(V((-.013,-2.239,1.648)),throat,.072,m['skin'],16)
    body.ball(CAP+V((.013,.0,-.095)),(.115,.095,.138),m['skin'],23,15)
    body.ball(CAP+V((.041,.0,-.033)),(.121,.11,.133),m['turban'],21,14)
    body.ball(CAP+V((-.093,.0,-.121)),(.032,.023,.025),m['skin'],12,7)
    collar.rod(throat+X*.034-Z*.078,throat+X*.014-Z*.026,(.125,.095),m['cuff'],18)
    body.finish('舟子 · 头巾与布靴',g)
    coat.finish('舟子 · 短褐',g)
    collar.finish('舟子 · 领',g)
    limbs.finish('舟子 · 衣袖',g)


def conical(g,m):
    rng=Random(934)
    reed,hat,top=Mesh(),Mesh(),Mesh()
    def pt(a,t):
        r=.003+.372*t
        z=.191-.185*t**.894+.008*sin(3*a+1.1)*t*t+.009*t*sin(a*2)
        return CAP+V((r*cos(a),r*sin(a),z+.286*r*cos(a)-.053*r*sin(a)))
    rows=[[pt(TAU*i/72,j/22) for i in range(72)] for j in range(23)]
    hat.strip(rows[::-1],m['rush'],True,True)
    hat.tube(rows[-1]+[rows[-1][0]],.011,m['reed'],8)
    for row in rows[4::3]:hat.tube([p+Z*.002 for p in row+[row[0]]],.002,m['rope'],5)
    for i in range(36):
        a=i*TAU/36
        hat.tube([pt(a,t/16)+Z*.002 for t in range(1,17)],.0028,m['reed'],5)
    hat.ball(CAP+Z*.191,(.024,.024,.015),m['reed'],14,8)
    def mantle(t,a):
        x=-.034+.171*t+(.12+.192*t)*cos(a)
        y=-2.247+(.133+.24*t)*sin(a)
        z=1.743-(.43+.188*cos(a))*t-.009*sin(6*a)
        return V((x,y,z))
    # At the front of the body the fibres are shorter, leaving wrists uncovered.
    for j in range(2):
        pts=[]
        for t in (.036,.39,.67,1):
            pts.append([mantle(t,a*TAU/54) for a in range(54)])
        if j==0:top.strip(pts[::-1],m['thatch'][0],True,True)
        for i in range(226):
            a=TAU*i/226+rng.uniform(-.006,.006)
            n=V((cos(a),sin(a),.32))
            size=rng.uniform(.916,1.147)*(.654 if j else 1.)
            d=rng.uniform(.006,.028)+j*.022
            reed.tube([mantle(t*size,a+.046*t)+n*d for t in [0,.269,.746,1]],
                      [.003,.0076,.0054,.001],rng.choice(m['thatch']),4)
    top.finish('舟子 · 蓑衣内胎',g)
    reed.finish('舟子 · 草蓑',g)
    hat.finish('舟子 · 箬笠',g)


def install(g,m,revision):
    stains(m)
    oar(g,m)
    suit(g,m,revision)
    conical(g,m)
    if revision>=17:soften(g,m)


def soften(g,m):
    """A cloth tie, short beard and a rain-shedding layer meeting at the collar."""
    from meshkit import lamp
    tie,beard,grass,hem=Mesh(),Mesh(),Mesh(),Mesh()
    rng=Random(831)
    scarf=finish('领巾 · 松烟',(.033,.049,.059),.764)
    hair=finish('舟子 · 须发',(.022,.012,.006),.793)
    coat(scarf,'cloth',.725,.037)
    root=V((-.029,-2.238,1.714))
    # Soft felt neck seal and folded edge above the shoulder.
    for i in range(5):
        row=[]
        for j in range(45):
            a=TAU*j/44
            row.append(root+V((.118*cos(a)-.007*i,.131*sin(a),.021*i+.044*cos(a)+.005*sin(4*a))))
        tie.tube(row,.029,scarf if i<4 else m['indigo'],10)
    tie.tube([root+V((-.103,y,z)) for y,z in ((.013,.0),(.055,-.079),(.07,-.128),
             (.092,-.151))],[.032,.032,.026,.005],scarf,9)
    def face(x,y,z):return CAP+V((x,y,z))
    for s in [-1,1]:
        beard.ball(face(.021,.093*s,-.119),(.025,.019,.037),m['skin'],10,8)
        brow=[face(-.093,.012*s,-.087),face(-.101,.033*s,-.076),face(-.082,.067*s,-.081)]
        beard.tube(brow,[.005,.007,.002],hair,8)
        beard.tube([p-Z*.018+X*.001 for p in brow],[.001,.004,.001],hair,8)
        beard.tube([face(-.118,.0,-.147),face(-.102,.039*s,-.15),face(-.086,.057*s,-.18)],
                   [.006,.012,.002],hair,8)
        tie.tube([face(.011,s*.14,.074),face(.0,.103*s,-.12),face(-.091,.052*s,-.222),
                  face(-.093,0,-.23)],.0045,m['reed'],6)
    beard.ball(face(-.059,0,-.195),(.065,.075,.067),hair,18,10)
    for _ in range(65):
        y=rng.uniform(-.064,.064)
        beard.tube([face(-.102+abs(y)*.36,y,-.166),face(-.118+abs(y)*.45,y,-.208),
                    face(-.122+abs(y)*.39,rng.uniform(.5,1.1)*y,-.279+abs(y)*.94+rng.uniform(-.012,.012))],
                   [.004,.007,.001],hair,5)
    for i in range(190):
        a=TAU*i/190
        n=X*cos(a)+Y*sin(a)
        bend=rng.uniform(-.068,.068)
        top=root+Z*.033+n*.124
        turn=root+V((.044+.155*cos(a),.223*sin(a),-.051))
        end=root+V((.077+.251*cos(a+bend),.322*sin(a+bend),-.205-.055*cos(a)+rng.uniform(-.054,.039)))
        grass.tube([top,turn,end],[.004,.008,.001],rng.choice(m['thatch']),5)
    for side,u in zip([-1,1],GRIPS):
        grip=staff(u)
        elbow=V((.017-.057*side,-2.246+.221*side,1.349+.023*side))
        wrist=grip+X*.057
        for t,r in [(.214,.098),(.263,.102),(.677,.085),(.754,.083),(.832,.081)]:
            hem.rod(elbow.lerp(wrist,t),elbow.lerp(wrist,t+.041),(r-.005,r+.003),m['indigo'],16)
    tie.finish('舟子 · 领巾与帽带',g)
    beard.finish('舟子 · 短须与眉骨',g)
    grass.finish('舟子 · 叠蓑',g)
    hem.finish('舟子 · 袖褶',g)
    lamp(g,'船尾 · 对岸漫反光',(-1.963,-1.331,2.247),(.998,.758,.558),23.7,2.12,
         target=(.0,-2.21,1.375))
