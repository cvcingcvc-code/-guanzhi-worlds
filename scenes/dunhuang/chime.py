"""A wind-driven hanging bronze and its lighter striker. Baked keys, no drivers."""
from math import sin, cos, exp
import json


def breeze(t, phase):
    def pulse(centre,width):
        return exp(-((t-centre-.088*phase)/width)**2)
    return (2.83+.71*sin(2.77*t+phase)+.46*sin(5.41*t+.52*phase)
            +3.61*pulse(.86,.27)+4.44*pulse(3.19,.42)+3.8*pulse(6.41,.62))


def swing_axes(t,phase):
    return .043*sin(3.47*t+phase),.186*sin(t*2.66+phase)


def contact_limit(housing,scale,phase):
    """Find the strike angle against the inside of the actual six-lobed skirt."""
    from mathutils import Euler, Vector
    from mathutils.bvhtree import BVHTree
    me=housing.data
    shell=BVHTree.FromPolygons([v.co[:] for v in me.vertices],
                               [f.vertices[:] for f in me.polygons])
    anchor=Vector((0.,0.,-.366*scale))
    rod=Vector((0.,0.,-.308*scale))
    def limit(t,direction):
        lean,yaw=swing_axes(t,phase)
        low,high=.24,.56
        for _ in range(15):
            angle=(low+high)*.5
            centre=anchor+Euler((lean,-direction*angle,yaw)).to_matrix() @ rod
            if shell.find_nearest(centre)[3] < .044*scale+.00008:
                high=angle
            else:
                low=angle
        return low
    return limit


def solve(end, scale, phase, limit_at, fps=24):
    """Semi-implicit integration at 240 Hz. Angles measured from local down toward +X."""
    step = 1/(fps*10)
    body, vane = .018,.09
    speed, swing = 0.,0.
    moment_body = 7.8*scale**3*(.443*scale)**2
    moment_vane = .238*scale**3*(.446*scale)**2
    impacts, poses = [], []
    for j in range(-20*10, (end-1)*10+1):
        t = j*step
        wind = breeze(t,phase)
        rel = wind-.54*scale*swing
        a = .5*1.22*1.14*(.113*scale**2)*(.41*scale)*wind**2
        b = .5*1.22*1.28*(.046*scale**2)*(.547*scale)*rel*abs(rel)
        speed += step*(a/moment_body-9.81/(.446*scale)*sin(body)-1.08*speed)
        swing += step*(b/moment_vane-9.81/(.445*scale)*sin(vane)-1.57*swing)
        body += speed*step
        vane += swing*step
        direction = 1. if vane>body else -1.
        if abs(vane-body)>.24 and abs(vane-body)>(limit:=limit_at(t,direction)):
            vane = body+direction*limit
            approach = (swing-speed)*direction
            impulse = 1.39*max(0.,approach)/(1./moment_body+1./moment_vane)
            speed += direction*impulse/moment_body
            swing -= direction*impulse/moment_vane
            if approach>.56 and j>=0 and (not impacts or t>impacts[-1][0]+.14):
                impacts.append([round(t,5),round(approach,4)])
        if j>=0 and j%10==0:
            poses.append((j//10+1,body,vane-body))
    return poses,impacts


def hang(scene, group, name, p, m, scale=.81, phase=0., detailed=False):
    from mathutils import Matrix
    from .tiles import bell
    from .stage import V, Mesh
    from .joinery import UP
    shell = Mesh()
    tongue = Mesh()
    bell(shell, V(), m, scale, elaborate=detailed, pendant=tongue)
    housing = shell.finish(name+' · 铎身',group,center=False)
    housing.location = p
    sail = tongue.finish(name+' · 舌及风招',group,center=False)
    anchor = -.366*scale*UP
    sail.data.transform(Matrix.Translation(-anchor))
    sail.parent = housing
    sail.location = anchor
    coords, strikes = solve(scene.frame_end,scale,phase,
                            contact_limit(housing,scale,phase),scene.render.fps)
    for f,theta,phi in coords:
        t = (f-1)/scene.render.fps
        housing.rotation_euler = (.197*theta*sin(2.35*t+phase),-theta,.031*cos(t*1.36+phase))
        tilt,yaw=swing_axes(t,phase)
        sail.rotation_euler = (tilt,-phi,yaw)
        for ob in (housing,sail):
            ob.keyframe_insert('rotation_euler',frame=f)
    for ob in (housing,sail):
        for curve in ob.animation_data.action.fcurves:
            for k in curve.keyframe_points:
                k.interpolation='LINEAR'
    housing['dh_strikes_s'] = json.dumps(strikes)
    housing['dh_bell_scale'] = scale
    housing['dh_anchor_m'] = list(p)
    return housing, sail
