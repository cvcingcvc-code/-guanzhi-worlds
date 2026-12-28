"""Single-slope barrel and pan tiles, bent wing, free-standing finial and wind bells."""
from math import cos, sin, pi, floor
from random import Random
from .stage import Mesh, V
from .joinery import florets, prism, UP, OUT, RIGHT, STUDY


class Pitch:
    def __init__(self, t=STUDY, *, independent=False):
        self.tier = t
        self.width = t.half+t.overhang*(.79 if independent else .95)
        self.front = t.line-t.overhang
        self.depth = t.overhang+(2.67 if independent else min(1.92,.38*t.height)+.34)
        self.s = min(1., .34+t.height*.145)

    def p(self, u, v, lift=0):
        """u measures length along the eave. v runs from drip edge up-slope."""
        t = self.tier
        b = v/self.depth
        a = abs(u)/self.width
        wing = a**(5.1 if t.half<7 else 8.7)
        z = t.eave+t.pitch*(.125*b+.875*max(b,0.)**1.69)
        z += t.rise*wing*(1.-.78*b)**2
        return V((u*(1.-.035*b*wing),self.front+v-.24*wing*(1-b),z+lift))


def tile_shell(mesh, face, back, colour, core, *, smooth=True):
    """A fired piece with shared vertices around the entire rim, including both lap edges."""
    a = len(mesh.v)
    n = len(face[0])
    for row in (*face,*back):
        if len(row)!=n:
            raise ValueError("unmatched tile profiles")
        mesh.v.extend(tuple(v) for v in row)
    b = a+2*n
    for j in range(n-1):
        mesh.face((a+j,a+j+1,a+j+1+n,a+j+n),colour,smooth)
        mesh.face((b+j,b+j+n,b+j+n+1,b+j+1),core,smooth)
    loop=list(range(a,a+n))+list(range(b-1,a+n-1,-1))
    for p,q in zip(loop,loop[1:]+loop[:1]):
        mesh.face((q,p,p+2*n,q+2*n),core,False)


