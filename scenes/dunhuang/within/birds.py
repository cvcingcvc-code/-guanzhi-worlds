"""Waterfowl and crossing cranes. Location in metres, feathers specified in local wing axes."""
from math import sin,cos,pi
from .colour import V,Mesh,TWO,X,Y,Z,path,bez,ease
from ..stage import group


def frames(sc,step=4):
    return sorted(set(range(sc.frame_start,sc.frame_end+1,step))|{sc.frame_end})


def body(k,section,col,n=16):
    """Each cross-section measures width, height and rise independently."""
    k.strip([[V((x,r*cos(TWO*j/n),z+h*sin(TWO*j/n))) for j in range(n)]
             for x,r,z,h in section],col,True,True)


def leaf(k,p,v,w,h,col,border=None,tint=None,shade=None):
    # Pointed feather with convex vane and fine shaft.
    up=v.cross(w).normalized()*h
    arc=[V(p)+v*t+up*sin(pi*t) for t in (0.,.19,.5,.82,1.)]
    rim=[w*r for r in (.117,.773,1.,.466,.025)]
    top=[q+s for q,s in zip(arc,rim)]
    low=[q-s for q,s in zip(arc,rim)]
    k.strip(list(zip(low,arc)),col,smooth=True)
    k.strip(list(zip(arc,top)),shade or col,smooth=True)
    if border:
        path(k,top+low[-2::-1],.0053,border,.34,4)
    if tint:
        path(k,arc,.0044,tint,.935,4)


def duck(m,g,male):
    k=Mesh()
    back=m['jade'] if male else m['umber']
    dark=m['deep'] if male else m['dark']
    label='鸳' if male else '鸯'
    body(k,[(-.531,.014,.252,.005),(-.399,.106,.185,.065),
            (-.286,.186,.131,.127),(-.057,.217,.094,.2),
            (.145,.21,.118,.196),(.312,.161,.128,.166),
            (.371,.098,.132,.093),(.394,.008,.132,.01)],m['ivory'])
    body(k,[(-.524,.01,.248,.017),(-.152,.177,.244,.088),(.064,.188,.268,.089),
            (.222,.184,.214,.118),(.351,.127,.198,.112),(.412,.01,.211,.006)],
         m['plum'] if male else m['clay'])
    for s in (-1,1):
        for j in range(3):
            leaf(k,V((-.137,.052*s,.217+j*.01)),V((-.453-.035*j,.049*s*j,.076+.047*j)),
                 V((-.044*s,.067,0)),.021,dark,m['ink'],m['gold'])
        for j in range(4):
            p=V((.155-.06*j,s*(.194-.013*j),.148+.046*j))
            leaf(k,p,V((-.541-.043*j,-s*(.103-.02*j),.025+.026*j)),V((.005,0,.061)),s*.042,
                 [m['earth'],m['gold'],back,dark][j],dark,m['ivory'])
        path(k,bez([(.311,.129*s,.287),(.181,.195*s,.26),
                   (.204,.21*s,.077),(.215,.165*s,.04)],9),.017,m['white'],.89)
        path(k,bez([(.26,.161*s,.277),(.173,.191*s,.21),
                    (.128,.227*s,.132),(.148,.182*s,.064)],9),.011,dark,.631)
        if male:
            # The two orange sails of the drake are modified tertial feathers.
            tip=V((-.429,.176*s,.546))
            a=bez([(-.21,.158*s,.238),(-.346,.216*s,.254),(-.444,.173*s,.339),tip],10)
            b=bez([(-.076,.152*s,.238),(-.044,.198*s,.39),(-.248,.169*s,.509),tip],10)
            k.strip(list(zip(a,b)),m['coral'])
            path(k,a,.01,m['plum'])
            path(k,b,.012,m['gold'])
            for i in (.28,.51,.72):
                path(k,[u.lerp(v,i) for u,v in zip(a,b)],.005,m['wine'],.901)
    # Folded neck and separate head rotate about the base of the throat.
    k.ball((.227,0,.295),(.154,.139,.156),m['plum'] if male else back,16,8)
    root=k.finish('双游 · '+label,g,center=False)
    k=Mesh()
    k.ball((0,0,.127),(.162,.139,.152),m['wine'] if male else m['clay'],18,12)
    body(k,[(-.311,.019,.057,.009),(-.197,.087,.155,.086),(-.084,.134,.174,.109),
            (.011,.138,.207,.078),(.131,.08,.188,.035),(.16,.01,.18,.01)],back)
    body(k,[(.113,.053,.121,.038),(.167,.054,.094,.027),(.274,.049,.083,.018),
            (.3,.011,.084,.005)],m['red'] if male else m['brown'],12)
    for s in (-1,1):
        path(k,[(.138,s*.047,.103),(.218,s*.053,.083),(.291,s*.024,.088)],.007,dark,.24)
        for j in range(3):
            p=V((.039,.083*s,.226-j*.026))
            leaf(k,p,V((-.389,.027*s,.024-j*.076)),Z*.049,s*.032,
                 [back,dark,m['amber']][j],m['ink'],m['gold'])
        if male:
            for j in range(7):
                p=V((.085-.021*j,.092*s,.136))
                leaf(k,p,V((-.052-j*.014,.099*s,-.174-j*.008)),V((.037,.01*s,-.014)),.005,
                     m['earth' if j%2 else 'coral'],m['wine'],m['sun'])
        p=V((.068,.141*s,.149))
        path(k,bez([(.16,.042*s,.135),(.086,.19*s,.161),(-.11,.186*s,.204),
                    (-.28,.118*s,.114)],11),.043 if male else .013,m['ivory'],.79,7)
        for r,hue in [(.042,'white'),(.031,'ink'),(.024,'gold'),(.019,'black')]:
            k.ball(p,(r,r*.4,r),m[hue],10,6)
            p.y+=.008*s
        k.ball(p+V((.005,0,.008)),(.005,)*3,m['white'],7,4)
    head=k.finish('回望 · '+label,g,center=False)
    head.parent=root
    head.location=(.265,0,.306)
    # Broken reflected rings move on the water. They do not tilt with the bird.
    k=Mesh()
    for j in range(3):
        for s in (-1,1):
            a=V((.439-j*.174,.057*s,.022))
            b=V((.288-j*.172,s*(.434+j*.121),.024))
            c=V((-.575-j*.291,s*(.247+j*.079),.023))
            d=V((-1.34-j*.464,s*(.698+j*.172),.025))
            path(k,bez([a,b,c,d]),.013-.0016*j,m[['white','green','sun'][j]],.956,3)
    wake=k.finish('分波 · '+label,g,center=False)
    return root,head,wake


