"""Inside the mural. The camera and foreground exist in the same space as the distant gallery."""
from math import sin,cos,pi
from ..stage import V,Mesh,group,camera,track
from . import court,pool,horizon,birds,blossom,cranes,music
from .colour import setup,Palette,X,Y,Z,TWO,path,ease


def across(sc,g):
    def rail(t):
        s=ease(t)
        rise=ease(t/.38)
        fall=ease((t-.53)/.47)
        eye=V((-6.1+8.10*t,-25.6+8.04*t,3.88+3.44*sin(pi*t)-.04*t))
        target=V((.9-1.52*t,5.4-1.38*t,4.62-.46*s))
        eye=V((1.131,-10.205,3.111)).lerp(eye,rise)
        target=V((.682,-6.495,.809)).lerp(target,ease((t-.054)/.337))
        eye=eye.lerp(V((-5.956,-7.26,3.963)),fall)
        target=target.lerp(V((-7.886,1.047,2.896)),fall)
        target.z+=1.217*(ease((t-.144)/.144)-ease((t-.281)/.166))
        target.z+=.941*(ease((t-.538)/.131)-ease((t-.676)/.156))
        return eye,target,-.012+.018*s-.018*sin(fall*pi)
    cam=camera(sc,g,'画内 · 穿莲入台',*rail(0.)[:2],23.9)
    track(sc,cam,rail,step=3)
    for f,mm in ((1,64.8),(21,45.),(48,25.4),(74,23.9),(143,23.9),(216,30.)):
        cam.data.lens=mm
        cam.data.keyframe_insert('lens',frame=f)
    sc.frame_set(1)


def build(sc,shot,*,preview=False):
    setup(sc)
    if shot=='dusk':
        from . import evening
        return evening.build(sc,preview)
    sc.frame_end={'bloom':144,'revel':288,'procession':168}.get(shot,216)
    m=Palette(preview)
    g=group('莲池 · 微风')
    horizon.build(sc,m)
    pool.pool(sc,m,g)
    pool.platform(m,g,decor=shot!='bloom')
    pool.flowers(sc,g,m)
    birds.swim(sc,m,shot)
    court.court(m,preview)
    if shot=='bloom':
        blossom.bloom(sc,m)
        blossom.close(sc,g)
    elif shot=='revel':
        music.place(sc,m,preview)
        music.solo(sc,g)
    else:
        from . import procession
        music.place(sc,m,preview)
        procession.across(sc,m)
        if shot=='procession':
            procession.along(sc,g)
        else:
            from . import pennons
            blossom.bloom(sc,m,mini=True)
            pennons.hang(sc,m)
            cranes.pass_over(sc,m)
            across(sc,g)
