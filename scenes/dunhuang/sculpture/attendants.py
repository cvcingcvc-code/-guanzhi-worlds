"""Six individual standing figures, each posed in the local frame of a niche ledge."""
from dataclasses import dataclass
from math import cos, pi, sin, sqrt
from scipy.interpolate import PchipInterpolator

from .form import Figure, Mesh, V, X, Y, Z, TAU, angles, sample, bead, solid, wrap
from .portrait import portrait
from .hand import offer


@dataclass(frozen=True)
class Pose:
    label: str
    x: float
    y: float
    eye: float
    heading: float
    lean: float
    turn: float
    pitch: float
    tilt: float
    robe: str
    mantle: str
    hem: str
    gesture: str


STANDING = (
    Pose('左 · 弟子', -1.617,7.26,2.493,.183,.045,.125,.127,-.036,'绛','土黄','孔雀','合掌'),
    Pose('右 · 弟子', 1.607,7.24,2.526,-.246,-.037,-.076,.158,.041,'粉绿','绿土','土黄','持钵'),
    Pose('左 · 内胁侍',-2.088,5.876,2.666,.441,.054,.117,.14,-.044,'石绿','朱砂','石青','托莲'),
    Pose('右 · 内胁侍',2.084,5.886,2.647,-.58,-.049,-.135,.12,.087,'赭','石青','粉绿','低合掌'),
    Pose('左 · 外胁侍',-2.691,5.398,2.961,.803,.079,.173,.152,-.102,'绛','石绿','靛','执珠'),
    Pose('右 · 外胁侍',2.686,5.418,2.921,-.729,-.074,-.104,.193,.08,'绀青','朱砂','孔雀','捧花'),
)

HEIGHT = 2.22
ROBE = PchipInterpolator(
    [.178,.288,.576,.817,1.058,1.229,1.374,1.458,1.543,1.71,1.826,1.917,1.974,2.014],
    [[.268,.203],[.25,.177],[.213,.168],[.199,.165],[.222,.167],[.225,.169],
     [.176,.149],[.161,.132],[.166,.139],[.198,.155],[.222,.149],[.236,.142],
     [.181,.116],[.093,.093]])


def axis(p,z):
    x = p.lean*(.47*sin(4.56*z-.413)+.61*z/HEIGHT)
    y = .012*sin(z*4.04)-.024*z/HEIGHT
    return V((x,y,z))


