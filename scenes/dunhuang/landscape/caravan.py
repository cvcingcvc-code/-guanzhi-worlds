"""A Bactrian pack train. Centrelines, coat, tack, pace and solved foot plants."""
from math import atan2, cos, pi, sin, sqrt

import bpy
import numpy as np
from mathutils import Euler
from scenes.snow.meshkit import Mesh, V, X, Z, TAU, group
from scenes.dunhuang import stage
from .terrain import walking_line, near

SPEED = 1.041
SECONDS = (216-1)/24
# A complete pace lasts ~1.4 s. Each pad bears weight for 61% of a cycle.
STANCE = .61
MEMBERS = [(8.64, 1., .079), (4.28, .954, .207), (.18, 1.053, .89),
           (-4.16, .923, .032), (-8.36, 1.014, .447)]


class Road:
    """Arc-length parameter, including the rise and fall along the crest."""
    def __init__(self):
        x = np.linspace(25., -25., 20001)
        y = walking_line(x)
        z = near(x, y)
        pts = np.array((x, y, z))
        length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=1), axis=0))]
        self.length = length-length[len(x)//2]
        axes = np.gradient(pts, length, axis=1)
        self.data = (*pts, *axes)

    def at(self, s, side=0.):
        x, y, z, dx, dy, dz = (float(np.interp(s, self.length, u)) for u in self.data)
        if side:
            x -= dy*side
            y += dx*side
            z = float(near(x, y))
        return V((x, y, z)), V((dx, dy, dz)).normalized()


def palette():
    m = {}
    for name, colour in (
        ('鬃', (.091, .038, .019)), ('蹄', (.043, .024, .015)),
        ('革', (.128, .044, .012)), ('眸', (.008, .004, .003)),
        ('缰', (.269, .106, .041)), ('缘', (.61, .37, .133)),
        ('缃', (.78, .575, .315)), ('青', (.015, .143, .156)),
        ('朱', (.417, .037, .015)), ('靛', (.013, .032, .046)),
        ('肤', (.352, .146, .083)), ('铜', (.64, .386, .119)),
        ('骊', (.158, .054, .019)), ('棕', (.256, .111, .041)),
        ('杏', (.451, .223, .079)), ('驼', (.331, .156, .062))
    ):
        m[name] = stage.paint('丝路 · '+name, colour, .77 if name!='铜' else .43,
                              .67 if name=='铜' else 0.)
    return m


def coat(mesh, sections, mat, n=18):
    """Closed horizontal ellipses. Each station has its own shoulder and belly."""
    rows = []
    for x, y, z, a, b in sections:
        rows.append([(x+a*cos(j*TAU/n), y+b*sin(j*TAU/n), z) for j in range(n)])
    mesh.strip(rows, mat, True, True)


def body(g, m, label, fur, blanket, rider):
    k = Mesh()
    # Sweep from rump to breast in transverse sections, shaping both humps.
    stations = [
        (-.907, .031, 1.438, 1.516), (-.878, .113, 1.304, 1.616),
        (-.804, .215, 1.161, 1.72), (-.694, .319, 1.057, 1.823),
        (-.589, .343, 1.01, 1.923), (-.521, .348, .978, 2.067),
        (-.46, .348, .962, 2.173), (-.385, .347, .954, 2.208),
        (-.322, .359, .94, 2.172), (-.249, .358, .94, 2.016),
        (-.158, .362, .939, 1.829), (-.066, .368, .947, 1.809),
        (.071, .369, .955, 1.814), (.178, .366, .957, 1.842),
        (.267, .363, .965, 2.006), (.339, .36, .975, 2.179),
        (.405, .361, .981, 2.203), (.484, .36, .997, 2.14),
        (.565, .354, 1.006, 1.976), (.66, .338, 1.044, 1.817),
        (.77, .267, 1.102, 1.69), (.841, .167, 1.184, 1.626),
        (.894, .041, 1.322, 1.469)]
    rows = []
    for x, w, low, high in stations:
        row = []
        for j in range(28):
            t = j*TAU/28
            u = sin(t)
            z = 1.395 + (.418*u + (high-1.813)*u**5 if u>=0. else (1.395-low)*u)
            y = w*cos(t)*(1.-.36*max(u, 0.)**4)
            row.append((x, y, z))
        rows.append(row)
    k.strip(rows, fur, True, True)
    for station in (rows[0], rows[-1]):
        k.strip([station, [tuple(np.mean(station, axis=0))]*len(station)], fur, True, True)
    for scale, cx in [(1., -.391), (.973, .40)]:
        k.tube([(cx-.156, 0, 2.008*scale), (cx-.039, 0., 2.174*scale),
                (cx+.039, 0., 2.193*scale), (cx+.138, 0., 2.036*scale)],
               [.053, .073, .054, .038], m['鬃'], 10)
    for j in (-1., 1.):
        # Woven striped saddle cloth, a rolled blanket and two leather cinches.
        def at(d, t):
            return V((d*(.548+.062*t), j*(.303+.111*sin(2.58*t)), 1.778-.625*t+.037*d*d))
        for a, b, swatch in ((0., .78, blanket), (.78, .837, m['缘']), (.837, .9, m['青']),
                             (.9, .94, m['缃']), (.94, 1., blanket)):
            k.strip([[at(d, t) for d in np.linspace(-1, 1, 13)] for t in np.linspace(a, b, 6)],
                    swatch, smooth=True)
        for h in range(19):
            edge = at(-.98+1.96*h/18, 1.)
            k.tube([edge, edge+V((-.013, 0., -.063)), edge+V((-.026, 0., -.109+.018*sin(h)))],
                   [.01, .016, .007], m['缘'] if h % 2 else blanket, 5)
        for d in (-.93, .93):
            k.tube([at(d, t)+V((0, j*.005, 0)) for t in np.linspace(0, 1, 11)], .013, m['缃'], 6)
        for d in (-.247, .251):
            k.tube([(d, .352*j, 1.812), (d, .425*j, 1.611), (d, .402*j, 1.193),
                    (d, .287*j, 1.055), (d, .116*j, .957), (d, 0., .953)], .027, m['革'], 8)
        if not rider:
            sack = m['青'] if blanket==m['朱'] else m['朱']
            k.tube([(-.455, j*.448, 1.47), (-.395, j*.484, 1.47),
                    (-.15, j*.51, 1.451), (.21, j*.51, 1.428), (.395, j*.486, 1.439),
                    (.437, j*.439, 1.431)], [.064, .143, .182, .191, .141, .06], sack, 10)
            for dx in (-.22, .219):
                k.tube([(dx, .405*j, 1.624), (dx, .605*j, 1.607), (dx, .686*j, 1.467),
                        (dx, .626*j, 1.332), (dx, .476*j, 1.263)], .021, m['缘'], 6)
    for j in (-1., 1.):
        for n in range(7):
            v = n/6.
            pt = (.524+.322*v, j*(.346-.148*v), 1.703-.352*v)
            k.ball(pt, .026, m['铜'] if n%2 else m['缃'], 7, 4)
        if not rider:
            for n in range(3):
                cx = -.14+.14*n
                k.tube([(cx+u, j*.694, 1.45+v)
                        for u,v in [(0.,.073),(.061,0.),(0.,-.073),(-.061,0.),(0.,.073)]],
                       .009, m['缃'], 5)
        for n in range(7):
            x = -.433+.049*n
            k.tube([(x, j*.063, 2.023), (x-.031, j*.046, 2.153-.043*n),
                    (x-.096, j*.034, 2.235-.056*n)], [.032,.019,.004], m['鬃'], 5)
    k.tube([(.506, -.27, 1.708), (.806, -.238, 1.44), (.939, 0, 1.235),
            (.806, .238, 1.44), (.506, .27, 1.708)], .044, blanket)
    k.turn((.921, 0, 1.095), [(.064, 0), (.075, .025), (.052, .092), (.03, .116)], m['铜'], 12)
    k.ball((.921, 0, 1.095), .024, m['铜'])
    if rider:
        keeper(k, m, blanket, rider==2)
    return k.finish(label+' · 驼鞍', g, center=False)


def keeper(k, m, cloth, rear):
    """An adult rider in a wrapped turban, belted coat and dark boots."""
    coat(k, [(-.02, 0, 1.792, .23, .251), (-.004, 0, 1.94, .147, .211),
             (-.005, 0, 2.052, .131, .164), (.018, 0, 2.223, .128, .192),
             (.064, 0, 2.332, .125, .232), (.092, 0, 2.387, .109, .12),
             (.098, 0, 2.427, .083, .082)], cloth)
    coat(k, [(.102, 0, 2.36, .065, .072), (.156, 0, 2.409, .064, .073),
             (.133, 0, 2.479, .114, .088), (.108, 0, 2.556, .12, .096),
             (.094, 0, 2.603, .081, .079)], m['肤'])
    k.ball((.093, 0, 2.576), (.155, .129, .117), m['青'] if rear else m['缃'], 14, 9)
    for t in (0, .038):
        k.tube([(.105+.142*cos(a), .127*sin(a), 2.534+t+.037*cos(a))
                for a in np.linspace(0., TAU, 19)], .035, m['缘'])
    k.turn((-.004, 0, 2.034), [(.16, 0), (.168, .052)], m['革'])
    if rear:
        k.rod((.28, .23, 1.62), (.49, .23, 3.345), .023, m['革'], 7)
        k.ball((.49, .23, 3.365), .053, m['铜'])
        k.tube([(.019, .192, 2.319), (.243, .277, 2.209), (.369, .245, 2.417)],
               [.097, .08, .047], cloth)
        k.ball((.383, .233, 2.428), .058, m['肤'])
    else:
        k.tube([(.125, -.134, 2.424), (.032, -.178, 2.384), (-.07, -.186, 2.271),
                (-.104, .048, 2.16), (.071, .201, 2.122)], .043, m['青'])
    coat(k, [(.042, 0., 2.332, .137, .209), (.097, 0., 2.396, .135, .148),
             (.118, .0, 2.429, .109, .096)], m['缘'] if rear else m['青'])
    for j in (-1., 1.):
        if not (rear and j>0):
            k.tube([(.061, j*.158, 2.29), (-.011, j*.242, 2.093), (.221, j*.195, 2.04),
                    (.343, j*.169, 2.086)], [.091, .076, .064, .05], cloth, 10)
            k.ball((.371, j*.153, 2.094), .055, m['肤'])
        k.tube([(-.002, j*.12, 1.945), (.219, j*.334, 1.691), (.161, j*.432, 1.487)],
               [.156, .131, .101], cloth, 11)
        k.tube([(.161, .424*j, 1.524), (.088, .439*j, 1.262), (.236, .432*j, 1.255)],
               [.084, .066, .053], m['靛'])
        k.tube([(.4, j*.147, 2.091), (.703, j*.118, 1.985), (1.12, j*.084, 2.003)],
               .011, m['缰'], 5)


def head(g, m, label, fur):
    k = Mesh()
    k.tube([(.628, 0, 1.507), (.768, 0, 1.399), (.919, 0, 1.376), (1.066, 0, 1.425),
            (1.191, 0, 1.598), (1.26, 0, 1.817), (1.287, 0, 1.982),
            (1.339, 0, 2.12), (1.392, 0, 2.213)],
           [.271, .256, .202, .164, .148, .14, .118, .111, .089], fur, 16)
    # Throat curtain and nape.
    for j in range(10):
        t = j/9
        x, z = 1.117+.294*t, 1.419+.739*t
        k.tube([(x, 0, z), (x-.018, 0, z-.165), (x-.058, 0, z-.234+.058*cos(2*j))],
               [.074, .054, .005], m['鬃'] if j<6 else fur, 6)
    k.tube([(.894, 0, 1.53), (1.115, 0, 1.709), (1.16, 0, 1.895),
            (1.174, 0, 2.078), (1.277, 0, 2.216)], [.059, .055, .069, .059, .028], m['鬃'])
    rows = []
    for x, z, w, h in [(1.282, 2.202, .069, .074), (1.339, 2.233, .113, .12),
                       (1.442, 2.246, .127, .151), (1.527, 2.244, .116, .123),
                       (1.631, 2.211, .091, .096), (1.723, 2.187, .078, .079),
                       (1.786, 2.163, .046, .058), (1.798, 2.148, .007, .014)]:
        rows.append([(x, w*cos(j*TAU/14), z+h*sin(j*TAU/14)) for j in range(14)])
    k.strip(rows, fur, True, True)
    k.ball((1.637, 0, 2.116), (.141, .079, .052), fur)
    for v in (-1., 1.):
        k.tube([(1.38, v*.07, 2.295), (1.334, v*.119, 2.371), (1.319, v*.151, 2.443)],
               [.039, .041, .011], fur)
        k.ball((1.515, .116*v, 2.273), (.023, .016, .016), m['眸'])
        k.ball((1.738, .074*v, 2.203), (.022, .009, .014), m['蹄'])
        k.tube([(1.308, .058*v, 2.324), (1.393, .117*v, 2.188), (1.586, .103*v, 2.143),
                (1.696, .092*v, 2.14), (1.705, .068*v, 2.243), (1.701, .002*v, 2.278)], .014, m['朱'])
    pivot = V((.712, 0, 1.402))
    k.v = [V(p)-pivot for p in k.v]
    obj = k.finish(label+' · 颈和笼头', g, center=False)
    obj.location = pivot
    return obj


def leg(g, m, label, fur, front):
    def segment(tag, rings, shade):
        k = Mesh()
        k.turn((0, 0, 0), rings, shade, n=10)
        k.ball((0, 0, .045), rings[0][0], shade)
        return k.finish(label+tag, g, center=False)
    a = segment(' · 肩', [(.159 if front else .188, 0.), (.146, .38), (.104, .81),
                        (.091, 1.13)], fur)
    b = segment(' · 臂', [(.091, 0.), (.078, .29), (.061, .73), (.064, 1.08)], fur)
    c = segment(' · 胫', [(.067, 0.), (.046, .27), (.042, .74), (.056, 1.06)], fur)
    k = Mesh()
    k.ball((.044, 0., .057), (.134, .079, .055), m['蹄'])
    for j in (-1, 1):
        k.ball((.112, j*.036, .048), (.087, .039, .041), m['蹄'])
    k.ball((0., 0., .098), (.077, .066, .064), fur)
    foot = k.finish(label+' · 掌', g, center=False)
    foot['sole'] = True
    return a, b, c, foot


def transform(ob, location, rotation, scale, f):
    # Setting rotation mode converts the old Euler, so do it before assigning frame one.
    if f == 1:
        ob.rotation_mode = 'QUATERNION'
    ob.location = location
    if f > 1 and ob.rotation_quaternion.dot(rotation)<0:
        rotation = -rotation
    ob.rotation_quaternion = rotation
    ob.scale = scale
    for field in ('location', 'rotation_quaternion', 'scale'):
        ob.keyframe_insert(field, frame=f)


def aim(ob, a, b, s, f):
    d = b-a
    transform(ob, a, d.to_track_quat('Z', 'Y'), (s, s, d.length), f)


def plant(road, s, t, body, anchor, side, phase, scale, speed, period, leg_parts, f):
    u = (t/period+phase) % 1.
    swing = max((u-STANCE)/(1.-STANCE), 0.)
    foot_s = s + anchor*scale + speed*period*(STANCE*.5-u+swing**2*(3.-2.*swing))
    pad, tangent = road.at(foot_s, side*.218*scale)
    lift = .182*sin(pi*swing)**2
    pad.z += lift*scale
    yaw = atan2(tangent.y, tangent.x)
    pitch = -atan2(tangent.z, sqrt(tangent.x**2+tangent.y**2))
    across = V((-sin(yaw), cos(yaw), 0.))
    slope = (float(near(pad.x+across.x*.1, pad.y+across.y*.1))
             -float(near(pad.x-across.x*.1, pad.y-across.y*.1)))*5.
    pad_q = Euler((atan2(slope, 1.), pitch-.257*sin(TAU*swing), yaw)).to_quaternion()
    ankle = pad+pad_q@V((0., 0., .093*scale))
    fore = 1. if anchor>0 else -1.
    move = foot_s-s-anchor*scale
    shoulder = body((anchor*.943, side*.192, 1.462))
    elbow = body((anchor-.132*fore, side*.226, 1.02+.031*fore)) + tangent*(move*.293)
    axis = ankle-elbow
    unit = axis.normalized()
    bend = (tangent-unit*unit.dot(tangent)).normalized()
    reach = (.495 if fore>0 else .513)*scale
    depth = sqrt(max((.057*scale)**2, reach*reach-.25*axis.length_squared))
    knee = (elbow+ankle)*.5 + fore*bend*depth
    a, b, c, foot = leg_parts
    aim(a, shoulder, elbow, scale, f)
    aim(b, elbow, knee, scale, f)
    aim(c, knee, ankle, scale, f)
    transform(foot, pad, pad_q, (scale,)*3, f)


def pennant(g, m, badge, a, rear):
    ribbon = Mesh()
    for k in (0, 1):
        length, width = (1.412-.477*k, .159-.122*k) if rear else (1.23-.29*k, .075)
        ribbon.strip([[(-t*length, .146*t+.068*sin(7.3*t+k)*t,
                        v*width*(1.-.777*t)-.076*t+.108*t*sin(9*t+k)-(.217 if rear else .081)*k)
                       for v in (-1., 1.)] for t in np.linspace(0, 1, 27)],
                     m['朱'] if not k else m['缃'], smooth=True)
    obj = ribbon.finish('行者 · 风旌' if rear else '行者 · 一缕朱', g, center=False)
    obj.parent = badge
    obj.location = (.466, .23, 3.16) if rear else (-.05, .015, 2.567)
    for f in range(1, 217):
        t = (f-1)/24
        obj.rotation_euler = (.13*cos(t*4.27+a), .129*sin(5.63*t+a), .117*sin(4.07*t+a))
        obj.keyframe_insert('rotation_euler', frame=f)


def convoy(shot):
    road = Road()
    g = group('河西 · 双峰驼')
    m = palette()
    previous = {}
    for i, (offset, scale, phase) in enumerate(MEMBERS):
        label = '旅驼 %02d'%(i+1)
        period = 1.424*scale
        fur = m[['棕','杏','骊','驼','棕'][i]]
        cloth = m[['朱','青','靛','青','青'][i]]
        rider = 1 if i==0 else 2 if i==3 else 0
        trunk = body(g, m, label, fur, cloth, rider)
        neck = head(g, m, label, fur)
        neck.parent = trunk
        tail_m = Mesh()
        tail_m.tube([(0,0,0), (-.13,0,-.19), (-.17,0,-.393), (-.206, 0., -.523)],
                    [.036, .025, .023, .022], fur)
        tail_m.tube([(-.206, 0, -.473), (-.238, 0, -.617), (-.26, 0, -.721)],
                    [.024, .052, .017], m['鬃'])
        tail = tail_m.finish(label+' · 尾', g, center=False)
        tail.parent = trunk
        tail.location = (-.823, 0, 1.542)
        if rider:
            pennant(g, m, trunk, phase, rider==2)
        bell = Mesh()
        bell.tube([(0,0,0), (-.018,.005,-.095), (-.037,0.,-.161)],
                  [.026, .041, .067], m['朱'], 8)
        bell.turn((-.037, 0, -.178), [(.052, 0.),(.069,.024),(.041,.059)], m['铜'], 9)
        for k in range(9):
            theta = k*TAU/9.
            bell.tube([(-.037, 0, -.163), (-.066+.035*cos(theta), .032*sin(theta), -.263),
                       (-.096+.071*cos(theta), .042*sin(theta), -.339+.019*sin(3*theta))],
                      [.016,.013,.007], m['朱'] if k%3 else m['缘'], 5)
        ornament = bell.finish(label+' · 结穗', g, center=False)
        ornament.parent = trunk
        ornament.location = (-.552, .379, 1.251)
        if i:
            cord = Mesh()
            cord.tube([(-.286*sin(pi*t), 0, t) for t in np.linspace(0, 1, 12)], .015, m['缰'], 6)
            rope = cord.finish(label+' · 牵绳', g, center=False)
        limbs = []
        for side in (-1, 1):
            for anchor in (-.649, .644):
                tag = ('左' if side>0 else '右')+('前' if anchor>0 else '后')
                k = leg(g, m, label+tag, fur, anchor>0.)
                lag = (phase+(.5 if side<0 else 0.)-(.058 if anchor>0 else 0.))%1
                k[-1]['stride'] = [offset, lag, period, scale, anchor, side]
                limbs.append((side, anchor, lag, k))
        for f in range(1, 217):
            t = (f-1)/24
            s = offset+SPEED*(t-SECONDS*.5)
            pivot, vec = road.at(s)
            p = TAU*(t/period+phase)
            pivot.z += scale*(.026*cos(2*p+.38) - .014)
            yaw = atan2(vec.y, vec.x)
            pitch = -atan2(vec.z, sqrt(vec.x**2+vec.y**2))+.021*sin(2*p-.28)
            q = Euler((.047*sin(p-.303), pitch, yaw)).to_quaternion()
            transform(trunk, pivot, q, (scale,)*3, f)
            def local(pt):
                return pivot+q@(V(pt)*scale)
            neck.rotation_euler = (0., .044*sin(2*p+.408), .035*cos(p*.5+phase))
            neck.keyframe_insert('rotation_euler', frame=f)
            tail.rotation_euler = (.23*sin(p+.19), -.217+.133*cos(2*p+.24), .02)
            tail.keyframe_insert('rotation_euler', frame=f)
            ornament.rotation_euler = (.264*sin(p+.75), .23+.338*sin(2*p-.69), .18*cos(p+.423))
            ornament.keyframe_insert('rotation_euler', frame=f)
            for side, anchor, lag, parts in limbs:
                plant(road, s, t, local, anchor, side, lag, scale, SPEED, period, parts, f)
            if i:
                nose = local(neck.location+neck.rotation_euler.to_matrix()@(V((1.715,.077,2.144))-neck.location))
                d = previous[f]-nose
                # Local X points upwards. The curved centreline falls below both attachments.
                transform(rope, nose, d.to_track_quat('Z', 'X'), (1., 1., d.length), f)
            previous[f] = local((-.635, .316, 1.664))
