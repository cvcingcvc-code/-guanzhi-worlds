"""Flight in metres. Body bends, wrists flower, trailing ankle arrives last."""
from math import cos, sin, radians
import bpy
from mathutils import Vector as V, Matrix, Euler, Quaternion
from .form import Y, Z, attach, ramp, TAU

HIP = V((.075, .003, -.072))
WAIST = V((-.021,.0,.001))
CHEST = V((-.21,-.026,.153))
YOKE = V((-.324,-.019,.254))
NAPE = V((-.385,-.041,.311))
SKULL = V((-.42,-.049,.389))
HEAD = V((-.447,-.072,.480))
OUT = V((.543,-.595,.594)).normalized()
SHOULDER = {'R': YOKE-OUT*.155, 'L':YOKE+OUT*.155-Y*.011}
ELBOW = {'R': V((-.635,.045,-.037)), 'L': V((-.044,-.329,.166))}
WRIST = {'R': V((-.840,-.034,.102)), 'L': V((-.245,-.305,.008))}
PALM = {'R': V((-.936,-.04,.105)), 'L': V((-.338,-.295,.036))}
FEMUR = {'R': HIP-V((.02,-.074,.064)), 'L': HIP+V((.02,-.074,.064))}
KNEE = {'R': V((.382,.087,-.354)), 'L': V((.474,-.063,-.174))}
ANKLE = {'R': V((.727,.124,-.145)), 'L': V((.765,-.048,.117))}
TOE = {'R': V((.919,.163,-.099)), 'L': V((.928,-.052,.223))}
FLOWER = V((-.954,-.029,.182))
UP_FACE = Euler((.219,-.181,-.572),'XYZ').to_matrix()
FACE_SPACE = Matrix.Translation(HEAD) @ UP_FACE.to_4x4()
FRAMES = list(range(1,288,6))+[288]


def lift(f):
    return ramp((f-12)/74)*ramp((281-f)/68)


def signal(f):
    # The scarf starts moving first, and becomes paint last.
    return ramp((f-4)/50)*ramp((286-f)/51)


def night(f):
    return ramp((f-237)/51)


def closeup(f):
    return ramp((f-73)/71)*ramp((230-f)/75)


def wave(f):
    return TAU*(f-1)/287


def origin(f):
    q = wave(f)
    a = lift(f)
    return V((.08+a*(.038+.23*cos(q*.81+.6)), -.017-a*(.80-.09*cos(q)), 1.48+a*(.062+.097*sin(1.5*q-.63))))


def deep(f):
    return .021+.979*lift(f)


def lean(f):
    q = wave(f)
    return radians(lift(f)*(5.5*cos(q-.07)-2.*sin(q*2)))


def transform(f):
    return (Matrix.Translation(origin(f)) @ Matrix.Rotation(lean(f),4,'Y')
            @ Matrix.Diagonal((1.,deep(f),1.,1.)))


BONES = {
    'Pelvis': (HIP,WAIST,None), 'Spine': (WAIST,CHEST,'Pelvis'),
    'Heart': (CHEST,NAPE,'Spine'), 'Neck': (NAPE,SKULL,'Heart'),
    'Face': (SKULL,HEAD+Z*.084,'Neck')
}
for s in ('R','L'):
    BONES.update({
        'Clavicle.'+s: (YOKE,SHOULDER[s],'Heart'),
        'Upper.'+s: (SHOULDER[s],ELBOW[s],'Clavicle.'+s),
        'Lower.'+s: (ELBOW[s],WRIST[s],'Upper.'+s),
        'Wrist.'+s: (WRIST[s],PALM[s],'Lower.'+s),
        'Thigh.'+s: (FEMUR[s],KNEE[s],'Pelvis'),
        'Calf.'+s: (KNEE[s],ANKLE[s],'Thigh.'+s),
        'Ankle.'+s: (ANKLE[s],TOE[s],'Calf.'+s)
    })


# Combs and earrings turn with the head. Three small hinged drops on either
# side relax toward the vertical as the relief comes free of the plaster.
DROPS = {}
for sign, side in ((-1,'R'),(1,'L')):
    for name,pt,length in (
            ('CombOuter',(.142*sign,.026,.163),.064),
            ('CombInner',(.123*sign,.024,.157),.042),
            ('Ear',(.086*sign,-.007,-.044),.066)):
        key = name+'.'+side
        DROPS[key] = V(pt)
        BONES[key] = (FACE_SPACE @ V(pt), FACE_SPACE @ (V(pt)-Z*length),'Face')


