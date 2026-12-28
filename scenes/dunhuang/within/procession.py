"""An offering procession on a pair of arched bridges, holding a lotus, a fan and a canopy."""
from math import pi,sin,cos,atan2,hypot,floor
import numpy as np
from .colour import Mesh,V,X,Y,Z,TWO,path,bez,thread,ease
from .players import waist,portrait,arm,hand,brocade,DRESS
from .birds import frames
from .court import rosette
from .music import disk
from ..stage import camera,track,group,attach

SPAN=hypot(6.26,2.03)
WALK=3.215
PERIOD=1.262
DURATION=167/24.


def passage(shot,f,end,j):
    """Rest on the bridge to watch the birds, then join the moving procession."""
    if shot=='procession':
        return (f-1)/24.
    t=(f-end)/24.
    # Before departure each person waits with both feet down, in double support.
    # Reach full speed at the cut to the close camera.
    start=((-.46,.04,.54)[j]-.421*j)*(PERIOD+.051*j)
    return start*(1.-max(0.,1.-t/(2.*start))**2)


def bridge(s,d,side=0.):
    """Interpolate the twelve physical planks, including the second, descending half."""
    t=max(0.,min(1.,d/SPAN))
    j=min(11,int(t*12))
    q=t*12-j
    h=.87+.38*t+.54*((1.-q)*sin(pi*j/12)+q*sin(pi*(j+1)/12))
    return V((s*(10.76-6.26*t)+2.03*side/SPAN,.08+2.03*t+s*6.26*side/SPAN,h))


def step(s,j,seconds,sign):
    period=PERIOD+.051*j
    phase=(seconds/period+.421*j+(sign==1)*.5)
    speed=WALK/DURATION
    travel=phase-floor(phase)
    # A foot stays on one exact plank for .56 cycles. Its next footprint is one stride ahead.
    stance=seconds+period*(.276-travel)
    lift=ease((travel-.56)/.44)
    z=.087*sin(pi*lift)
    t=stance+period*lift
    d=(2.599-1.047*j)+t*speed
    offset=.087*sign+.06*(j-1)
    p=bridge(s,d,offset)+Z*z
    slope=atan2(bridge(s,d+.004).z-bridge(s,d-.004).z,.008)
    return p,-slope-.177*sin(TWO*lift),z


def shoes(sc,m,g,s,j,rot):
    for sign in (-1,1):
        k=Mesh()
        for r,y,z,sx,sy,sz,col in ((0.,-.03,.024,.048,.119,.021,'ink'),
                (0.,-.025,.054,.049,.114,.045,'wine'),(.007,-.123,.068,.043,.051,.042,'red')):
            k.ball((r*sign,y,z),(sx,sy,sz),m[col],11,6)
        thread(k,bez([(0,-.119,.064),(0,-.149,.093),(0,-.153,.115),(0,-.119,.119)],5),
               .014,m['plum'],m['gold'],X)
        k.tube([(0,0,.051),(0,.011,.235),(0,.031,.433)],[.036,.051,.065],m['jade'],9)
        ob=k.finish('履 · 步过虹桥',g,center=False)
        ob['dh_motion']=1
        ob['dh_bridge_foot']=[s,j,sign]
        for f in range(1,sc.frame_end+1):
            t=passage(sc['dh_shot'],f,sc.frame_end,j)
            p,pitch,h=step(s,j,t,sign)
            ob.location=p
            ob.rotation_euler=(pitch,0.,rot)
            ob.keyframe_insert('location',frame=f)
            ob.keyframe_insert('rotation_euler',frame=f)


def streamer(sc,g,m,hue,side,j,root):
    k=Mesh()
    rows=[]
    for i in range(22):
        t=i/21.
        q=V((side*(.166+.106*sin(t*5.89+j)),.019+.812*t,
             .544-.56*t-.14*sin(3.211*t)+.091*sin(8.211*t+.902*j)))
        width=(.058+.027*sin(3.*t+j))*(1.-.884*t**7)
        u=Z*cos(t*5.03)+X*sin(t*5.03)
        rows.append([q+w*width*u for w in (-1.,-.792,.574,.844,1.)])
    for i,c in enumerate(('wine',hue,'sun','brown')):
        k.strip([row[i:i+2] for row in rows],m[c],smooth=True)
    path(k,[row[0] for row in rows],.006,m['ink'],.51)
    ob=k.finish('后帛 · 随行',g,center=False)
    ob.parent=root
    ob['dh_motion']=1
    basis=ob.shape_key_add(name='静',from_mix=False)
    arr=np.empty(len(basis.data)*3,'f')
    basis.data.foreach_get('co',arr)
    a=arr.reshape(-1,3)
    weight=np.maximum(a[:,1]-.019,0.)**1.3
    for label,shift in (('拂',0.),('收',pi*.5)):
        pts=a.copy()
        pts[:,2]+=weight*np.sin(5.634*a[:,1]-shift)*.162
        pts[:,0]+=weight*np.cos(5.634*a[:,1]-shift)*.081
        key=ob.shape_key_add(name=label,from_mix=False)
        key.slider_min=-1.
        key.data.foreach_set('co',pts.ravel())
        for f in frames(sc):
            time=(f-(sc.frame_end if sc['dh_shot']=='pond' else 1))/24.
            key.value=cos(2.184*time+shift+j+side*.811)
            key.keyframe_insert('value',frame=f)


