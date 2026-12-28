"""Repeatable painted fields and woven bands for the sloping ceiling and square niche."""
from math import cos, sin, pi
from random import Random

from .pen import (INK,DARK,BLUE,STONE,TEAL,MINT,FOAM,CLAY,RUST,CORAL,GOLD,LIGHT,
                  ROSE,IVORY,PARCHMENT,UMBER,TAU,polar,rosette,sheet,mineral)


def votive(q,mode):
    """One seated figure, pigment on a tile 80 by 100 brush units."""
    bg,halo,robe,cloth=[
        (CLAY,BLUE,MINT,TEAL), (TEAL,RUST,CLAY,DARK),
        (BLUE,TEAL,CLAY,RUST), ('#95412d',TEAL,BLUE,STONE)
    ][mode%4]
    q.shape([(-39,-46),(39,-46),(39,47),(-39,47)],bg,INK,1.6)
    q.line([(-37,45),(-37,-44),(37,-44),(37,45)],LIGHT,1.8)
    q.oval(0,8,32.5,35.4,halo,INK,2.6)
    q.oval(0,8,29.2,31.8,halo,FOAM,1.7)
    for s in (-1,1):
        q.dot(s*29,-34,3.4,LIGHT,INK,1.2)
        q.dot(s*25,-30,1.3,IVORY)
        q.dot(s*32,-25,1.8,FOAM)
    q.dot(0,-18,24,robe,INK,2.2)
    q.dot(0,-18,21.5,TEAL if mode%2 else RUST,LIGHT,1.6)
    q.dot(0,-18,17.7,halo,FOAM,1.4)
    q.oval(0,32,32,7,RUST,INK,1.9)
    for j in range(-3,4):
        q.oval(j*8.3,34,5.3,5.9,IVORY if j%2 else ROSE,INK,1.4)
    q.shape([(-22,20),(-20,3,-17,0,-9,-2),(8,-3),
             (18,0,20,2,22,18),(32,23,31,31,19,32),(-17,32),
             (-28,32,-33,25,-22,20)],robe,INK,2.3)
    q.shape([(-9,-6),(9,-6),(14,0),(0,13),(-10,4)],PARCHMENT,INK,1.8)
    q.shape([(-8,-4),(-20,8,-1,19,16,24),(23,29),
             (-5,27,-26,15,-18,2)],cloth,INK,1.8)
    q.line([(-9,-2),(-11,7,-4,15,13,20)],LIGHT,1.7)
    q.shape([(9,-2),(11,4,9,12,-10,21),(0,24),(18,18,20,7,14,0)],
            cloth,INK,1.6)
    q.line([(14,2),(12,12,8,15,4,17)],LIGHT,1.6)
    q.line([(-24,26),(-13,21,-7,24,17,28)],IVORY,1.6)
    q.oval(0,18,8.4,3.8,IVORY,INK,1.8)
    if mode%2:
        q.oval(-11,6,3.1,6,IVORY,INK,1.5)
    for s in (-1,1):
        q.oval(s*9,-14,2.4,5,IVORY,INK,1.15)
    q.oval(0,-16,9.8,12,IVORY,INK,1.9)
    q.oval(.5,-30,5,4.8,DARK,INK,1.6)
    q.shape([(-9,-15),(-16,-32,12,-35,10,-17),(4,-23,0,-19,-6,-22)],DARK,INK,1.8)
    q.line([(-6,-15),(-3,-14),(-2,-15)],INK,1.4)
    q.line([(2,-15),(4,-14),(6,-15)],INK,1.4)
    q.dot(0,-18,1,RUST)
    q.line([(-2,-9),(2,-9)],CLAY,1.8)


