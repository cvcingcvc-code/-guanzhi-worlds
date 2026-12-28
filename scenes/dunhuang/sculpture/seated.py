"""The central seated adult figure. Model heights measured from the cave floor."""
from math import cos, pi, sin
from scipy.interpolate import PchipInterpolator
import numpy as np
from .form import Mesh, V, X, Y, Z, TAU, sample, angles, solid, sections, bead, wrap
from .portrait import portrait
from .hand import offer

TORSO = np.array([
    (1.563,.488,.311,0.,.01),(1.743,.526,.356,-.01,-.016),
    (1.919,.494,.343,-.012,-.028),(2.121,.473,.334,-.006,-.018),
    (2.363,.523,.385,.006,-.019),(2.489,.586,.398,.009,-.017),
    (2.649,.633,.349,.003,-.009),(2.765,.598,.307,-.002,-.014),
    (2.827,.494,.281,-.005,-.024),(2.896,.302,.217,-.005,-.026),
    (2.954,.151,.18,0.,-.026)])
SECTION = PchipInterpolator(TORSO[:,0],TORSO[:,1:])


def chest(a,z,extra=0.):
    w,d,x,y = SECTION(z)
    return V((x+(w+extra)*sin(a), y-(d+extra)*cos(a),z))


def upper(figure):
    k,m = Mesh(),figure.shop
    solid(k,sections(TORSO,32),m['粉壁'],56)
    solid(k,sections([(2.791,.253,.229,0.,-.036),(2.848,.219,.197,0.,-.032),
             (2.906,.182,.186,0.,-.028),(3.003,.177,.173,0.,-.024),
             (3.126,.193,.186,0.,-.019),(3.232,.214,.196,0.,-.013)],12),m['粉壁'],40)
    for z in (2.909,2.947,2.982):
        k.tube([(.181*sin(a),-.026-.185*cos(a),z-.014*cos(a))
                for a in np.linspace(-1.28,1.28,23)],.0049,m['粉壁'],6)
    figure.place(k,'颈项与胸塑')

    # An under-robe and one much deeper outer wrap. The folded edges follow the clay.
    cloth,edge = Mesh(),Mesh()
    a1 = [pi+a for a in angles(72)]
    for j in (0,1):
        def seam(a):
            v = min(1.,(1.-cos(a))/.412)
            if j:
                return 1.884+.976*(1.-(1.-v)**1.72)+.039*sin(a)+.027*sin(3*a)
            return 2.639+.213*min(1.,(1.-cos(a))/.322)+.047*sin(a)
        def point(a,t):
            z = 1.648+(seam(a)-1.648)*t
            q = sin(pi*t)
            relief = .018 if not j else .043
            if j:
                relief += (.021*sin(17.*a+.788*z)+.012*cos(27.*a-.12*z))*q
                relief += .016*sin(24*t+3.2*a)*(1.-t)**.51
            else:
                relief += (.009*sin(22.*a+t)+.004*cos(31.*a))*q
            return chest(a,z,relief)
        cloth.strip([[point(a,t) for a in a1] for t in sample(24)],
                    m['朱砂' if j else '土黄'],closed=True,smooth=True)
        rim = a1+[a1[0]]
        path = [point(a,1.) for a in rim]
        edge.tube(path,.034 if j else .022,m['赭' if j else '孔雀'],8)
        edge.tube([p+Z*.015 for p in path],.009,m['藤黄'],6)
        for d,depth in ((.085,.012),(.149,.014),(.231,.009)):
            lower = [point(a,1.-d) for a in rim]
            edge.tube(lower,depth,m['朱砂' if j else '土黄'],7)
    # A small, aged flower worked into the lining.
    for i in range(8):
        a = TAU*i/8
        path = [chest(.112*sin(a)*t,2.337+.076*cos(a)*t,.025) for t in sample(6)]
        edge.tube(path,[.003,.009,.013,.015,.013,.009,.001],m['孔雀'],5)
    bead(edge,chest(0.,2.337,.036),.017,.01,.017,m['藤黄'])
    figure.place(cloth,'交领与袒覆')
    figure.place(edge,'衣缘与心花')


def build(figure):
    portrait(figure,(0.,-.05,3.36),(.122,0.,-.012))
    upper(figure)
    arms(figure)
    lap(figure)
    plinth(figure)


