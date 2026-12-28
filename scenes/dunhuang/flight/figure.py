"""Dress, limbs, expressive palm and a lotus brought forward in the wind."""
from math import pi, sin, cos, sqrt, exp
from mathutils import Matrix
from .form import (V, X, Y, Z, TAU, ts, angles, Clay, spline, blend, ramp, clamp, GOLD,
                   LIGHT, HONEY, JADE, TEAL, BLUE, RED, RUBY, CREAM, SKIN)
from . import skin
from .pose import (HIP,WAIST,CHEST,YOKE,NAPE,SKULL,HEAD,OUT,FEMUR,KNEE,ANKLE,TOE,
                   SHOULDER,ELBOW,WRIST,PALM,FLOWER,FRAMES)


def smooth(rows,t):
    """Interpolate a table of sections on the same interval."""
    t=clamp(t)*(len(rows)-1)
    i=min(len(rows)-2,int(t))
    a,b=rows[i:i+2]
    c,d=rows[max(i-1,0)],rows[min(i+2,len(rows)-1)]
    t-=i
    return [u+(v-u)*ramp(t)+t*(1.-t)*.5*((v-w)*(1-t)-(q-u)*t)
            for u,v,w,q in zip(a,b,c,d)]


def mixbone(one,two,t):
    t=clamp(t)
    return [(one,1.-t),(two,t)]


def rosette(clay,p,u,v,r,n=8):
    w=u.cross(v)
    clay.ring(p,u*r,v*r,r*.09,GOLD,sections=n*4,n=6)
    for a in angles(n):
        t=u*cos(a)+v*sin(a)
        clay.oval(p+t*(r*.66)+w*(r*.07),(r*.33,r*.22,r*.15),
                  LIGHT,'gold',n=8,k=5,axes=(t,w.cross(t),w))
    clay.oval(p+w*(r*.13),(r*.39,r*.39,r*.22),JADE,'stone',n=14,k=8,axes=(u,v,w))


def band(clay,p,d,r,width,tint,twist=0.):
    y=Y if abs(d.y)<.93 else X
    u=d.cross(y).normalized()
    v=d.cross(u)
    for j in (-1,1):
        clay.ring(p+d*(width*.52*j),u*r,v*r,.0024,GOLD,sections=28)
    clay.pipe([p+d*s*width for s in (-.53,-.3,.26,.53)],
              [r,r+.003,r+.003,r],tint,'gold',n=28)
    if width>.012:
        for s in angles(14):
            q=p+(r+.0036)*(u*cos(s+twist)+v*sin(s+twist))
            clay.oval(q,.00355,LIGHT,'gold',n=7,k=5)


