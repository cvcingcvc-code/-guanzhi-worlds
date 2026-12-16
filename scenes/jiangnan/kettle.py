"""Close view from the riverside table. All offsets in metres in the shop's own basis."""
from math import sin,cos,pi
from meshkit import Mesh,V,X,Y,Z,TAU,bpy,group
from palette import finish
from .village import Lot

TRAY=V((1.802,-.339,1.892))
POT=TRAY+X*.034+Y*.011
POUR=V((-.419,-.908,0)).normalized()
SIDE=Z.cross(POUR)
CUPS=[(-.219,-.05,.0306),(.201,-.064,.024),(.247,.059,.0362)]


def profile(mm):
    return [(r*.001,h*.001) for r,h in mm]


def spout(mesh,clay):
    # End grain is a closed ring around an open throat. Return down the inside.
    def curve(t):
        u=1.-t
        return POT+POUR*(.058*u**3+.104*3*u*u*t+.116*3*u*t*t+.155*t**3)+Z*(
            .046*u**3+.051*3*u*u*t+.092*3*u*t*t+.105*t**3)
    def ring(t,delta):
        p=curve(t)
        d=(curve(t+.001)-curve(t-.001)).normalized()
        normal=d.cross(SIDE)
        r=.0101+.0165*max(0.,1-t)**2.78+.00114*t**12+delta
        return [p+r*(SIDE*cos(TAU*j/36)+normal*sin(TAU*j/36)) for j in range(36)]
    rows=[ring(i/36,0) for i in range(37)]+[ring(1.008,-.0011)]
    rows+=[ring(i/36,-.00264) for i in range(36,-1,-1)]
    mesh.strip(rows,clay,True,True)


def kettle(k,h,clay,bronze,rush):
    k.turn(POT,profile([(0,6),(37,6),(39,1),(40,0),(44,0),(45,1),(45,5),(47,6),
         (55,8),(62,12),(69,18),(74,25),(78,35),(79,44),(78,52),(73,63),(66,71),
         (58,76),(49,79),(45,80),(44,82),(44,85),(43,85.8),(41,85.8),(40,84),
         (40,77),(47,75),(55,72),(62,68),(69,59),(74,47),(74,39),(69,27),(62,19),
         (49,12),(31,10),(0,10)]),clay,84)
    k.turn(POT,profile([(0,84),(36,84),(36,78),(39,78),(39,86),(44,86.2),
         (46,87.2),(46.1,88.5),(45.1,90),(41,90.6),(38,92),(30,96),(21,99),
         (14,100.4),(12,101),(10,102),(9.7,103),(10.8,104),(12,108.8),(11.4,113),
         (8,116.3),(4,118),(0,118.6)]),clay,70)
    spout(k,clay)
    # Twin clay eyes, bronze swivels, a split cane bail and a continuous bound grip.
    for s in [-1,1]:
        hub=POT+POUR*s*.061+Z*.071+SIDE*.012
        k.tube([hub+V((0,0,.014*cos(j*pi/20)))+SIDE*.011*sin(j*pi/20) for j in range(41)],.0044,clay,12)
        p=POT+POUR*s*.067+Z*.077+SIDE*.012
        h.tube([p+Z*.012*cos(j*pi/22)+POUR*.013*sin(j*pi/22) for j in range(45)],.00179,bronze,8)
    def grip(t):
        return POT+POUR*(.077*cos(t))+Z*(.084+.121*sin(t))+SIDE*.012
    arc=[grip(j*pi/92) for j in range(93)]
    h.tube(arc,.0055,rush,14)
    for a,b,w in [(.018,.133,12),(.233,.767,68),(.867,.982,12)]:
        line=[]
        for i in range(w*16+1):
            t=pi*(a+(b-a)*i/(16*w))
            other=(grip(t+.001)-grip(t-.001)).cross(SIDE).normalized()
            v=TAU*i/16
            line.append(grip(t)+(.00536+.00012*cos(3*t))*(SIDE*cos(v)+other*sin(v)))
        h.tube(line,.00127 if w<14 else .00103,rush if w>14 else bronze,6)