def body(figure,p,monk):
    k,m = Mesh(),figure.shop
    # The weight of the figure falls through the robe and feet to a low clay plinth.
    solid(k,[(0.,.31,.275,0.,.0),(.034,.328,.297,0.,0.),
             (.058,.326,.296,0.,0.),(.075,.287,.254,0.,0.),(.109,.296,.263,0.,0.)],m['褐'],16)
    solid(k,[(.093,.289,.257,0.,0.),(.113,.31,.267,0.,0.),(.132,.302,.26,0.,0.)],
          m['绿土' if monk else '石绿'],16)
    for side in (-1.,1.):
        y = -.079+.018*side*(1. if p.x<0 else -1.)
        bead(k,(side*.092,y,.176),.071,.151,.054,m['深衣'],10)
        k.tube([(.092*side,y,.181),(.094*side,y+.028,.259),(.112*side,y,.498)],
               [.063,.058,.07],m['土黄'],7)
    figure.place(k,'小座与履')
    robe,work = Mesh(),Mesh()
    an = [a+pi for a in angles(40)]
    shoulder = 1. if p.x<0 else -1.

    def at(a,z,ext=0.):
        w,d = ROBE(z)
        low = max(0.,1.-z/1.641)
        shift = axis(p,z)
        twist = 2.3*z+.723*p.x
        flutes = (.016*sin(14*a+twist)+.006*cos(18*a-1.121*z)+.012*sin(5*a+z))*low**.52
        flutes += (.007*sin(11.*a-1.4*z)+.006*cos(8.*a+z))
        flutes += .008*sin(36.*z+3.*sin(a))*max(0.,1.-abs(z-1.39)*6.)
        if monk:
            d += .018
            w += .011
        drop = max(0.,(z-1.757)/.257)**1.48*(.069*max(0.,cos(a))**1.37+.019*cos(3.*a))
        return shift+V(((w+flutes+ext)*sin(a),-(d+flutes+ext)*cos(a),
                        low*(.026*sin(7*a)+.021*cos(5*a+twist))-drop))
    curve = [.195,.23,.274,.34,.416,.584,.719,.864,1.003,1.11,1.24,1.362,
             1.413,1.438,1.497,1.524,1.61,1.709,1.778,1.838,1.897,1.954,1.985,2.002]
    wrap(robe,[[at(a,z) for a in an] for z in curve],m[p.robe])
    for z,r,paint in ((.254,.012,p.hem),(.335,.006,'土黄'),(1.414,.018,p.hem),
                      (1.458,.016,'藤黄'),(1.491,.009,p.hem)):
        path = [at(a,z+.016*cos(2.*a+.73),.005) for a in an+[3*pi]]
        work.tube(path,r,m[paint],5)
    # A sash crosses the body and tucks into the belt. Suppress raised edges
    # at the belt and shoulder so they meet the sculpted body.
    def cross(t,v):
        a = shoulder*(-.94+2.14*t+.971*(v-.5))
        h = 1.393+.551*t-.069*(v-.5)
        offset = .008+.018*sin(v*pi)-.017*(1.-sin(pi*t))**4
        return at(a,h,offset)
    steps = sample(27)
    robe.strip([[cross(t,v) for v in (0.,.12,.26,.482,.627,.869,1.)] for t in steps],
               m[p.mantle],smooth=True)
    for v in (.035,.936):
        work.tube([cross(t,v) for t in steps],.0072,m['土黄' if monk else '藤黄'],5)
    if not monk:
        for j in range(6):
            c = .123+.126*j
            rows = []
            for t in sample(6):
                d = .013+.108*sin(pi*t)
                rows.append([cross(c+.057*(t-.5),v)-Y*.003 for v in (.5-d,.5,.5+d)])
            work.strip(rows,m['藤黄'])
    for i in (-1,1):
        def fall(t,v):
            a = i*(.635-.331*t+.187*sin(5.51*t+p.tilt*6)+.423*(v-.5))
            z = .233+1.213*t+.027*sin(4*v)
            return at(a,z,.007+.014*sin(pi*v)-.013*t**6)
        robe.strip([[fall(t,v) for v in (0.,.237,.551,.87,1.)] for t in sample(27)],
                   m[p.mantle if (i==-1 or monk) else p.hem],smooth=True)
        work.tube([fall(t,.091) for t in sample(27)],.006,m['土黄'],5)
    # Folds turn into a broad neckline. The old flat arc cut across both shoulders.
    shift = axis(p,1.958)
    head = V((p.lean,-.051,HEIGHT))
    k=Mesh()
    k.tube([shift-Z*.134,shift-Z*.076,shift+Z*.011,shift+Z*.069,head-Z*.096,head-Z*.049],
           [.093,.095,.084,.078,.082,.091],m['粉壁'],15)
    for z,r in ((1.981,.013),(1.997,.008)):
        work.tube([at(a,z,.008) for a in an+[3*pi]],r,m[p.hem],6)
    if not monk:
        for j in range(2):
            path = []
            for a in an+[3*pi]:
                z = 1.775+.128*sin(a)**2-j*.046
                if cos(a)<0.:
                    z = 1.903-j*.046
                # Let each strand rise over the folds and return to the shoulders.
                bulge = .01+.029*max(0.,cos(a))**2
                path.append(at(a,z,bulge))
            work.tube(path,.005,m['堆金'],5)
            for i in range(13,28,3):
                bead(work,path[i],.014,.011,.014,m['堆金'],6)
        bead(work,at(0.,1.708,.035),.036,.013,.041,m['堆金'],9)
        bead(work,at(0.,1.711,.048),.022,.009,.026,m['孔雀'],8)
        # One border of paired leaflets, following the raised folds at the hem.
        for j in range(23):
            a = j*TAU/23.
            v = .019*sin(3.63*a)
            q = [at(a+da,z+v,.011) for da,z in ((-.067,.381),(0.,.342),(0.,.439),(.067,.382))]
            work.strip([q[:2],q[2:]],m['土黄'])
    figure.place(robe,'曳地裙与斜帔')
    figure.place(work,'镶缘与璎珞')
    figure.place(k,'颈塑')


