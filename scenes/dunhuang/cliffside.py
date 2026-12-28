"""Terraces, access galleries, courtyard, small witnesses and wind-bent trees."""
from math import cos, pi, sin
from random import Random
import bpy
from .stage import Mesh, V, group, paint
from .joinery import UP, OUT, RIGHT
from .escarpment import escarpment, layout
from .earth import linear


def doors(g, m, sockets):
    """Doorway dimensions derive from the openings in the common cliff mesh."""
    rng = Random(338)
    k = Mesh()
    for socket, spec in zip(sockets,layout(),strict=True):
        x,z,y_min,y_max,row = socket
        _,_,w,h,_,_ = spec
        if row>=3 or rng.random()<(.21,.41,.65)[row]:
            continue
        y = y_max+.96
        top = z+min(h*.72,2.61)
        width = w*.703
        height = top-z
        k.block((x,y+.074,z+.39*h),(w*.82,.15,h*.8),m['back'])
        for side in (-1,1):
            k.block((x+side*.5*width,y,z+.5*height),(.128,.193,height),m['pine'])
        k.block((x,y,top),(width+.3,.208,.138),m['red'])
        for j in range(8):
            u = width*((j+.5)/8-.5)
            k.block((x+u,y-.02,z+.5*height),(width/8-.014,.093,height),m['door'])
        for f in (.18,.77):
            k.block((x,y-.088,z+height*f),(width,.067,.081),m['pine'])
        k.block((x,y_min+.16,z-.103),(width+.81,2*(y_max-y_min+1.1),.206),m['base'])
    return k.finish('窟道 · 退入岩壁的木门与门槛',g)


def catwalk(k, start, end, y, z, m, *, back=4.81, shaded=False):
    a,b = sorted((start,end))
    span = b-a
    x = (a+b)/2
    k.block((x,(y+back)/2,z-.176),(span,back-y,.352),m['plinth'])
    k.block((x,y+.06,z-.071),(span,.22,.151),m['base'])
    count = max(2,round(span/2.437))
    for dz,colour in ((.166,'dark'),(.717,'pine'),(.934,'red')):
        k.block((x,y+.181,z+dz),(span,.091,.082),m[colour])
    for i in range(count+1):
        u = a+span*i/count
        k.block((u,y+.181,z+.485),(.115,.118,1.089),m['dark'])
        if i!=count:
            k.block((u+span/count*.5,y+.181,z+.469),(.067,.079,.904),m['pine'])
        if i%2==0:
            k.block((u,y+2.93,z-.41),(.31,6.12,.277),m['base'])
            k.tube([(u,y+.21,z-.469),(u,y+2.44,z-1.52),(u,y+6.62,z-1.61)],
                   [.153,.204,.204],m['plinth'],5,False)
            if shaded:
                k.block((u,y+.18,z+1.31),(.138,.146,2.62),m['post'])
    if shaded:
        k.block((x,y+.23,z+2.62),(span+.34,.256,.29),m['red'])
        k.block((x,y+.16,z+2.429),(span+.34,.138,.063),m['indigo'])
        k.strip([[(u,y+dy,z+h) for u in (a-.46,b+.46)]
                 for dy,h in ((-.75,2.75),(.65,2.98),(2.9,3.646),(8.,4.48))],m['tile'])
        k.block((x,y-.75,z+2.67),(span+.97,.152,.164),m['dark'])
        for i in range(round(span/.32)+1):
            u = a+span*i/round(span/.32)
            k.tube([(u,y-.85,z+2.76),(u,y+.65,z+2.98),
                    (u,y+2.9,z+3.65),(u,y+8.,z+4.48)],.071,m['ceramic'],5)


def stair(k, a, b, y, z1, z2, m):
    count = round((z2-z1)/.164)
    run = (b-a)/count
    rise = (z2-z1)/count
    for j in range(count):
        x,z = a+run*(j+.5), z1+rise*(j+1)
        k.block((x, y+.29, z-.219),(abs(run)+.007,1.63,.436),m['plinth'])
        if j%5==0:
            for side in (-.444,.991):
                k.block((x,y+side,z+.449),(.097,.089,.95),m['dark'])
    for side in (-.444,.991):
        for h,rad,c in ((.99,.065,'red'),(.42,.035,'pine'),(-.35,.146,'base')):
            k.rod((a,y+side,z1+h),(b,y+side,z2+h),rad,m[c],6)


def galleries(g, m, sockets):
    k = Mesh()
    for sign in (-1,1):
        subset = [s for s in sockets if s[0]*sign>0]
        for row,z in enumerate((6.018,11.524,17.267)):
            spans = [p for p in subset if p[-1]==row+1]
            end = max(abs(p[0]) for p in spans)+2.96
            start = (14.05,13.21,12.85)[row]
            if row==2:
                end=min(end,49.6 if sign<0 else 74.55)
            cut = 33.4 if sign<0 else 49.27
            y = -3.17+.063*z+.113*sign
            catwalk(k,start*sign,cut*sign,y,z,m,shaded=row==0 and sign>0)
            catwalk(k,cut*sign,end*sign,y+.377,z,m,back=11.33,shaded=row==1 and sign<0)
        stair(k,sign*29.33,sign*17.27,-3.82,.03,6.018,m)
        stair(k,sign*34.18,sign*45.56,-3.49,6.018,11.524,m)
        stair(k,sign*45.56,sign*34.56,-3.05,11.524,17.267,m)
        for z,x in ((6.018,17.27),(6.018,34.18),(11.524,45.56),(17.267,34.56)):
            k.block((sign*x,-2.38,z-.248),(2.66,3.97,.49),m['base'])
    return k.finish('宕泉 · 叠道与攀梯',g)