def dress(group,materials,rig,root):
    body=Clay(mat='silk')
    brocade=Clay(mat='gold')
    neck=Clay('Neck')
    axis=(NAPE-HIP).normalized()
    u=(OUT-axis*OUT.dot(axis)).normalized()
    v=axis.cross(u)
    stations=[
        (HIP-axis*.04,.156,.128), (HIP+axis*.04,.147,.122),
        (WAIST,.129,.101),(WAIST+axis*.061,.12,.095),
        (WAIST+axis*.121-.012*v,.134,.108),(CHEST-axis*.053-.013*v,.15,.122),
        (CHEST-.015*v,.157,.129),(CHEST+axis*.065,.165,.119),
        (YOKE,.18,.103), (YOKE+axis*.033,.152,.084),
        (NAPE,.087,.072), (NAPE+axis*.013,.062,.059)]
    def suit(t,a,extra=0.):
        p,ru,rv=smooth(stations,t)
        ripple=(.0041*sin(a*9+3*t)+.0027*cos(21*a-6*t))*(.77+.21*cos(t*12))
        # The fitted armhole cuts back under the near sleeve. The overfold,
        # pearls and cloth share this change in the section profile.
        armhole=.020*exp(-((t-.613)/.154)**2-(sin((a+.31)*.5)/.341)**2)
        return p+u*((ru+ripple+extra)*cos(a)-armhole)+v*((rv+ripple+extra)*sin(a))
    def weight(t):
        if t<.47:
            return mixbone('Pelvis','Spine',ramp((t-.035)/.36))
        return mixbone('Spine','Heart',ramp((t-.47)/.22))
    def top(j,i):
        t=j/60
        if t<.19:
            return BLUE
        if t<.39:
            return blend('84231a',RED,.5+.39*cos(i*pi/4.-2.*t))
        return blend('db6533','f5b662',.53+.37*cos(i*.32+t*3.))
    body.sheet([[suit(t,a) for a in angles(72)] for t in ts(60)],top,
               bones=[weight(t) for t in ts(60)],loop=True,caps=True)
    # Wrapped woven girdle. Roaming seam, piped border and rosettes.
    def tie(t,a):
        return suit(.233+.125*t+.024*cos(a+.5), a,.009+.0027*sin(t*pi))
    brocade.sheet([[tie(t,a) for a in angles(80)] for t in ts(9)],
                  lambda j,i:TEAL if 1<j<8 else GOLD,'silk',
                  [weight(.233+.125*t) for t in ts(9)],True)
    for t in (0.,1.):
        brocade.bone=weight(.233+.125*t)
        brocade.pipe([tie(t,TAU*v) for v in ts(81)],.0033,GOLD,n=8)
    brocade.bone=weight(.3)
    for a in angles(16):
        rosette(brocade,tie(.5,a),v*cos(a)-u*sin(a),axis,.013 if a>4 else .011,n=6)
    # Crossed overfolds of the narrow upper coat.
    for k in (1,-1):
        def fold(t,s):
            h=.412+.45*t
            a=1.5*pi+k*(1.64*t-.80+.44*s)
            return suit(h,a,.006+.006*(k==1)+.002*sin(pi*s))
        brocade.sheet([[fold(t,s) for s in ts(10)] for t in ts(30)],
                      lambda j,i:(GOLD if i in (0,1,9,10) else RED if i in (2,8) else RUBY),'silk',
                      [weight(.412+.45*t) for t in ts(30)])
    # Jewellery winds around the collar. Front-facing strands drape lower.
    brocade.bone='Heart'
    for i in (0,1,2):
        def chain(a):
            return suit(.934-(.24+i*.061)*max(0.,-sin(a))**1.8,a,.019+.004*i)
        brocade.pipe([chain(t*TAU) for t in ts(88)],.0023,GOLD,n=7)
        for j,a in enumerate(angles(50+5*i)):
            if sin(a)<-.25:
                brocade.oval(chain(a),.005 if i==1 else .0036,LIGHT if j%4 else JADE,'stone',n=8,k=6)
    rosette(brocade,suit(.59,pi*1.5,.034),u,axis,.025)
    collar=Clay('Heart','silk')
    collar.sheet([[suit(.857+s*.093,a,.006) for a in angles(68)] for s in ts(8)],
                 lambda j,i:GOLD if j in (0,1,7,8) else TEAL,loop=True)
    start=YOKE-.026*axis
    end=HEAD-.018*Z
    paths=[start*(1-t)**3+3*NAPE*t*(1-t)**2+3*(SKULL+.004*Y)*t*t*(1-t)+end*t**3
           for t in ts(36)]
    neck.pipe(paths,spline([.074,.058,.049,.046,.039],9),SKIN,n=42,
              bones=[mixbone('Heart','Neck',ramp((t-.19)/.36)) for t in ts(len(paths)-1)])
    clasp=Clay('Spine','gold')
    anchor=V((-.082,-.103,-.018))
    clasp.oval(anchor,(.03,.024,.024),HONEY,n=20,k=14)
    rosette(clasp,anchor-.021*Y,X,Z,.026)
    clasp.finish(group,'持莲 · 结',materials,rig,root)
    for ob,name in ((body,'斜襟'),(brocade,'璎珞与束带'),(collar,'石绿领'),(neck,'颈')):
        ob.finish(group,'持莲 · '+name,materials,rig,root)