def parasol(k,m,s):
    p=V((.23*s,-.204,1.327))
    k.rod(p,p-1.064*Z,.016,m['brown'],9)
    k.rod(p-X*.014*s,p-X*.014*s-1.036*Z,.004,m['gold'],6)
    for i in range(14):
        rows=[]
        for a in range(5):
            u=a/4
            theta=TWO*(i+u)/14
            d=X*cos(theta)+Y*sin(theta)
            rows.append([p+radius*d-Z*(z+.027*t*sin(u*pi))
                         for radius,z,t in ((.014,.0,0.),(.256,.05,.33),(.485,.135,.7),
                                            (.636,.217,1.),(.646,.228,1.),(.654,.259,1.))])
        for l,hue in enumerate((('gold','red','jade','plum','sun') if i%2==0
                                else ('amber','coral','lake','wine','gold'))):
            k.strip([row[l:l+2] for row in rows],m[hue])
        path(k,rows[0],.009,m['gold'])
        path(k,[r[-1] for r in rows],.0087,m['wine'])
        tip=rows[0][-1]
        path(k,[tip,tip-Z*.09,tip-Z*.177],.0048,m['brown'])
        k.ball(tip-Z*.083,.017,m['ivory'],7,4)
        k.ball(tip-Z*.154,(.013,.013,.038),m['red'],7,4)
    k.turn(p,[(.112,0.),(.064,.046),(.02,.081),(.031,.117),(.004,.144)],m['gold'],14)


def fan(k,m,s):
    p=V((.113*s,-.312,.789))
    k.rod(p-Z*.447,p,.012,m['dark'],9)
    u=(X*.912+Y*.538*s).normalized()
    n=u.cross(Z)
    for j,(radius,hue) in enumerate(((.182,'wine'),(.176,'gold'),(.163,'jade'),(.157,'ivory'))):
        disk(k,p+n*(.001*j),u,Z,radius,m[hue],29)
        disk(k,p-n*(.001*j),-u,Z,radius,m[hue],29)
    for v in (n,-n):
        q=p+.005*v
        disk(k,q,u,Z,.114,m['red'],21)
        rosette(k,q+v*.003,u,Z,.098,m)
        for j in range(15):
            a=j*TWO/15
            k.ball(q+.139*(cos(a)*u+sin(a)*Z),.0091,m['green'],6,4)


def offering(k,m,s):
    p=V((0,-.344,.473))
    k.turn(p,[(.039,-.094),(.094,-.046),(.138,-.036),(.178,.011),(.019,.007)],
           m['gold'],15)
    for l,count in enumerate((9,6)):
        for i in range(count):
            theta=i*TWO/count+l*.43
            u=X*cos(theta)+Y*sin(theta)
            v=Z.cross(u)
            rows=[]
            for j in range(8):
                t=j/7
                q=p+u*(.188-.074*l)*t**.84+Z*((.13+l*.108)*t**1.21+.012)
                w=(.075-.023*l)*(sin(pi*t)**.66+.011)
                rows.append([q-w*v,q-Z*.022,q+w*v])
            k.strip(rows[:5],m['peach' if not l else 'rose'])
            k.strip(rows[4:],m['pink' if not l else 'ivory'])
            path(k,[row[0] for row in rows]+[row[-1] for row in rows[-2::-1]],.004,m['wine'],.58)
    k.ball(p+Z*.138,(.059,.059,.081),m['gold'],11,6)


def gift(k,m,s,j,idx):
    for sign in (-1,1):
        if j==0:
            q=V((sign*.084,-.311,.409))
        elif j==1:
            q=V((.23*s,-.205,.555 if s==sign else .319))
        else:
            q=V((.113*s,-.309,.539)) if sign==s else V((-.031*s,-.184,.322))
        p=q+X*sign*.057-Z*.015
        elbow=V((sign*.213,-.091,.309 if j!=1 else .368))
        arm(k,m,idx,sign,elbow,p)
        hand(k,m,p,q)
    if j==0:
        offering(k,m,s)
    elif j==1:
        parasol(k,m,s)


