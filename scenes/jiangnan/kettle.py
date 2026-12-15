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
    for x,y,level in CUPS:
        q=TRAY+V((x,y,0.))
        cups.turn(q,profile([(0,3),(14,3),(15,0),(17,0),(17.5,3),(17,5),(18,6),
                  (23,8),(28,12),(32,18),(35,26),(37.3,36),(39,43),(40,45),
                  (39.7,46),(38,46.1),(37.4,45),(35,36),(33,27),(29,20),(23,14),
                  (17,11),(11,9),(0,8)]),celadon,58)
        for r,z,h in [(17.68,2,.54),(36.92,31.6,.68),(38.12,37.6,1.16),(39.63,43.6,.68)]:
            cups.turn(q,profile([(r-.26,z-h),(r+.18,z+h)]),cobalt,58)
        r=.026+level*.285
        brew.turn(q,[(.011,.007),(r-.001,level+.001),(r,level+.0009),
                     (r-.003,level+.00026),(r-.005,level),(.0,level)],tint,56)
    lot.fit(cups,'梅子青 · 三只敞口杯',g)
    lot.fit(brew,'斟茶 · 三处液面',g)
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
