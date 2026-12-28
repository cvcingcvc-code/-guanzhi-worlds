"""An original wayside court, screened timber galleries and a three-storey spring house."""
from math import cos, pi, sin
import numpy as np

from scenes.dunhuang import stage
from scenes.snow.meshkit import Mesh, V, X, Y, Z, group


def colours():
    m = {}
    for key, rgb, rough in [
        ('砖', (.257,.177,.135), .841), ('白石', (.734,.583,.394), .859),
        ('夯土', (.514,.248,.101), .886), ('灰墙', (.643,.48,.305), .86),
        ('枋', (.079,.029,.017), .69), ('柱', (.308,.048,.018), .61),
        ('椽', (.278,.117,.04), .78), ('藻', (.026,.133,.116), .57),
        ('瓦', (.039,.086,.084), .436), ('瓦头', (.097,.163,.156), .452),
        ('金', (.759,.392,.075), .34), ('窗', (.066,.027,.011), .75),
        ('纸', (.756,.345,.082), .559), ('绢灯', (.892,.138,.022), .59),
        ('栏', (.244,.047,.023), .681)
    ]:
        item = stage.paint('泉楼 · '+key, rgb, rough, .63 if key=='金' else 0)
        if key in ('纸', '绢灯'):
            shader = item.node_tree.nodes['Principled BSDF']
            shader.inputs['Emission Color'].default_value = (*rgb, 1.)
            shader.inputs['Emission Strength'].default_value = .852 if key=='纸' else 2.71
            item.cycles.emission_sampling = 'NONE'
        m[key] = item
    return m


def bay(k, m, p, axis, normal, step, height, pillar, *, rail=False, closed=True, glow=False):
    """One interval of the outer colonnade. The wall sits behind the walk."""
    length = axis.length
    u = axis/length
    n = normal.normalized()
    q = p+axis
    # Neighbouring bays share one column on the outgoing boundary.
    k.turn(p, [(.243,0.),(.232,.142),(.202,.21),(.154,.274)], m['白石'], 9)
    k.rod(p+Z*.21, p+Z*height, pillar, m['柱'], 11)
    for z, width, dep, key in [(height-.58,.192,.263,'藻'), (height-.362,.075,.312,'金'),
                               (height-.215,.175,.323,'枋')]:
        k.block(p+.5*axis+Z*z, absvec(u*length, n*dep, width), m[key])
    if closed:
        base = p-step*n
        k.block(base+axis*.5+Z*(height*.5), absvec(u*length, n*.23, height), m['灰墙'])
        win_h = min(2.97, height-1.59)
        win_centre = base+axis*.5+n*.15+Z*(.708+win_h*.5)
        k.block(win_centre, absvec(u*(length-.437), n*.121, win_h+.18), m['枋'])
        k.block(win_centre+n*.067, absvec(u*(length-.583), n*.063, win_h-.024), m['纸' if glow else '窗'])
        for i in range(7):
            pt = win_centre+n*.134+u*((length-.612)*(i/6.-.5))
            k.rod(pt-Z*win_h*.5, pt+Z*win_h*.5, .031, m['椽'], 5)
        for i in range(3):
            pt = win_centre+n*.128+Z*((i-1)*.335*win_h)
            k.rod(pt-u*(length-.63)*.5, pt+u*(length-.63)*.5, .046, m['柱'], 5)
    if rail:
        for h in (.237, .848):
            k.rod(p+Z*h, q+Z*h, .062, m['栏'], 7)
        for i in range(7):
            point = p+axis*((i+.5)/7)
            k.rod(point+Z*.22, point+Z*.861, .039, m['栏'], 6)
    for i in range(3):
        point = p+axis*(i/3)
        for j, depth in enumerate((.485,.792,1.02)):
            brush = point + n*(.239+j*.188)+Z*(height-.323+j*.155)
            k.block(brush, absvec(u*(.27+j*.103), n*depth, .148), m['枋' if j==0 else '藻'])
            k.block(brush+n*.51*depth, absvec(u*.134, n*.072, .122), m['金'])


