"""Wind-scoured conglomerate terrain and negative-space cave portals.

The apertures replace grid cells. Each shares its perimeter vertices with the
cliff, recedes to a second opening, and terminates in an enclosed chamber.
All dimensions are design measurements in metres, not a conservation survey.
"""
from random import Random
import numpy as np

from .stage import Mesh, SEED


def layout():
    rng = Random(SEED)
    for row, z in enumerate((.23, 6.04, 11.53, 17.38, 23.75, 29.35)):
        for sign in (-1,1):
            x = 15.8 - row*.58
            end = (63, 149)[sign>0]
            while x < end:
                x += rng.uniform(3.15, 6.12)
                if rng.random() > (.05, .09, .27, .43, .56, .78)[row]:
                    w = rng.uniform(1.88, 3.88) if row<4 else rng.uniform(1.45, 2.75)
                    h = min(4.47, w*rng.uniform(1.1, 1.61))
                    if row>=4:
                        h *= .84
                    yield (sign*x, z+(.06*rng.random() if row<3 else rng.uniform(-.6, .82)),
                           w, h, rng.uniform(3.5, 6.8), row)
                x += 2.67


def relief(x, z):
    """Horizontal beds, oblique joints, runoff and loss of the outer skin."""
    s = np.sin
    a = x + .42*s(.24*z+.19*x)+.17*s(.7*z+.29*x)
    b = z+.52*s(.083*x+1.45)+.15*s(x*.39)+.04*s(2.61*x)
    r = (.95*s(.185*a+1)+.43*s(.77*a-.16*z)+.31*s(1.4*a+.06*z))
    r += .38*s(.77*b+.44*s(.41*a))+ .21*s(2.1*b+.32*s(.84*a))
    r += .12*s(5.76*b+.28*s(3.7*a)) + .085*s(12.8*b+.26*s(a*4.77))
    r += .052*s(9.26*a+2.6*s(b*3.44)) + .032*s(16.1*a+5.2*b)
    r += .78*np.maximum(0, s(.55*a+.07*z)-.8)*4
    r += .35*np.maximum(0, s(1.67*b+.3*s(.29*x))-.84)*5
    r += .33*np.tanh((b-12.6)/.17)+.44*np.tanh((b-24.4)/.33)
    # Set the upper slope back towards the plateau.
    return (.072*z+np.maximum(0, b-30)**1.69*.078 + r + .63*s(.061*x+1.3)
            + np.maximum(x-62, 0)*.084)


def terrace(x, z, cut=False):
    """Softer weathered beds with discontinuous breaks along the cliff."""
    from scipy.ndimage import map_coordinates
    rng = np.random.default_rng(96)
    s, a = np.sin, np.abs
    def noise(x_scale, z_scale, dx=0., dz=0.):
        sample = rng.normal(size=(137, 733))
        return map_coordinates(sample, [(z+dz)/z_scale, (x+100+dx)/x_scale],
                               order=3, mode="wrap")
    drift = noise(19, 27)
    shear = .31*noise(7, 9) + .09*noise(3, 3)
    joint = noise(2.7, 6.7, dx=shear)
    lamina = .47*s(.085*x+.22)+.16*s(.23*x)+.32*noise(12, 43)
    datum = z+lamina+shear*.27
    beds = .21*noise(6., .87, dz=lamina) + .06*noise(5.4,.33,dz=lamina)
    rift = (.48*np.exp(-2.8*a(1.5*joint+.45))+ .21*noise(1.4, 3.45))
    ledges = np.zeros_like(z)
    for level, size in [(3.1, .13), (5.8, .19), (9.4, -.19), (12.33, .24),
                        (14.58, .08), (19.6, .23), (20.6, -.15), (25.6, .21), (29, .14)]:
        ledges += size*np.tanh((datum-level)/.14)*(.7+.34*noise(14., 7.2))
    micro = .096*noise(.77, .54) + .043*noise(.36, .26)
    rock = (.53*drift+joint*.27+beds+rift+ledges+micro)
    if cut:
        # Leave rock ribs at the flanks of the rebuilt facade and rubble on top.
        t = np.clip((z-18.+1.4*drift)/14.,0.,1.)
        u = np.clip((abs(x)-46+8*joint)/27,0.,1.)
        patch = np.clip(.48+.24*noise(7,6)+.12*drift, .05, .96)
        weather = .12+.16*u+.34*t+.29*patch
        rock = (drift*.77 + ledges*.67 + .23*joint + weather * (
                .36*rift+.65*beds+.28*micro+.049*noise(3,.36))
                 + .081*np.floor(1.7*joint) + .11*np.minimum(2.,noise(9,2)))
    back = np.maximum(0, z-28)**1.45 * .089
    return (.059*z + back + rock + np.maximum(x-84,0)*.064
            + np.maximum(0,-x-38)*.051)


