"""Two supporting feet, a circular lift and a turned-back lute. Z up, metres."""
from math import sin, cos, radians, sqrt

import bpy
from mathutils import Matrix, Vector as V
from scipy.interpolate import PchipInterpolator

from ..flight.form import X, Y, Z, attach, ramp, TAU

STEPS = tuple(range(1, 289, 4)) + (288,)
SIDES = ((-1, 'R'), (1, 'L'))
THIGH, SHIN = .404, .382
UPPER, LOWER = .277, .248

# Frame, waist x, forward shift, hip height, pelvis yaw, shoulders yaw, lateral bend,
# bow, chin, head turn, gaze, lute inclination, lateral offset, rise at centre.
PHRASE = [
    (1,     .024, .015, .796,  -9,-16, -5,  7,  5,-17,-.57, 14,-.034,.216),
    (17,    .083,-.012, .752, -13,-21, -9, 13, 11,-28,-.85,  6,-.036,.181),
    (33,    .135,-.026, .807,   1, -5,-16,  4, -2, -3, .47, 24,-.018,.237),
    (53,    .123,-.003, .821,  11, 18,-23,  3, -5, 22, .83, 39, .011,.246),
    (69,    .061, .005, .762,  19, 26, -9,  9,  6, 34, .19, 31, .014,.201),
    (85,   -.069,-.009, .738,   6, 12,  7, 10,  9, 22,-.67, 16, .045,.186),
    (105,  -.143,-.021, .813, -10,-21, 18, -3, -7,-22,-.94,  2, .044,.241),
    (121,  -.147, .018, .791, -19,-33, 13,  1, -4,-22,-.21, -6, .033,.222),
    (137,  -.074, .025, .747, -13, -6, -5, 11,  7,  9, .81, 15,-.021,.184),
    (157,   .052,-.033, .782,  11, 20,-16,  6,  2, 29, .33, 32,-.022,.239),
    (177,   .169,-.019, .818,  17, 31,-29,  3,  1, 10,-.49, 49,-.006,.259),
    (193,   .157, .014, .803,   7, 16,-26,  9, 12, -7,-.88, 41,-.012,.244),
    (209,   .098, .018, .756, -11,-17,-13, 12, 10,-27,-.45, 24,-.039,.198),
    (229,  -.076,-.024, .775, -18,-38,  3,  4, -1,-34, .18,  7, .019,.217),
    (245,  -.141,-.017, .814,  -1, -9, 14,  1, -8,  2, .90,  3, .039,.238),
    (261,  -.071, .028, .753,  16, 24,  7, 11,  5, 28, .41, 18, .042,.171),
    (277,   .079, .012, .805,   6, 12,-12,  3, -3,  3,-.66, 33,-.014,.237),
    (288,   .093, .003, .794,   1,  4,-17,  5,  2, -9,-.39, 36,-.017,.245),
]
BODY = PchipInterpolator([k[0] for k in PHRASE], [k[1:] for k in PHRASE])

# The ball of each foot stays fixed during support. Between supports a toe
# leads the lifted leg out and back, with a different shape on each phrase.
# Frame, x, y, toe height, external yaw, heel pitch, rising big toe.
PLANTS = {
    'R': [
        (1,-.153,-.065,0,-29,3,8), (13,-.153,-.065,0,-29,11,4),
        (21,-.153,-.065,0,-29,29,0), (33,-.204,-.216,.139,-45,48,14),
        (45,-.138,-.313,.212,-57,67,26), (53,-.092,-.297,.19,-52,65,23),
        (65,-.184,-.104,.025,-36,31,9), (69,-.211,-.067,0,-33,18,4),
        (81,-.211,-.067,0,-33,0,11), (125,-.211,-.067,0,-33,0,8),
        (149,-.211,-.067,0,-33,8,3), (157,-.211,-.067,0,-33,23,1),
        (169,-.171,-.247,.163,-43,52,14), (181,-.073,-.324,.252,-59,68,25),
        (189,-.036,-.326,.231,-54,62,29), (201,-.076,-.217,.112,-38,45,10),
        (209,-.142,-.158,0,-26,24,1), (221,-.142,-.158,0,-26,0,9),
        (257,-.142,-.158,0,-26,0,11), (273,-.142,-.158,0,-26,12,1),
        (288,-.142,-.158,0,-26,25,0)],
    'L': [
        (1,.184,-.128,0,27,0,7), (65,.184,-.128,0,27,0,14),
        (81,.184,-.128,0,27,13,0), (89,.184,-.128,0,27,32,0),
        (101,.254,-.205,.112,43,56,18), (113,.126,-.238,.149,51,60,25),
        (125,.105,-.223,.126,49,58,18), (137,.186,-.128,0,27,16,3),
        (149,.186,-.128,0,27,0,12), (205,.186,-.128,0,27,0,7),
        (217,.186,-.128,0,27,15,1), (225,.186,-.128,0,27,32,0),
        (237,.235,-.251,.112,44,59,19), (245,.068,-.319,.183,57,67,23),
        (253,.122,-.243,.108,48,52,17), (261,.202,-.116,0,31,19,3),
        (273,.202,-.116,0,31,1,9), (288,.202,-.116,0,31,0,15)]
}
FEET = {side:PchipInterpolator([k[0] for k in data],[k[1:] for k in data])
        for side,data in PLANTS.items()}