def arms(figure):
    m = figure.shop
    for sign in (-1.,1.):
        right = sign<0
        wrist = V((-.673,-.596,2.236) if right else (.691,-.643,2.061))
        k,edge = Mesh(), Mesh()
        def sleeve(p,j,a):
            t = min(1.,max(0., (p.z-1.78)/1.04))
            relief = (.014*sin(17.*a-6.41*t)+.009*sin(8.*a+3.7*t))*sin(t*pi)**.59
            return p+V((sin(a)*relief,-cos(a)*relief,.047*sin(2.*a+.65*t)*(1.-t)))
        solid(k,sections([(1.744,.113,.197,sign*.629,.01),
             (1.793,.158,.236,sign*.684,.0),(1.913,.211,.294,sign*.675,-.049),
             (2.103,.182,.279,sign*.669,-.073),(2.326,.157,.253,sign*.641,-.048),
             (2.533,.178,.245,sign*.582,-.026),(2.678,.183,.238,sign*.539,-.023),
             (2.765,.158,.189,sign*.489,-.019),(2.823,.12,.132,sign*.431,-.033),
             (2.848,.056,.043,sign*.384,-.04)],25),m['朱砂'],36,sleeve)
        # The forearm emerges from a broad cuff dropping below the elbow.
        def ring(a,t):
            center = V((sign*(.652+.041*t),-.166-.335*t,2.038+(wrist.z-2.038)*t))
            w = .201-.083*t+.008*sin(19.*t+.3*sin(a))
            h = .207-.086*t
            return center+V((w*cos(a),.027*sin(a)-.038*t*cos(a),
                             h*sin(a)-.132*(1.-t)*max(0.,-sin(a))**2))
        a1 = angles(32)
        k.strip([[ring(a,t) for a in a1] for t in sample(13)],m['赭'],closed=True,smooth=True)
        for t,r,paint in ((.13,.021,'朱砂'),(.28,.016,'朱砂'),(.445,.012,'赭'),
                          (.638,.014,'土黄'),(.842,.019,'孔雀'),(.951,.011,'藤黄')):
            edge.tube([ring(a,t) for a in a1+[TAU]],r,m[paint],6)
        k.strip([[ring(a,1.) for a in a1],
                 [ring(a,1.)*.5+wrist*.5+Y*.075 for a in a1]],m['深衣'],closed=True,smooth=True)
        figure.place(k,'右袖与腕' if right else '左袖与腕')
        figure.place(edge,'右袖口' if right else '左袖口')
        if right:
            offer(figure,'右掌 · 施无畏',wrist,(.012,-.159,.989),(-.126,-1.,-.04),True,
                  size=1.074,bend=.062,spread=.913,reach=(0.,.151,-.048))
        else:
            offer(figure,'左掌 · 垂覆',wrist,(.044,-.659,-.831),(.123,-.857,.665),False,
                  size=1.061,bend=.147,spread=1.283,reach=(0.,.211,-.019))


def plinth(figure):
    k,m = Mesh(),figure.shop
    def moulding(z,w,d,h,paint):
        # Press a narrow bevel into the upper and lower edges and blunt the corners.
        inset = min(h*.216,.014)
        rows = []
        for offset,cut in ((0.,inset),(inset,0.),(h-inset,0.),(h,inset)):
            x,y = w*.5-cut,d*.5-cut
            c = .032
            rows.append([(u,v-.044,z+offset-.5*h) for u,v in
                [(-x+c,-y),(x-c,-y),(x,-y+c),(x,y-c),(x-c,y),(-x+c,y),(-x,y-c),(-x,-y+c)]])
        wrap(k,rows,m[paint],smooth=False)
    for row in ((.656,2.092,1.584,.112,'赭'),(.739,2.027,1.538,.065,'朱砂'),
                (.917,1.883,1.447,.324,'孔雀'),(1.092,1.958,1.486,.058,'土黄'),
                (1.163,1.998,1.527,.097,'朱砂'),(1.237,1.959,1.496,.069,'褐')):
        moulding(*row)
    # A diamond mosaic, modelled on four unequal facets beneath each hanging fold.
    for side,u,n,count,length in [
            (V((0.,-.767,0.)),X,-Y,12,1.856),
            (V((-.941,-.044,0.)),-Y,-X,9,1.414),
            (V((.941,-.044,0.)),Y,X,9,1.414)]:
        cell = length/count
        for j in range(count):
            for h in range(2):
                cen = side+u*(cell*(j+.5-count/2))+Z*(.843+.147*h)
                ring = [cen+u*(cell*.483),cen+Z*.069,cen-u*(cell*.483),cen-Z*.069]
                ix = len(k.v)
                k.v.extend([tuple(r) for r in [*ring,cen+n*.017]])
                for l in range(4):
                    paint = ('孔雀','露泥','靛','粉绿')[(l+j%2+2*h)%4]
                    k.face((ix+l,ix+(l+1)%4,ix+4),m[paint])
    figure.place(k,'菱彩座')