def turn_fan(sc,m,g,s,parent):
    # The whole handle pivots in the holding palm. The rear sleeve and ribbon
    # still follow the elbow instead of the fan.
    k=Mesh()
    fan(k,m,s)
    pivot=V((.113*s,-.312,.539))
    k.v=[tuple(V(v)-pivot) for v in k.v]
    ob=k.finish('团扇 · 听风',g,center=False)
    ob.parent=parent
    ob.location=pivot
    ob['dh_motion']=1
    for f in frames(sc,2):
        t=(f-(sc.frame_end if sc['dh_shot']=='pond' else 1))/24.
        ob.rotation_euler=(.091*sin(t*2.61),-.141*s*cos(t*2.41),s*.519*cos(t*1.97+.6))
        ob.keyframe_insert('rotation_euler',frame=f)


def walk(sc,m,g,s,j):
    idx=j+3*(s>0)
    angle=atan2(2.03,-6.26*s)+pi*.5
    skew=.06*(j-1)
    timing=[(f,passage(sc['dh_shot'],f,sc.frame_end,j)) for f in frames(sc,2)]
    shoes(sc,m,g,s,j,angle)
    k=Mesh()
    main,second,trim,dark=DRESS[idx%6]
    folds=brocade(k,m,[(.112,.297,.348,.071,.061),(.154,.312,.354,.061,.059),
                  (.209,.294,.342,.044,.057),(.434,.231,.25,.018,.062),
                  (.696,.196,.179,.001,.063),(.861,.168,.158,-.014,.042),
                  (1.069,.139,.129,-.019,.024)],main,trim,9,36)
    k.strip(folds[:2],m[dark],True)
    for a in range(0,36,3):
        q=folds[2][a]
        u=V((q.x,q.y-.039,0)).normalized()
        rosette(k,q+u*.016,Z.cross(u),Z,.035,m)
    root=k.finish('彩裙 · '+str(idx),g,center=False)
    root['dh_motion']=1
    root['dh_walker']=[s,j]
    k=Mesh()
    waist(k,m,idx)
    gift(k,m,s,j,idx)
    torso=k.finish(('捧莲','持盖','执扇')[j],g,center=False)
    torso.parent=root
    torso['dh_motion']=1
    if j==2:
        turn_fan(sc,m,g,s,torso)
    streamer(sc,g,m,second,-1,j,torso)
    streamer(sc,g,m,trim,1,j,torso)
    k=Mesh()
    portrait(m,k,idx,sc['dh_shot']=='procession')
    head=k.finish('远听 · '+str(idx),g,center=False)
    head.parent=torso
    head.location=(0.,0.,.755)
    head['dh_motion']=1
    for f,t in timing:
        time=(f-(sc.frame_end if sc['dh_shot']=='pond' else 1))/24.
        glance=ease(-time-.06)
        d=2.599-1.047*j+t/DURATION*WALK
        beat=(t/(PERIOD+.051*j)+.421*j)*TWO
        root.location=bridge(s,d,skew+.024*cos(beat))
        root.rotation_euler=(0.,.017*sin(beat),angle+.041*cos(beat-.32))
        torso.location=(0.,0.,.752+.018*sin(beat*2-.328)+glance*.008*sin(3.2*time+j))
        torso.rotation_euler=(.021*sin(beat*2),.029*cos(beat),-.076*sin(beat-.53))
        head.rotation_euler=(.098*sin(.955*t+j)-.038-glance*(.12+.124*cos(time*.982+j)),
                             .046*sin(beat*.5)+glance*.056*sin(2.05*time),
                             .119*sin(beat*.234)+s*(.412+.299*sin(t*.71-j*.622))+
                             glance*.396*sin(time*.644+.312*j))
        for obj in (root,torso):
            obj.keyframe_insert('location',frame=f)
            obj.keyframe_insert('rotation_euler',frame=f)
        head.keyframe_insert('rotation_euler',frame=f)


def across(sc,m):
    g=group('入乐 · 水廊过客')
    for s in (-1,1):
        for j in (0,1,2):
            walk(sc,m,g,s,j)


def along(sc,g):
    def rail(t):
        a=ease((t-.493)*1.989)
        q=bridge(-1,1.783+t*WALK)
        eye=V((-6.122+3.153*t+.836*a,-4.044+2.16*t,3.638-.798*t-.358*a-.258*sin(pi*t)))
        dest=q+Z*1.071+X*.287
        dest=dest.lerp(V((-3.352,1.462,2.153)),a)
        return eye,dest,-.017*sin(pi*t)
    cam=camera(sc,g,'曲桥 · 捧花入乐',*rail(0.)[:2],38.)
    track(sc,cam,rail,step=3)