def pair(sc,g,m,*,bloom=False):
    for j in (0,1):
        body_,head,wake=duck(m,g,j==0)
        size=1.13-.166*j
        body_.scale=wake.scale=(size,)*3
        for ob in [body_,head,wake]:
            ob['dh_motion']=1
        for f in frames(sc):
            t=(f-1)/24.
            beat=t*2.89+1.68*j
            x=-2.83+.854*t-1.416*j
            y=-7.05+.395*sin(.94*t)-.911*j
            if bloom:
                x=-2.04+.722*t-1.361*j
                y=-7.79+.42*sin(.84*t)-.783*j
            yaw=.337*cos(.94*t)-.086*j
            body_.location=(x,y,.014*sin(beat))
            wake.location=(x,y,.006*sin(beat))
            body_.rotation_euler=(.058*cos(beat),.036*sin(beat),yaw)
            wake.rotation_euler.z=yaw
            for ob in (body_,wake):
                ob.keyframe_insert('location',frame=f)
                ob.keyframe_insert('rotation_euler',frame=f)
            head.rotation_euler=(.09*cos(.74*t+j),.05*sin(beat)+.72*max(0,sin(t*1.539+j))**9,
                                 .327*cos(.524*t+j)-1.87*max(0,cos(t*1.106+j+2.69))**8)
            head.keyframe_insert('rotation_euler',frame=f)


def swim(sc,m,shot):
    g=group('鸳鸯 · 同渡')
    pair(sc,g,m,bloom=shot=='bloom')
