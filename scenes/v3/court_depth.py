"""Bring out the steps, crossing and winter planting in the deep court of the axial shot."""
from math import cos,sin
from meshkit import bpy,Mesh,group,V,TAU
from precinct import railing


def platform(m):
    g=group('44 · 三进 · 凝光台')
    stairs,base,rails,finials=Mesh(),Mesh(),Mesh(),Mesh()
    # The inherited 48 m hall stands at y=225. The overhanging cap ends at 210.68 m.
    edge=210.68
    level=4.515
    width=26.82
    count=30
    run=.347
    rise=level/count
    length=count*run
    base.block((0,edge+.209,2.113),(width*2-.011,.422,4.31),m['ashlar'])
    for y,w,h,z,key in [(-.119,.365,.36,.18,'stone'),
        (-.042,.324,.165,.451,'青白石'),(-.005,.209,.148,.594,'云石'),(-.048,.273,.42,2.17,'青白石'),
        (-.037,.244,.112,3.819,'stone'),(-.123,.478,.219,4.109,'青白石'),
        (-.165,.49,.228,4.311,'stone'),(-.174,.536,.117,4.462,'snow')]:
        for s in (-1,1):
            a,b=9.144,width
            base.block(((a+b)*.5*s,edge+y,z),(b-a,w,h),m[key])
    for s in (-1,1):
        n=10
        step=(width-9.15)/n
        for k in range(n+1):
            x=s*(9.15+k*step)
            base.block((x,edge-.041,2.235),(.34,.438,3.31),m['青白石'])
            base.block((x,edge-.063,2.185),(.41,.553,.615),m['stone'])
        railing(rails,m,(s*9.,edge+.216,level),(s*(width-.442),edge+.216,level),1.835)
        railing(rails,m,(s*(width-.442),edge+.216,level),(s*(width-.442),238.66,level),1.835)
        for x in (9.,2.176):
            railing(rails,m,(s*x,edge-length,.0),(s*x,edge+.216,level),1.758)
            axes=[(s*x,y,z) for y,z in ((edge-length,.038),(edge+.216,level+.03))]
            base.strip([[(u+dx,y,t) for dx,t in ((-.26,-.05),(.26,-.05),(.26,z),(-.26,z))]
                        for u,y,z in axes],m['青白石'],True)
        for i in range(count):
            z=level-i*rise
            yp=edge-(i+.5)*run
            stairs.block((s*5.589,yp,z/2-.013),(6.82,run+.002,z+.026),m['stone' if i%4 else '青白石'])
            stairs.block((s*5.588,yp-.126,z+.011),(6.829,.104,.031),m['云石'])
            stairs.block((s*7.841,yp,z+.01),(1.811+.128*sin(i),.323,.056),m['snow'])
        # A bronze bowl with a snow-covered lid at each upper corner.
        for x in (12.62,23.11):
            k=V((x*s,edge+1.475,level))
            finials.turn(k,[(.787,0),(.803,.159),(.647,.283),(.655,.521),(.772,.578)],m['青白石'],12)
            finials.turn(k,[(.467,.54),(.382,.758),(.371,.918),(.787,1.284),(.977,1.64),(.94,1.951),
                            (1.011,2.009),(.943,2.067),(.852,2.216),(.493,2.357),(.165,2.422),(.099,2.685),(.001,2.722)],m['炉铜 · 雀斑绿'],16)
            finials.turn(k,[(.928,2.085),(.931,2.223),(.613,2.373),(.116,2.489)],m['snow'],16)
            finials.turn(k,[(.935,1.684),(.987,1.736),(.946,1.792)],m['gold'],16)
    # Bird's-eye view reads this sloping centre as the extension of the imperial way.
    base.strip([[(x,y,z) for x,z in [(-2.183,-.04),(2.183,-.04),(2.183,z0),(-2.183,z0)]]
                for y,z0 in [(edge-length,.096),(edge+.074,level+.141)]],m['stone'],True)
    for s in (-1,1):
        for x,rad,key in [(2.046,.133,'snow'),(1.793,.076,'云石')]:
            base.rod((s*x,edge-length,.116),(s*x,edge+.074,level+.163),rad,m[key],7)
        for i in range(4):
            def wave(t):return (edge-length+t,.108+t*(level+.043)/(length+.074))
            path=[]
            for j in range(24):
                a=j/23*TAU*1.479
                r=.86*(1-j/25)
                y,z=wave(i*2.49+1.318+r*sin(a))
                path.append((s*(.95+r*cos(a)),y,z+.089))
            base.tube(path,.112,m['青白石'],6)
    for i in range(13):
        y=edge-length-(i+.5)*3.65
        base.block((0,y,.013),(9.41,3.636,.054),m['踏雪乌石'])
        for s in (-1,1):
            base.block((s*4.83,y,.068),(.35,3.65,.127),m['stone'])
            base.block((s*4.678,y,.112),(.381+.279*cos(i*.911+s),3.68,.124),m['snow'])
    for part,key in [(stairs,'两道三十级'),(base,'凝光台 · 御阶与台缘'),(rails,'凝光台 · 望柱与寻杖'),(finials,'凝光台 · 铜炉')]:
        part.finish(key,g)


def refine(sc,variant):
    if sc.camera.name!='A-rise' or sc.frame_end!=168 or 'birds' not in sc:raise ValueError('Use restored S70')
    if sc.get('court_refined'):raise ValueError('Use a fresh S70')
    m={v.name:v for v in bpy.data.materials}
    if variant>=1:platform(m)
    sc['court_refined']=variant
