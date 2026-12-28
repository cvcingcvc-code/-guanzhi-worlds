"""Timber terraces against the escarpment, from the courtyard and from the eave."""
from math import sin, cos, pi
from random import Random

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
        if i<7:
            extent = 15.443+(.165 if i==2 else 0.)
            near = x+.23
            far = near+max(.612,extent-near)
            y0 = y+.39+.061*i
            height = top+.54
            # The ochre shoulder recedes toward the cliff, in interrupted courses.
            edge = .87 if i not in (0,6) else .282
            k.strip([[(side*u,v,z) for u,v in ((near,a),(b,a+.424),(b+.224,back),(near,back))]
                     for z,b,a in ((low,far+.34,y0),(low+.27,far+.31,y0+.021),
                                   (height-.19,far-edge,y0+.482),(height,far-edge-.138,y0+.633))],
                    m['cheek'],True)
            k.block((side*(near+far-edge)/2,(y0+back+.711)/2,height-.085),
                    (far-edge-near+.171,back-y0-.711,.165),m['cheek'])
            k.block((side*(near-.076),y0+.11,(sill+top)/2),(.321,.276,top-sill),m['plinth'])
        else:
            # Lattice return on the exposed side of the crown.
            for j in range(13):
                v = y+(back-y)*(j+.5)/13
                k.block((side*(x+.145),v,(sill+top)/2),(.182,.062,top-sill),m['door'])
            for z in (sill+.14,top-.133):
                k.block((side*(x+.146),.5*(y+back),z),(.211,back-y,.128),m['dark'])
    if i:
        k.block((0,y+.47,sill-.267), (2*x+.524,1.847,.412),m['dark'])
        k.block((0,y-.419,sill-.227), (2*x+.694,.137,.117),m['red'])


def tower(sc, m, *, near=False, preview=False):
    root=group('九重 · 窟前耳墙')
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


def setting(sc, *, macro, preview):
    # Medium-frequency wear at a distance, full wood grain for the bell close-up.
    m=palette(0 if preview else 2 if macro else 1)
    m['cheek']=grains('覆土 · 耳墙','c19468',detail=int(not preview),rough=.9)
    if not macro:
        for mat in set(m.values()):
            sunwash.dust(mat,near=37.,amount=.00226)
    g=group('窟前 · 石坡与庭树')
    if macro:
        k=Mesh()
        k.block((0.,-9.,-.48),(252.,199.,.96),m['paving'])
        k.block((0.,9.,19.85),(243.,14.,40.),m['bed'])
        k.finish('窟前 · 景深外的反照墙',g)
    else:
        sockets=cliffside.rocks(g,m,preview)
        sc['dh_portals']=len(sockets)
        cliffside.courtyard(g,m)
        cliffside.pilgrim(g,m,(-3.88,-21.6,.005),1.71,'silk','香客 · 青')
        cliffside.pilgrim(g,m,(-4.83,-21.12,.005),1.61,'red','香客 · 绛')
        cliffside.grove(m,simple=preview)
    hook=tower(sc,m,near=macro,preview=preview)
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
        aim=hook+V((.11-.411*t,.05,-.572+.142*s))
        return eye,aim,-.021+.037*s
    cam = camera(sc,g,'B · 风铎',*rail(0.)[:2],53.,stop=5.6)
    track(sc,cam,rail,step=3)


def build(sc,shot,preview):
    macro=shot=='eaves'
    sc.frame_end=120 if macro else 216
    anchor,g=setting(sc,macro=macro,preview=preview)
    if macro:
        below(sc,g,anchor)
    else:
        establish(sc,g)
