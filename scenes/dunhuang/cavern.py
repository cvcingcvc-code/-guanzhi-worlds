"""A square sanctuary and a four-slope ceiling evoking cave 407, in metres."""
from math import pi,cos,sin
import numpy as np
from . import plaster
from .stage import camera, group, track, Mesh, V, sky, lamp

HALF=5.10
BACK=4.90
TOP=5.06
WELL=2.04
HIGH=8.25
BASE=.60
INNER=6.28
DEPTH=8.43


def slopes(sc,m,preview):
    g=group('四披 · 悬幔与千佛')
    n=44 if preview else 99
    plaster.face(g,'井心 · 三兔共耳',m['ceiling'],
          lambda u,v:((2*u-1.)*WELL,(1.-2*v)*WELL,HIGH),n,n,rough=.0041)
    for j,label in enumerate('西北东南'):
        a=j*pi/2
        radius=[BACK,HALF][j%2]
        half=[HALF,BACK][j%2]
        def xy(x,y):
            return x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)
        def shell(u,t):
            return (*xy((2*u-1)*(half*(1.-t)+t*WELL),radius*(1-t)+t*WELL), TOP+(HIGH-TOP)*t)
        # Crop the outer edges. The heads on the upper rows retain their physical width.
        fraction=.837
        def field_uv(u,v):
            extent=half-(half-WELL)*fraction*v
            return .5+(u-.5)*extent/HALF, v
        plaster.face(g,label+'披 · 千佛',m['field'],lambda u,v:shell(u,fraction*v),
                     n*2,n,uv=field_uv,rough=.0122,seed=410+j)
        plaster.face(g,label+'披 · 垂幔',m['fringe'],lambda u,v:shell(u,fraction+(1.-fraction)*v),
                     n,14,uv=lambda u,v:(u,1.-v),rough=.005,seed=421+j)
    sc['dh_square_m']=2.*WELL


def plinth(g,m):
    """Horizontal floor and the ledge supporting all seven figures."""
    k=Mesh()
    k.block((0.,1.,-.199),(12.1,22.,.398),m['stone'])
    k.block((0,6.8,.291),(10.24,4.34,.582),m['red'])
    k.block((0,6.72,.556),(10.26,4.39,.088),m['base'])
    for z,height,depth,key in ((.057,.114,4.54,'base'),(.137,.047,4.598,'dark'),
                               (.461,.032,4.609,'gold'),(.507,.064,4.586,'red')):
        k.block((0,(8.63+depth)*.5,z),(10.27,8.63-depth,height),m[key])
    k.finish('红土 · 龛台与窟底',g,.012)
    plaster.face(g,'龛座 · 横披',m['brocade'],lambda u,v:((2*u-1)*5.06,4.597,.167+v*.263),
                 70,5,uv=lambda u,v:(u*2.4,v),rough=.002)


def front(g,m,y,half,top,radius,hole,outer,name,seed):
    """Flat wall broken by a real rounded square opening, with a continuous raised edging."""
    limit,head=outer
    for side in (-1.,1.):
        def jamb(u,v):
            return side*(half+u*(limit-half)),y,BASE+(head-BASE)*v
        def paint(u,v):
            return (u*(limit-half)/10.2+seed*.031,v*(head-BASE)/4.68)
        plaster.face(g,name+(' · 左壁' if side<0 else ' · 右壁'),m['field'],jamb,26,55,
                     uv=paint,rough=.012,flip=side<0,seed=seed+int(side))
    def arch(u,v):
        x=(2*u-1.)*half
        z=plaster.edge_height(x,half,top,radius)
        return x,y,z+(head-z)*v
    plaster.face(g,name+' · 额',m['field'],arch,124,7,
                 uv=lambda u,v:(.5+(u-.5)*half/HALF,(head-top)*v/4.63),rough=.0064)
    plaster.corners(radius,top,half,y,g,m,name+' · 方门彩缘')
    for sign in (-1,1):
        def reveal(u,v):
            return sign*half,y+u*hole,BASE+v*(top-BASE-radius)
        plaster.face(g,name+(' · 北龛颊' if sign<0 else ' · 南龛颊'),m['field'],reveal,22,44,
                     uv=lambda u,v:(u*hole/9.12,(top-BASE-radius)*v/4.3),
                     rough=.0091,flip=sign>0,seed=seed+sign+9)
    def soffit(u,v):
        # A quarter circle at each end. No vertical chord across the curved corner.
        edge=half-radius
        s=(2*u-1)*(edge+radius*pi*.5)
        theta=np.maximum(0.,(np.abs(s)-edge)/radius)
        x=np.clip(s,-edge,edge)+np.sign(s)*np.sin(theta)*radius
        return x,y+v*hole,top-radius+np.cos(theta)*radius
    plaster.face(g,name+' · 龛顶',m['fringe'],soffit,125,23,flip=True,
                 uv=lambda u,v:(u*1.17,1-v),rough=.0076,seed=seed+3)