def arms(group,materials,rig,root):
    for side in ('R','L'):
        upper,lower,wrist=['Upper.'+side,'Lower.'+side,'Wrist.'+side]
        a,b,c=SHOULDER[side],ELBOW[side],WRIST[side]
        arm=Clay()
        gems=Clay(upper,'gold')
        sleeve=Clay(upper,'silk')
        knots=[(a.lerp(YOKE,.19),.054),(a,.061),(a.lerp(b,.21),.057),
               (a.lerp(b,.56),.047),(a.lerp(b,.78),.04),
               (b.lerp(a,.043).lerp(c,.043),.038),(b.lerp(c,.2),.042),(b.lerp(c,.34),.042),
               (b.lerp(c,.65),.035),(b.lerp(c,.91),.025),(c,.023),
               (c.lerp(PALM[side],.22),.012)]
        rows=[smooth(knots,t) for t in ts(51)]
        arm.pipe([p for p,r in rows],[r for p,r in rows],SKIN,n=42,
                 bones=[mixbone(upper,lower,ramp((t-.375)/.17)) for t in ts(51)])
        # Small lifted cap sleeves with scalloped hems. The wrist is left bare.
        d=(b-a).normalized()
        u=d.cross(Y).normalized()
        v=d.cross(u)
        profile=[(-.047,.045),(-.031,.071),(.034,.078),(.075,.068),(.1,.062),(.14,.078)]
        def cap(t,ang):
            h,r=smooth(profile,t)
            wave=sin(8*ang+t)+.4*cos(12*ang+4*t)
            shoulder=a.lerp(YOKE,.34*(1.-ramp(t/.39)))
            return shoulder+d*(h+t**3*.013*wave)+(u*cos(ang)+v*sin(ang))*(r+.006*wave*t)-Z*(.017*t*t)
        sleeve.sheet([[cap(t,ang) for ang in angles(60)] for t in ts(22)],
                     lambda j,i:GOLD if j in (3,18,22) else RED if j>18 else blend(TEAL,JADE,.42+.37*cos(8*i*TAU/60)),
                     loop=True,caps=True)
        for j in range(8):
            gems.pipe([cap(t,(j+.4)*pi/4) for t in ts(17)],.0013,HONEY,n=5)
        gems.pipe([cap(1.,TAU*t) for t in ts(88)],.002,GOLD)
        band(gems,a.lerp(b,.615),d,.049,.018,GOLD)
        d=(c-b).normalized()
        gems.bone=lower
        for t,r,w,col in ((.772,.034,.011,GOLD),(.825,.032,.016,TEAL),(.879,.029,.010,GOLD)):
            band(gems,b.lerp(c,t),d,r,w,col)
        hand_detail(arm,gems,side)
        finger=PALM[side]+(PALM[side]-WRIST[side]).normalized()*.11
        skin.sculpt(arm,group,'持莲 · 手臂与指 '+side,materials,rig,root,
                    [a,b,c,finger],[upper,lower,wrist],voxel=.00115)
        for ob,name in ((sleeve,'短袖'),(gems,'臂钏')):
            ob.finish(group,'持莲 · '+name+' '+side,materials,rig,root)