def close_up(sc,revision):
    lot=Lot(-1,4)
    old=sc.objects[lot.prefix+'雨歇 · 提梁壶与三盏']
    old.hide_render=True
    old.hide_set(True)
    g=group('48 · 隔水问茶')
    body,grip=Mesh(),Mesh()
    clay=finish('壶身 · 栗皮砂',(.282,.083,.028),.409)
    bronze=finish('提梁 · 旧铜',(.483,.233,.066),.292,.743)
    reed=finish('提梁 · 篾丝',(.512,.292,.075),.445)
    kettle(body,grip,clay,bronze,reed)
    lot.fit(body,'栗皮砂 · 壶身流嘴与盖',g)
    lot.fit(grip,'篾丝 · 提梁与铜圈',g)
    cups,brew=Mesh(),Mesh()
    celadon=finish('杯釉 · 梅子青',(.483,.634,.561),.182)
    cobalt=finish('盏缘 · 青花',(.011,.043,.121),.219)
    tint=finish('茶汤 · 琥珀色',(.169,.059,.0048),.109)
    single=revision>=64
    if single:
        tidy(sc,lot)
        saucer(lot,g,TRAY+V((-.213,-.043,0)),bronze)
    for x,y,level in ([(-.213,-.043,.0337)] if single else CUPS):
        q=TRAY+V((x,y,.004 if single else 0.))
        cups.turn(q,profile([(0,3),(14,3),(15,0),(17,0),(17.5,3),(17,5),(18,6),
                  (23,8),(28,12),(32,18),(35,26),(37.3,36),(39,43),(40,45),
                  (39.7,46),(38,46.1),(37.4,45),(35,36),(33,27),(29,20),(23,14),
                  (17,11),(11,9),(0,8)]),celadon,58)
        for r,z,h in [(17.68,2,.54),(36.92,31.6,.68),(38.12,37.6,1.16),(39.63,43.6,.68)]:
            cups.turn(q,profile([(r-.26,z-h),(r+.18,z+h)]),cobalt,58)
        r=.026+level*.285
        brew.turn(q,[(.011,.007),(r-.001,level+.001),(r,level+.0009),
                     (r-.003,level+.00026),(r-.005,level),(.0,level)],tint,56)
    lot.fit(cups,'梅子青 · 敞口杯' if single else '梅子青 · 三只敞口杯',g)
    lot.fit(brew,'斟茶 · 余温' if single else '斟茶 · 三处液面',g)
    if revision>=62:
        from meshkit import lamp
        # Model the warm door on the left and daylight from the open canal.
        warm=lamp(g,'隔扇 · 案头透光',lot.point(1.273,-.247,2.517),
                  (1.,.558,.231),5.847,.59,target=lot.point(*POT))
        warm.data.shape='RECTANGLE'
        warm.data.size_y=.886
        rim=lamp(g,'水天 · 壶嘴冷光',lot.point(2.425,-1.253,2.702),
                 (.678,.853,1.),3.416,.633,target=lot.point(*POT))
        rim.data.shape='RECTANGLE'
        rim.data.size_y=1.08
    if revision>=63:
        material_study(sc,lot,g,clay,celadon,reed,bronze,tint,single)
    if revision>=65:slip(lot,g)


