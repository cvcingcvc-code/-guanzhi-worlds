"""Revealed flagstones and a wind-scoured path under the south eaves."""
from math import exp,hypot
from random import Random
from meshkit import Mesh,group,bpy
from pigments import Surface,scale
from palette import finish
from drifts import field


def basalt(key,rgb,broken):
    if broken:rgb=(rgb[0]*1.13,rgb[1]*1.29,rgb[2]*1.47)
    a=Surface(finish(key,rgb))
    stone=a.field(5.43,787,6,(.84,1.,1.),.618)
    pits=a.field(124,382,2)
    water=a.field(1.35,8,5,(.72,1.,1.),.38)
    streak=a.ramp(stone,[(.253,scale(rgb,.63)),(.765,scale(rgb,1.36))],-834,638,'石英脉')
    wet=[(.377,(.18,)*3),(.543,(.648,)*3)] if broken else [(.418,(.13,)*3),(.579,(.59,)*3)]
    pool=a.ramp(water,wet,-811,196,'未干的水印')
    pores=a.mix(stone,pits,.36,-615,-168)
    a.complete(streak,pores,pool,.37,.004,.42,.141)
    a.feed(a.bs,'Roughness',pool)
    return a.mat


def lay(broken=False):
    g=group('35 · 檐下 · 扫雪石径')
    rng=Random(63819)
    tiles=[basalt('金砖 · '+key,c,broken) for key,c in [
        ('银灰',(.198,.191,.182)),('黛',(.142,.139,.132)),('墨玉',(.161,.164,.157))]]
    blocks=Mesh()
    blocks.block((0,-20,8.077),(84.6,4.68,.049),finish('深灰砂浆',(.041,.041,.039),.811))
    for j in range(6):
        for i in range(-38,38):
            x=1.10*(i+.5*(j%2))
            blocks.block((x,-17.70-(j+.5)*.764,8.072+rng.uniform(-.0018,.0018)),
                         (1.088,.751,.077),rng.choice(tiles))
    blocks.finish('六路错缝 · 檐下铺地',g,.007)
    # Surface elevation crosses the flags at the margins. Leave the open side buried.
    snow=bpy.data.materials['snow']
    def sheet(x,y):
        side=abs(x)
        t=field(x,y,.38)
        local=field(x,y,2.89)
        grit=field(x,y,10.72)
        centre=-19.49+.18*field(x,y,.21)
        shelter=abs(centre-y)+.36*t+.22*local+.09*grit
        edge=max(shelter-(.964 if y<centre else .805),side-40.9)
        if broken:
            path=field(x+3,y,.173)
            centre+=.53*path+.135*t
            width=1.062+.527*field(x+.81,y-4.27,.297)+.14*t
            # Tracks flare towards the sheltered side of each bay.
            aisle=exp(-(((x+3.091)%6.182-3.091)/1.146)**2)
            width+=.55*aisle if y>centre else -.082
            edge=max(abs(centre-y)-width+.453*t+.247*local+.137*grit,side-40.9)
        depth=min(.062,max(-.046,.087*edge))+.021*t+.017*local+.011*grit
        # Recess in the lee of a censer, heavier deposition on the rim.
        r=hypot(min(abs(side-15),abs(side-39)),y+22)
        depth+=.078*exp(-((r-1.08)/.399)**2)*(.91+.38*local)-.057*exp(-(r/.94)**4)
        depth*=min(1.,max(0.,(43.7-side)*2.),max(0.,(y+24.52)*.8),max(0.,(-17.15-y)*2.))
        return (x,y,8.09+depth)
    bed=Mesh()
    bed.strip([[sheet(i*.075,-24.54+j*.0725) for i in range(-585,586)] for j in range(104)],
              snow,smooth=True)
    bed.finish('香炉侧积雪 · 柱脚与扫雪痕',g)
    scraps=Mesh()
    for k in range(114):
        x=rng.uniform(-41,41)
        y=-19.49+rng.choice((-1,1))*rng.uniform(.504,1.185)
        for i in range(rng.randrange(3,11)):
            size=rng.uniform(.011,.095)
            scraps.ball((x+rng.gauss(0,.24),y+rng.gauss(0,.126),8.107),
                        (size*1.325,size*.78,.008+size*.194),snow,7,4)
    scraps.finish('细碎雪团',g)
