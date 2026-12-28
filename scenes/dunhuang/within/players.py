"""Musicians seated on individual rugs. A family of light painted heads and brocade garments."""
from math import pi,sin,cos
from .colour import V,X,Y,Z,TWO,Mesh,path,bez,thread,ease,COLOURS
from .court import rosette
from .birds import frames
from ..stage import group,attach
from ..revel.face import front,section,details

COLOURS.update(skin='f1c99e',lip='992d2f',hair='29222a',hairlight='5c3732',henna='9b4c40',
               cheek='eb9d79',carmine='993733',orchid='bd5741',chalk='f8dcba')
DRESS=[('jade','rouge','gold','blue'),('plum','green','sun','red'),
       ('red','blue','sun','jade'),('blue','peach','gold','jade'),
       ('red','malachite','sun','wine'),('lake','amber','gold','red')]


def portrait(m,k,idx,high=False):
    """Reduced analytic sections from the soloist, with individual hair and jewellery."""
    tone=('skin','rose','chalk','skin','rose','chalk')[idx%6]
    hair=m['hair']
    steps=28 if high else 18
    rings=[]
    for i in range(steps+1):
        z=-112.+231.*i/steps
        a,r,b=section(z)
        ring=[]
        for j in range(steps+6):
            theta=TWO*j/(steps+6)
            x,c=r*sin(theta),cos(theta)
            y=.5*(a+b-(b-a)*c)+max(0.,c)*details(x,z)
            ring.append(V((x,y,z))*.001)
        rings.append(ring)
    k.strip(rings,m[tone],True,True)
    for s in (-1,1):
        k.ball((s*.081,-.001,-.017),(.013,.012,.022),m[tone],9,5)
        path(k,bez([(.081*s,-.014,-.028),(.049*s,-.027,-.077),
                    (.112*s,-.019,-.082),(.091*s,.005,-.02)],10),.0029,m['gold'],.19)
        k.ball((.081*s,-.019,-.068),(.006,.007,.011),m['jade'],8,5)
        # Raised eyebrows, narrow smiling eyes, the slightest wash of red beneath.
        ts=[i/10 for i in range(11)]
        brow=[front(s*(13+47*t),18+10*sin(pi*t)-3.2*t+idx%3,2.16) for t in ts]
        path(k,brow,.0045 if high else .0039,hair,.858)
        q=[front(s*(13.1+43*t),-1.7+4.7*sin(pi*t)+5.65*t,2.67) for t in ts]
        path(k,q,.00325 if high else .0027,m['hair'],.657)
        lower=[front(s*(13.1+43*t),-1.7-3.31*sin(pi*t)+5.65*t,2.02) for t in ts]
        if idx%3!=1:
            k.strip(list(zip(q,lower)),m['ivory'])
            k.ball(front(s*31,1.,3.38),(.0061,.003,.0054) if high else (.005,.002,.0048),m['ink'],7,4)
        if high:
            path(k,[front(s*(21+42*t),-10.-7*t,2.07) for t in ts],.0052,m['cheek'],.94)
        path(k,[front(s*(37+19*t),-13.-5.1*t,1.81) for t in ts],.0046,m['cheek'],.96)
        path(k,[front(s*(9+4*t),-29.+sin(pi*t),1.81) for t in ts],.0014,m['henna'],.93)
    k.ball(front(0.,-56.,1.),(.015,.0039,.0067),m['lip'],11,6)
    path(k,[front(x,-54+.018*x*x,4.) for x in range(-17,18,3)],.0013,m['ink'],.93)
    k.ball(front(0.,29.,1.21),(.004,.003,.0071),m['red'],8,5)
    if high:
        for s in (-1,1):
            path(k,[front(s*(1+11*t),35+8*t,2.63) for t in ts],.0031,m['lip'],.96)
        path(k,[front(0,28+22*t,2.6) for t in ts],.0038,m['lip'],.97)
    k.ball((0.,.041,.04),(.101,.089,.104),hair,16,10)
    k.ball((0.,-.005,.083),(.103,.081,.063),hair,16,9)
    for s in (-1,1):
        p=[(.014*s,-.07,.093),(.072*s,-.059,.073),(.09*s,-.029,.04),(.076*s,-.028,-.022)]
        k.tube(p,[.038,.039,.024,.004],hair,9)
        path(k,[V(t)-Y*.021 for t in p],.0029,m['hairlight'],.9)
    for j in range(1+int(idx%3==1)):
        c=V(((-.058 if j else .058) if idx%3==1 else .019*(1-idx%3),
             .055,.156+(.027 if idx%2==0 else .002)))
        k.ball(c,(.064,.062,.077+idx%3*.016),hair,14,9)
        for rr,hue in ((.066,'hairlight'),(.055,'hair'),(.043,'hairlight')):
            path(k,[c+X*(rr*cos(TWO*i/18))+Z*(rr*1.07*sin(TWO*i/18))-Y*.037
                    for i in range(19)],.002,m[hue])
    crown=bez([(-.089,.012,.116),(-.046,-.113,.076),(.047,-.113,.076),(.089,.012,.116)],14)
    path(k,crown,.008,m['gold'])
    for i in (3,7,11):
        c=crown[i]-.008*Y+.018*Z
        k.ball(c,(.022,.014,.02),m[DRESS[idx%6][1]],10,6)
        rosette(k,c-Y*.013,X,Z,.019,m)
    for s in (-1,1):
        a=V((.022*s,.012,.111))
        b=V((.132*s,.052,.167))
        path(k,[a,b],.004,m['amber'])
        k.ball(b,.009,m['gold'])
        path(k,[b,b-Z*.056],.002,m['gold'])
        k.ball(b-Z*.063,(.006,.006,.013),m['red'])