def absvec(a, b, h):
    return (abs(a.x)+abs(b.x), abs(a.y)+abs(b.y), h)


def lamp(k, m, point):
    k.rod(point, point-Z*.358, .018, m['金'], 5)
    k.turn(point, [(.153,-.314),(.277,-.371),(.322,-.518),(.317,-.834),
                   (.257,-.953),(.146,-1.022)], m['绢灯'], 12)
    for h in (-.308,-1.014):
        k.turn(point+Z*h, [(.163,-.046),(.182,.016),(.103,.057)], m['金'], 10)
    k.tube([point-Z*1.035, point-Z*1.166, point-Z*1.424], [.023,.053,.024], m['柱'], 7)


def hip(k, m, mid, width, neck, rise, sweep, top, preview):
    """A square roof with concave slopes, raised corners and a separate tiled edge."""
    for v, u in [(-Y,X),(X,Y),(Y,-X),(-X,-Y)]:
        def at(t, s):
            radial = width+(neck-width)*s
            edge_h = sweep*abs(t)**3.71*(1.-s)**1.84
            z = rise*(.48*s+.52*s*s)+edge_h
            return mid+(v+u*t)*radial+Z*z
        rows = [[at(t, s) for t in np.linspace(-1.,1.,33)] for s in np.linspace(0.,1.,10)]
        k.strip(rows, m['瓦'], smooth=True)
        edge = rows[0]
        for h, w, shade in ((-.276,.089,'枋'),(-.125,.102,'藻'),(-.025,.073,'瓦头')):
            k.tube([p+Z*h for p in edge], w, m[shade], 7)
        k.strip([[q-Z*.276-v*.034 for q in edge], edge], m['椽'], smooth=True)
        for i, t in enumerate(np.linspace(-1.,1.,int(2*width/.247)+1)):
            if not preview or i%2==0:
                k.tube([at(t, s)+Z*.029 for s in np.linspace(0.,1.,8)],
                       [.054,.053,.051,.048,.044,.042,.04,.037], m['瓦头'], 5)
            end = at(t,0.)
            k.rod(end-v*.395-Z*.153, end+v*.071-Z*.124, .044, m['椽'], 6)
        ridge = [at(-1., s)+Z*.103 for s in np.linspace(0.,1.,12)]
        tip = ridge[0]+(v-u)*.217
        k.tube([tip+Z*.758,tip+Z*.491,ridge[0]+Z*.109]+ridge,
               [.027,.073,.114]+[.123]*len(ridge), m['瓦头'], 8)
        k.rod(ridge[0]-Z*.14, ridge[0]-Z*.631, .024, m['金'])
        k.turn(ridge[0]-Z*.733, [(.107,0.),(.112,.03),(.073,.145),(.023,.169)], m['金'], 8)
        if top:
            k.tube([p+Z*.021 for p in rows[-1]], .101, m['藻'], 6)


