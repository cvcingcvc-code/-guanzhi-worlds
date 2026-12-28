"""Waterfowl and crossing cranes. Location in metres, feathers specified in local wing axes."""
from math import sin,cos,pi
import numpy as np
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
    k.ball((0,0,.127),(.162,.139,.151),m['wine'] if male else m['clay'],22,14)
    body(k,[(-.302,.019,.093,.007),(-.203,.087,.154,.081),(-.084,.134,.173,.112),
            (.011,.138,.213,.085),(.126,.082,.207,.045),(.16,.01,.19,.01)],back)
    body(k,[(.113,.053,.121,.038),(.167,.054,.094,.027),(.274,.049,.083,.018),
            (.3,.011,.084,.005)],m['red'] if male else m['brown'],12)
    for s in (-1,1):
        path(k,[(.138,s*.047,.103),(.218,s*.053,.083),(.291,s*.024,.088)],.007,dark,.24)
        for j in range(3):
            p=V((.012,.085*s,.208-j*.022))
            leaf(k,p,V((-.318,.008*s,.008-j*.06)),Z*.042,s*.024,
                 [back,dark,m['amber']][j],m['ink'],m['gold'])
        if male:
            for j in range(7):
                p=V((.085-.021*j,.092*s,.126))
                leaf(k,p,V((-.042-j*.011,.069*s,-.171-j*.005)),V((.042,.01*s,-.011)),.005,
                     m['earth' if j%2 else 'coral'],m['wine'],m['sun'])
        path(k,bez([(.152,.041*s,.168),(.07,.159*s,.201),(-.108,.147*s,.234),
                    (-.253,.091*s,.124)],11),.029 if male else .009,m['ivory'],.81,7)
        normal=V((.419,s*.904,.069))
        p=V((.063,.123*s,.145))
        for r,hue in [(.037,'ivory'),(.029,'ink'),(.024,'gold'),(.021,'black')]:
            k.ball(p,(r*1.081,r*.543,r*.879),m[hue],16,8)
            p+=normal*.007
        k.ball(p+V((.006,s*.001,.007)),(.006,)*3,m['white'],9,6)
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
            d=V((-1.143-j*.383,s*(.641+j*.113),.025))
            pen=m[['white','green','malachite'][j]]
            pts=bez([a,b,c,d],24)
            if j:
                path(k,pts[:16],.0067-.0009*j,pen,.978,3)
                path(k,pts[18:23],.0041-.0006*j,pen,.984,3)
            else:
                path(k,pts,.0074,pen,.956,3)
    wake=k.finish('分波 · '+label,g,center=False)
    return root,head,wake


def trail(sc,ob,j,size):
    """Draw the far end of the wake along the earlier swimming path, in local space."""
    basis=ob.shape_key_add(name='分水',from_mix=False)
    a=np.empty(len(basis.data)*3,'f')
    basis.data.foreach_get('co',a)
    a=a.reshape(-1,3)
    back=np.maximum(0.,-a[:,0]*size-.096)
    times=frames(sc,6)
    for i,f in enumerate(times):
        t=(f-1+(143 if sc['dh_shot']=='pond' else 0))/24.
        yaw=.337*cos(.94*t)-.086*j
        before=t-back*cos(yaw)/.722
        delta=.268*(np.sin(.84*before)-sin(.84*t))+back*sin(yaw)
        pts=a.copy()
        pts[:,1]+=.84*delta/size
        key=ob.shape_key_add(name=f'洄 · {f}',from_mix=False)
        key.data.foreach_set('co',pts.ravel())
        for n,v in ((i-1,0.),(i,1.),(i+1,0.)):
            if 0<=n<len(times):
                key.value=v
                key.keyframe_insert('value',frame=times[n])


def pair(sc,g,m,*,bloom=False):
    for j in (0,1):
        body_,head,wake=duck(m,g,j==0)
        size=1.13-.166*j
        body_.scale=wake.scale=(size,)*3
        if bloom or sc['dh_shot']=='pond':
            trail(sc,wake,j,size)
        for ob in [body_,head,wake]:
            ob['dh_motion']=1
        for f in frames(sc):
            t=(f-1+(143 if sc['dh_shot']=='pond' else 0))/24.
            beat=t*2.89+1.68*j
            x=-2.83+.742*t-1.416*j
            y=-6.939+.425*sin(.94*t)-.885*j+1.712*ease(t/6.1)
            if bloom or sc['dh_shot']=='pond':
                x=-2.04+.722*t-1.361*j
                y=-7.89+.268*sin(.84*t)-.442*j
            yaw=.337*cos(.94*t)-.086*j
            body_.location=(x,y,.014*sin(beat))
            wake.location=(x,y,.006*sin(beat))
            body_.rotation_euler=(.058*cos(beat),.036*sin(beat),yaw)
            wake.rotation_euler.z=yaw
            for ob in (body_,wake):
                ob.keyframe_insert('location',frame=f)
                ob.keyframe_insert('rotation_euler',frame=f)
            head.rotation_euler=(.087*cos(.74*t+j),.044*sin(beat)+.61*max(0,sin(t*1.321+j))**9,
                                 .172*cos(.524*t+j)-.32-1.22*max(0,cos(t*1.023+j+2.226))**8)
            head.keyframe_insert('rotation_euler',frame=f)


def swim(sc,m,shot):
    g=group('鸳鸯 · 同渡')
    pair(sc,g,m,bloom=shot=='bloom')