def brocade(k,m,profile,main,trim,pleats,steps=30):
    def ring(z,x,y,dy,fold):
        row=[]
        for j in range(steps):
            a=TWO*j/steps
            w=1.+fold*(sin(pleats*a+z*4.6)+.29*sin(2*pleats*a-z))
            row.append(V((w*x*sin(a),dy-w*y*cos(a),z)))
        return row
    rows=[ring(*section) for section in profile]
    k.strip(rows,m[main],True,True)
    path(k,rows[0]+[rows[0][0]],.008,m[trim])
    path(k,rows[-1]+[rows[-1][0]],.006,m[trim])
    for i in range(0,steps,steps//pleats):
        p=[q[i]+V((q[i].x*.026,q[i].y*.026,0.)) for q in rows]
        path(k,p,.0051,m[trim],.841)
    return rows


def seated(k,m,idx):
    main,second,trim,dark=DRESS[idx%6]
    lower=[(.014,.424,.399,-.155,.048),(.029,.461,.371,-.161,.046),
           (.076,.393,.332,-.179,.067),(.166,.318,.303,-.163,.059),
           (.196,.278,.271,-.109,.038),(.227,.157,.151,-.03,.035),
           (.301,.123,.102,0.,.061)]
    rows=brocade(k,m,lower,main,trim,10,40)
    k.strip(rows[:2],m[dark],True)
    for i in range(-8,9,2):
        a=rows[2][i]
        rosette(k,a+V((.006*a.x,-.011,.009)),X,Z,.023,m)
    k.ball((0.,.04,.136),(.157,.159,.152),m[main],14,7)


def waist(k,m,idx):
    main,second,trim,dark=DRESS[idx%6]
    k.tube([(0,0,.493),(0,0,.741)],[.071,.056],m['skin'],12)
    brocade(k,m,[(.219,.124,.109,0.,.029),(.293,.133,.107,0.,.019),
        (.395,.127,.112,-.012,.009),(.497,.169,.125,-.023,.004),
        (.556,.181,.103,.001,.003),(.583,.122,.081,.007,.004),(.609,.067,.052,0.,.019)],
        second,trim,6)
    for s in (-1,1):
        pts=bez([(.074*s,-.033,.616),(.049*s,-.16,.552),(-.092*s,-.174,.455),
                 (-.137*s,-.058,.345)],10)
        thread(k,pts,.017,m[dark],m[trim],-Y)
        path(k,bez([(.113*s,.029,.589),(.241*s,-.016,.622),
                    (.208*s,.163,.278),(.341*s,.229,.133)],10),.037,m[main],.477,7)
    brocade(k,m,[(.271,.144,.12,0.,.014),(.322,.137,.121,0.,.011),
                 (.379,.151,.137,-.009,.016)],dark,trim,6)
    for j in range(13):
        u=TWO*j/13
        k.ball((.148*sin(u),-.127*cos(u),.315),(.012,.012,.017),m['sun'],7,4)
    necklace=bez([(-.073,-.051,.594),(-.091,-.18,.48),
                  (.091,-.18,.48),(.073,-.051,.594)],19)
    path(k,necklace,.004,m['gold'])
    for p in necklace[2:-1:2]:
        k.ball(p,.008,m['ivory'],7,4)
    k.ball((0.,-.155,.49),(.018,.013,.027),m['jade'],8,5)


def arm(k,m,idx,s,elbow,wrist):
    sleeve=DRESS[idx%6][1]
    start=V((s*.147,0.,.551))
    d=(wrist-elbow).normalized()
    pts=bez([start,start-.066*Z+.06*s*X,elbow-.019*Z,elbow],7)
    pts+=bez([elbow,elbow+d*.086,wrist-d*.129,wrist-d*.073],7)[1:]
    radii=[.066,.075,.076,.079,.081,.082,.083,.082,.086,.092,.097,.099,.096,.077,.07]
    k.tube(pts,radii,m[sleeve],10)
    k.tube(pts[-2:],[.08,.075],m['gold'],10)
    k.rod(wrist-d*.082,wrist-d*.061,.071,m['ink'],10)
    k.tube([wrist-d*.083,wrist],[.038,.024],m['skin'],10)
    k.rod(wrist-d*.029,wrist-d*.02,.035,m['gold'],10)
    # Knotted mantle hangs below the elbow.
    curve=bez([pts[3],elbow+Z*.048,elbow-Z*.184,elbow-Z*.229+X*.044*s],9)
    path(k,curve,.027,m[DRESS[idx%6][3]],.641,7)
    path(k,[p-.018*Y for p in curve],.006,m['sun'],.701)


def hand(k,m,p,w):
    k.tube([p,w],[.026,.034],m['skin'],9)
    k.ball(w,(.041,.024,.027),m['skin'],9,5)
    for j in range(4):
        q=w+X*(j-1.5)*.016
        k.tube([q,q-.018*Y-.012*Z,q-.031*Y-.029*Z],[.0087,.008,.006],m['skin'],6)


def flute(k,m,idx,vertical=False):
    if vertical:
        p=V((.004,-.099,.697))
        u=V((.21,-.532,-.821)).normalized()
        a,b=p,p+.547*u
        hands=(.139,.295)
    else:
        p=V((0,-.093,.703))
        u=V((.982,-.16,.018)).normalized()
        a,b=p-.179*u,p+.535*u
        hands=(.113,.287)
    k.rod(a,b,.018,m['earth'],10)
    k.rod(a+.015*Z,b+.015*Z,.004,m['sun'],6)
    for t,col in ((.013,'ink'),(.038,'gold'),(.33,'plum'),(.347,'gold'),(.917,'red'),(.987,'gold')):
        q=a.lerp(b,t)
        k.rod(q-.007*u,q+.007*u,.021,m[col],9)
    for i in range(7):
        k.ball(p+u*(.076+.042*i)-.015*Y,.006,m['dark'],6,4)
    for j,s in enumerate((-1,1)):
        w=p+u*hands[j]+.007*Y+.014*Z
        q=w+.056*s*X-.034*Z
        elbow=V((.272*s,-.181,.36 if vertical else .51))
        if not vertical:
            q-=Z*.057
            elbow-=Z*.051
        arm(k,m,idx,s,elbow,q)
        hand(k,m,q,w)
    if not vertical:
        path(k,bez([b,b+X*.018-Z*.11,b-X*.084-Z*.154,b-X*.057-Z*.293]),.0134,m['red'],.61)
        k.ball(b-Z*.057,.019,m['jade'])


def drum(k,m,idx):
    centre=V((0.,-.341,.319))
    k.turn(centre,[(.172,-.159),(.19,-.092),(.208,-.049),(.214,0.),
                   (.207,.055),(.19,.096),(.172,.151)],m['red'],20)
    for h,x,c in ((-.147,.177,'wine'),(-.104,.189,'amber'),(0.,.22,'jade'),(.105,.19,'sun'),
                  (.148,.177,'plum'),(.157,.18,'gold'),(.164,.173,'ivory')):
        k.rod(centre+Z*(h-.007),centre+Z*(h+.007),x,m[c],20)
    for j in range(16):
        u=X*cos(TWO*j/16.)+Y*sin(TWO*j/16.)
        path(k,[centre+u*.175-Z*.145,centre+u*.216,centre+u*.175+Z*.153],.004,m['ivory'])
        k.ball(centre+u*.181+Z*.144,.009,m['sun'],6,4)
        if j%2==0:
            rosette(k,centre+u*.221,Z.cross(u),Z,.049,m)
    for s in (-1,1):
        w=V((s*.204,-.234,.593))
        p=w+V((.053*s,.034,-.032))
        arm(k,m,idx,s,V((s*.312,-.121,.356)),p)
        hand(k,m,p,w)
    return centre


def sticks(sc,g,m,parent,idx):
    for s in (-1,1):
        k=Mesh()
        d=V((-s*.143,-.145,-.086))
        k.rod(-d*.313,d,.011,m['brown'],8)
        k.rod(-d*.31,-d*.27,.014,m['amber'],8)
        k.ball(d,.021,m['ink'],10,5)
        ob=k.finish('鼓槌 · '+str(s),g,center=False)
        ob.parent=parent
        ob.location=(s*.204,-.234,.593)
        ob['dh_motion']=1
        for f in frames(sc,2):
            t=(f-1.)/24.
            phase=TWO*(t*.948+.125*idx+.25*s)
            ob.rotation_euler.x=-.256*(1.-cos(phase))
            ob.keyframe_insert('rotation_euler',frame=f)


def pipes(k,m,idx):
    c=V((-.009,-.247,.403))
    k.ball(c,(.117,.081,.093),m['wine'],14,8)
    k.tube([c,c+.037*Z,c+.121*Z],[.099,.126,.07],m['earth'],12)
    thread(k,bez([c+.03*Z,c+Z*.133,c+.136*Y+.239*Z,(0,-.106,.702)]),
           .019,m['ink'],m['gold'],-Y)
    for j in range(11):
        a=-1.42+2.84*j/10
        u=X*sin(a)-Y*cos(a)
        length=.206+.241*abs(sin(a))
        p=c+.085*u+.068*Z
        q=p+Z*length+u*.032
        k.rod(p,q,.012,m['amber' if j%2 else 'sun'],7)
        k.ball(q,.0125,m['ink'],7,4)
        for h in (.18,.87):
            k.rod(p.lerp(q,h),p.lerp(q,h+.029),.013,m['wine'],7)
    for s in (-1,1):
        w=c+.11*X*s+.034*Z
        p=w+.051*s*X+.002*Z
        arm(k,m,idx,s,V((s*.26,-.119,.335)),p)
        hand(k,m,p,w)


def musician(sc,g,m,idx,pos,angle,kind):
    k=Mesh()
    seated(k,m,idx)
    base=k.finish(kind+' · 盘膝',g,center=False)
    base.location=pos
    base.rotation_euler.z=angle
    k=Mesh()
    waist(k,m,idx)
    if kind in ('横笛','箫'):
        flute(k,m,idx,kind=='箫')
    elif kind=='鼓':
        drum(k,m,idx)
    else:
        pipes(k,m,idx)
    torso=k.finish(kind+' · 合奏',g,center=False)
    torso.parent=base
    if kind=='鼓':
        sticks(sc,g,m,torso,idx)
    k=Mesh()
    portrait(m,k,idx,sc['dh_shot']=='procession')
    head=k.finish(kind+' · 倾听',g,center=False)
    head.parent=torso
    head.location=(0.,0.,.755)
    head['dh_motion']=1
    torso['dh_motion']=1
    for f in frames(sc):
        t=(f-1)/24.
        q=(t*.948+.125*idx)*TWO
        nod=sin(q+.71)
        # Winds stay at embouchure. The drummers can answer each other with a turn.
        turn=.14 if kind=='鼓' else .014
        head.rotation_euler=(-.033+turn*.61*nod,.04*cos(q*.23),turn*cos(q*.28+.13*idx))
        head.keyframe_insert('rotation_euler',frame=f)
        torso.rotation_euler=(.035*sin(q-.27),.032*cos(.525*q+.57),.052*cos(q*.394))
        torso.keyframe_insert('rotation_euler',frame=f)


def ensemble(sc,m):
    g=group('乐舞 · 两班六乐伎')
    for j,kind in enumerate(('横笛','鼓','笙','箫','笙','鼓')):
        s=-1 if j<3 else 1
        i=j%3
        musician(sc,g,m,j,(s*(3.557-.34*i),.782+i*1.509,1.287),-s*(.977+.059*i),kind)