def escarpment(g, stone, dark=None, *, step=.33, eroded=False, name="三危 · 砾岩层与窟龛",
               distant=False):
    dark = dark or stone
    m = Mesh()
    xs = np.arange(-84, 194, step)
    zs = np.arange(-.52, 44, step)
    x, z = np.meshgrid(xs, zs)
    cols = len(xs)
    # Vary the rim by compressing the upper rows only.
    height = 39.4+1.64*np.sin(.084*x)+.76*np.cos(.257*x)+.37*np.sin(.76*x)+.27*np.cos(1.55*x)
    height -= np.minimum(14., np.maximum(x-77, 0.)*.14)
    if distant:
        # At the last, lower buttress the crown can lie BELOW the former 32 m
        # datum. Keep the remaining caves full height and all grid rows ordered.
        drop = np.minimum(12.6,np.maximum(x-124,0.)*.313)
        height = np.maximum(height,37.6-drop)
        start = 32.-drop
        z = z+(height-44)*np.clip((z-start)/(44-start),0.,1.)
    else:
        z = z+(height-44)*np.clip((z-32)/12, 0., 1.)
    rng = np.random.default_rng(SEED)
    x = x+rng.uniform(-.19*step, .19*step, size=x.shape)
    jitter = rng.uniform(-.16*step, .16*step, size=x.shape)
    z = z+jitter*(np.where(z>start-.36,.39,1.) if distant else 1.)
    if distant and np.min(np.diff(z,axis=0)) <= 0:
        raise ValueError('Folded escarpment')
    if eroded:
        y = terrace(x, np.maximum(0,z), eroded==2)+rng.normal(0,.012 if eroded==2 else .022,x.shape)
    else:
        y = relief(x, np.maximum(0, z))+rng.normal(0, .063, x.shape)
    xyz = np.stack((x,y,z), axis=2)
    solid = np.ones((len(zs)-1, len(xs)-1), bool)
    tunnels = []
    for cx, base, w, h, depth, row in layout():
        ix, iz = round((cx-xs[0])/step), round((base-zs[0])/step)
        a, b = ix-round(.5*w/step), ix+round(.5*w/step)
        c, d = iz, iz+round(h/step)
        if d>=len(zs) or a<0 or b>=len(xs) or not solid[c:d,a:b].all():
            raise ValueError("Cave layout overlaps")
        solid[c:d,a:b] = False
        # Perimeter in screen-space counter-clockwise order.
        order = ([(i,c) for i in range(a,b)] + [(b,j) for j in range(c,d)]
                 + [(i,d) for i in range(b,a,-1)] + [(a,j) for j in range(d,c,-1)])
        outline = np.array([(i,j) for i,j in order])
        rx = 2*(outline[:,0]-a)/(b-a)-1
        rz = (outline[:,1]-c)/(d-c)
        dome = min(.88,h*.26)*(1-np.abs(rx)**2)*rz**4 if row!=1 else 0
        portal = np.column_stack((cx+.5*w*rx, np.zeros(len(rx)), base+h*rz+dome))
        edge = xyz[outline[:,1],outline[:,0]].copy()
        edge[:,2] += (.17*rz**3)*(1-rx*rx)
        edge[:,2] = np.where(rz==0, base, edge[:,2])
        xyz[outline[:,1],outline[:,0]] = edge
        tunnels.append((order, edge, portal, cx, base, depth, row))
    m.v = xyz.reshape(-1,3).tolist()
    for j,i in zip(*np.nonzero(solid)):
        k = int(j*cols+i)
        m.face((k,k+1,k+1+cols,k+cols), stone, True)
    def stitch(last, points, mat, soft=False):
        ix = len(m.v)
        m.v.extend(points.tolist())
        loop = list(range(ix, ix+len(last)))
        for j in range(len(last)):
            m.face((last[j-1], last[j], loop[j], loop[j-1]), mat, soft)
        return loop
    sockets = []
    for order, edge, portal, cx, base, depth, row in tunnels:
        last = [j*cols+i for i,j in order]
        y0 = float(edge[:,1].max())
        y1 = float(edge[:,1].min())
        for off, reduction, mat in ((.19, .96, stone), (.66, .91, stone), (.97, .79, dark), (depth, .79, dark)):
            ring = portal.copy()
            ring[:,0] = cx+(ring[:,0]-cx)*reduction
            ring[:,2] = base+(ring[:,2]-base)*reduction
            ring[:,1] = (edge[:,1]+off if off<.2 else y0+off)
            if off<.2:
                ring[:,2] = .54*edge[:,2]+.46*ring[:,2]
            last = stitch(last, ring, mat, off<.2)
        m.face(tuple(last), dark)
        sockets.append((cx,base,y1,y0,row))
    # Crown with a real return surface so skylight doesn't leak along the ridge.
    m.strip([xyz[-1], xyz[-1]+np.array([0,6.,.47]), xyz[-1]+np.array([0,48.,.2])],
            stone, smooth=True)
    if distant:
        # Continue the exact cut edge into a tapering ridge. Wind and slope take
        # the rock below the horizon, avoiding a visible vertical end on frame 1.
        edge=xyz[:,-1,:]
        rows=[]
        for d in np.linspace(0.,1.,104):
            u = d*(.515+.485*d)
            t = np.minimum(1.,18*u)
            side = edge.copy()
            side[:,0] += 222.*u
            side[:,1] += t*(3.*np.sin(19*u)+.87*np.sin(63*u+edge[:,2]*.3))-22.*u
            side[:,2] += (edge[:,2]+.28)*(.083*np.sin(17*u)+.02*np.sin(98*u)-1.14*u)
            rows.append(side)
        m.strip(list(zip(*rows)),stone,smooth=True)
    obj = m.finish(name, g, center=False)
    obj["洞门数"] = len(tunnels)
    return sockets
