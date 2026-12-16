"""Bring out the steps, crossing and winter planting in the deep court of the axial shot."""
from math import cos,sin
from meshkit import bpy,Mesh,group,V,TAU
from precinct import railing
from roof import solid_strip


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
            solid_strip(base,[[(u+dx,y,t) for dx,t in ((.26,-.05),(-.26,-.05),(-.26,z),(.26,z))]
                        for u,y,z in axes],m['青白石'],False)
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
    solid_strip(base,[[(x,y,z) for x,z in [(2.183,-.04),(-2.183,-.04),(-2.183,z0),(2.183,z0)]]
                for y,z0 in [(edge-length,.096),(edge+.074,level+.141)]],m['stone'],False)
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


def porticoes(sc,m):
    """Keep the old terminal location at the south, free the north end of the side hall."""
    from halls import repeat
    old=[o for o in sc.objects if o.name.startswith('通廊 · ')]
    for ob in old:ob.hide_render=ob.hide_viewport=True
    if len(old)!=12:raise ValueError('Unexpected east and west walk assemblies')
    g=group('45 · 涧阁与夹廊')
    for a,b,tag in [(-137.5,-81.82,'涧阁南廊'),(-64.18,-6.201,'涧阁北廊')]:
        spots=[(89*s,.5*(a+b),.81,-s*TAU*.25) for s in (-1,1)]
        repeat(g,m,tag,spots,b-a,6.54,6.72,13,3,False,1)
    # Two short double eaved pavilions on piles flanking the crossing.
    repeat(g,m,'涧阁',[(s*89,-73.,.81,0.) for s in (-1,1)],14.02,10.944,14.47,3,3,True,1)
    ash,rails,lb=Mesh(),Mesh(),Mesh()
    for s in (-1,1):
        x=89*s
        ash.block((x,-73,-.696),(17.64,15.43,2.891),m['ashlar'])
        ash.block((x,-73,.651),(17.926,15.717,.277),m['青白石'])
        ash.block((x,-73,.80),(17.835,15.664,.059),m['snow'])
        for k in (-1,1):
            x0=x+k*8.457
            railing(rails,m,(x0,-80.541,.817),(x0,-65.46,.817),2.143)
            for z,w,mat in [(.067,.31,'stone'),(.282,.227,'云石'),(.512,.413,'stone')]:
                ash.block((x+8.821*k,-73,z),(w,15.468,.107),m[mat])
            for t in (-1,1):
                railing(rails,m,(x0,-73+t*7.541,.817),(x+k*4.114,-73+t*7.541,.817))
        # Slightly inset paper panels in the deep bays.
        for bay in (-1,0,1):
            u=x+4.673*bay
            for k in (-1,1):
                y=-73.+k*(5.472-1.251)
                lb.block((u,y,2.755),(4.073,.06,2.256),m['青纱' if bay else '茶绢'])
                for j in range(-3,4):
                    lb.block((u+.589*j,y+k*.063,2.755),(.108,.113,2.311),m['绛木'])
                for z in (1.58,2.188,3.298,3.866):
                    lb.block((u,y+k*.071,z),(4.165,.094,.101),m['wood'])
        # Broad masonry stair to the south outside the south gallery end.
        for i in range(6):
            ash.block((x,-140.097-.31*(i+.5),(.839-i*.137)*.5-.03),(5.461,.31,.851-i*.137),m['stone'])
    ash.finish('涧阁 · 岸上台座',g)
    rails.finish('涧阁 · 双面勾栏',g)
    lb.finish('涧阁 · 透格',g)


def side_stairs(m):
    from mathutils import Matrix
    g=group('46 · 左右配殿 · 廊前踏跺')
    stones,frieze,balustrade,railings=Mesh(),Mesh(),Mesh(),Mesh()
    for s in (-1,1):
        for x,y,w,d,h,angle,span,count in [(76.,9.,29.,17.,3.115,0.,4.683,20),
                (76.,-38.,40.,15.,1.435,-s*TAU*.25,3.265,9),
                (76.,-108.,40.,15.,1.435,-s*TAU*.25,3.265,9)]:
            rot=Matrix.Rotation(angle,3,'Z')
            def pt(u,v,z):return rot@V((u,v-d*.5-2.82,z))+V((x*s,y,0))
            def block(u,v,z,length,depth,t,mat):
                stones.block(pt(u,v,z),(length,depth,t),m[mat],angle)
            half=w/2+2.49
            run=.336
            length=run*count
            for j in range(count):
                height=h*(1-j/count)
                for k in (-1,1):
                    block(span*.5*k,-run*(.5+j),height/2-.031,span-.012,run,height+.067,'青白石')
                    block(span*.5*k,-run*(.5+j)-.113,height-.0124,span-.012,.113,.043,'stone')
                    cap=span*(.156+.055*cos(1.484*k+j*.526+.364*y))
                    block((span-.5*cap)*k,-run*(.5+j),height+.019,cap,.32,.056,'snow')
            for k in (-1,1):
                tx=(half+span)*k/2
                for u,t,mat in [(.26,.39,'石绿'),(.593,.12,'石青'),(.76,.086,'stone'),(.897,.094,'snow')]:
                    frieze.block(pt(tx,.29,h+u),(half-span,.14,t),m[mat],angle)
                n=round((half-span)/1.796)
                for j in range(n+1):
                    u=(span+(half-span)*j/n)*k
                    balustrade.block(pt(u,.29,h+.5),(.181,.201,1.021),m['stone'],angle)
                    balustrade.block(pt(u,.29,h+.915),(.274,.281,.131),m['青白石'],angle)
                    balustrade.ball(pt(u,.29,h+1.075),(.123,.126,.174),m['snow'],7,4)
                for z,t,y0,mat in [(.078,.223,-.114,'stone'),(.173,.117,-.152,'青白石'),
                                    (h-.244,.182,-.043,'stone'),(h-.353,.083,-.063,'云石')]:
                    block(tx,y0,z,half-span,.378,t,mat)
                xx=k*(span-.099)
                railing(railings,m,pt(xx,-length,.014),pt(xx,.278,h),1.736)
                solid_strip(stones,[[pt(xx+dx,v,z) for dx,z in
                        [(.248,-.097),(-.248,-.097),(-.248,h0),(.248,h0)]]
                        for v,h0 in [(-length,.114),(.173,h+.126)]],m['青白石'],False)
    stones.finish('配殿 · 砌石踏步',g)
    frieze.finish('配殿 · 槛板',g)
    balustrade.finish('配殿 · 廊柱',g)
    railings.finish('配殿 · 阶栏',g)


def refine(sc,variant):
    if sc.camera.name!='A-rise' or sc.frame_end!=168 or 'birds' not in sc:raise ValueError('Use restored S70')
    if sc.get('court_refined'):raise ValueError('Use a fresh S70')
    m={v.name:v for v in bpy.data.materials}
    if variant>=1:platform(m)
    if variant>=2:porticoes(sc,m)
    if variant>=3:side_stairs(m)
    if variant>=4:
        import json
        from lightstudy import fog
        settings=json.loads(sc['settings'])
        settings['sky']['depth']=.00278
        fog(sc,settings['sky'],settings['cut'],settings['clear'])
        sc['settings']=json.dumps(settings)
    sc['court_refined']=variant