def tower(g, m, preview):
    centre = V((4.66,-9.86,0.))
    k = Mesh()
    k.block(centre+Z*.62,(19.2,18.12,3.),m['砖'])
    k.block(centre+Z*2.126,(19.41,18.256,.176),m['白石'])
    k.block(centre+Z*2.244,(17.322,16.52,.096),m['砖'])
    for i in range(11):
        step = centre-Y*(8.092+.448*i)
        h = 2.285-.177*i
        k.block(step+Z*(h*.5), (5.027,.511,h), m['白石'])
        for side in (-1.,1.):
            k.block(step+X*(side*2.611)+Z*(.25+h*.5),(.255,.524,h+.5),m['砖'])
    for axis, n in ((X,-Y),(Y,X),(-X,Y),(-Y,-X)):
        for sign in (-1.,1.):
            a = centre+n*8.137+axis*2.731*sign+Z*2.31
            b = centre+n*8.137+axis*8.151*sign+Z*2.31
            for j in range(7):
                pt = a.lerp(b, j/6.)
                k.turn(pt, [(.102,.0),(.087,.742),(.12,.822),(.028,.952)], m['白石'], 8)
            for h in (.214,.726):
                k.rod(a+Z*h,b+Z*h,.065,m['白石'],8)
    k.finish('照水楼 · 台和石磴', g)
    levels = [(2.29, 5.217, 5.462, 7.812, 4.51, 2.218, 1.03, 4),
              (9.581, 4.074, 4.33, 6.49, 3.396, 1.96, .97, 3),
              (15.47, 3.163, 3.994, 5.273, .296, 3.842, .648, 3)]
    for j, (z, w, h, eaves, neck, rise, kick, count) in enumerate(levels):
        k, roof = Mesh(), Mesh()
        base = centre+Z*z
        k.block(base-Z*.153,(2*w+1.31,2*w+1.31,.405),m['枋'])
        k.block(base+Z*.047,(2*w+1.294,2*w+1.294,.125),m['柱'])
        # Deep eaves conceal a real solid core between floors.
        k.block(base+Z*(h*.5+.532), (2*w-2.149,2*w-2.149,h+.784),m['枋'])
        for axis, normal in ((X,-Y),(Y,X),(-X,Y),(-Y,-X)):
            for i in range(count):
                p = base + normal*w + axis*w*(-1.+2.*i/count)
                bay(k, m, p, axis*(2*w/count), normal, 1.019, h, .147 if j else .188,
                    rail=j>0, glow=(i+2*j)%3==1 or j==2)
                if i in (0,count-1):
                    lamp(k, m, p+axis*(w/count)+normal*.683+Z*(h-.395))
        hip(roof, m, base+Z*(h-.392), eaves, neck, rise, kick, j==2, preview)
        k.finish(f'照水楼 · {j+1}层外廊', g)
        roof.finish(f'照水楼 · {j+1}重挑檐',g)
    finish = Mesh()
    peak = centre+Z*22.714
    finish.turn(peak, [(.53,0.),(.513,.481),(.352,.663),(.225,1.181),
                       (.213,1.702),(.083,2.33),(.013,2.887)], m['金'],16)
    for i in range(5):
        r = .497-.066*i
        finish.ball(peak+Z*(.721+i*.312),(r,r,.129),m['金'],14,6)
    finish.finish('照水楼 · 铜刹',g)


def hall(g, m, label, x, y, width, depth, h, count, open_walk=False):
    k, roof = Mesh(), Mesh()
    base = V((x,y,2.073))
    k.block(base-Z*1.37,(width+1.345,depth+1.37,2.739),m['砖'])
    k.block(base-Z*.038,(width+1.44,depth+1.425,.166),m['白石'])
    for u,v,w,d,n in [(X,-Y,width,depth,count),(-X,Y,width,depth,count),
                      (Y,X,depth,width,max(1,round(depth/3.))),
                      (-Y,-X,depth,width,max(1,round(depth/3.)))]:
        for i in range(n):
            p = base+v*d*.5+u*w*(i/n-.5)
            bay(k,m,p,u*(w/n),v,.673,h,.136,closed=not open_walk,glow=i%4==1)
            if i%2 and v.y<0:
                lamp(k,m,p+u*(w/n*.414)+v*.351+Z*(h-.283))
    peak = h+(.231*depth+.509 if not open_walk else 1.261)
    radius, half = depth*.5+1.352, width*.5+.683
    mid = base+Z*peak
    crest = [mid+X*half*t+Z*(.458*abs(t)**3) for t in np.linspace(-1.,1.,31)]
    roof.tube(crest,.172,m['瓦头'])
    for sign in (-1,1):
        def pt(t,s):
            return base+X*(t*(half+.859*s))+Y*sign*radius*s+Z*(
                peak-(peak-h+.315)*s*(1.422-.422*s)+abs(t)**4*(.451+.344*s*s))
        rows = [[pt(t,s) for t in np.linspace(-1.,1.,37)] for s in np.linspace(0.,1.,9)]
        roof.strip(rows if sign>0 else rows[::-1],m['瓦'],smooth=True)
        for t in np.linspace(-1.,1.,round(width/.271)+3):
            roof.tube([pt(t,s)+Z*.029 for s in np.linspace(0.,1.,8)],.051,m['瓦头'],5)
        roof.tube(rows[-1],.093,m['藻'])
        roof.tube([p-Z*.127 for p in rows[-1]],.085,m['枋'])
        for t in (-1.,1.):
            line = [pt(t,s)+Z*.072 for s in np.linspace(0.,1.,9)]
            roof.tube(line+[line[-1]+Y*sign*.159+Z*.337],.107,m['瓦头'])
    for sign in (-1.,1.):
        p = mid+X*sign*half+Z*.454
        roof.tube([p-X*sign*.353,p,p+X*sign*.209+Z*.548],[.158,.198,.05],m['瓦头'])
        eave = base+X*sign*(half-.69)
        k.strip([[eave+Y*v*depth*.5+Z*zz for v,zz in [(-1,h),(0,peak),(1,h)]],
                 [eave+Y*v*depth*.5+Z*(h-.286) for v in (-1,0,1)]], m['灰墙'])
    k.finish(label+' · 廊',g)
    roof.finish(label+' · 瓦',g)