def roof(a, t=STUDY, *, independent=False, broad=False):
    pitch = Pitch(t,independent=independent)
    m = a.m
    slab, tiles, ridge = a.layers[5:8]
    p, w, d, s = pitch.p, pitch.width, pitch.depth, pitch.s
    # Each exposed eave has a shaped, continuous soffit between the rafters.
    rng = Random(407+round(t.eave))
    n = round(2*w/(.328 if a.lod else .424))
    cell = 2*w/n
    nr = (4,7,12)[a.lod]
    rows = [[p(k*cell-w,d*j/nr,-.015*s) for k in range(n+1)] for j in range(nr+1)]
    slab.strip(rows,m['pine'])
    slab.strip([[q-UP*.095*s for q in r[::-1]] for r in rows],m['dark'])
    for side in (0,-1):
        slab.strip([[r[side], r[side]-UP*.11*s] for r in rows],m['pine'])
    slab.strip([[q,q-UP*.1*s] for q in rows[-1]],m['dark'])
    for v, low, high, breadth, colour in (
        (.044, -.103, -.004, .126,'dark'),(.074, -.19, -.097, .105,'red'),
        (.069,-.217,-.183,.116,'indigo'),(.083,-.239,-.213,.11,'gold')):
        slab.strip([[p(k*cell-w,v+dv,h*s) for dv,h in
                     ((0,low),(breadth,low),(breadth,high),(0,high))]
                    for k in range(n+1)],m[colour],True)
    for frac,scale in ((.19,.93),(.47,1.04),(.75,1.),(.968,.93)):
        slab.tube([p(k*cell-w,frac*d,-.282*s) for k in range(n+1)],.104*s*scale,m['dark'],8)
    # Each bracket receives a shaped saddle directly below the first purlin.
    # Follow the slope and rising corner, including on the short upper storeys.
    bearing = a.layers[4]
    unit = min(1.,t.height/4.84)
    seat_y = t.line-.665*t.overhang
    seat_z = t.eave-.25*unit
    axes = t.axes
    for left,right in zip(t.axes,t.axes[1:]):
        axes += [(left+right)/2]
        if t.span>4.2:
            axes += [.75*left+.25*right,.25*left+.75*right]
    for x in sorted(axes):
        q = p(x,.19*d,-.282*s)
        near = min(q.y-.093*s,seat_y-.064*unit)
        far = max(q.y+.093*s,seat_y+.064*unit)
        base = min(seat_z-.03*unit,q.z-.116*s)
        top = max(q.z-.044*s,seat_z+.043*unit)
        course = [(near+.036*unit,base),(far-.036*unit,base),(far,top),
                  (q.y+.082*s,top),(q.y,q.z-.072*s),(q.y-.082*s,top),(near,top)]
        prism(bearing,[(x-.104*unit,y,z) for y,z in course],RIGHT*.208*unit,m['pine'])
    # Fly rafters and the frontmost row of visible end grain.
    for k in range(n):
        u = (k+.5)*cell-w
        start = p(u,.065,-.238*s)
        slab.tube([start]+[p(u,d*j/nr,-.153*s) for j in range(1,nr+1)],
                  .079*s,m['pine'],6 if not a.lod else 9)
        if a.lod:
            slab.rod(start,start+OUT*.036,.081*s,m['indigo'],10)
            slab.rod(start+OUT*.036,start+OUT*.041,.056*s,m['cinnabar'],10)
            if a.lod>=2:
                florets(slab,start+OUT*.041,RIGHT,OUT,.048*s,m['cream'],6)
    radius = .29*cell
    segments = (4,6,10)[a.lod]
    courses = max(4,round(d/.398)) if a.lod>=2 else (4 if a.lod==0 else 7)
    def tile(v, u, i, j, raised, inner=False):
        if raised:
            ang = j*pi/segments
            r = radius-(.024*s if inner else 0)
            return p(u-r*cos(ang),v,(.072 if inner else .077)*s+sin(ang)*r+.011*i)
        dx = j*.5
        return p(u+.5*cell*dx,v,(-.015 if inner else .013)*s+.059*s*dx*dx+.008*i)
    for k in range(n+1):
        u = k*cell-w
        if a.lod>=2:
            for l in range(courses):
                v1 = -.091+l*d/courses
                v2 = v1+d/courses+.074
                colour = rng.choices(['tile','ceramic','ash'],[.51,.39,.10])[0]
                ends = ((1,v1),(-1,v2))
                bands = [[[tile(v,u,i,j,True,inner) for j in range(segments+1)]
                          for i,v in ends] for inner in (False,True)]
                tile_shell(tiles,*bands,m[colour],m['pan'])
                if k<n:
                    pans = [[[tile(v+.076,u+cell*.5,i,j,False,inner) for j in (-2,-1,0,1,2)]
                             for i,v in ends] for inner in (False,True)]
                    tile_shell(tiles,*pans,m[rng.choice(['pan','pan','tile'])],m['pan'])
        else:
            vs = [-.082+j*(d+.082)/courses for j in range(courses+1)]
            tiles.strip([[tile(v,u,0,j,True) for j in range(segments+1)] for v in vs],
                        m[rng.choice(['tile','tile','ceramic'])],smooth=True)
            if k<n:
                tiles.strip([[tile(v+.041,u+cell*.5,0,j,False) for j in (-2,0,2)]
                             for v in vs],m['pan'],smooth=True)
        q = p(u,-.091,.084*s)
        tiles.rod(q-OUT*.031,q+OUT*.038,radius*1.06,m['ceramic'],(6,10,18)[a.lod])
        if a.lod:
            tiles.rod(q+OUT*.038,q+OUT*.052,radius*.879,m['tile'],12)
        if a.lod>=2:
            florets(tiles,q+OUT*.052,RIGHT,OUT,radius*.85,m['ash'])
        if k<n:
            shape = [(-.5,.087),(-.27,.045),(0,.037),(.27,.045),(.5,.087),
                     (.38,.013),(.13,-.039),(0,-.091),(-.13,-.039),(-.38,.013)]
            if a.lod:
                path = [p(u+cell*(dx+.5),-.052,z*s) for dx,z in shape]
                prism(tiles,path,-OUT*.069,m['tile'])
                if a.lod>1:
                    tiles.tube([v+OUT*.003 for v in path[4:]],.008,m['ash'],5)
    # Barge boards, terminal scroll and ridge caps follow the wing.
    for sign in (-1,1):
        path = [p(sign*w,j*d/nr,.133*s) for j in range(nr+1)]
        ridge.tube(path,.115*s,m['ceramic'],10)
        ridge.tube([q-UP*.285*s for q in path],.139*s,m['red'],8)
        end = path[0]
        crest = [end + RIGHT*(sign*.115*theta)+OUT*(.211*theta)+UP*(.476*theta**2)
                 for theta in (0,.2,.45,.6,.8,.96)]
        ridge.tube(crest,[.145*s,.131*s,.117*s,.095*s,.068*s,.024*s],m['ceramic'],9)
        if a.lod:
            curl = crest[2]
            ridge.tube([curl+OUT*.13*sin(t*.25)+UP*.13*(1-cos(t*.25)) for t in range(18)],
                       .046*s,m['tile'],7)
    if independent:
        ridge.tube([p(k*cell-w,d,.07) for k in range(n+1)],.118,m['ceramic'],12)
    return pitch


