"""Timber terraces against the escarpment, from the courtyard and from the eave."""
from math import sin, cos, pi

from . import cliffside, spire, sunwash, chime
from .stage import Mesh, V, camera, group, track
from .joinery import Assembly, timber, UP
from .levels import STACK
from .tiles import roof, bell
from .earth import grains, palette


def retaining(k, t, i, m):
    """A recessed portal and battered earth cheeks behind the projecting ledge."""
    sill = t.sill
    x,y,h = t.half,t.line,t.height
    top = t.eave+(.27 if i<6 else .026)
    front = y+min(1.92,.38*h)
    back = 7.85 if i<7 else 4.13
    low = -.024 if not i else STACK[i-1].eave-.166
    core = m['cream' if i<6 else 'red']
    k.block((0,(front+back+.36)/2,(low+top)/2),
            (2*x+.41,back-front-.36,top-low),core)
    for side in (-1,1):
        if i>=7:
            # Lattice return on the exposed side of the crown.
            for j in range(13):
                v = y+(back-y)*(j+.5)/13
                k.block((side*(x+.145),v,(sill+top)/2),(.182,.062,top-sill),m['door'])
            for z in (sill+.14,top-.133):
                k.block((side*(x+.146),.5*(y+back),z),(.211,back-y,.128),m['dark'])
    if i:
        k.block((0,y+.47,sill-.267), (2*x+.524,1.847,.412),m['dark'])
        k.block((0,y-.419,sill-.227), (2*x+.694,.137,.117),m['red'])


def abutments(g,m):
    """Continuous battered sidewalls with an inset edge at each change of column line."""
    k=Mesh()
    for side in (-1,1):
        rows=[]
        returns=[]
        for i,t in enumerate(STACK[:7]):
            prev=STACK[max(0,i-1)]
            low=prev.eave+.273 if i else -.19
            top=t.eave+.273
            n=max(6,round((top-low)/.292))
            for j in range(1 if i else 0,n+1):
                z=low+(top-low)*j/n
                join=min(1.,(z-low)/max(.38,t.sill-low))
                inside=t.half+.119+(1-join)*(prev.half-t.half)
                outside=16.36-.067*z-.0079*max(0.,z-26.)**2+.074*sin(.486*z)
                edge=t.line+.612+(1-join)*(prev.line-t.line)
                edge+=.029*sin(z*1.262+side)+.021*sin(z*7.6)
                rim=-11.04+.211*z+.034*sin(z*2.04+side)
                def knot(u):
                    x=inside+(outside-inside)*u
                    y=edge+(rim-edge)*u+.17*sin(pi*u)+.015*sin(7*u+z)
                    return (side*x,y,z)
                front=[knot(l/8) for l in range(9)]
                rows.append(front if side>0 else front[::-1])
                returns.append([(side*inside,edge,z),(side*inside,edge+2.73,z)])
                edge_pt=front[-1]
                row=[edge_pt]+[(side*(outside+.099*sin(l*.84)+.05*sin(z*.44)),
                               rim+l*(7.85-rim)/8,z) for l in range(1,9)]
                if len(rows)>1:
                    k.strip([last,row],m['cheek'],smooth=True)
                last=row
        k.strip(rows,m['cheek'],smooth=True)
        k.strip(returns,m['cheek'])
        k.strip([rows[-1],[(x,7.85,z) for x,y,z in rows[-1]]],m['plinth'])
    k.finish('夯土 · 连续收分的双耳墙',g)


def tower(sc, m, *, near=False, preview=False):
    root=group('九重 · 窟前耳墙')
    abutments(root,m)
    body=Mesh()
    hooks=[]
    for i,t in enumerate(STACK):
        retaining(body,t,i,m)
        if near and i>1:
            continue
        g=group(f'第 {i+1} 重 · 木构')
        lod = (1 if preview else 2) if near and not i else (0 if preview else int(i<5))
        a=Assembly(g,m,f'窟檐 · {i+1:02d}',lod)
        timber(a,t,i)
        if i==8:
            sc['dh_crown_m']=spire.crown(a,t)
        else:
            pitch=roof(a,t)
            for side in (-1,1):
                pos=pitch.p(side*(pitch.width-.122),.072,-.181*pitch.s)
                scale=(.84-.029*i)
                if i==0 and side<0:
                    hooks.append(pos)
                if not i or (i<3 and not near):
                    chime.hang(sc,g,f'铎 · {i+1}.{side}',pos,m,scale,
                               phase=.843*i+.722*(side+1),detailed=near and not i and side<0)
                else:
                    bell(a.layers[7],pos,m,scale)
        elements=a.finish()
        for item in elements:
            item['dh_tier']=i+1
    body.finish('砾土 · 逐层收进的耳墙与台口',root,.052)
    return hooks[0]


def setting(sc, *, macro, preview, proxy=False):
    # Medium-frequency wear at a distance, full wood grain for the bell close-up.
    m=palette(0 if preview else 2 if macro else 1)
    m['cheek']=grains('覆土 · 耳墙','c19468',detail=int(not preview),rough=.9)
    if not macro:
        for mat in set(m.values()):
            sunwash.dust(mat,near=56.,amount=.00148,tone=(.655,.526,.423))
    g=group('窟前 · 石坡与庭树')
    if macro:
        k=Mesh()
        k.block((0.,-9.,-.48),(252.,199.,.96),m['paving'])
        k.block((0.,9.,19.85),(243.,14.,40.),m['bed'])
        k.finish('窟前 · 景深外的反照墙',g)
    else:
        sockets=cliffside.rocks(g,m,preview or proxy)
        sc['dh_portals']=len(sockets)
        cliffside.courtyard(g,m)
        cliffside.pilgrim(g,m,(-3.88,-21.6,.005),1.71,'silk','香客 · 青')
        cliffside.pilgrim(g,m,(-4.83,-21.12,.005),1.61,'red','香客 · 绛')
        cliffside.grove(m,simple=preview)
    hook=tower(sc,m,near=macro,preview=preview or proxy)
    g=group('光 · 立面')
    sunwash.outdoor(sc,g,macro=macro)
    return hook, g


def establish(sc,g):
    """Retain the B05 dolly line through the middle of the move."""
    def rail(t):
        p = (t-.5)*2.
        return (V((-44.,-66.,7.))+V((6.8*p,-2.7*p,2.2*p)),
                V((4.,-5.,21.))+V((-1.3*p,0.,1.4*p)),0.)
    cam = camera(sc,g,'B · 千窟',*rail(0.)[:2],28.)
    track(sc,cam,rail,step=4)


def below(sc,g,hook):
    """Move with the bronze as the eye rises from the clapper to the carved lip."""
    def rail(t):
        s=t*t*(3-2*t)
        eye=hook+V((-2.07+1.78*t,-1.978-.701*t,-.961+.701*t))
        aim=hook+V((.11-.337*t,.05,-.572+.031*s))
        return eye,aim,-.021+.037*s
    cam = camera(sc,g,'B · 风铎',*rail(0.)[:2],53.,stop=5.6)
    track(sc,cam,rail,step=3)


def build(sc,shot,preview,*,proxy=False):
    macro=shot=='eaves'
    sc.frame_end=120 if macro else 216
    anchor,g=setting(sc,macro=macro,preview=preview,proxy=proxy)
    if macro:
        below(sc,g,anchor)
    else:
        establish(sc,g)