def rocks(g,m,preview):
    sockets=escarpment(g,m['bed'],m['back'],step=.33 if preview else .218,
                       eroded=2,distant=True,name='断面 · 砂砾岩和负形窟门')
    doors(g,m,sockets)
    galleries(g,m,sockets)
    return sockets


def courtyard(g, m):
    k = Mesh()
    k.block((0,-12,-.48),(940,412,.913),m['paving'])
    for j in range(5):
        k.block((0,-12.96-j*.384,.068*(5-j)-.008),
                (15.39+.22*j,.395,.136*(5-j)+.016),m['plinth'])
    k.block((0,-9.51,.287),(31.25,6.596,.748),m['plinth'])
    k.block((0,-9.56,.609),(31.63,6.78,.136),m['base'])
    for side in (-1,1):
        x=side*8.02
        k.block((x,-13.75,.31),(.393,1.92,.682),m['base'])
        for dz in (.113,.673):
            k.block((x,-13.75,dz),(.509,2.07,.109),m['plinth'])
    rng = Random(661)
    for j in range(38):
        y = -15.32-.889*j
        for i in range(-10,10):
            x=.979*(i+.5*(j%2))
            k.block((x,y,-.049+rng.uniform(-.009,.008)),(.953,.862,.121),
                    m[rng.choice(['paving','paving','plinth'])])
    for side in (-1,1):
        for j in range(29):
            x=side*(10.85+.16*sin(j*.76))
            k.block((x,-15.21-1.47*j,.032),(.245,1.451,.194),m['base'],.04*cos(j))
        for j in range(90):
            x=side*rng.uniform(10.96,35.)
            r=rng.uniform(.035,.23)
            k.ball((x,rng.uniform(-37.,-16.),-.033), (r,r*.74,r*.578),m['plinth'],6,3)
    return k.finish('迎光 · 础台、阶道与碎石',g)


def pilgrim(g, m, pos, height, robe, label):
    """A standing, hooded visitor facing the gate, seen from behind."""
    k = Mesh()
    P = V(pos)
    n = 22
    def loop(r,d,h,flute):
        return [P+height*V((r*(1+flute*cos(a*9))*cos(a)-.04*(1-h)**4,
                              d*sin(a)+.012*sin(3*a),h+.007*sin(3*a)))
                for a in (i*2*pi/n for i in range(n))]
    for side in (-1,1):
        k.ball(P+height*V((side*.047,.021,.018)),(.038*height,.079*height,.026*height),m['dark'])
        k.rod(P+height*V((side*.047,.012,.022)),P+height*V((side*.036,0.,.29)),.032*height,m['pine'])
        k.tube([P+height*V((side*u,v,w)) for u,v,w in ((.086,0,.755),(.158,.05,.603),
                  (.095,.133,.548))],[height*.06,height*.05,height*.031],m[robe],10)
    k.strip([loop(*p) for p in ((.158,.125,.078,.103),(.141,.112,.17,.083),(.106,.098,.386,.052),
                                (.098,.081,.596,.034),(.132,.098,.739,.018),(.071,.067,.813,.039))],
            m[robe],True,True)
    k.strip([loop(.105,.087,h,.012) for h in (.542,.568)],m['dark'],True)
    k.ball(P+height*V((0,0,.907)),(.066*height,.077*height,.089*height),m['door'],16,8)
    k.strip([loop(*p) for p in ((.127,.119,.702,.037),(.081,.092,.784,.039),
                                (.07,.074,.833,.025),(.079,.087,.914,.026),
                                (.065,.075,.971,.027),(.023,.036,.994,.01),(0.,0.,1.,0.))],
            m['cloth'],True,True)
    return k.finish(label,g)


def grove(m, *, simple=False):
    """Bend each poplar prototype only once per frame, even for a large grove."""
    from .landscape.plants import tree, pigments, gust
    from scenes.snow.meshkit import attach
    g = group('绿荫 · 杨树和柏影')
    rng = Random(333)
    dyes = pigments()
    if not simple:
        from .earth import grains
        dyes['皮']=grains('白杨 · 裂皮','543724','post',rough=.83,detail=1)
    colours=['61724b','78773b','a19950','c1953e']
    for mark, shade in zip('苍柳杨金',colours):
        mat=dyes[mark]
        mat.diffuse_color=(*linear(shade),1.)
        mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=mat.diffuse_color
    prototypes=[]
    for index in range(2 if simple else 3):
        col=bpy.data.collections.new('杨 · 母株 '+str(index))
        obj=tree(rng,dyes,index!=1).finish('迎风 · 主干和叶脉',col,center=False)
        gust(obj,.105+.061*index,index*2.)
        prototypes.append(col)
    sites=[(-45.92,-49.31,1.654,0),(-43.44,-40.93,1.14,1),
           (-11.57,-51.51,1.72,0),(-5.83,-46.74,1.17,2),
           (-34.55,-27.48,1.266,2),(-31.02,-26.71,.89,0),
           (21.13,-22.72,1.42,2),(23.75,-24.15,1.27,0),(26.02,-23.21,1.08,1),
           (31.07,-16.54,1.46,2),(37.66,-14.71,.98,0),(46.33,-15.84,1.43,0)]
    for idx,(x,y,s,i) in enumerate(sites):
        ob=attach('白杨 · '+str(idx+1),None,g)
        ob.instance_type='COLLECTION'
        ob.instance_collection=prototypes[i%len(prototypes)]
        ob.rotation_euler.z=rng.uniform(-.41,.42)
        ob.location=(x,y,-.012)
        ob.scale=(s,s,s)
    return g
