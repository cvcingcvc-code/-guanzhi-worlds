"""The bony landmarks, clay relief and painted contours share an eye-level datum."""
from math import exp, pi, cos, sin, sqrt
from scipy.interpolate import PchipInterpolator
import numpy as np

from .form import Mesh, V, X, Y, Z, TAU, angles, sample, wrap, solid, sections, bead, ribbon

# Height, half width, front, and back, at full size. Chin to crown measures 78 cm.
PROFILE = np.array([
    (-.364,.023,-.164,-.117),(-.354,.078,-.212,-.053),(-.33,.128,-.251,.028),
    (-.293,.181,-.263,.129),(-.249,.218,-.259,.193),(-.195,.245,-.262,.234),
    (-.128,.266,-.267,.271),(-.064,.274,-.266,.298),(.015,.269,-.258,.307),
    (.097,.273,-.269,.314),(.165,.271,-.262,.314),(.237,.255,-.236,.293),
    (.313,.214,-.177,.244),(.371,.143,-.096,.181),(.404,.068,-.022,.109),
    (.414,.012,.031,.064)])
AXIS = PchipInterpolator(PROFILE[:,0],PROFILE[:,1:])


def relief(x,z):
    """Local volumes of an oval face, in metres, measured towards the camera."""
    a = abs(x)
    def mound(c,h,w,d):
        return np.exp(-((a-c)/w)**2-((z-h)/d)**2)
    lift = .021*mound(.158,-.083,.092,.09)
    lift += .017*mound(.116,.076,.084,.043)-.018*mound(.117,.014,.068,.055)
    lift += .013*mound(.108,.008,.053,.025)
    lift += .039*mound(0.,-.018,.041,.119)+.058*mound(0.,-.092,.046,.043)
    lift += .032*mound(.047,-.112,.025,.023)-.012*mound(.032,-.126,.016,.013)
    lift -= .009*mound(.069,-.122,.014,.024)
    lift += .014*mound(.014,-.155,.011,.031)-.003*mound(.001,-.155,.014,.025)
    lift += .031*mound(.003,-.191,.069,.025)+.021*mound(.007,-.220,.062,.018)
    lift -= .014*mound(.079,-.197,.017,.018)+.006*mound(.023,-.252,.041,.017)
    lift += .021*mound(.019,-.301,.066,.041)+.006*mound(.174,-.183,.062,.056)
    return lift


def front(x,z,offset=.002):
    w,low,high = AXIS(z)
    c = sqrt(max(0.,1.-(x/w)**2))
    return V((x,(low+high)*.5-c*((high-low)*.5+float(relief(x,z)))-offset,z))


def skull(k,m,detail):
    nx,nz = ((104,99),(72,61),(40,31))[detail]
    a = np.linspace(-pi,pi,nx,endpoint=False)
    a = a-.52*np.sin(a)
    z = np.linspace(PROFILE[0,0],PROFILE[-1,0],nz)[:,None]
    w,low,high = (q[:,None] for q in AXIS(z[:,0]).T)
    x = np.sin(a)*w
    y = (low+high)*.5-(high-low)*.5*np.cos(a)-np.maximum(0.,np.cos(a))*relief(x,z)
    points = np.stack((x,y,z+np.zeros_like(x)),axis=-1)
    wrap(k,points,m['粉壁'])
    for sign in (-1,1):
        # The ear is broad at the helix, tapering into a pendant lobe.
        profile = [(-.259,.017,.019,.263,-.057),(-.243,.036,.029,.268,-.057),
                   (-.194,.043,.037,.273,-.051),(-.105,.045,.039,.286,-.035),
                   (-.033,.051,.045,.294,-.021),(.044,.051,.042,.297,-.017),
                   (.074,.036,.028,.292,-.023),(.082,.012,.011,.285,-.021)]
        solid(k,[(h,w,d,sign*x,y) for h,w,d,x,y in profile],m['粉壁'],16 if detail==0 else 9)
        arc = [(.269,-.092,-.214),(.297,-.076,-.143),(.326,-.058,-.038),
               (.329,-.054,.022),(.310,-.056,.061),(.288,-.059,.066),(.271,-.054,.044)]
        k.tube([(x*sign,y,z) for x,y,z in arc],[.005,.011,.015,.016,.014,.011,.009],m['粉壁'],7)
        k.tube([(x*sign,y,z) for x,y,z in (
            (.278,-.086,-.167),(.287,-.084,-.123),(.296,-.074,-.068),
            (.302,-.064,-.018),(.294,-.059,.014),(.282,-.061,.027))],
            [.002,.006,.01,.013,.012,.004],m['粉颊'],6)


