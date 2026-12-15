"""A suspended six-sided court lamp, each panel bears a small blossom and cloud-scroll key."""
from meshkit import Mesh, V, Z, X, Y, pi, sin, cos, TAU, group, bpy, lamp
from palette import finish
from pigments import Surface

def silks():
    fabric=finish('柿绢 · 六方灯',(.842,.201,.052),.65)
    a=Surface(fabric)
    fibre=a.field(79,611,4,(.93,1,.217),.27)
    knot=a.field(11,187,3,(1,1,.546))
    col=a.ramp(knot,[(.216,(.526,.053,.009)),(.74,(.97,.309,.03))],-475,636)
    a.complete(col,fibre,knot,.692,.0016,.21)
    # Local vertical gradient for light passing through the unpainted silk.
    uv=a.create('TexCoord',-932,-343)
    coord=a.create('SeparateXYZ',-721,-374)
    a.feed(coord,0,uv.outputs['Generated'])
    glow=a.ramp(coord.outputs[2],[(0,(.55,.026,.002)),(1,(.371,.029,.004)),(.345,(.97,.115,.007)),
              (.534,(1,.355,.063)),(.68,(1,.217,.018)),(.78,(.803,.089,.004))],-447,-339,'绢面 · 中亮边暗')
    a.feed(a.bs,'Emission Color',glow)
    a.feed(a.bs,'Emission Strength',.508)
    return fabric

def court_lamp(g,material):
    brass=bpy.data.materials['鎏金']
    darker=bpy.data.materials['绛木']
    metal=bpy.data.materials['bronze']
    jade=bpy.data.materials['石绿']
    vermilion=bpy.data.materials['丹砂']
    threads=finish('石榴红 · 灯穗',(.392,.019,.004),.742)
    silk,carving,drop=Mesh(),Mesh(),Mesh()
    def turn(profile,m,n=6,mesh=carving):
        mesh.turn((0,0,0),profile,m,n,False,pi/6)
    def stem(top,bottom,radius,m):
        carving.rod(Z*top,Z*bottom,radius,m,12)
    stem(.06,-.39,.036,metal)
    for i in range(4):
        carving.ball(Z*(-.084-i*.076),(.046,.046,.034),brass,12,7)
    turn([(.112,-.069),(.135,-.052),(.135,-.012),(.174,-.004),(.174,.037)],brass,16)
    # The hood projects over each of the six long panels.
    for start,shape,m in [(-.441,[(.637,-.273),(.642,-.238),(.403,-.167),(.196,-.018),(.041,.042)],darker),
            (-.44,[(.64,-.264),(.661,-.265),(.657,-.245),(.624,-.228)],brass),
            (-.409,[(.166,-.071),(.166,-.035),(.129,-.019),(.145,.012),(.116,.044),(.052,.075)],brass),
            (-.71,[(.513,-.106),(.512,-.039),(.579,-.035),(.579,.012)],metal),
            (-1.576,[(.477,-.06),(.517,-.043),(.537,-.017),(.537,.046),(.49,.068)],darker),
            (-1.589,[(.112,-.172),(.179,-.132),(.321,-.105),(.493,-.012)],darker),
            (-1.734,[(.032,-.082),(.133,-.042),(.151,-.005),(.11,.011)],brass)]:
        turn([(r,start+dz) for r,dz in shape],m)
    for z,r in [(-.722,.596),(-.783,.534),(-1.537,.558),(-1.606,.534),(-1.694,.33)]:
        turn([(r-.024,z-.021),(r,z-.011),(r,z+.012),(r-.037,z+.019)],brass)
    turn([(.45,-1.562),(.49,-.722)],material,mesh=silk)
    turn([(.0,-1.572),(.451,-1.57)],material,mesh=silk)
    def tassel(base,scale,index):
        def p(x,y,z):
            return base+V((x,y,z))*scale
        for z,r,ma in [(-.122,.045,brass),(-.191,.059,jade),(-.264,.054,brass),(-.332,.068,vermilion)]:
            drop.ball(p(.0,0,z),r*scale,ma,9,5)
        drop.rod(p(0,0,.024),p(0,0,-.312),.013*scale,darker,6)
        drop.tube([p(.0,.0,-.314),p(0,0,-.412),p(.017,.0,-.843)],
                  [.048*scale,.059*scale,.084*scale],threads,14)
        for i in range(18):
            t=i*TAU/18
            drop.tube([p(cos(t)*.047,sin(t)*.047,-.371),p(.013+cos(t)*.068,sin(t)*.068,-.677),
                       p(.024+cos(t)*.095,sin(t)*.087,-.881+.022*sin(t*5+index))],
                       .011*scale,threads if i%6 else vermilion,4)
        drop.rod(p(.0,.0,-.394),p(0,0,-.429),.069*scale,brass,10)
    tassel(-1.772*Z,.816,0)
    for i in range(6):
        t=i*pi/3
        out=V((cos(t),sin(t),0))
        across=V((-sin(t),cos(t),0))
        corner=out*cos(pi/6)+across*.5
        def panel(x,z,offset=.013):
            return out*(cos(pi/6)*(.49+(z+.722)*.04/.84)+offset)+across*x+Z*z
        def scroll(path,r,mat):
            carving.tube([panel(x,z) for x,z in path],r,mat,5)
        carving.tube([corner*r+Z*h for r,h in [(.528,-1.606),(.503,-1.504),(.53,-.805),(.591,-.706)]],
                     [.031,.043,.031,.044],darker,8)
        carving.rod(corner*.529-Z*1.58,corner*.565-Z*.739,.014,brass,7)
        carving.tube([corner*r+Z*h for r,h in [(.122,-.416),(.392,-.583),(.592,-.639),(.712,-.629),(.738,-.596)]],
                     [.022,.026,.032,.028,.016],brass,8)
        carving.ball(.739*corner-Z*.595,.034,brass,8,5)
        for z,s in ((-.805,-1),(-1.512,1)):
            scroll([(-.216,z),(.216,z)],.012,darker)
            for d in (-1,1):
                scroll([(x*d,z+s*h) for x,h in [(.206,.194),(.184,.194),(.184,.084),(.094,.084),(.094,.033),
                                               (.149,.033),(.149,.059)]],.009,brass)
            scroll([(x,z+s*y) for x,y in [(-.096,0),(0,.073),(.096,0)]],.011,darker)
        # Plum blossom and the two broken rings around it.
        for s in (-1,1):
            for r in (.14,.158):
                scroll([(s*r*cos(t*.11),-1.15+r*sin(t*.11)) for t in range(-12,13)],.006,brass)
        for k in range(5):
            a=k*TAU/5
            scroll([(.066*cos(a)+.041*cos(t*pi/6),-1.15+.066*sin(a)+.041*sin(t*pi/6)) for t in range(13)],.009,vermilion)
        carving.ball(panel(0,-1.15),.026,brass)
        tassel(corner*.487-Z*1.59,.505,i)
    # Keep the origin at the ceiling of the supporting beam for all parts.
    return [b.finish('御灯 · '+name,g,center=False) for b,name in
            [(silk,'彩绢'),(carving,'细木鎏花'),(drop,'璎珞流苏')]]