def material_study(sc,lot,g,clay,glaze,reed,bronze,tea,single):
    from pigments import Surface
    from .soak import tint
    # A sparse scattering of buff grog, ring grain and a slightly burnished skin.
    a=Surface(clay)
    clay.diffuse_color=(.232,.063,.024,1.)
    washed=a.field(67.,772,4,(1.214,1.368,6.493),.791)
    sand=a.field(911.,312,2,(1.054,1.183,1.093),.329)
    col=tint(a,washed,clay.diffuse_color[:3],[(.289,.573),(.497,.881),(.693,1.241)],-602,890,'泥片')
    specks=tint(a,sand,clay.diffuse_color[:3],[(.264,.194),(.531,.764),(.651,.956),(.711,2.613)],-683,473,'熟砂')
    a.complete(a.mix(col,specks,.394,-163,769),sand,washed,.425,.00047,.339,.145)
    a.feed(a.bs,'Coat Roughness',.406)
    a=Surface(glaze)
    pool=a.field(93.,813,4,(1.32,1.16,1.719),.154)
    grain=a.field(394.,380,3)
    a.complete(tint(a,pool,(.464,.616,.551),[(.224,.893 if single else .677),(.562,1.027 if single else 1.051),(.843,1.096 if single else 1.197)],-610,541,'积釉'),
               grain,pool,.202,.000104,.191,.339)
    a.feed(a.bs,'Coat Roughness',.125)
    for mat,rough,metal in [(reed,.454,0.),(bronze,.284,.832)]:
        a=Surface(mat)
        mottling=a.field(148.,651,4,(1.52,.992,1.59),1.123)
        roughness=a.field(486.,147,3)
        color=tint(a,mottling,mat.diffuse_color[:3],[(.226,.393),(.55,1.046),(.726,1.362)],-382,731,'篾理与氧化')
        a.complete(color,roughness,mottling,rough,.000108,.269,.074,metal)
    tea.diffuse_color=(.105,.038,.004,1)
    b=tea.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=tea.diffuse_color
    b.inputs['Coat Weight'].default_value=.36
    b.inputs['Coat Roughness'].default_value=.071
    b.inputs['IOR'].default_value=1.333
    # Assign the grained lacquer only to this table, not to the other sills.
    furniture=sc.objects[lot.prefix+'雨歇 · 榉木凳与茶托']
    for slot in furniture.material_slots:
        if slot.material.name!='黑漆 · 门槛':continue
        wood=finish('茶盘 · 桐油乌榉',(.051,.018,.009),.306)
        slot.material=wood
        a=Surface(wood)
        a.pt=a.create('TexCoord',-1861,774).outputs['Object']
        flute=a.field(76.1,897,4,(.191,2.14,2.741),1.284)
        fibre=a.field(325.73,249,3,(.081,2.607,2.61),.651)
        col=tint(a,flute,wood.diffuse_color[:3],[(.234,.311),(.457,.702),(.713,2.171)],-401,738,'乌榉')
        a.complete(col,fibre,flute,.346,.00047,.391,.213)


def saucer(lot,g,centre,bronze):
    k=Mesh()
    base=finish('茶托 · 乌木',(.031,.013,.009),.273)
    outlines=[(0,.0013),(.017,.0013),(.018,0),(.023,0),(.024,.0019),(.028,.003),
              (.038,.004),(.045,.006),(.051,.010),(.052,.012),(.051,.013),(.047,.0125),
              (.043,.011),(.039,.009),(.031,.007),(.023,.006),(.021,.005),(.019,.004),(.0,.004)]
    def arc(r,z):
        return [centre+(X*cos(a)+Y*sin(a))*r*(1+.083*sin(8*a+.61)*min(1.,r/.052)**4)+Z*z
                for a in (TAU*j/136 for j in range(136))]
    k.strip([arc(r,z) for r,z in outlines],base,True,True)
    k.strip([arc(.0522,.0115),arc(.0516,.01267)],bronze,True,True)
    k.strip([arc(.0413,.01045),arc(.0407,.01022)],bronze,True,True)
    lot.fit(k,'一人席 · 八瓣铜边茶托',g)
    # A small film still clings to the tea tray after the second cup was lifted.
    mark=Mesh()
    wet=finish('茶渍 · 水膜',(.053,.017,.004),.131)
    p=TRAY+X*.193-Y*.037
    for i in range(89):
        a=TAU*i/89
        if .62<a<1.34 or 2.781<a<2.924 or a>6.1:continue
        u=X*cos(a)+Y*sin(a)
        mark.ball(p+u*(.0191+.00039*sin(5*a)),(.00156,.00161,.000175),wet,7,4)
    for x,y,r in [(-.14,-.064,.002),(-.156,-.049,.00381),(-.157,-.036,.00161),
                  (.184,-.064,.00186),(-.187,.047,.0051),(-.21,.051,.0016)]:
        mark.ball(TRAY+X*x+Y*y,(r,r*.91,r*.263),wet,14,7)
    lot.fit(mark,'一人席 · 留水圈与余滴',g)


def tidy(sc,lot):
    # Scale only the potted foliage to the right of the teahouse, grouping all leaves with its pot.
    obj=sc.objects[lot.prefix+'阶前 · 一叶兰']
    inv=obj.matrix_world.inverted().to_3x3()
    base=lot.point(2.696,-.246,1.102)
    for point in obj.data.vertices:
        world=obj.matrix_world@point.co
        if (world-lot.o).dot(lot.u)>1.1:point.co+=inv@((base-world)*.347)
    obj.data.update()


