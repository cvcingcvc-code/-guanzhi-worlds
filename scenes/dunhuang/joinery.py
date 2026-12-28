"""An editable, eight-course timber bay. Coordinates in metres, front faces south (-Y)."""
from math import pi, sin, cos
import bpy
from mathutils import Vector as V
from .stage import Mesh
from .levels import Ledge

LAYERS = ("须弥台与柱础", "檐柱", "格扇", "额枋与雀替", "斗栱", "檩椽", "筒板瓦", "脊饰与风铎")
STUDY = Ledge(.5, 6.13, 2.7, 0., 1.82, .58, 1.94, 1)
UP = V((0,0,1))
RIGHT = V((1,0,0))
OUT = V((0,-1,0))


class Assembly:
    """One mesh per removable course. Level of detail 0 Web, 1 exterior, 2 close."""
    def __init__(self, g, mats, label, lod=1):
        self.g, self.m, self.label = g, mats, label
        self.layers = [Mesh() for _ in LAYERS]
        self.lod = lod

    def finish(self):
        objects = []
        for no, layer in enumerate(self.layers):
            b = [.009,.0,.0045,.004,.003,.0,.0,.0][no] if self.lod>=2 else 0
            obj = layer.finish(f"{self.label} · {no+1:02d} {LAYERS[no]}", self.g, b)
            if obj is not None:
                obj['dh_layer'] = no
                obj['dh_part'] = LAYERS[no]
                objects.append(obj)
        return objects


def prism(m, ring, vector, mat):
    """Extrude a planar profile, correcting its winding before connecting the sides."""
    r = [V(v) for v in ring]
    if sum((p.cross(q) for p,q in zip(r,r[1:]+r[:1])),V()).dot(vector)<0:
        r.reverse()
    start, n = len(m.v), len(r)
    m.strip([r, [p+vector for p in r]], mat, True)
    m.face(tuple(range(start+n-1,start-1,-1)),mat)
    m.face(tuple(range(start+n,start+2*n)),mat)


def florets(mesh, c, axis, normal, rad, mat, steps=8):
    """Low relief buds. The same radial system is used for the cap and beam."""
    c = V(c)
    cross = normal.cross(axis).normalized()
    for k in range(steps):
        theta = k*2*pi/steps
        idx = len(mesh.v)
        for dr,da,h in ((.12,0,0),(.57,-.275,.01),(.96,0,0),(.57,.275,.01),(.57,0,.195)):
            vec = axis*cos(theta+da)+cross*sin(theta+da)
            mesh.v.append(tuple(c+rad*(vec*dr+normal*h)))
        for j in range(4):
            mesh.face((idx+j,idx+(j+1)%4,idx+4),mat)
        mesh.face(tuple(range(idx+3,idx-1,-1)),mat)
    mesh.rod(c-normal*.004,c+normal*rad*.23,.19*rad,mat,8)


def footing(a, t, x, y, r, rear=False):
    plinth, posts = a.layers[:2]
    m = a.m
    z = t.sill
    n = (10,16,28)[a.lod]
    scale = min(1.,t.height/4.84)
    if rear:
        r *= .83
    plinth.block((x,y,z+.22*r),(3.08*r,3.08*r,.44*r),m['plinth'])
    base = [(1.51,.43),(1.51,.67),(1.29,.71),(1.17,.83),(1.28,1.13),
            (1.29,1.18),(1.17,1.38),(1.18,1.5),(1.02,1.56)]
    plinth.turn((x,y,z),[(s*r,b*r) for s,b in base[::2] if s]+[(0.,1.56*r)]
                if not a.lod else [(s*r,b*r) for s,b in base]+[(0,1.56*r)],m['base'],n)
    crown = t.eave-1.21*scale if not rear else t.eave+.72*scale
    posts.turn((x,y,z),[(.001,1.54*r),(r,1.54*r),(1.016*r,.49*(crown-z)),
                        (r*.862,crown-z),(.001,crown-z)],m['post'],n)
    for zz, h, c in ((z+1.57*r,.13*r,'dark'),(crown-.23*scale,.055*scale,'dark'),
                     (crown-.167*scale,.024*scale,'gold')):
        posts.rod((x,y,zz),(x,y,zz+h),r*(1.024 if zz<z+.5 else .925),m[c],n)
    if a.lod>=2:
        for k in range(16):
            ang = k*2*pi/16
            u = V((cos(ang),sin(ang),0))
            center = V((x,y,z))+1.16*r*u
            plinth.tube([center+r*(.02*u+.72*UP), center+r*(.13*u+1.11*UP),
                         center+r*(.046*u+1.37*UP)], [.018,.037,.012],m['base'],7)