def crown(figure,position,turn,p):
    k,m = Mesh(),figure.shop
    solid(k,[(.228,.197,.24,0.,.033),(.31,.241,.239,.0,.042),
             (.422,.213,.198,.0,.034),(.534,.146,.149,0.,.053),
             (.61,.064,.085,0.,.042)],m['靛'],16)
    for z,r,paint in ((.272,.254,'赭'),(.303,.247,'堆金'),(.49,.167,'堆金')):
        path = [V((r*sin(a),.024-r*1.126*cos(a),z-.063*sin(a)**2))
                for a in angles(21)+[TAU]]
        k.tube(path,.022,m[paint],6)
    for j in range(8):
        a = TAU*j/8
        u = V((sin(a),-cos(a),0.))
        v = V((cos(a),sin(a),0.))
        b = .244*u+Y*.02+Z*(.239+.046*cos(a)*cos(a))
        top = b+Z*(.161+.06*cos(a)**2)+u*.059
        mid = (b+top)*.5
        k.strip([[b-v*.031,b+v*.031],[mid-v*.086,mid+v*.086],
                 [top-v*.003,top+v*.003]],m['朱砂' if j%2 else '藤黄'])
        bead(k,mid+u*.012,.039,.044,.057,m[p.hem],7)
        bead(k,top,.021,.024,.024,m['堆金'],6)
    for i in (-1.,1.):
        k.tube([(i*.202,.048,.24),(i*.274,.044,-.041),(i*.251,.098,-.38),
                 (i*.212,.139,-.625)],[.086,.072,.064,.012],m['靛'],7)
        b=V((.276*i,-.059,-.218))
        k.tube([b,b-Z*.132],.014,m['堆金'],6)
        bead(k,b-Z*.151,.029,.026,.058,m['石绿'],8)
    figure.place(k,'宝冠与耳坠',position,turn,.413)


def palms(p,inner):
    sign = 1. if inner else -1.
    if p.gesture in ('合掌','低合掌'):
        z = 1.696 if p.gesture=='合掌' else 1.604
        return (V((.0417*sign,-.282,z)),(-sign*.087,-.181,.973),
                (-sign,0.,0.),.032,.697)
    if p.gesture in ('持钵','捧花'):
        return (V((sign*.181,-.302,1.457)),(-sign*.904,-.352,.015),
                (.0,-.234,1.),.118,.734)
    if sign*p.x<0 and p.gesture=='执珠':
        return (V((.172,-.228,1.686)),(-.852,-.113,.416),
                (.0,.862,.319),.156,.752)
    if sign*p.x<0:
        return (V((sign*.135,-.282,1.61)),(-sign*.711,-.462,.33),
                (.0,-.261,1.),.263,.66)
    if p.gesture=='执珠':
        return (V((sign*.283,-.162,1.277)),(sign*.034,-.281,-.922),
                (.0,-1.,.11),.273,.694)
    return (V((sign*.167,-.212,1.286)),(-sign*.913,-.164,.083),
            (.0,.72,.471),.156,.752)


def arms(figure,p,monk):
    m,k = figure.shop,Mesh()
    for sign in (-1.,1.):
        wrist,tip,facing,bend,fan = palms(p,sign>0.)
        shoulder = axis(p,1.867)+X*(.206*sign)
        direction = wrist-shoulder
        reach = direction.length
        axis1 = direction.normalized()
        hint = V((.543*sign,.091,-1.))
        axis2 = (hint-axis1*axis1.dot(hint)).normalized()
        upper,lower = .384,.328
        along = (upper**2-lower**2+reach**2)/(2.*reach)
        elbow = shoulder+axis1*along+axis2*sqrt(max(.001,upper**2-along**2))
        # Lay the shoulder into the robe. Both the weighted sleeve and the
        # bare forearm turn around the elbow, avoiding a pinched corner.
        start = elbow.lerp(shoulder,.293)
        end = elbow.lerp(wrist,.293)
        bend_points = [start.lerp(elbow,t).lerp(elbow.lerp(end,t),t) for t in sample(6)]
        into = shoulder.lerp(elbow,.071)
        points = [shoulder-X*(sign*.099)+Z*.023,
                  shoulder-X*(sign*.041)+Z*.031,shoulder+Z*.023,into,
                  shoulder.lerp(elbow,.252),shoulder.lerp(elbow,.371),
                  shoulder.lerp(elbow,.466),shoulder.lerp(elbow,.543)]
        if monk:
            cuff = elbow.lerp(wrist,.723)
            k.tube(points+bend_points+[elbow.lerp(wrist,.481),elbow.lerp(wrist,.657),cuff],
                   [.071,.089,.086,.091,.097,.105,.1,.104]+
                   [.106,.103,.102,.091,.086,.087,.089]+[.084,.092,.087],m[p.mantle],12)
            k.tube([elbow.lerp(wrist,.654),cuff],[.095,.091],m[p.hem],11)
            k.tube([elbow.lerp(wrist,.628),elbow.lerp(wrist,.673)],.096,m['藤黄'],10)
            k.tube([elbow.lerp(wrist,.676),elbow.lerp(wrist,.841),wrist,wrist+V(tip).normalized()*.011],
                   [.054,.041,.03,.028],m['粉壁'],10)
        else:
            k.tube(points+[shoulder.lerp(elbow,.669),shoulder.lerp(elbow,.727)],
                   [.062,.076,.083,.089,.088,.083,.079,.081,.079,.081],m[p.mantle],12)
            k.tube([shoulder.lerp(elbow,.618),shoulder.lerp(elbow,.706),shoulder.lerp(elbow,.731)],
                   [.083,.087,.084],m[p.hem],12)
            k.tube([shoulder.lerp(elbow,.649),shoulder.lerp(elbow,.676)],.087,m['藤黄'],11)
            k.tube([shoulder.lerp(elbow,.603)]+bend_points+
                   [elbow.lerp(wrist,.498),elbow.lerp(wrist,.711),wrist,wrist+V(tip).normalized()*.01],
                   [.057,.064,.061,.057,.053,.051,.052,.052,.049,.042,.029,.027],m['粉壁'],11)
            ring = (wrist-elbow).normalized()
            for r,z in ((.038,.012),(.041,.044)):
                a = wrist-ring*z
                k.tube([a-ring*.007,a+ring*.007],r,m['堆金'],9)
            # A narrow hanging return of the silk is visible beyond the elbow.
            if p.x*sign>0.:
                base = shoulder.lerp(elbow,.569)+Y*.017
                rows = []
                for t in sample(25):
                    centre = base.lerp(axis(p,.505)+X*(sign*.197),t)
                    centre += Y*(.077*sin(pi*t))+X*(sign*.067*sin(4.38*t))
                    u = V((sign*.042,.023,.026*sin(6.166*t)))
                    rows.append([centre-u,centre-Y*.018,centre+u])
                k.strip(rows,m[p.hem],smooth=True)
                k.tube([q[-1] for q in rows],.006,m['土黄'],5)
        offer(figure,'右掌' if sign<0 else '左掌',wrist,tip,facing,sign<0,.428,bend,fan)
    figure.place(k,'垂袖与臂')


