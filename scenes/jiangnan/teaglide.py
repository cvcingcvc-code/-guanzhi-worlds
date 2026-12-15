"""A close move from the west window toward the approaching boat. Original tracks in metres."""
from mathutils import Euler
from meshkit import V,aim,bpy
from breeze import smooth
from .village import Lot
from .kettle import TRAY
from .wake import restation

STATION=-12.77


def ease(t):
    x=max(0.,min(1.,t))
    return x*x*(3.-2.*x)


def viewpoint(frame,variant):
    n=(frame-1)/167.
    t=.34*n+.66*ease(n)
    start=V((-6.892,.067,2.173))
    axis=V((.505,.59,-.206)).normalized()
    right=axis.cross(V((0,0,1))).normalized()
    up=right.cross(axis)
    eye=start+(-.088+.153*t)*right+(.044-.110*t)*axis+(-.021+.047*t)*up
    aimpoint=start+.798*axis+(-.088+.143*t)*right+(-.075+.143*t)*up
    if variant>=86:
        # Move the rail clear of the actual western casement. Keep space below the saucer.
        eye.x+=.107
        aimpoint+=up*(.014-.043*t)
    return eye,aimpoint


def lamp_position(sc):
    lamp=sc.objects['船灯 · 引泊']
    root=sc.objects['乌篷 · 船体轴']
    if lamp.parent!=root or root.parent or root.rotation_mode!='XYZ':
        raise ValueError('Bow lamp must be rigidly attached to the hull')
    channels=root.animation_data.action.fcurves
    def sample(frame):
        loc=V([channels.find('location',index=i).evaluate(frame) for i in range(3)])
        r=Euler([channels.find('rotation_euler',index=i).evaluate(frame) for i in range(3)],'XYZ')
        return loc+r.to_matrix()@lamp.location
    return sample


def tea_track(sc,opts,settings):
    if (settings['revision']!=83 or sc.camera.name!='J-after' or opts.shots!=['J-after'] or
        opts.station is not None or opts.sky not in (None,'brook') or settings['station']!=-8.28):
        raise ValueError('Start the tea move from the verified J83 portrait')
    restation(sc,STATION)
    lot=Lot(-1,4)
    pot=lot.point(1.836,-.339,1.983)
    cup=lot.point(*(TRAY+V((-.213,-.043,.0377))))
    camera=sc.camera
    if camera.animation_data or camera.data.animation_data:raise ValueError('Expected a still camera')
    if abs(camera.data.lens-26.452)>.001 or not camera.data.dof.use_dof:raise ValueError('Unexpected lens')
    light=lamp_position(sc)
    change=(92,129) if opts.revision>=90 else (86,147)
    for frame in range(0,170):
        eye,target=viewpoint(frame,opts.revision)
        camera.location=eye
        aim(camera,target)
        axis=(target-eye).normalized()
        focus=(pot-eye).dot(axis)
        if opts.revision>=85:
            # Interpolate in dioptres for a steadier apparent change in blur.
            distant=(light(frame)-eye).dot(axis)
            w=ease((frame-change[0])/(change[1]-change[0]))
            focus=1./((1.-w)/focus+w/distant)
        camera.data.dof.focus_distance=focus
        camera.data.dof.keyframe_insert('focus_distance',frame=frame)
        for prop in ('location','rotation_euler'):camera.keyframe_insert(prop,frame=frame)
    smooth(camera)
    smooth(camera.data)
    settings.update(station=STATION,dolly=camera.name,
                    tea=dict(base='J83',pot=list(pot),cup=list(cup),variant=opts.revision,
                             focus='lid to bow lantern' if opts.revision>=85 else 'lid',boat_m=STATION,boat_speed=.837))
    if opts.revision>=90:settings['tea']['pull']=change
    sc['focus_target']='pot lid to bow lantern' if opts.revision>=85 else 'pot lid'
    bpy.context.view_layer.update()