def slip(lot,g):
    """Sgraffito willow: a line of pale slip and a darker return, projected onto the actual vessel."""
    from math import asin
    from random import Random
    import numpy as np
    k=Mesh()
    light=finish('刻填 · 米黄泥',(.612,.301,.118),.451)
    shade=finish('刻填 · 深泥',(.094,.031,.014),.486)
    skin=[(8,55),(12,62),(18,69),(25,74),(35,78),(44,79),(52,78),(63,73),(71,66),(76,58)]
    height,radius=zip(*skin)
    def point(u,z):
        h=float(np.interp(z,height,radius))
        a=asin(u/h)
        # A fraction of a millimetre above the faceted clay.
        return POT+(h+.13)*.001*(POUR*sin(a)-SIDE*cos(a))+Z*z*.001
    def shape(p,b,c,w,material=light,slender=False):
        line=[]
        for j in range(23):
            t=j/22
            v=1-t
            dx=v*(b[0]-p[0])+t*(c[0]-b[0])
            dy=v*(b[1]-p[1])+t*(c[1]-b[1])
            x=p[0]*v*v+2*t*v*b[0]+c[0]*t*t
            y=p[1]*v*v+2*t*v*b[1]+c[1]*t*t
            th=w*(.023+(1.-t*.86 if slender else sin(pi*t)**.835)*(.97-.31*t))/(dx*dx+dy*dy)**.5
            line.append([point(x+dy*th,y-dx*th),point(x-dy*th,y+dx*th)])
        k.strip(line,material,False,True)
    shape((-61,49),(-33,68),(18,59),1.012,shade,True)
    shape((-48,56),(-41,51),(-37,32),.734,shade,True)
    shape((-31,61),(-9,51),(-17,23),.774,light,True)
    shape((-6,61),(16,58),(9,31),.586,shade,True)
    shape((4,61),(25,59),(32,45),.551,light,True)
    rng=Random(511)
    for x,y,d in [(-42,49,1),(-40,44,-1),(-38,39,1),(-37,34,-1),
                  (-19,49,-1),(-16,45,1),(-14,40,-1),(-15,35,1),(-16,29,-1),
                  (7,53,1),(10,48,-1),(11,44,1),(10,39,-1),(10,34,1),(22,55,1),(29,50,-1)]:
        shape((x,y),(x+8*d,y-3),(x+rng.uniform(5,9.3)*d,y-rng.uniform(8.,14.1)),rng.uniform(1.02,1.874),
              light if rng.random()<.67 else shade)
    lot.fit(k,'雨柳 · 刻填',g)


def mitre(sc):
    """Replace the four overlapping case rails with separate 45-degree mitres."""
    import bmesh
    lot=Lot(-1,4)
    top=sc.objects[lot.prefix+'雨歇 · 榉木凳与茶托']
    bm=bmesh.new()
    bm.from_mesh(top.data)
    bm.verts.ensure_lookup_table()
    rails=list(bm.verts)[-32:]
    # Original four eight-corner solids. Guard against a changed upstream assembly.
    if len({p for v in rails for p in v.link_faces})!=24:raise ValueError('Changed tray')
    for v in rails:
        if min(abs((top.matrix_world@v.co).z-TRAY.z-d) for d in (-.0135,.0255))>.00001:
            raise ValueError('Expected tray rail')
    teak=top.material_slots[next(iter(rails[0].link_faces)).material_index].material
    bmesh.ops.delete(bm,geom=rails,context='VERTS')
    bm.to_mesh(top.data)
    bm.free()
    top.data.update()
    g=bpy.data.collections['48 · 隔水问茶']
    lengths=(.337,.147)
    # The upper lip sits on a 46 mm tray base. 0.16 mm relief at each end shows the fitted joint.
    for i,(along,across) in enumerate(((X,Y),(Y,-X),(-X,-Y),(-Y,X))):
        a,b=lengths[::1 if i%2==0 else -1]
        k=Mesh()
        for z in [-.00004,.0255]:
            for x,y in ((-a+.01916,b-.019),(a-.01916,b-.019),(a-.00016,b),(-a+.00016,b)):
                k.v.append(tuple(TRAY+x*along+y*across+z*Z))
        k.face((3,2,1,0),teak)
        k.face((4,5,6,7),teak)
        for j in range(4):
            q=(j+1)%4
            k.face((j,q,q+4,j+4),teak)
        bar=lot.fit(k,'茶盘 · 格角 %d'%(i+1),g,.00091)
        bar.modifiers[0].segments=3