def bell(mesh, pos, m, scale=1., *, elaborate=False, pendant=None):
    """The hook is at pos. A variable-lobed lip and a leaf hang below it."""
    p = V(pos)
    s = scale
    segments = 36 if elaborate else 12
    mesh.rod(p,p-UP*.225*s,.016*s,m['dark'],8)
    mesh.tube([p+s*(.049*cos(j*pi/9)*RIGHT+(.049*sin(j*pi/9)-.241)*UP) for j in range(19)],
              .011*s,m['copper'],6,True,False)
    rows = []
    for r,h,amp in ((.042,.282,0),(.101,.331,0),(.134,.365,0),(.149,.486,0),
                    (.168,.572,.009),(.198,.655,.027),(.216,.673,.028),
                    (.218,.69,.028),(.193,.69,.028),(.168,.592,.019),(.134,.425,0),(.014,.367,0)):
        rows.append([p+s*V((r*cos(j*2*pi/segments),r*sin(j*2*pi/segments),
                           -h+amp*sin(6*j*2*pi/segments))) for j in range(segments)])
    mesh.strip(rows[::-1],m['copper'],True,True)
    for rad,h in ((.132,.364),(.151,.484),(.156,.516)):
        mesh.tube([p+s*V((rad*cos(j*2*pi/segments),rad*sin(j*2*pi/segments),-h))
                   for j in range(segments+1)],.009*s,m['gold'],5,True,False)
    leaf = mesh if pendant is None else pendant
    leaf.rod(p-UP*.366*s,p-UP*.77*s,.011*s,m['copper'],6)
    leaf.ball(p-UP*.674*s,.044*s,m['dark'],10,7)
    blade = [(-.009,0),(-.107,.087),(-.111,.147),(-.076,.26),
             (0,.379),(.083,.253),(.118,.116),(.094,.081),(.01,0)]
    prism(leaf,[p+s*V((u, .47*u, -.75-v)) for u,v in blade],-OUT*.011*s,m['copper'])
    if elaborate:
        leaf.tube([p+s*V((0,-.005,-h)) for h in (.759,.99,1.106)],.009*s,m['gold'],6)
        for sign in (-1,1):
            line=[p+s*V((sign*x,sign*x*.47-.003,-z)) for x,z in
                  ((.004,.824),(.066,.884),(.059,.957),(.004,1.053))]
            leaf.tube(line,[.005*s,.008*s,.006*s,.004*s],m['gold'],6)
        for j in range(12):
            q = j*2*pi/12
            vec = V((cos(q),sin(q),0))
            mesh.ball(p+(.149*vec-.445*UP)*s,.013*s,m['gold'],8,5)
            cross=UP.cross(vec)
            florets(mesh,p+(.162*vec-.551*UP)*s,cross,vec,.035*s,m['gold'],6)
    return p-UP*(s*1.13)
