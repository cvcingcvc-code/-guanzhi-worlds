"""Inside the mural. The camera and foreground exist in the same space as the distant gallery."""
from math import sin,cos,pi
from ..stage import V,Mesh,group,camera,track
from . import court
from .colour import setup,Palette,X,Y,Z,TWO,path,ease


def across(sc,g):
    def rail(t):
        s=ease(t)
        eye=(-4.3+5.96*t,-21.6+8.62*t,3.94+1.51*sin(pi*t)-.81*t)
        target=(.52-.916*t,5.4-1.38*t,4.53-.64*s)
        return eye,target,-.015+.022*s
    cam=camera(sc,g,'画内 · 穿莲入台',*rail(0.)[:2],30.4)
    track(sc,cam,rail,step=3)


def build(sc,shot,*,preview=False):
    setup(sc)
    sc.frame_end=216
    m=Palette(preview)
    g=group('莲池 · 微风')
    k=Mesh()
    k.block((0,0,-.11),(168,180,.215),m['water'])
    k.finish('碧池',g)
    court.court(m,preview)
    across(sc,g)