def angles(f):
    # All rotations are increments around the rest-space axes, in degrees.
    u = wave(f)
    a,b,c,d = sin(u),cos(u),sin(u*2),cos(u*2)
    q = sin((u-.31)*1.73)
    theta = {
        'Pelvis': (-3*a, 3*c, -5.1*a),
        'Spine': (2*q, 5.8*a, 4*b),
        'Heart': (-2*c, -2.9*c, -2*q),
        'Neck': (2.8*a, 3.9*q, 4.2*c),
        'Face': (-3.8*c+2., -5.4*a, -9*a+3*c),
        'Clavicle.R': (-1.8*b, 1.8*q, 1.4*a),
        'Clavicle.L': (1.3*b, -2.8*q, -1.3*a),
        'Upper.R': (4*b, -6*c-4.2*a, 4.2*b+3.),
        'Lower.R': (-4*b, 8.5*c+9.*a, -1.7*a),
        'Wrist.R': (5*c, -6.4*q+4.2*a, 7.3*a),
        'Upper.L': (4.1*c+3., 11.6*a+3*d, -3.6*a),
        'Lower.L': (-3.4*b, 4*a+7*c, 5*a),
        'Wrist.L': (12*q, -14.5*c-8*a, -8*b),
        'Thigh.R': (4.8*b, 6.3*c, -5*a),
        'Calf.R': (2.9*b, 7.*q, 3*a),
        'Ankle.R': (4*a, -11.*a+5.*q, -3*c),
        'Thigh.L': (-5.*b,-4.*c-1.4*a,4.*c),
        'Calf.L': (2.9*b,-8.*q-3.,-4*c),
        'Ankle.L': (6*a, 9.*c, 2.8*q),
    }
    increments = {n:Euler(tuple(radians(k)*lift(f) for k in v),'XYZ').to_matrix()
                  for n,v in theta.items()}
    # Open a strip of wall between the near fingertips and the far sleeve
    # on the outward glide. Counter-rotate the wrist for a relaxed hand.
    lower = ramp((f-15)/28.) * ramp((127-f)/20.)
    for name, delta in (('Lower.L', -24.), ('Wrist.L', 13.68)):
        increments[name] = Matrix.Rotation(radians(delta*lower),3,'Y') @ increments[name]
    head = Matrix.Rotation(lean(f),3,'Y')
    for key in ('Pelvis','Spine','Heart','Neck','Face'):
        head = head @ increments[key]
    for j,key in enumerate(DROPS):
        phase = 4.63*u-.38*j
        breeze = V((.109+.093*sin(phase),-.038+.044*cos(phase*.71),-1.)).normalized()
        vertical = head.transposed() @ breeze
        delta = (UP_FACE @ (-Z)).rotation_difference(vertical)
        increments[key] = Quaternion().slerp(delta,.62*lift(f)).to_matrix()
    return increments


def matrices(f):
    """These same transforms drive cloth pins and the editable armature."""
    out = {}
    theta = angles(f)
    for name,(a,b,parent) in BONES.items():
        local = Matrix.Translation(a) @ theta[name].to_4x4() @ Matrix.Translation(-a)
        out[name] = (out[parent] @ local) if parent else local
    return out


def skeleton(g):
    root = attach(g,'飞天 · 从壁上出入')
    root.empty_display_type = 'PLAIN_AXES'
    root.empty_display_size = .18
    arm = bpy.data.armatures.new('飞天 · 舞姿')
    arm.display_type = 'STICK'
    rig = attach(g,'飞天 · 拈花',arm)
    rig.parent = root
    view = bpy.context.view_layer
    view.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(a,b,parent) in BONES.items():
        eb = arm.edit_bones.new(name)
        eb.head, eb.tail = a,b
        if parent:
            eb.parent = arm.edit_bones[parent]
            eb.use_connect = (eb.head-eb.parent.tail).length<1.e-6
    bpy.ops.object.mode_set(mode='OBJECT')
    frames = {bone.name:bone.matrix_local.to_3x3() for bone in rig.data.bones}
    for f in FRAMES:
        root.location = origin(f)
        root.rotation_euler = (0.,lean(f),0.)
        root.scale = (1.,deep(f),1.)
        for p in ('location','rotation_euler','scale'):
            root.keyframe_insert(p,frame=f)
        for name,R in angles(f).items():
            m = frames[name]
            bone = rig.pose.bones[name]
            bone.rotation_mode = 'QUATERNION'
            bone.rotation_quaternion = (m.transposed() @ R @ m).to_quaternion()
            bone.keyframe_insert('rotation_quaternion',frame=f)
    rig.select_set(False)
    return rig, root