def field(width=2560):
    """One continuous field, wide enough to crop a trapezoid without pinching heads."""
    canvas,p=sheet(2560,1200,RUST)
    rng=Random(40712)
    for j in range(12):
        for i in range(32):
            x=(i+.5)*80+rng.uniform(-1.35,1.35)
            y=(j+.5)*100+rng.uniform(-.89,.89)
            a=.011*sin(.5*j+.226*i)+rng.uniform(-.011,.011)
            votive(p.frame(x,y,a,1.,flip=(i//7+j//4)%2), (i+j//2+2*(j%2))%4)
    return mineral(canvas,width,4071,wear=1.24)


def fringe(width=2048):
    """An alternating pendant in each bay, with one narrow folded leaf between."""
    canvas,p=sheet(2048,288,DARK)
    for y,h,c in [(11,20,CLAY),(25,9,FOAM),(106,147,BLUE),(183,8,TEAL),
                   (207,39,RUST),(260,65,TEAL),(278,20,CLAY),(286,4,IVORY)]:
        p.line([(0,y),(2048,y)],c,h)
    for j in range(17):
        q=p.frame(j*128,0)
        q.shape([(-43,39),(0,243),(43,39)],CLAY,INK,3.6)
        q.shape([(-28,35),(0,211),(28,35)],MINT,IVORY,4)
        q.shape([(-8,34),(0,176),(8,34)],TEAL,INK,2.8)
        q.dot(0,234,4.1,LIGHT)
        if j==16:
            continue
        t=q.frame(64,0)
        t.shape([(-64,24),(64,24),(12,203),(0,256),(-12,203)],TEAL,INK,5)
        t.shape([(-56,32),(56,32),(0,223)],FOAM,LIGHT,3)
        t.shape([(-46,33),(46,33),(0,188)],DARK,INK,3.6)
        t.shape([(-27,59),(0,44),(27,59),(0,163)],CLAY if j%2 else STONE,IVORY,2.7)
        for side in (-1,1):
            t.line([(side*14,60),(side*46,85,side*9,121,0,123)],GOLD,3.6)
            t.line([(side*43,70),(side*11,176)],BLUE,3.5)
        rosette(t.frame(0,83),21,IVORY,INK,GOLD)
        t.dot(0,243,5.5,IVORY,INK)
        t.dot(0,264,3.,GOLD)
    for j in range(48):
        p.dot((j+.5)*2048/48,12,6.1,IVORY,INK)
        p.dot((j+.5)*2048/48,12,2.1,CLAY)
    return mineral(canvas,width,4072,wear=1.32)


def brocade(width=2048):
    """A narrow red-and-green border that can run around a continuous corner."""
    canvas,p=sheet(2048,128,CLAY)
    for y,h,c in [(64,107,TEAL),(64,84,INK),(64,76,RUST),
                  (9,5,LIGHT),(119,5,LIGHT),(30,3,FOAM),(98,3,FOAM)]:
        p.line([(0,y),(2048,y)],c,h)
    for i in range(32):
        q=p.frame((i+.5)*64,64)
        q.shape([(-34,0),(0,-33),(34,0),(0,33)],TEAL if i%2 else BLUE,LIGHT,2.)
        rosette(q,21,FOAM if i%2 else IVORY,INK,CLAY)
        for y in (-42,42):
            q.dot(-16,y,4.,IVORY)
            q.dot(16,y,4.,GOLD)
    return mineral(canvas,width,4073,wear=1.25)


def flame(p,c1,c2):
    p.shape([(1,0),(22,-14,45,-28,77,-19),(92,-13,111,-11,137,-21),
             (127,-4,101,0,88,1),(105,4,116,28,130,32),
             (77,32,52,6,31,25),(14,35,5,19,1,0)],c1,INK,3.2)
    p.shape([(12,1),(38,-19,63,-7,85,-8),(77,4,55,5,46,14),
             (35,24,18,18,12,1)],c2,LIGHT,2.4)
    p.line([(15,1),(35,3,39,-3,50,-2)],IVORY,3.3)


def halo(p,r,*,small=False):
    q=p.frame(scale=r/256)
    for j in range(18 if small else 28):
        a=TAU*j/(18 if small else 28)
        s=q.frame(*polar(184,a),angle=a,scale=.57 if not small else .63)
        flame(s,CLAY if j%2 else CORAL,TEAL if j%2 else RUST)
    for k,hue in ((193,INK),(188,LIGHT),(182,TEAL),(167,BLUE),(162,FOAM),
                  (158,CLAY),(152,INK),(147,TEAL),(133,DARK)):
        q.dot(0,0,k,hue)
    for j in range(48):
        q.dot(*polar(176,TAU*j/48),3.4,IVORY)
    for j in range(24):
        s=q.frame(*polar(109,TAU*j/24),angle=TAU*j/24)
        s.shape([(-5,0),(14,-13,29,-8,38,0),(30,7,16,13,-5,0)],
                FOAM if j%2 else CORAL,INK,2)
    q.dot(0,0,110,STONE,INK,3)
    q.dot(0,0,103,TEAL,LIGHT,4)


def aureole(width=2048):
    """Rear wall of the inner niche, 4.8 x 3.64 m, centred on the seated sculpture."""
    canvas,p=sheet(1536,1165,'#713c34')
    for i in range(14):
        for j in range(11):
            q=p.frame((i+.5)*109.7,(j+.5)*106)
            q.shape([(-54,0),(0,-53),(54,0),(0,53)],RUST,'#a96340',4)
            rosette(q,28,'#974f32',UMBER,CLAY)
    # Sweeping figures of flame around a tapered almond-shaped back plate.
    base=p.frame(768,0)
    for sign in (-1,1):
        q=base.frame(flip=sign<0)
        for j in range(14):
            u=j/13
            a=.99*u-.855
            x=90+333*sin(u*1.8)
            y=130+881*u
            flame(q.frame(x,y,angle=a-.22,scale=.81),CORAL,LIGHT)
        for k in range(3):
            x=186+k*67
            q.line([(31,54+k*35),(x,159,x+295,171+k*106,x+138,496+k*33)],
                   [MINT,GOLD,BLUE][k],7)
    for s,c,edge in ((1.,TEAL,INK),(.965,BLUE,LIGHT),(.908,RUST,INK),(.879,DARK,GOLD),
                     (.802,'#264745',FOAM)):
        q=base.frame(0,590,scale=s)
        q.shape([(0,-549),(336,-354,562,18,381,404),(0,615),
                 (-381,404),(-562,18,-336,-354,0,-549)],c,edge,6)
    for side in (-1,1):
        for i in range(13):
            t=i/12
            x=side*(51+370*sin(2.1*t))
            y=129+885*t
            rosette(base.frame(x,y,t),30,CORAL,INK,GOLD)
        for j in range(5):
            q=base.frame(flip=side<0).frame(251,514+j*89,angle=-.96+j*.118,scale=.79)
            flame(q,TEAL,MINT)
    halo(p.frame(768,280),271)
    for x,z in ((-1.571,2.493),(1.565,2.526)):
        halo(p.frame(768+x*320, (4.24-z)*320),138,small=True)
    return mineral(canvas,width,4074,wear=1.45)
