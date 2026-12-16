"""Native waterway dolly moves. Parametric in seconds and stored as editable keyframes."""
from math import sin,cos
from meshkit import V,aim
from breeze import smooth


def viewpoint(shot,t,variation):
    s=t/3.5
    if shot=='J-archway':
        # Travel just outside the west landing, then follow the bow out of the shadow.
        eye=V((-2.849+.97*s,-6.68-.668*s,1.134+.07*s))
        target=V((.421+.916*s+.37*s*s,3.28,1.621-.119*s))
        lens=33.8
        if variation>=53:
            eye=V((-2.46+1.855*s+.52*s*s,-6.991-.997*s-.215*s*s,1.236+.327*s+.248*s*s))
            target=V((.371+.909*s+.219*s*s,3.11,1.593+.011*s+.071*s*s))
        if variation>=55:
            follow=(.5*s+.5)**3
            eye.x+=.319*follow
            eye.y-=1.126*follow
            target.z-=.425*follow
            target.x+=.328*follow
            lens=32.41
        if variation>=67:
            target.z+=.129
            lens=30.52
        if variation>=70:
            target.z+=.089
            lens=32.343
    elif shot=='J-stern':
        # Opposing dolly leaves space ahead of the boat on the left of frame.
        eye=V((3.306-.887*s-.577*s*s,-14.43-.968*s-.21*s*s,1.775-.163*s))
        target=V((.763-1.314*s-.479*s*s,-1.404,1.967-.234*s))
        lens=31.07
        if variation>=54:
            # Move the foreground lantern beyond the edge, let the tower clear the bridge.
            u=max(0.,s)
            eye.z+=.463*u*u
            target.z+=.162*u*u
            target.x-=.529*u*u
    else:raise ValueError(shot)
    return eye,target,lens


def animate(sc,opts):
    key=opts.shots[0]
    cam=sc.objects[key]
    cam.data.dof.use_dof=True
    cam.data.dof.aperture_blades=8
    cam.data.dof.aperture_fstop=4.5 if key=='J-archway' else 3.84
    cam.data.clip_start=.083
    # Focus follows the forward hoop, never an autoexposure or autofocus pass.
    root=sc.objects['乌篷 · 船体轴']
    fc=root.animation_data.action.fcurves
    for frame in range(0,170):
        t=(frame-84)/24
        eye,target,lens=viewpoint(key,t,opts.revision)
        cam.location=eye
        aim(cam,target)
        cam.data.lens=lens
        p=V([fc.find('location',index=j).evaluate(frame) for j in range(3)])
        yaw=fc.find('rotation_euler',index=2).evaluate(frame)
        p+=V((-.68*sin(yaw),.68*cos(yaw),1.204))
        cam.data.dof.focus_distance=(p-eye).length
        cam.data.dof.keyframe_insert('focus_distance',frame=frame)
        cam.keyframe_insert('location',frame=frame)
        cam.keyframe_insert('rotation_euler',frame=frame)
    smooth(cam)
    smooth(cam.data)
    sc['focus_target']='forward lashing, cabin centreline, 1.204 m above calm water'
    sc.camera=cam
