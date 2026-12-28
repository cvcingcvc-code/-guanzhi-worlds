"""First scouting passes. These three sets share rendering cost, not geometry."""
from math import cos, sin, pi, exp, sqrt
from .stage import Mesh, camera, group, lamp, paint, sky, sun, figure, track, V


def walker(m, x, y, z, mat):
    # A massing study only, with two humps and a high head.
    m.ball((x, y, z+1.4), (1.08, .34, .47), mat, 16, 12)
    for s in (-1, 1):
        m.ball((x+.43*s, y, z+1.75), (.34, .29, .44), mat)
        for t in (-1, 1):
            u = x+.72*s
            m.tube([(u, y+t*.17, z+1.32), (u-.11*s, y+t*.17, z+.77),
                    (u+.15*t, y+t*.19, z+.09)], [.146, .081, .064], mat)
            m.ball((u+.15*t+.052, y+t*.19, z+.076), (.146, .092, .08), mat)
    m.tube([(x+.63, y, z+1.45), (x+1, y, z+1.36), (x+1.32, y, z+1.56),
            (x+1.42, y, z+2.23)], [.26, .22, .16, .12], mat)
    m.ball((x+1.57, y, z+2.24), (.30, .13, .15), mat)


def desert(sc, g, mat):
    m = Mesh()
    def h(x, y):
        d = y-3.3*sin(x*.095)-.25*x
        return (5.3-.37*sqrt(.12+d*d)+.09*x+1.84*cos(.088*x+.041*y)
                +3.1*exp(-((d+16)*.12)**2))
    m.strip([[(x, y, h(x, y)) for x in range(-85, 86)] for y in [i*.4 for i in range(-100, 100)]],
            mat, smooth=True)
    for k in range(5):
        ridge = -27 + 6*k
        m.strip([[(x, 10+17*k+u, ridge+22+.056*x+3.5*sin(.056*x+k)+cos(.21*x-k)-.29*abs(u))
                  for x in range(-230, 231, 2)] for u in (-38, -9, -1, 0, 2, 31)], mat, smooth=True)
    for x in (-11, -6.4, -1.8, 2.8, 7.4):
        y = 3.3*sin(x*.095)+.25*x
        walker(m, x, y, h(x, y), mat)
    x = 10.6
    y = 3.3*sin(x*.095)+.25*x
    figure(m, (x, y, h(x, y)), mat)
    m.finish("沙梁 · 双峰驼与牵行者", g)
    sun(g, (-6, 2, 2.7), 7, 1.4)
    camera(sc, g, 'A · 沙脊', (12, -39, 6.8), (.2, 0, 7.1), 43)


def ledge(m, x, z, w, y, d, mat, rise=.86):
    def pt(t, u):
        return (x+(w-1.4*u)*t, y+d*u, z+1.58*u*u+rise*abs(t)**4*(1-.52*u))
    rows = [[pt(j/20, i/9) for j in range(-20, 21)] for i in range(10)]
    m.strip(rows, mat, smooth=True)
    for row in (rows[0], rows[-1]):
        m.strip([[(x, y, z-.21) for x,y,z in row], row], mat)
        m.tube(row, .097, mat)
    for s in (-1, 0):
        m.tube([row[s] for row in rows], .14, mat)


def silhouette(m, mat):
    from .levels import STACK
    for k, tier in enumerate(STACK):
        w, y, z = tier.half, tier.line, tier.sill
        cap = tier.eave
        # Stepped earthen cheeks on either side of the timberwork.
        setback = min(1.93, tier.height*.46)
        m.block((0, (y+setback+7)/2, (cap+z)/2-.81),
                (2*w+.62, 7-y-setback, tier.height+2.18), mat)
        for side in (-1, 1):
            if k<7:
                m.block((side*(w+1.03), (y+7)/2+.16, (cap+z)*.5-.76),
                        (1.69, 7-y, tier.height+1.96), mat)
        for x in tier.axes:
            m.rod((x,y,z-.14), (x,y,cap), .144+.08*(1-k/8), mat)
        m.block((0,y,cap-.36),(2*w+.4, .45, .46), mat)
        if k in (2,3,4,5):
            m.block((0,y-.32,z+.82),(2*w,.085,.094),mat)
            for j in range(-31,32):
                m.rod((j*w/31,y-.32,z-.05), (j*w/31,y-.32,z+.82), .038, mat, 6)
        def pt(u, v):
            return ((w+tier.overhang-.49*v)*u, y-tier.overhang+v*(tier.overhang+.84),
                    cap+tier.pitch*v**1.6+tier.rise*abs(u)**5*(1-.7*v))
        rows = [[pt(j/25,i/9) for j in range(-25,26)] for i in range(10)]
        m.strip(rows,mat,smooth=True)
        m.tube(rows[0], .157, mat)
        for side in (0,-1):
            m.tube([r[side] for r in rows], .145, mat)
    m.turn((0, 0, 43.48),[(.38,0), (.32,.49), (.15,.58), (.21,1.09), (.016,1.83)],mat)