def place(sc):
    g=group('22 · 六方梅花宫灯')
    lights=group('23 · 宫灯实光')
    proto=court_lamp(g,silks())
    locations=[(s*x,-18.048,15.365,sz) for x,sz in [(4.52,1.163),(15.69,.994),(27.37,.918)] for s in (-1,1)]
    locations.extend([(s*x,-163.72,12.802,.773) for x in [4.45,14.31] for s in (-1,1)])
    for i,(x,y,z,size) in enumerate(locations):
        for ob in proto:
            obj=ob if i==0 else ob.copy()
            if i: g.objects.link(obj)
            obj.location=(x,y,z)
            obj.scale=(size,)*3
            obj.rotation_euler.z=pi/6+.087*sin(i*11.353)
        source=lamp(lights,'暖光 · 灯下',(x,y-.094,z-size*1.69),(1,.311,.073),23*size*size,.423*size)
        source['size']=size

def refit(sc):
    # Set out from the bay axes. The grille was hidden by a column at ±15.69.
    offsets=(5.746,18.382,30.163,5.539,16.246)
    sizes=(1.104,.975,.927,.771,.739)
    from itertools import chain
    for obj in chain(bpy.data.collections['22 · 六方梅花宫灯'].objects,
                     bpy.data.collections['23 · 宫灯实光'].objects):
        old=abs(obj.location.x)
        index=min(range(5),key=lambda i:abs(old-(4.52,15.69,27.37,4.45,14.31)[i]))
        x=offsets[index]*(1 if obj.location.x>0 else -1)
        size=sizes[index]
        obj.location.x=x
        if obj.type=='LIGHT':
            obj.location.z+=1.69*(obj['size']-size)
            obj['size']=size
            obj.data.energy=16.0*size**2
            obj.data.shadow_soft_size=.41*size
        else:
            obj.scale=(size,)*3
        spacing=68/11 if index<3 else 38/7
        # Conservative lateral clearance including bracket arms and canopy tips.
        support_clearance=min(abs(offsets[index]-(j+.5)*spacing) for j in range(6))-size*.79-1.46
        obj['minimum_clearance_m']=support_clearance
        assert support_clearance>0
    sc.world['light_note']='梅花六方灯 · 灯位按柱距及雀替校核'