def lotus(k,m,base,r):
    for j in range(8):
        a = TAU*j/8.
        u = V((sin(a),-cos(a),0.))
        v = V((cos(a),sin(a),0.))
        c = base+u*r*.21
        mid = base+r*(u*.663+Z*.284)
        top = base+r*(u*.83+Z*.822)
        k.strip([[c-v*r*.16,c+v*r*.16],[mid-v*r*.28,mid+v*r*.28],
                 [top-v*r*.018,top+v*r*.018]],m['粉颊' if j%2 else '石灰'],smooth=True)
    bead(k,base+Z*r*.48,r*.406,r*.406,r*.296,m['藤黄'],9)


def offerings(figure,p):
    k,m = Mesh(),figure.shop
    if p.gesture in ('持钵','捧花'):
        solid(k,[(1.478,.068,.068,0.,-.322),(1.505,.072,.072,0.,-.322),
                 (1.526,.106,.106,0.,-.322),(1.58,.138,.138,0.,-.322),
                 (1.597,.134,.134,0.,-.322),(1.598,.12,.12,0.,-.322),
                 (1.575,.112,.112,0.,-.322),(1.523,.068,.068,0.,-.322)],m['孔雀'],18)
        k.tube([(sin(a)*.134,-.322-cos(a)*.134,1.591) for a in angles(19)+[TAU]],
               .006,m['堆金'],6)
        if p.gesture=='捧花':
            lotus(k,m,V((0.,-.322,1.566)),.161)
    if p.gesture=='托莲':
        foot = V((.063,-.337,1.67))
        top = V((.121,-.351,1.84))
        k.tube([foot-Z*.106,foot,top-X*.023,top],.008,m['石绿'],6)
        lotus(k,m,top,.112)
    if p.gesture=='执珠':
        pts=[V((-.275+.06*sin(a),-.192+.027*sin(a),.995+.21*cos(a)))
             for a in angles(22)+[TAU]]
        k.tube(pts,.007,m['褐'],5)
        for v in pts[:-1]:
            bead(k,v,.016,.016,.016,m['藤黄'],6)
    figure.place(k,'供具')


def build(shop):
    for p in STANDING:
        monk = '弟子' in p.label
        f = Figure(shop,p.label,(p.x,p.y,.60),p.heading,factor=(p.eye-.6)/HEIGHT)
        position = (p.lean,-.051,HEIGHT)
        tilt = (p.pitch,p.tilt,p.turn)
        portrait(f,position,tilt,.43 if monk else .413,'弟子' if monk else '胁侍')
        if not monk:
            crown(f,position,tilt,p)
        body(f,p,monk)
        arms(f,p,monk)
        offerings(f,p)