def lap(figure):
    k,m = Mesh(),figure.shop
    # Broad side lobes form the tucked knees. Irregular ridges fan down from the hip.
    profile = PchipInterpolator([0.,.145,.289,.411,.589,.743,.889,1.],[
        [.889,.676,-.071],[.973,.736,-.082],[1.009,.747,-.067],[.997,.71,-.048],
        [.919,.632,-.024],[.788,.52,-.018],[.581,.415,-.012],[.46,.342,-.018]])
    def at(a,t,extra=0.):
        w,d,c = profile(t)
        s,v = sin(a),cos(a)
        knee = sin(2.*a)**2
        front = max(.0,v)
        z = 1.18+.806*t+sin(pi*t)*(.209*knee+.084*s*s-.041*front)
        z += .053*sin(a+.81)*sin(pi*t)
        z += (.046*cos(8.*a)-.098*front)*(1.-t)**4
        q = t+.107*cos(3.*a+.381)-.096*sin(a)
        r = .008*sin(21*a+4*t)+.017*sin(21.*q+.839*sin(4*a))*sin(pi*t)**.5
        r += .078*knee*sin(pi*t)
        for seam,thick in ((.25+.166*s+.122*s*s,.021),(.46-.16*s+.197*s*s,.036),
                           (.715-.185*s+.075*s*s,.024)):
            r += thick*(np.exp(-((t-seam)/.072)**2)-.653*np.exp(-((t-seam+.052)/.047)**2))
        return V(((w+r+extra)*s,c-(d+r+extra)*v,z))
    wrap(k,[[at(a,t) for a in angles(88)] for t in sample(34)],m['赭'])
    # A diagonal overlap follows the bend across both tucked legs.
    for j in range(2):
        def curve(a,v):
            u = sin(a)
            t = .406+.172*j-.162*u+.048*u**2+.162*v
            ext = (-.023+.049*sin(pi*v)**.63)*sin(pi*(a+1.52)/3.04)**.8
            return at(a,t,ext)+Z*.008
        arc = list(np.linspace(-1.505,1.505,54))
        k.strip([[curve(a,v) for a in arc] for v in (.0,.19,.37,.62,.88,1.)],
                m['赭'],smooth=True)
    # A scalloped mantle falls over the top edge of the seat.
    fold = Mesh()
    def hem(x,t):
        a = x*pi
        z = 1.09+.348*t+.055*cos(a*4.48)*(1.-t)**1.9+.026*sin(a)
        # Stay clear of the seat's lip until the cloth turns onto the upper surface.
        y = -.895+.041*cos(a*4.48)*sin(pi*t)+.025*cos(a*11.)
        y += (.152+.573*abs(x)**3)*max(0.,(z-1.258)/.164)**1.8
        return V((.947*x,y,z))
    grid = list(np.linspace(-1.,1.,117))
    fold.strip([[hem(x,t) for x in grid] for t in sample(13)],m['朱砂'],smooth=True)
    for t,r,paint in ((.0,.016,'藤黄'),(.089,.008,'绛'),(.169,.006,'土黄')):
        fold.tube([hem(x,t) for x in grid],r,m[paint],5)
    # Pale leaf-shaped reserves of pigment mark the five high points of the hem.
    # The centre and side leaflets use the very same surface as the drapery.
    for j in range(-2,3):
        mid = j/2.24
        for side in (-1.,1.):
            line = [hem(mid+side*(.012+.076*sin(t*pi)),.165+.513*t)-Y*.004 for t in sample(15)]
            fold.tube(line,[.003+.011*sin(pi*t) for t in sample(15)],m['赭'],5)
        for side in (0.,-1.,1.):
            rows = []
            for t in sample(10):
                x = mid+side*.046*t**1.23
                v = .137+t*(.374-.116*abs(side))
                dx = .001+.015*sin(t*pi)**.68
                rows.append([hem(x+a,v)-Y*(.009-.001*abs(side)) for a in (-dx,0.,dx)])
            fold.strip(rows,m['粉绿' if side else '石灰'],smooth=True)
        bead(fold,hem(mid,.15)-Y*.006,.014,.009,.013,m['堆金'],8)
    figure.place(k,'跏趺与垂褶')
    figure.place(fold,'覆座悬纹')