def screen(a, t, x, at, *, closed=True, rear=False):
    """A four-leaf screen with stepped lattice and separate panels."""
    mesh, m = a.layers[2], a.m
    s = min(t.height/4.6, 1.)
    span = t.span
    w = span-.39*s
    low, high = t.sill+.12*s, t.eave-1.33*s
    h = (high-low)
    y = at
    mesh.block((x,y, low-.058*s),(span,.26*s,.137*s),m['dark'])
    mesh.block((x,y,high+.058*s),(span,.31*s,.154*s),m['red'])
    for d in (-1,1):
        mesh.block((x+d*(w*.5+.05*s),y,(low+high)*.5),(.119*s,.167*s,h+.083*s),m['post'])
    if not closed:
        mesh.block((x,y+.24,(low+high)*.5),(w,.35,h),m['cream'])
        return
    if not rear:
        mesh.block((x,y+.18,(low+high)*.5),(w,.15,h),m['back'])
    leaves = 4 if w>3.35 else 3
    pitch = w/leaves
    for i in range(leaves):
        mid = x+(i+.5-leaves/2)*pitch
        b = pitch*.5-.048*s
        for d in (-1,1):
            mesh.block((mid+d*b,y,(low+high)*.5),(.084*s,.134*s,h),m['door'])
        for f in (.022,.285,.388,.922,.978):
            mesh.block((mid,y,low+h*f),(2*b,.128*s,.045*h),m['red'])
        for z1,z2 in ((.04,.265),(.297,.373)):
            zmid = low+.5*h*(z1+z2)
            mesh.block((mid,y,zmid),(pitch-.12*s,.067*s,h*(z2-z1)),m['door'])
            for face in ((-1,1) if rear else (-1,)):
                for d in (-1,1):
                    mesh.block((mid+d*(b-.071*s),y+.041*s*face,zmid),(.031*s,.039*s,h*(z2-z1)),m['pine'])
                    mesh.block((mid,y+.041*s*face,zmid+d*(.5*h*(z2-z1)-.033*s)),
                               (2*b-.109*s,.041*s,.034*s),m['pine'])
                if a.lod>=1 and z1<.1:
                    p = V((mid,y+.037*s*face,zmid))
                    normal = -OUT*face
                    radius = .132*min(pitch,h)
                    mesh.rod(p,p+normal*.022,radius,m['dark'],12)
                    if a.lod>1:
                        florets(mesh,p+normal*.023,RIGHT,normal,radius*.93,m['red'])
        bottom, top = low+.399*h, low+.91*h
        nx = 4 if a.lod else 3
        ny = min(12,max(3,round((top-bottom)*nx/(2*b))))
        du, dv = 2*b/nx, (top-bottom)/ny
        for j in range(1,nx):
            mesh.block((mid-b+du*j,y,(bottom+top)*.5),(.034*s,.054*s,top-bottom),m['red'])
        for j in range(1,ny):
            mesh.block((mid,y,bottom+dv*j),(2*b,.056*s,.036*s),m['red'])
        if a.lod:
            for j in range(ny):
                for k in range(nx):
                    if (j+k)%2:
                        continue
                    center = V((mid-b+du*(k+.5), y, bottom+dv*(j+.5)))
                    corners = [center+v for v in (RIGHT*.5*du, UP*.5*dv, -RIGHT*.5*du, -UP*.5*dv)]
                    mesh.tube(corners+[corners[0]],.019*s,m['pine'],5,False,False)
        if i in (1,2) and leaves==4:
            u, v = mid+(1 if i==1 else -1)*(b-.16*s), low+.34*h
            mesh.rod((u,y-.048*s,v),(u,y-.095*s,v),.087*s,m['copper'],12)
            if a.lod:
                mesh.tube([(u+.054*s*cos(j*pi/9), y-.109*s, v-.043*s+.057*s*sin(j*pi/9))
                           for j in range(19)],.012*s,m['gold'],6,True,False)