def hand_detail(hand,gems,side):
    far=side=='R'
    gems.bone='Wrist.'+side
    p=WRIST[side]
    d=(PALM[side]-p).normalized()
    normal=V((.01,-.261,.965)) if far else V((.13,-.96,-.332))
    span=normal.cross(d).normalized()
    normal=d.cross(span)
    # The two palms have opposite chirality. +z is palmar, the thumb is -y.
    def local(x,y,z):
        return p+d*x+span*((-1 if far else 1)*y)+normal*z
    knuckles=[(-.019,.016,.013),(.012,.026,.018),(.044,.034,.019),
              (.067,.038,.016),(.08,.036,.014),(.089,.031,.010),(.095,.017,.006)]
    rows=[smooth(knuckles,t) for t in ts(17)]
    hand.pipe([local(x,0.,-.004*sin(8*x)) for x,u,v in rows],[(u,v) for x,u,v in rows],
              SKIN,n=24,axis=span)
    for i in range(4):
        y=(i-1.5)*.0176
        length=(.068,.079,.073,.055)[i] if far else (.075,.081,.071,.058)[i]
        x0=(.081,.086,.083,.074)[i]
        curl=([.038,.029,.020,.031] if far else [.009,.001,.017,.023])[i]
        raise_tip=(.002,.001,-.001,-.003)[i]
        def finger(t):
            q=(t*(length+.017)-.017)/length
            arc=(.004,.003,.004,.003)[i]
            s=max(0.,q)
            spread=.49 if far else .26
            return local(x0+q*length,y*(1.+spread*q)+arc*sin(pi*s),
                         raise_tip*ramp(t/.25)+curl*s*s-.003*sin(s*pi))
        pts=[finger(t) for t in ts(16)]
        r=(.0092,.0094,.0086,.0077)[i]
        radii=[r*(.58+.42*ramp(t/.22))*(1.-.34*max(.0,(t-.22)/.78))*
               sqrt(max(.05,1.-ramp((t-.905)/.10))) for t in ts(16)]
        hand.pipe(pts,radii,lambda j,k:blend(SKIN,'e89272',.44*(j/16)**2),n=12)
        tangent=(pts[-1]-pts[-3]).normalized()
        side_axis=normal.cross(tangent).normalized()
        up=tangent.cross(side_axis)
        gems.oval(pts[-2]-up*(r*.56),(.0064,.0043,.0017),'f4b69c','body',n=9,k=6,
                  axes=(tangent,side_axis,up))
        if i==2:
            gems.ring(finger(.373),side_axis*(r+.0007),up*(r+.0007),.00155,GOLD,sections=18)
    # A broad thenar pad blends into the first web before the two phalanges
    # lift out of the hand. Keep the near digit oblique to the camera.
    base=[(.015,-.012,.0),(.032,-.022,.004),(.046,-.033,.008)]
    near=[(.058,-.043,.012),(.072,-.051,.016),
          (.086,-.054,.018),(.098,-.052,.02),(.104,-.049,.021)]
    held=[(.057,-.037,.019),(.071,-.033,.03),
          (.082,-.023,.036),(.088,-.01,.04),(.09,-.002,.04)]
    path=[local(x,y,z) for x,y,z in base+(held if far else near)]
    hand.stroke(path,[.016,.017,.015,.012,.010,.0093,.008,.002],SKIN,n=16,steps=5)
    hand.oval(local(.047,-.023,.005),(.031,.019,.015),SKIN,n=18,k=12,
              axes=(d,span,normal))


def lotus(group,materials,rig,root):
    clay=Clay('Wrist.R','silk')
    clay.stroke([(-.911,-.036,.119),(-.927,-.045,.141),FLOWER],
                [.004,.0033,.0036],TEAL)
    clay.oval(FLOWER-Z*.005,(.034,.033,.015),JADE,'stone',n=22,k=12)
    layers=[[],[],[]]
    for h in range(3):
        for a in angles(9-h):
            p=a+.41*h
            u=X*cos(p)+Y*sin(p)
            v=-X*sin(p)+Y*cos(p)
            def petal(t,s):
                return (FLOWER+u*(.011+(.081-h*.027)*t)
                        + v*((2*s-1)*(.030-h*.004)*sin(t*pi)**.74)
                        + Z*(.003*h+(.037+h*.034)*t**1.85+.012*sin(t*pi)*(2*s-1)**2))
            rows=[[petal(t,s) for s in ts(8)] for t in ts(12)]
            start=len(clay.points)
            clay.sheet(rows,lambda j,i:blend('bc2730',CREAM,.19+.81*sin(pi*(j/12)**.87)**.92))
            clay.pipe([row[-1] for row in rows],.0012,LIGHT,'gold',n=5)
            # Rotate a petal around its base without flattening the vein.
            pivot=FLOWER+u*.011+Z*(.003*h)
            fold=Matrix.Rotation(-(.905,.481,.113)[h],3,v)
            for index in range(start,len(clay.points)):
                p=V(clay.points[index])-pivot
                layers[h].append((index,pivot+fold @ (p-v*p.dot(v)*.32)))
    for a in angles(21):
        u=X*cos(a)+Y*sin(a)
        p=FLOWER+u*.021+Z*(.073+.012*sin(6*a))
        clay.pipe([FLOWER+u*.014,p],.0009,GOLD,'gold',n=5)
        clay.oval(p,.0028,LIGHT,'gold',n=8,k=6)
    ob=clay.finish(group,'持莲 · 初华',materials,rig,root)
    ob.shape_key_add(name='盛开',from_mix=False)
    for n,layer in enumerate(layers):
        key=ob.shape_key_add(name='含苞 · '+('外','中','内')[n],from_mix=False)
        for idx,pt in layer:
            key.data[idx].co=pt
        for f in FRAMES:
            key.value=1.-ramp((f-23.-18.*n)/73.)*ramp((273.-f-11.*n)/54.)
            key.keyframe_insert('value',frame=f)