def room(sc,m,preview):
    g=group('双龛 · 西壁与褐土')
    plinth(g,m)
    front(g,m,BACK,3.20,4.73,.314,INNER-BACK,(HALF,TOP),'外龛',520)
    front(g,m,INNER,2.40,4.24,.29,DEPTH-INNER,(3.20,4.73),'内龛',540)
    plaster.face(g,'正壁 · 莲焰和头光',m['aureole'],
                 lambda u,v:((2*u-1)*2.4,DEPTH,BASE+(4.24-BASE)*v),
                 54 if preview else 118,44 if preview else 85,rough=.009)
    for sign in (-1.,1.):
        side='北' if sign<0 else '南'
        plaster.face(g,side+'壁 · 列佛',m['field'],
                     lambda u,v:(sign*HALF,(2*u-1)*BACK,BASE+(TOP-BASE)*v),
                     83,48,flip=sign>0,rough=.013,seed=671+int(sign))
        plaster.face(g,side+'壁 · 地仗',m['red'],
                     lambda u,v:(sign*HALF,(2*u-1)*BACK,BASE*v),
                     73,5,flip=sign>0,rough=.007,seed=673+int(sign))
        plaster.face(g,side+'壁 · 横额',m['brocade'],
                     lambda u,v:(sign*(HALF-.034),(2*u-1)*BACK,.45+.233*v),
                     80,4,flip=sign>0,uv=lambda u,v:(u*2.65,v),rough=.0027)
    g=group('东壁 · 甬道')
    opening,lintel=1.28,3.42
    for sign in (-1.,1.):
        plaster.face(g,'门侧 · '+('右' if sign>0 else '左'),m['field'],
                     lambda u,v:(sign*(opening+u*(HALF-opening)),-BACK,TOP*v),39,42,
                     uv=lambda u,v:(.38*u,v),flip=sign>0,rough=.011)
    plaster.face(g,'东壁 · 门顶',m['field'],
                 lambda u,v:(opening*(2*u-1.),-BACK,lintel+(TOP-lintel)*v),
                 36,20,uv=lambda u,v:(.26*u,.316*v),flip=True,rough=.008)
    frame=Mesh()
    for s in (-1,1):
        frame.block((s*(opening+.46),-6.86,.5*lintel),(.92,3.984,lintel),m['clay'])
    frame.block((0,-6.86,lintel+.2),(4.2,3.96,.4),m['clay'])
    frame.finish('迎光 · 甬道口',g,.035)
    sc['dh_platform_m']=BASE
    sc['dh_outer_opening_m']=(6.4,BACK,4.73)
    sc['dh_inner_opening_m']=(4.8,INNER,4.24)


def light(sc,shot):
    """The soft door and cool reflected light are separate visible contributions."""
    g=group('石窟 · 入射与反照')
    sky(sc,(.128,.171,.212),.13)
    sc.world.cycles.sampling_method='NONE'
    key=lamp(g,'甬道 · 西斜暖光',(-1.78,-.65,4.42),(1.,.722,.489),938,2.54,(.32,6.84,2.34))
    fill=lamp(g,'南壁 · 石青返照',(3.79,3.19,2.12),(.533,.759,1.),223,3.67,(.14,7.26,2.42))
    lamp(g,'龛台 · 土红返照',(0.,4.51,.946),(1.,.46,.255),43,2.7,(0,7.12,3.46))
    c=lamp(g,'窟顶 · 反光',(-1.39,2.67,2.38),(1.,.799,.602),
           760 if shot=='lotus' else 402,3.71,(.11,-.16,8.16))
    lamp(g,'窟顶 · 右侧散射',(1.39,-3.65,3.99),(.47,.773,1.),
         292 if shot=='lotus' else 213,2.84,(0.,0.,8.03))
    if shot=='lotus':
        for f,e in [(1,516),(56,729),(117,1070),(144,1094)]:
            c.data.energy=e
            c.data.keyframe_insert('energy',frame=f)
    return g


def dolly(sc,g):
    def rail(t):
        s=t*t*(3-2*t)
        eye=(-1.21+1.67*(.82*t+.18*s),-6.64+4.69*t,1.60+.27*s)
        target=(.38-.554*t,6.57,2.48+.29*s+.49*t**6)
        return eye,target,-.007+.014*s
    cam=camera(sc,g,'C · 走近双龛',*rail(0.)[:2],31.,stop=6.3)
    track(sc,cam,rail,step=3)


def turn(sc,g):
    def rail(t):
        a=min(1.,t/.638)
        s=a*a*(3.-2*a)
        b=t*t*(3.-2*t)
        x=.46*(1.-s)
        y=-1.95+1.874*s
        eye=(x,y,1.87+.63*s+3.65*t**1.91)
        target=(x,5.25*(1.-s)+.011,4.48+3.77*s)
        return eye,target,.007+.132*sin(b*pi)-.174*b
    cam=camera(sc,g,'C · 仰望井心',*rail(0.)[:2],21.6,stop=7.1)
    track(sc,cam,rail,step=2)


def build(sc,shot,*,preview=False):
    sc.frame_end=144
    m=plaster.palette(preview)
    room(sc,m,preview)
    slopes(sc,m,preview)
    from . import sculpture
    sculpture.build(sc,preview=preview)
    g=light(sc,shot)
    if shot=='shrine':
        dolly(sc,g)
    else:
        turn(sc,g)