def cliff(sc, g, mat, version=1):
    m = Mesh()
    m.block((0, 3, -.55), (320, 240, 1.1), mat)
    if version >= 2:
        from .escarpment import escarpment
        escarpment(g, mat, eroded=min(2,version-2))
    else:
        for j in range(-18, 19):
            x = 6*j
            y = 1.8*sin(j*1.7) + cos(j*3)
            h = 38.5+2.9*sin(j*.61)+1.1*cos(j*2)
            m.block((x, y+8, .5*h), (6.03, 9, h), mat)
            for k in range(5):
                z = k*6.35
                w = 1.4+.37*sin(j*2+k*.86)
                m.block((x, y+2, z+4.9), (6.04, 4.2, 3), mat)
                for s in (-1, 1):
                    m.block((x+s*(3+w)*.5, y+2, z+1.69), (3-w, 4.2, 3.46), mat)
                if abs(j)>2:
                    m.block((x, -.8, z+.13), (6.01, 3.05, .23), mat)
            m.block((x, y+2, (h+31.72)/2), (6.02, 4.2, h-31.72), mat)
    if version == 5:
        silhouette(m, mat)
    else:
        for k in range(9):
            w = 14.8-.9*k
            z = .16+4.79*k
            y = -10.8+.67*k
            m.block((0, (y+4)*.5+1, z+2.4), (2*w-1.2, 4-y-2, 4.8), mat)
            m.block((0, y, z+.06), (2*w, 5, .42), mat)
            for j in range(7):
                x = (j-3)*(w-.38)/3
                m.rod((x, y, z), (x, y, z+4.3), .22, mat)
            m.block((0, y, z+3.87), (2*w+.2, .45, .51), mat)
            ledge(m, 0, z+4.21, w+1.83, y-2.84, 4.86, mat)
    for j in range(6):
        m.block((0, -13.58-.3*j, .15-j*.026), (15, .35, .3-j*.052), mat)
    figure(m, (-5, -22, 0), mat)
    m.finish("砾岩 · 试排九檐", g)
    sun(g, (-6, -2.3, 3.1), 5.3, 2.1)
    pos, target, lens = (-44, -66, 7), (4, -5, 21), 28
    cam = camera(sc, g, 'B · 崖前', pos, target, lens)
    def rail(t):
        p = (t-.5)*2.
        return (V(pos)+V((6.8*p, -2.7*p, 2.2*p)), V(target)+V((-1.3*p, 0., 1.4*p)), 0.)
    track(sc, cam, rail)


def shrine(sc, g, mat):
    m = Mesh()
    m.block((0, 0, -.1), (12, 12, .2), mat)
    for side in (-1, 1):
        m.block((5.2*side, 0, 2.22), (.4, 10.4, 4.44), mat)
        m.block((3.93*side, 5.6, 2.22), (2.24, 1.65, 4.44), mat)
        m.block((2.71*side, 5.95, 2.22), (.86, 1.1, 4.44), mat)
        m.rod((side*2.89, 4.69, 0), (side*2.89, 4.69, 4.42), .14, mat)
        for k in range(4):
            m.rod((side*4.88, k*2-2, 0), (side*4.88, k*2-2, 4.35), .08, mat)
    m.block((0, 6.48, 2.22), (6, .36, 4.48), mat)
    m.block((0, 5.73, 4.17), (6, 2, .58), mat)
    m.block((0, 5.1, .31), (7.2, 2.91, .62), mat)
    for k in range(4):
        a = pi*.5*k
        def row(w, z):
            return [(cos(a)*x-sin(a)*w, sin(a)*x+cos(a)*w, z) for x in (-w, w)]
        m.strip([row(5.2, 4.42), row(2.12, 7.96)], mat)
        m.tube(row(5.15, 4.44), .097, mat)
        m.tube(row(2.08, 7.91), .082, mat)
    m.block((0, 0, 8), (4.27, 4.27, .08), mat)
    for ring in range(4):
        r = .34+.366*ring
        for i in range(8):
            a = (i+ring*.5)*pi/4
            m.tube([(d*cos(a), d*sin(a), 7.72+.046*ring) for d in (r-.25, r, r+.32)],
                   [.018, .096+ring*.064, .014], mat, 12)
    m.ball((0, 0, 7.69), (.22, .22, .13), mat)
    for x in (-1.78, 0, 1.78):
        s = 1. if x==0 else .71
        def pos(z): return (x, 4.73, z*s+.62)
        m.ball(pos(.38), (1.13*s, .63*s, .41*s), mat)
        m.ball(pos(1.23), (.74*s, .47*s, .92*s), mat)
        m.ball(pos(2.39), (.476*s, .47*s, .599*s), mat)
        m.ball(pos(2.81), (.33*s, .36*s, .28*s), mat)
        m.ball((x, 5.36, 2.87*s), (1.03*s, .09, 1.09*s), mat)
    figure(m, (-2.18, 2.24, 0), mat)
    m.finish("覆斗 · 井心与佛龛", g)
    lamp(g, '甬道', (3.5, -3.6, 2.54), (1., 1., 1.), 1290, 3.1, (0, 2, 3.4))
    lamp(g, '反射', (-1.85, 1.2, 3.2), (1., 1., 1.), 265, 2.8, (0, 0, 7.5))
    camera(sc, g, 'C · 仰视', (1.64, -3.42, .93), (0, 1.11, 5.84), 15.5)


def build(sc, shot):
    sky(sc, strength=.55)
    g = group("取景 · "+shot)
    mat = paint("中灰", (.48, .48, .48))
    {"clay-a": desert, "clay-b": cliff, "clay-b2": lambda *a: cliff(*a, version=2), "clay-b3": lambda *a: cliff(*a, version=3), "clay-b4": lambda *a: cliff(*a, version=4), "clay-b5": lambda *a: cliff(*a, version=5), "clay-c": shrine}[shot](sc, g, mat)
