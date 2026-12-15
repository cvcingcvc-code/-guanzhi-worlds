"""Closed masonry cores and jointed cheeks beneath all nine flights of steps."""
from random import Random
from meshkit import bpy,Mesh,group


def prism(mesh,x0,x1,profile,mat):
    first=len(mesh.v)
    n=len(profile)
    mesh.strip([[(x,y,z) for y,z in profile] for x in (x0,x1)],mat,True)
    mesh.face(tuple(reversed(range(first,first+n))),mat)
    mesh.face(tuple(range(first+n,first+2*n)),mat)


def install():
    stone,white,grey=(bpy.data.materials[k] for k in ('stone','云石','青白石'))
    rng=Random(10486)
    g=group('37 · 丹陛 · 阶下砌体')
    slope=2.7/5.76
    for i in range(3):
        h=2.7*(i+1)
        y=-39+7.2*i
        core,cheeks,plinth=Mesh(),Mesh(),Mesh()
        for cx,half in ((-30,5),(0,10),(30,5)):
            # The upper surface sits between 8 and 23 cm below the tread nosings.
            # The exposed stringer descends by the same amount as each stair.
            prism(core,cx-half+.15,cx+half-.15,
                  [(y-5.75,h-2.90),(y+.19,h-2.90),(y+.19,h-.068),(y-5.75,h-2.78)],stone)
            for sign in (-1,1):
                x=cx+sign*half
                def outer(t):return h-.316-t*slope
                for row in range(6):
                    z0=h-2.711+.403*row
                    z1=z0+.391
                    stop=(outer(0)-z0)/slope
                    lo=.045
                    while lo<stop-.052:
                        hi=lo+rng.uniform(1.093,1.76)
                        if hi>stop-.372:hi=stop
                        cap=outer(hi)
                        profile=[(y-hi,z0),(y-lo,z0),(y-lo,min(z1,outer(lo)))]
                        if cap<z1<outer(lo):
                            profile.append((y-(outer(0)-z1)/slope,z1))
                        if cap-z0>.002:profile.append((y-hi,min(z1,cap)))
                        xs=sorted((x+sign*.027,x-sign*.265))
                        prism(cheeks,*xs,profile,rng.choice([stone,white,grey]))
                        lo=hi+.012
                for width,level,thick in ((.314,.112,.215),(.342,.217,.078),(.284,.276,.055)):
                    plinth.block((x-sign*.075,y-2.487,h-2.7+level),(width,4.962,thick),white)
        core.finish('阶心 · '+str(i+1),g)
        cheeks.finish('垂带下 · 镶面石 '+str(i+1),g,.006)
        plinth.finish('阶下勒脚 · '+str(i+1),g,.009)