def rot(axis, angle):
    return Matrix.Rotation(radians(angle),3,axis)


def space(p, r):
    m = r.to_4x4()
    m.translation = V(p)
    return m


def segment(p,q, back):
    z = (p-q).normalized()
    x = back.cross(z).normalized()
    return space(p, Matrix((x,z.cross(x),z)).transposed())


def hinge(p,q, a,b, pole):
    line = q-p
    h = line.length
    d = line.normalized()
    n = (pole-d*d.dot(pole)).normalized()
    x = (a*a + h*h - b*b)/(2.*h)
    return p + d*x + n*sqrt(max(.00001, a*a-x*x)), h/(a+b)


def locate(f):
    x,y,z,turn,yaw,lean,bow,chin,look,gaze,angle,offset,rise = map(float,BODY(f))
    u = (f-1)*TAU/55.7
    hip = V((x,y,z))
    hips = rot('Z',turn) @ rot('Y',2.*sin(u))
    shoulders = rot('Z',yaw) @ rot('Y',lean) @ rot('X',bow)
    level = hip + hips @ (Z*.086)
    collar = level + shoulders @ (Z*.359)
    face = rot('Z',look) @ rot('Y',lean*.81+3.1*sin(u-.32)) @ rot('X',chin)
    skull = collar + shoulders @ V((0,-.004,.055)) + face @ V((0,-.027,.099))
    mats = {'Pelvis':space(hip,hips),'Back':space(level,shoulders),'Head':space(skull,face)}
    # The lute rides behind the shoulders. Its neck rises on the opposite
    # diagonal to the tilt of the waist so the silhouette opens on the high step.
    azimuth = rot('Z',yaw+3.1*sin(u))
    centre = collar + azimuth @ V((offset, .197+.017*cos(u),rise-.029))
    lute = azimuth @ rot('Y',-angle) @ rot('X',-6.+9.*cos(u+.1))
    mats['Pipa'] = space(centre,lute)
    reach = {}
    for s, side in SIDES:
        # Toe coordinates are local to the pivot at the front of the sole.
        tx,ty,tz,phi,pitch,curl = map(float,FEET[side](f))
        sole = rot('Z',phi) @ rot('X',pitch)
        ball = V((tx,ty,tz))
        mat = space(ball,sole)
        ankle = mat @ V((0,.133,.08))
        joint = hip + hips @ V((s*.084,0.,0.))
        knee, reach['Leg.'+side] = hinge(joint,ankle, THIGH,SHIN,
                                         V((s*.56,-.97,.01)))
        mats['Thigh.'+side] = segment(joint,knee,hips @ Y)
        mats['Calf.'+side] = segment(knee,ankle,hips @ Y)
        mats['Foot.'+side] = mat
        mats['Toe.'+side] = space(ball,rot('Z',phi) @ rot('X',pitch*ramp(tz/.101)-curl))
        upper = level + shoulders @ V((s*.162,.002,.323))
        # Right fingers span the four strings. The other hand encircles the neck.
        if side=='R':
            hand = V((-.362, -.068, -.072+.014*sin(3.48*u)))
            roll = rot('Y',-18.-8.*sin(3.48*u+.28))
        else:
            hand = V((.198+.021*cos(u),-.067,-.102))
            roll = rot('Y',-81.+4.*sin(u+.25))
        hand = centre + lute @ hand
        grip = lute @ roll @ X
        if side=='L':
            # Let the elbow descend behind the shoulder instead of bending
            # the wrist beyond a right angle while the lute dips.
            arm_hint = azimuth @ V((1.,.113,.197))-grip*1.37
        else:
            arm_hint = azimuth @ V((-1.,-.21,.146))-grip*.47
        elbow, reach['Arm.'+side] = hinge(upper,hand,UPPER,LOWER,arm_hint)
        mats['Upper.'+side] = segment(upper,elbow,azimuth @ Y)
        mats['Lower.'+side] = segment(elbow,hand,azimuth @ Y)
        mats['Palm.'+side] = space(hand,lute @ roll)
        hinge_point = skull + face @ V((s*.079,-.009,-.038))
        hanging = rot('Z',look) @ rot('Y',.25*lean+7.9*sin(2.38*u+s*.32)) @ rot('X',4.*cos(1.93*u))
        mats['Ear.'+side] = space(hinge_point,hanging)
    return mats, reach