def capital(a, t, x, head=True):
    """Two spreading arms, with flared blocks between them and projecting tie-beams."""
    m, mesh = a.m, a.layers[4]
    y, z = t.line, t.eave
    s = min(t.height/4.84, 1)
    q = .93 if head else .78
    def p(dx,f,dz):
        return V((x+s*q*dx,y-f*t.overhang,z+s*dz))
    def dou(dx,f,h,w,d,c):
        rows = []
        for off, factor in ((0,.62),(.059,1),(.156,1)):
            rows.append([p(dx+u*w*factor,f,h+off)+V((0,v*d*factor*s,0))
                         for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))])
        ix = len(mesh.v)
        mesh.strip(rows,m[c],True)
        mesh.face(tuple(range(ix+3,ix-1,-1)),m[c])
        mesh.face(tuple(range(ix+8,ix+12)),m[c])
    dou(0,0,-1.031,.274,.236,'red')
    for j, (h,f) in enumerate(((-.89,.254),(-.59,.621))):
        span = .54+j*.224
        path = [(-span,.171),(-span,.126),(-span+.096,.036),(-span+.206,.013),
                (-span+.249,-.047)]
        path += [(-x1,z1) for x1,z1 in path[::-1]]
        prism(mesh,[p(u,f-.1,h+k)+OUT*.101*s for u,k in path],-OUT*.202*s,
              m['red' if j==0 else 'indigo'])
        end = f+.144
        profile = [(-.29,.16),(end,.16),(end+.075,.081),(end+.073,.007),
                   (end+.038,-.032),(end-.04,.008),(-.29,.008)]
        prism(mesh,[p(0,w,h+v)-RIGHT*.121*s for w,v in profile],
              RIGHT*.242*s,m['pine' if j==0 else 'red'])
        for d in (-1,1):
            dou(d*(span-.107),f-.097,h+.158,.117,.149,'red' if j else 'indigo')
        dou(0,f+.044,h+.164,.182,.15,'dark')
        if a.lod:
            mesh.block(p(0,end+.077,h+.061),(.166*s,.03*s,.108*s),m['cinnabar'])
            mesh.rod(p(0,end+.08,h+.059),p(0,end+.095,h+.059),.05*s,m['gold'],8)
            if a.lod>1:
                for side in (-1,1):
                    center = p(side*(span-.147),f-.1,h+.091)+OUT*.096*s
                    mesh.rod(center,center+OUT*.012*s,.061*s,m['jade'],12)
                    florets(mesh,center+OUT*.011*s,RIGHT,OUT,.05*s,m['cream'],6)


def honeysuckle(mesh, c, sign, span, s, m):
    """Paired vines, narrowing stems and split leaf ends in a recessed frieze."""
    def pt(t, z=0., d=0.):
        return c+RIGHT*(sign*(.155*s+t*span))+s*(UP*(.056*sin(3*pi*t)+z)+OUT*d)
    mesh.tube([pt(i/64) for i in range(65)],
              [s*(.004+.007*(1-i/64)) for i in range(65)],m['gold'],6)
    for j in range(7):
        f = .115+.127*j
        side = (-1. if sin(3*pi*f)>0 else 1.)
        for turn in (-1.,1.):
            axis = [pt(f+turn*(.014+.06*u),side*(.104*u),.001)
                    for u in (0.,.17,.36,.56,.79,.91,1.)]
            widths = (.002,.009,.018,.024,.015,.006,.0008)
            leaf = []
            for a,w in zip(axis,widths):
                edge = (RIGHT*sign*(-turn*.36)+UP*side)*s*w
                leaf.append([a-edge,a+OUT*.01*s,a+edge])
            mesh.strip(leaf,m['jade' if turn<0 else 'cream'])
        if j%2==0:
            p = pt(f,side*.057,.023)
            mesh.rod(p,p+OUT*.006,.034*s,m['cinnabar'],10)
    end = pt(.966,0,.008)
    mesh.rod(end,end+OUT*.006,.078*s,m['jade'],18)
    florets(mesh,end+OUT*.007,RIGHT,OUT,.068*s,m['gold'])


def lintel(a, t, x, at, rear=False):
    m, mesh = a.m, a.layers[3]
    s = min(1.,t.height/4.84)
    w = t.span
    z = t.eave+(1.65*s if rear else 0)
    for h, ht, d, mat in ((-1.577,.074,.346,'dark'),(-1.362,.365,.31,'red'),
                           (-1.159,.053,.37,'indigo'),(-1.083,.12,.434,'dark')):
        mesh.block((x,at,z+s*h),(w,s*d,ht*s),m[mat])
    for sign in (-1,1):
        cx = x+sign*.5*w
        cut = [(.142,0),(1.086,0),(1.002,.127),(.928,.147),(.854,.24),(.67,.243),
               (.57,.31),(.462,.47),(.37,.573),(.35,.629),(.144,.629)]
        loop = [V((cx-sign*d*s,at-.104*s,z-(1.59+h)*s)) for d,h in cut]
        prism(mesh,loop,V((0,.208*s,0)),m['red'])
        if a.lod:
            mesh.tube([v+.003*OUT for v in loop[1:-1]],.021*s,m['pine'],6)
        for dx in (.14,.242):
            mesh.block((cx-sign*s*dx,at-.163*s,z-1.352*s),(.043*s,.041*s,.36*s),m['indigo'])
    if a.lod:
        for dz in (-1.49,-1.217):
            mesh.block((x,at-.161*s,z+s*dz),(w,.025*s,.026*s),m['gold'])
        for sign in (-1,1):
            mesh.block((x+.337*sign*w,at-.167*s,z-1.358*s),(.86*s,.032*s,.222*s),m['indigo'])
        p = V((x,at-.151*s,z-1.36*s))
        mesh.rod(p,p+OUT*.052,.147*s,m['jade'],16)
        florets(mesh,p+OUT*.051,RIGHT,OUT,.114*s,m['gold'])
    if a.lod>=2:
        # The carved veneer is let into the timber. Each stem meets its support.
        mesh.block((x,at-.172*s,z-1.36*s),(.81*w+.197*s,.05*s,.227*s),m['indigo'])
        for sign in (-1,1):
            honeysuckle(mesh,V((x,at-.196*s,z-1.36*s)),sign,w*.405-.18*s,s,m)


