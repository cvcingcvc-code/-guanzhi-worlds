"""Inside the mural. The camera and foreground exist in the same space as the distant gallery."""
from math import sin,cos,pi
from ..stage import V,Mesh,group,camera,track
from . import court,pool,horizon,birds
from .colour import setup,Palette,X,Y,Z,TWO,path,ease


def across(sc,g):
    def rail(t):
        s=ease(t)
        eye=(-6.1+8.10*t,-25.6+8.04*t,3.88+3.44*sin(pi*t)-.04*t)
        target=(.9-1.52*t,5.4-1.38*t,4.62-.46*s)
        return eye,target,-.015+.022*s
    cam=camera(sc,g,'画内 · 穿莲入台',*rail(0.)[:2],23.9)
    track(sc,cam,rail,step=3)


def build(sc,shot,*,preview=False):
    setup(sc)
    sc.frame_end=216
    m=Palette(preview)
    g=group('莲池 · 微风')
    horizon.build(sc,m)
    pool.pool(sc,m,g)
    pool.platform(m,g)
    pool.flowers(sc,g,m)
    birds.swim(sc,m,shot)
    court.court(m,preview)
    across(sc,g)
