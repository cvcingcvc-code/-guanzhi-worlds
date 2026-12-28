"""The Mogao exterior is an evocation of the rebuilt cave front, not a survey."""
from math import cos, sin, pi, sqrt
import bpy
from .stage import camera, figure, group, sun, sky, lamp, Mesh, V, track
from .levels import STACK
from .joinery import Assembly, STUDY, UP, RIGHT, OUT, timber
from .tiles import roof, bell
from .earth import palette, studio


def specimen(g, m, lod):
    a = Assembly(g,m,'窟檐 · 明间',lod)
    timber(a,independent=True)
    pitch = roof(a,independent=True)
    for sign in (-1,1):
        pos = pitch.p(sign*(pitch.width-.132),.064,-.189)
        bell(a.layers[7],pos,m,.88,elaborate=lod>1)
    return a.finish()


def recess(g, m):
    """Portal / cave fragment around the full-scale bay. No closed front plane."""
    rock = Mesh()
    def outer(x,z):
        return (x,2.75+.32*cos(x*.86-.12*z)+.14*sin(.8*z+.7*x)+
                .082*sin(x*5.74)+.063*cos(5.86*z+sin(.8*x)),z)
    for k in range(4):
        def xz(i,j):
            a,b,c,d = (-2.62,2.62,.47,4.96)
            lo,hi,base,top = (a-19*j,b+19*j,c-1.04*j,d+10*j)
            if k==0: return (lo+i*(hi-lo),base)
            if k==1: return (hi,base+i*(top-base))
            if k==2: return (hi-i*(hi-lo),top)
            return (lo,top-i*(top-base))
        rock.strip([[outer(*xz(i/56,j/44)) for i in range(57)] for j in range(45)],
                   m['bed'],smooth=True)
        def line(i,y,f):
            x,z = xz(i,0.)
            return (x*f,y,.47+(z-.47)*f)
        rock.strip([[outer(*xz(i/56,0.)) for i in range(57)]]+
                   [[line(i/56,y,t) for i in range(57)]
                    for t,y in ((.929,3.49),(.916,3.65),(.876,4.13),(.83,9.))],m['base'])
    rock.block((0,9.15,2.9),(5.34,.33,5.2),m['back'])
    rock.block((0,-2,-.21),(45,40,.42),m['paving'])
    for j in range(3):
        rock.block((0,-1.24-.31*j,.066*(3-j)),(4.64,.32,.132*(3-j)),m['plinth'])
    figure(rock,(-4.49,-1.96,0),m['silk'])
    rock.finish('局部 · 崖面和洞门',g)


def trial(sc, shot, *, preview=False):
    g = group('试装 · 一间')
    close = shot.endswith('near')
    independent = shot=='joinery'
    sc.frame_end = 1
    m = palette(0 if preview else 2,clay='clay' in shot)
    specimen(g,m,0 if preview else 2)
    if not independent:
        recess(g,m)
    if independent:
        eye, target, lens = (9.2,-17.85,9.75),(0,.14,3.95),36
        studio(sc,g)
    else:
        eye,target,lens = ((2.96,-4.97,3.25),(1.74,.04,5.54),49) if close else (
            (-6.1,-14.96,2.72),(0,.44,3.98),31.2)
        sky(sc,(.65,.76,1.),.55)
        sun(g,(-5.2,-4.8,3.35),4.48,2.33,(1.,.786,.537))
        lamp(g,'地面反射',(1,-4,1.4),(1.,.823,.68),374,5.2,(0,0,5))
    camera(sc,g,'D · 檐下' if close else 'D · 明间',eye,target,lens)


def build(sc, shot, *, preview=False):
    if shot=='joinery' or shot.startswith('bay'):
        return trial(sc,shot,preview=preview)
    if shot in ('cliff','eaves'):
        from . import facade
        return facade.build(sc,shot,preview)
    raise ValueError(shot)
