"""Keyframed camera tracks. No zoom, crops, image warp or synthetic intermediate frames."""
from math import sin, pi, cos
from meshkit import V, X,Y,Z, aim, bpy

# Translation over the full take, look-point travel, midpoint curvature of the rail, f-stop.
TRACKS={
    'Coronation': ((-29.07,31.6,-6.93),(-.921,1.33,1.117),(1.193,.47,-.813),8.0),
    'Royal': ((25.24,26.6,-6.1),(.871,1.3,.853),(1.03,.38,-.67),8.0),
    'Long': ((-25.66,29.67,-6.97),(-.753,2.17,.679),(-.417,1.492,-1.115),8.0),
    'Landing': ((4.33,1.61,.992),(.331,1.92,.519),(.11,.042,.161),6.3),
    'Eave': ((6.37,1.207,1.333),(.636,2.174,.179),(.1,.12,.115),6.3),
    'Procession': ((-25.3,8.924,-1.73),(-2.73,.942,-.841),(-.292,1.278,.467),7.4),
    'Northward': ((-23.6,10.53,-1.133),(-2.48,.633,-.642),(.292,.655,.353),7.4),
    'Passage': ((21.74,7.12,-1.361),(2.96,.82,-.439),(.231,1.32,.452),7.4),
    'Upward': ((-6.012,2.561,.588),(-.861,.33,.413),(.169,.107,-.113),4.7),
    'Ember': ((5.42,2.632,.506),(1.473,.297,.891),(-.084,.113,-.09),5.3),
    'Porch': ((3.71,1.183,.635),(2.327,.292,.413),(.073,.146,.03),4.1),
    'D': ((6.019,2.181,.072),(1.10,.2,.137),(.15,.021,.094),5.35)
}

def key_track(sc,cam,shot,track,count,fps):
    source,point,mm=shot
    shift,pan,bend,fstop=track
    sc.frame_start=1
    sc.frame_end=count
    sc.render.fps=fps
    sc.render.fps_base=1
    cam.data.dof.use_dof=True
    cam.data.dof.aperture_fstop=fstop
    cam.data.dof.aperture_blades=8
    # Sample the rig at quarter-second intervals, while retaining editable Bézier curves.
    for frame in sorted(set([1,count,1+(count-1)//2]+list(range(1,count+1,6)))):
        u=(frame-1)/(count-1)
        v=(u-.0623*sin(u*2*pi))-.5
        cam.location=V(source)+V(shift)*v+V(bend)*(cos(pi*2*v)-1)
        target=V(point)+V(pan)*v
        aim(cam,target)
        cam.data.dof.focus_distance=(target-cam.location).length
        cam.keyframe_insert('location',frame=frame)
        cam.keyframe_insert('rotation_euler',frame=frame)
        cam.data.keyframe_insert('dof.focus_distance',frame=frame)
    for obj in (cam,cam.data):
        for fc in obj.animation_data.action.fcurves:
            for kf in fc.keyframe_points:
                kf.interpolation='BEZIER'
                kf.handle_left_type=kf.handle_right_type='AUTO_CLAMPED'
    sc.frame_set(1)
    bpy.context.view_layer.update()

TRACKS.update({
    'A-hall':TRACKS['Coronation'],
    'A-rise':TRACKS['Coronation'],
    'A-flight':TRACKS['Royal'],
    'C-window':TRACKS['Porch'],
    'C-beam':TRACKS['Upward'],
    'C-plaque':TRACKS['D'],
    'C-column':((4.821,1.131,.631),(2.571,.491,.337),(.039,.122,-.074),4.644)
})
TRACKS.update({
    'B-blizzard':((6.27,1.831,.831),(.659,2.13,-.507),(.129,.052,.115),5.471),
    'B-gallery':TRACKS['Passage'],
    'B-city':TRACKS['Procession'],
    'B-shadow':TRACKS['Northward'],
})
TRACKS['C-lantern']=((3.751,1.423,.165),(1.78,.483,.067),(.058,.114,-.033),3.78)