def eyes(k,m,detail):
    n = (30,18,11)[detail]
    for sign in (-1,1):
        def slit(t,v):
            a = .047+.143*t
            wave = max(.0001,sin(pi*t))**.84
            z = .004+.005*t+(.011*wave)*(2*v-1.)-.007*sin(2.8*t)
            return a*sign,z
        rows = [[front(*slit(t,v),.0035) for t in sample(n)] for v in (0.,.48,1.)]
        k.strip(rows,m['眼'],smooth=True)
        # A dark iris partially concealed by both lids.
        def iris(t,v):
            a,b = slit(t,v)
            return front(a,b,.0049)
        k.strip([[iris(.44+q*(.102+.049*sin(pi*v)),v)
                  for q in (-1.,-.46,.0,.46,1.)] for v in (.0,.35,.68,1.)],
                m['瞳'],smooth=True)
        if detail<2:
            bead(k,iris(.407,.556)-Y*.0012,.0036,.002,.0028,m['石灰'],7)
        for v,paint,width in ((1.,'青墨',.0068),(0.,'胭脂',.0029)):
            k.tube([front(*slit(t,v),.0057) for t in sample(n)],
                   [width*(.161+.909*sin(t*pi)**.53) for t in sample(n)],
                   m[paint],6 if detail<2 else 4)
        k.tube([front(sign*(.054+.129*t),.024+.012*t+.004*sin(pi*t),.0028)
                for t in sample(n//2)],
               [.001+.002*sin(pi*t) for t in sample(n//2)],m['粉颊'],5)
        brow,thick=[],[]
        for t in sample(n):
            z = .063+.019*t+.027*sin(t*pi)-.012*t**5
            brow.append(front(sign*(.034+.178*t),z,.0046))
            thick.append(.001+.0079*sin(pi*t**.82)**.59)
        ribbon(k,brow,thick,m['青墨'])
        k.tube([front(sign*(.018+.023*t),-.126-.004*sin(pi*t)+.002*t,.0033)
                for t in sample(8 if detail<2 else 4)],
               [.0005+.0039*sin(pi*t) for t in sample(8 if detail<2 else 4)],m['胭脂'],5)


def lips(k,m,detail):
    n = (44,28,16)[detail]
    rows = [[] for _ in range(5)]
    seam = []
    for i in sample(n):
        u = 2*i-1.
        a = abs(u)
        x = .079*u
        z = -.202+.010*a**2+.002*cos(2*pi*u)
        top = (.017+.006*sin(2*pi*a))*max(0.,1-a*a)**.87
        bottom = .021*(1-a*a)**1.27
        for j,d in enumerate((top,.51*top,0.,-.43*bottom,-bottom)):
            rows[j].append(front(x,z+d,.0031+(.001 if j%2 else 0.)))
        seam.append(front(x,z,.0046))
    k.strip(rows[:3],m['绛'],smooth=True)
    k.strip(rows[2:],m['朱唇'],smooth=True)
    k.tube(seam,[.0005+.0023*sin(pi*t)**.72 for t in sample(n)],m['唇影'],5)


def cap(k,m,detail,main):
    n = (72,42,24)[detail]
    curls = (24,18,12)[detail]
    def hairline(a):
        return .225-.325*(.5-.5*cos(a))-.036*sin(a*2.)**2
    def at(a,t):
        h = hairline(a)
        z = h+(.412-h)*t
        w,low,high = AXIS(z)
        thick = .015+.004*cos(curls*a+t*4.6)*sin(pi*t)
        return V(((w+thick)*sin(a),.5*(low+high)-((high-low)*.5+thick)*cos(a),z+.012*t))
    k.strip([[at(a,t) for a in angles(n)] for t in sample(15 if detail==0 else 8)],
            m['靛'],closed=True,smooth=True)
    k.face(tuple(range(len(k.v)-n,len(k.v))),m['靛'])
    if main:
        path = [at(a,.004) for a in angles(n)+[TAU]]
        k.tube(path,.013,m['绀青'],8)
        bumps = (36,28,20)[detail]
        for j in range(bumps):
            a = TAU*(j+.5)/bumps
            p = at(a,.077)
            bead(k,p,.024,.021,.023,m['绀青'],8 if detail<2 else 6)
        solid(k,[(.371,.094,.099,0.,.037),(.403,.117,.112,0.,.039),
                 (.447,.129,.125,0.,.036),(.498,.105,.111,0.,.032),
                 (.535,.068,.072,0.,.029),(.548,.023,.027,0.,.025)],m['靛'],32)
        for i in range(13):
            a = TAU*i/13.
            ps = [(.119*sin(a),.036-.116*cos(a),.423),(.129*sin(a+.2),.036-.127*cos(a+.2),.461),
                  (.102*sin(a+.47),.029-.101*cos(a+.47),.506),(.049*sin(a+.71),.026-.047*cos(a+.71),.535)]
            k.tube(ps,[.002,.006,.004,.001],m['绀青'],5)


def portrait(figure, position, tilt, scale=1.,style='主尊'):
    main = style=='主尊'
    detail = (1 if figure.shop.preview else 0) if main else 2
    face,brush,hair = Mesh(),Mesh(),Mesh()
    m = figure.shop
    skull(face,m,detail)
    eyes(brush,m,detail)
    lips(brush,m,detail)
    if style!='弟子':
        cap(hair,m,detail,main)
        bead(brush,front(0.,.087,.0026),.012,.008,.012,m['朱砂'],13 if main else 7)
        if main:
            bead(brush,front(0.,.089,.0097),.005,.001,.005,m['堆金'],8)
    figure.place(face,'面与耳',position,tilt,scale)
    figure.place(brush,'垂目与唇色',position,tilt,scale)
    figure.place(hair,'绀发',position,tilt,scale)