def balcony(a, t, x):
    m, mesh = a.m, a.layers[2]
    span = t.span
    y, z = t.line-.28, t.sill
    for hh,d,h,c in ((.069,.165,.115,'dark'),(.208,.106,.064,'red'),
                     (.786,.117,.079,'cinnabar'),(.904,.124,.081,'dark')):
        mesh.block((x,y,z+hh), (span,d,h),m[c])
    n = round(span/.256)
    for j in range(n):
        x0 = x+span*((j+.5)/n-.5)
        mesh.block((x0,y,z+.491),(.062,.062,.814),m['red'])
        if a.lod>0:
            mesh.block((x0,y,z+.632),(.094,.092,.081),m['post'])


def timber(a, t=STUDY, level=0, *, independent=False):
    """Share a column across two adjoining bays, including the last end cap just once."""
    p, m = a.layers[0], a.m
    y, z, w = t.line, t.sill, t.half
    s = min(1., t.height/4.84)
    back = y + (2.33 if independent else min(1.92,.38*t.height))
    if independent:
        for i, (dz, dx, dy, thick) in enumerate(((.073,.7,1.1,.146),(.262,.565,.965,.234),(.44,.672,1.07,.12))):
            p.block((0,back*.5,dz),(2*(w+dx),back+2*dy,thick),m['base' if i==1 else 'plinth'])
        # Connect the taller rear line into the inclined soffit above the transom.
        screen_top = t.eave-1.19*s
        frieze = t.eave+.03
        a.layers[2].block((0,back+.083,(screen_top+frieze)/2),
                          (2*w,.118,frieze-screen_top),m['door'])
        for i in range(-7,8):
            a.layers[2].block((i*w/8,back,(screen_top+frieze)/2),
                              (.058,.105,frieze-screen_top),m['pine'])
        for x in (-w,0,w):
            a.layers[3].block((x,back,t.eave+1.04),(.206,.236,1.174),m['red'])
            a.layers[3].tube([(x,back,t.eave+.71),(x,back-.86,t.eave+1.03)],
                             .113,m['pine'],8)
            a.layers[3].tube([(x,y+.01,t.eave-.77),(x,back,t.eave+.66)],
                             .108,m['dark'],8)
        a.layers[5].block((0,back,t.eave+1.364),(2*w+1.35,.223,.223),m['pine'])
    else:
        p.block((0,(back+y)/2,z-.11*s),(2*w+.55,back-y+1.12,.22*s),m['red' if level else 'base'])
    for x in t.axes:
        footing(a,t,x,y,.211*s)
        if level<=5 or independent:
            capital(a,t,x)
        if independent:
            footing(a,t,x,back,.216,True)
            for h,d in ((z+.13,.166),(t.eave-1.41,.26)):
                a.layers[3].block((x,back*.5,h),(.216,back,d),m['dark'])
    for i, (left,right) in enumerate(zip(t.axes, t.axes[1:])):
        x = .5*(left+right)
        lintel(a,t,x,y)
        if independent:
            lintel(a,t,x,back,True)
        if level<=5 or independent:
            capital(a,t,x,False)
            if t.span>4.2:
                for d in (-1,1):
                    capital(a,t,x+d*t.span*.25,False)
        screen(a,t,x,back,closed=(independent or level==0 or i==t.bays//2),rear=independent)
        if level in (2,3,4,5) and not independent:
            balcony(a,t,x)
    for frac, dz, width, high, mat in ((.125,-.695,.158,.115,'red'),
                                       (.515,-.41,.159,.126,'pine'),
                                       (.665,-.25,.184,.169,'dark')):
        a.layers[4].block((0,y-frac*t.overhang,t.eave+dz*s),(2*w+.73*s,width*s,high*s),m[mat])