def build(preview):
    g = group('月牙 · 照水楼')
    m = colours()
    tower(g, m, preview)
    hall(g,m,'西院',-24.,-9.47,18.79,9.33,5.114,6)
    hall(g,m,'听沙阁',29.3,-2.42,13.251,7.81,4.463,4)
    hall(g,m,'西廊',-8.11,-8.37,8.525,3.903,3.304,3,True)
    hall(g,m,'东廊',17.234,-1.388,9.462,3.145,3.249,3,True)
    hall(g,m,'西院后殿',-21.05,4.39,15.641,7.156,4.389,5)
    hall(g,m,'西门',-39.51,-4.92,6.173,5.08,4.462,2,True)
    k = Mesh()
    for x, y, w, d in [(-24.06, -4.31, 28.253, 27.21), (2.85, -5.44, 25.61, 26.358),
                       (27.88, 1.82, 25.36, 22.365)]:
        k.block((x,y,.648),(w,d,2.213),m['夯土'])
        k.block((x,y,1.786),(w+.13,d+.14,.093),m['白石'])
        k.block((x,y+d*.5,2.56),(w,.51,2.323),m['夯土'])
        k.block((x,y+d*.5,3.741),(w+.15,.719,.167),m['瓦'])
    for x,y,w in [(-24.21,-17.771,26.053), (26.112,-9.246,21.1)]:
        k.block((x,y,1.895),(w,.392,.317),m['砖'])
        for j in range(23):
            p = V((x+w*(j/22.-.5),y,2.054))
            k.turn(p, [(.094,.0),(.079,.636),(.114,.705),(.056,.84)],m['白石'],7)
        for z in (2.226,2.643):
            k.rod((x-w/2.,y,z),(x+w/2.,y,z),.053,m['栏'],6)
    for i in range(14):
        x,y = -14.386+.34*sin(i*.136),-17.62-i*.72
        z = max(.385,1.833-.125*i)
        k.block((x,y,z*.5),(2.213,.751,z),m['白石'])
    for i in (-1.,1.):
        for j in range(4):
            x = (-43.813 if i<0 else 41.813)+j*3.349*i
            y = (-6.526 if i<0 else 4.266)+j*.324
            k.block((x,y,1.628),(3.468,.73,3.321),m['夯土'],.1*i)
            k.block((x,y,3.307),(3.494,.921,.121),m['砖'],.1*i)
            k.block((x-1.655*i,y-.128,1.856),(.836,1.052,3.877),m['夯土'])
    k.finish('小院 · 夯土墙',g)