def names():
    bones = {'Pelvis':(None,Z,.086),'Back':('Pelvis',Z,.359),'Head':('Back',Z,.115),
             'Pipa':('Back',X,.273)}
    for _,side in SIDES:
        for b,parent,axis,size in [('Thigh','Pelvis',-Z,THIGH), ('Calf','Thigh',-Z,SHIN),
                                   ('Foot','Calf',Y,.133), ('Toe','Foot',-Y,.052),
                                   ('Upper','Back',-Z,UPPER), ('Lower','Upper',-Z,LOWER),
                                   ('Palm','Lower',X,.102), ('Ear','Head',-Z,.061)]:
            bones[b+'.'+side] = ((parent+'.'+side) if parent not in ('Pelvis','Head','Back')
                                 else parent,axis,size)
    return bones


def rig(group, tracks):
    """Key local quaternion poses on a live armature. No dependency on a callback."""
    bones = names()
    base = tracks[0][1]
    arm = bpy.data.armatures.new('反弹 · 双足踏节')
    arm.display_type = 'STICK'
    rig = attach(group,'反弹 · 合舞',arm)
    ctx = bpy.context
    ctx.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(parent,axis,length) in bones.items():
        b = arm.edit_bones.new(name)
        b.head = base[name].translation
        b.tail = base[name] @ (axis*length)
        if parent is not None:
            b.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    rest = {b.name:b.matrix_local.copy() for b in arm.bones}
    # Subsampling a parent and its children separately introduces millimetres
    # of drift at a planted foot. Store a rigid solution for every integer frame.
    previous = {}
    curves = {}
    cached = dict(tracks)
    for f in range(1,289):
        transforms = cached.get(f)
        if transforms is None:
            transforms,_=locate(f)
        poses = {}
        for name,(parent,_,_) in bones.items():
            poses[name] = transforms[name] @ base[name].inverted() @ rest[name]
            local = poses[name]
            if parent:
                local = rest[parent] @ poses[parent].inverted() @ local
            basis = rest[name].inverted() @ local
            b = rig.pose.bones[name]
            b.rotation_mode='QUATERNION'
            q = basis.to_quaternion()
            if name in previous:
                q.make_compatible(previous[name])
            previous[name] = q.copy()
            for prop,vector in (('location',basis.translation),('rotation_quaternion',q)):
                for i,value in enumerate(vector):
                    curves.setdefault((name,prop,i),[]).extend((f,value))
    rig.animation_data_create()
    action=bpy.data.actions.new('反弹 · 踏节')
    rig.animation_data.action=action
    for (name,prop,i),values in curves.items():
        data_path=rig.pose.bones[name].path_from_id(prop)
        curve=action.fcurves.new(data_path,index=i,action_group=name)
        curve.keyframe_points.add(len(values)//2)
        curve.keyframe_points.foreach_set('co',values)
        for k in curve.keyframe_points:
            k.interpolation='LINEAR'
        curve.update()
    rig.animation_data.action_slot=action.slots[0]
    rig.select_set(False)
    rig['dh_motion'] = 1
    return rig