def legs(group,materials,rig,root):
    for side in ('R','L'):
        thigh,calf,foot=['Thigh.'+side,'Calf.'+side,'Ankle.'+side]
        a,b,c,d=FEMUR[side],KNEE[side],ANKLE[side],TOE[side]
        leg=Clay()
        knots=[(a,.055),(a.lerp(b,.29),.078),(a.lerp(b,.61),.075),
               (a.lerp(b,.9),.059),(b,.056),(b.lerp(c,.13),.051),
               (b.lerp(c,.37),.055),(b.lerp(c,.68),.041),
               (b.lerp(c,.88),.03),(c,.028),(c.lerp(d,.14),.026)]
        rows=[smooth(knots,t) for t in ts(40)]
        leg.pipe([p for p,r in rows],[r for p,r in rows],
                 lambda j,i:TEAL if j<23 else SKIN,n=24,
                 bones=[mixbone(thigh,calf,ramp((t-.31)/.18)) for t in ts(40)])
        jewels=Clay(calf,'gold')
        for t,r in ((.843,.035),(.898,.032)):
            band(jewels,b.lerp(c,t),(c-b).normalized(),r,.009,GOLD)
        jewels.bone=foot
        fwd=(d-c).normalized()
        sidevec=Y-fwd*fwd.dot(Y)
        sidevec.normalize()
        sidevec=(sidevec+fwd.cross(sidevec)*(.48 if side=='L' else -.29)).normalized()
        up=fwd.cross(sidevec)
        def ankle(t,s,h):
            return c+fwd*t+sidevec*s+up*h
        shoe=[(-.034,-.015,.006,.008),(-.025,-.011,.021,.021),
              (.013,-.006,.029,.033),(.056,.003,.028,.027),(.096,.003,.032,.022),
              (.121,-.006,.038,.019),(.141,-.011,.037,.016),(.154,-.014,.027,.009)]
        sections=[smooth(shoe,t) for t in ts(29)]
        leg.pipe([ankle(t,0.,h) for t,h,w,v in sections],[(w,v) for _,_,w,v in sections],
                 SKIN,n=24,axis=sidevec)
        for j in range(5):
            w=(.012,.009,.008,.0073,.0069)[j]
            s=(j-2)*.015*(1 if side=='L' else -1)
            x=.193-.004*j-.013*(j/4)**2
            h=-.015-.005*j/4
            leg.stroke([ankle(.123,s,-.008),ankle(x-.018,s,h),
                        ankle(x-.007,s,h+.001),ankle(x+.001,s,h+.002)],
                       [w*1.18,w*.96,w*.92,w*.21],SKIN,n=10,steps=3)
            jewels.oval(ankle(x-.009,s,h+.001+w*.79),(.0054,w*.55,.0011),
                     'e69c82',n=8,k=5,axes=(fwd,sidevec,up))
        skin.sculpt(leg,group,'持莲 · 足 '+side,materials,rig,root,
                    [a,b,c,d],[thigh,calf,foot],voxel=.00158)
        jewels.finish(group,'持莲 · 足钏 '+side,materials,rig,root)


def sculpt(group,materials,rig,root):
    for fn in (dress,arms,lotus,legs):
        fn(group,materials,rig,root)
