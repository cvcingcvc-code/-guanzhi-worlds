"""Crossed lapels, a green sash, bracelets, leggings and bare feet."""
from math import pi,sin,cos,exp
from scipy.interpolate import PchipInterpolator
from .dance import SIDES
from .paint import (V,X,Y,Z,TAU, angles, ts, ramp, blend, lozenges,
                    SKIN,BLUSH,PEACH,BROWN,RUST,RED,LIP,
                    CORAL,TEAL,GREEN,JADE,MINT,LAPIS,SUN,GOLD,PEARL)


def weight(joint,next_joint,t):
    if t < 1.e-5:
        return joint
    if t > .99999:
        return next_joint
    return [(joint,1.-t),(next_joint,t)]


def turn(k,z,rx,ry,tint,stroke=.0028,dy=0.,wiggle=0.):
    k.pipe([(rx*sin(a),dy-ry*cos(a),z+wiggle*cos(2.*a)) for a in angles(42)+[0.]],
           stroke,tint,'ink',n=6,caps=False)


def flower(k,c,u,v,a,petal=GOLD,pistil=RED,d=-Y):
    # Gold leaf lotus, raised centre and a small dot of chalk.
    c=V(c)
    for t in angles(7):
        w=u*cos(t)+v*sin(t)
        x=u*sin(t)-v*cos(t)
        k.oval(c+w*(.62*a),(.217*a,.075*a,.47*a),petal,'gold',n=8,k=5,axes=(x,d,w))
    k.oval(c+d*(.091*a),(.45*a,.11*a,.45*a),BROWN,'ink',n=16,k=6,axes=(u,d,v))
    k.oval(c+d*(.153*a),(.352*a,.094*a,.352*a),pistil,'gold',n=12,k=6,axes=(u,d,v))
    k.oval(c+d*(.22*a),.122*a,SUN,'ink',n=8,k=5)


# Ellipse width, depth and axis shift measured on the back bone.
PROFILE=[
    (-.176,.124,.089, .001),(-.131,.166,.112,.003),(-.086,.174,.115,.009),
    (-.034,.144,.094, .005),(.023,.108,.082, .005),(.08,.101,.077,.003),
    (.141,.114,.084,-.002),(.18,.13,.091,-.005),(.218,.141,.102,-.014),
    (.249,.144,.103,-.011),(.287,.15,.09,-.004),(.316,.177,.082,.0),
    (.34,.153,.073,.002),(.358,.087,.057,.001),(.368,.051,.048,.0),
    (.398,.042,.043,-.001),(.433,.044,.046,-.005),(.467,.052,.048,-.007)]
CUT=PchipInterpolator([r[0] for r in PROFILE],[r[1:] for r in PROFILE])


def contour(a,z,margin=.0):
    w,b,y=map(float,CUT(z))
    return V(((w+margin)*sin(a), y-(b+margin)*cos(a), z))


def bend(z):
    if z<.054:
        return weight('Pelvis','Back',round(12*ramp((z+.126)/.18))/12)
    return weight('Back','Head',round(8*ramp((z-.371)/.084))/8)


def mantle(p):
    k=p.form('Back','silk')
    def cloth(start,end,tint,margin,intervals=10):
        rows,colours,bones=[],[],[]
        for t in ts(intervals):
            row,dye=[],[]
            for a in angles(68):
                z=start(a)*(1.-t)+end(a)*t
                row.append(contour(a,z,margin(a,t)))
                dye.append(tint(a,t))
            rows.append(row)
            colours.append(dye)
            bones.append(bend(row[0].z))
        k.sheet(rows,lambda j,i:colours[j][i],bones=bones,loop=True,caps=False)
    def seam(height,tint,radius,margin,detail=lambda a:0.):
        r=[contour(a,height(a),margin+detail(a)) for a in angles(74)+[0.]]
        k.pipe(r,radius,tint,'ink',n=6,bones=[bend(r[0].z)]*len(r),caps=False)
    # Fully clothed torso and neck.
    cloth(lambda a:-.071,lambda a:.247,
          lambda a,t:blend('9b362c',RED,.57+.4*sin(4.*a+7.*t)),
          lambda a,t:.002*sin(7.*a+2.*t)**2,34)
    k.sheet([[contour(a,.242+.225*t) for a in angles(52)] for t in ts(18)],
            lambda j,i:blend(PEACH,SKIN,ramp((j-4)/7.)),'body',
            bones=[bend(.242+.225*t) for t in ts(18)],loop=True,caps=True)
    # Cross-folded lapel on a close jacket. The dark border takes the turn first.
    neckline=lambda a:.355-.046*max(0.,cos(a))**2+.005*sin(a)
    cloth(lambda a:.064,neckline,lambda a,t:blend(RED,CORAL,.22+.41*sin(4*a-3*t)**2),
          lambda a,t:.007+(.002+.002*sin(pi*t))*cos(a*6.-t*3.),25)
    for r,c,d in ((.009,BROWN,.008),(.0067,GOLD,.012),(.0041,TEAL,.016),(.0018,PEARL,.02)):
        seam(neckline,c,r,d)
    for s in (-1,1):
        v=ts(44)
        line=[contour(s*(1.28-2.58*t),.302-.249*t,.013+.004*(s==1)) for t in v]
        k.pipe(line,.012,BROWN,'ink',n=7)
        k.pipe([a-Y*.004 for a in line],.009,SUN,'gold',n=7)
        k.pipe([a-Y*.009 for a in line],.0059,TEAL,'silk',n=6)
    # A bib of coral beads over the crossed bands.
    def bead(a):
        z=.364-.103*max(cos(a),0.)**1.55
        return contour(a,z,.027)
    parts=[bead(a) for a in angles(72)+[0.]]
    k.pipe(parts,.0061,BROWN,'ink',n=7,caps=False)
    for a in angles(46):
        k.oval(bead(a),.0096,GOLD if abs(sin(23*a*.5))>.95 else LIP,'gold',n=8,k=6)
    centre=bead(0)-Y*.009-Z*.014
    flower(k,centre,X,Z,.037,SUN,JADE)
    lozenges(k,centre-Z*.053,X,Z,.013,.022,JADE,BROWN,radius=.00119)
    # Cinnabar and gold delineate the turn from jaw to shoulder.
    for z,width,tint in ((.378,.0049,BROWN),(.378,.003,GOLD),(.386,.002,RED)):
        row=[contour(a,z-.009*max(0.,cos(a))**2,.002+(.003 if tint==GOLD else .0))
             for a in angles(51)+[0.]]
        k.pipe(row,width,tint,'ink',n=6,caps=False,bones=[bend(z)]*len(row))
    k.bone=bend(.371)
    lozenges(k,(0,-.06,.359),X,Z,.0093,.0147,RED,GOLD,radius=.0017)
    k.bone='Back'
    # An overlapping sash covers the seam at the top of the dress.
    def high(a):
        return .123-.047*cos(a-.11)+.014*sin(2*a+.76)
    def low(a):
        return -.033-.029*cos(a-.37)-.017*sin(3*a)
    cloth(low,high,lambda a,t:blend(TEAL,JADE,.24+.62*t+.116*sin(13*a+7*t)),
          lambda a,t:.023+.004*sin(7*a+1.56*t)**2,18)
    for z in [high,low]:
        for r,c,d in ((.012,LAPIS,.025),(.0079,SUN,.03),(.0032,BROWN,.036)):
            seam(z,c,r,d)
    for i in range(3):
        path=lambda a:high(a)-.033-.0134*i+.01*sin(3.*a+i*.46)
        seam(path, MINT if i==0 else TEAL,.00231,.0279)
    k.bone=bend(.046)
    k.oval((.008,-.115,.034),(.044,.018,.041),BROWN,'ink')
    flower(k,(.008,-.136,.034),X,Z,.041,GOLD,RED)
    p.finish(k,'交领与束腰')


def arms(p,side):
    def skin(name,rings,hue=SKIN):
        k=p.form(name+'.'+side)
        path=[[V((rx*sin(a),y-ry*cos(a),z)) for a in angles(32)] for z,rx,ry,y in rings]
        k.sheet(path,lambda j,i:blend(hue,PEACH,.27+.26*cos(TAU*i/32)),loop=True,caps=True)
        return k
    k=skin('Upper',[(.047,.019,.024,0.),(.03,.047,.049,0.),(.003,.058,.056,0.),
                    (-.054,.054,.051,0.),(-.118,.049,.046,0.),(-.174,.047,.041,0.),
                    (-.206,.044,.041,0.),(-.25,.034,.035,0.),
                    (-.274,.034,.032,0.),(-.298,.02,.022,0.)])
    # Short sleeve, folded cuff and the gold band around the upper arm.
    rows=[]
    for j,(z,r) in enumerate([(.051,.011),(.037,.049),(.005,.067),(-.046,.068),
                              (-.075,.071),(-.112,.063),(-.126,.056)]):
        rows.append([V(((r+.004*cos(a*8))*sin(a),-(r+.004*cos(a*8))*cos(a),z)) for a in angles(40)])
    k.sheet(rows,lambda j,i:blend(LAPIS,GREEN,.63+.27*sin(i*pi*.4)),'silk',loop=True,caps=True)
    for z,rad,r,tint in ((-.097,.066,.0043,JADE),(-.119,.059,.011,BROWN),
                         (-.12,.064,.0073,GOLD),(-.132,.054,.005,RED),
                         (-.16,.046,.0058,RED),(-.169,.046,.0043,GOLD)):
        turn(k,z,rad,rad,tint,r)
    for a in angles(13):
        k.oval((.064*sin(a),-.064*cos(a),-.118),.0059,SUN,'gold',n=8,k=5)
    k.oval((0.,-.066,-.067),(.029,.007,.029),LAPIS,'ink',n=14,k=8)
    flower(k,(0.,-.074,-.067),X,Z,.023,SUN,RED)
    for j in range(2):
        trim=[]
        for a in angles(80)+[0.]:
            radius=.0682+.004*cos(a*8)
            trim.append((radius*sin(a),-radius*cos(a),-.017-.007*j))
        k.pipe(trim,.00219,TEAL if j else GOLD,'ink',n=6,caps=False)
    p.finish(k,'臂钏 '+side)
    b=skin('Lower',[(.027,.019,.018,.0),(.019,.030,.031,.0),(.001,.035,.036,.0),
                    (-.045,.043,.04,.0),(-.069,.044,.04,.0),(-.109,.039,.034,.0),
                    (-.146,.033,.029,.0),(-.19,.027,.025,.0),(-.219,.026,.023,.0),
                    (-.248,.026,.022,.0),(-.26,.019,.017,.0)])
    for z,r,c in ((-.193,.005,GOLD),(-.208,.009,BROWN),(-.21,.006,RED),(-.221,.005,SUN)):
        turn(b,z,.027+(.004 if c==RED else .0),.025+(.004 if c==RED else .0),c,r)
    p.finish(b,'皓腕 '+side)


def leggings(p,side):
    # The covered thigh is carried by the pleated dress. Only the lower leg
    # and its cuff need a second, independently moving surface below the hem.
    b=p.form('Calf.'+side,'silk')
    bands=[(-.023,.024),(-.038,.042),(-.049,.052),(-.066,.056),(-.117,.059),
           (-.145,.058),(-.211,.053),(-.252,.045),(-.285,.04),(-.305,.036),(-.32,.032)]
    b.sheet([[(r*sin(a),-r*cos(a)+.013*sin(-z*8),z) for a in angles(32)] for z,r in bands],
            lambda j,i:blend(TEAL,JADE,.66+.18*sin(i*.89+j*.36)),loop=True,caps=True)
    for z,rad,dy,c,stroke in ((-.054,.053,.003,TEAL,.009),(-.067,.056,.005,GOLD,.0046),
                               (-.078,.057,.005,BROWN,.005),(-.089,.059,.007,RED,.006),
                               (-.279,.04,.01,SUN,.005),(-.296,.04,.01,LAPIS,.0117),
                               (-.3,.045,.01,GOLD,.006),(-.312,.038,.009,RUST,.0057)):
        turn(b,z,rad,rad,c,stroke,dy)
    for j in range(2):
        y=-.047+.007*j
        z=-.13-.088*j
        flower(b,(0,y-.005,z),X,Z,.036-.006*j,SUN,RED)
    b.oval((0.,.002,-.342),(.031,.032,.063),SKIN,'body',n=20,k=12)
    turn(b,-.344,.032,.034,GOLD,.005,.003)
    p.finish(b,'宝花行缠 '+side)


def feet(p,s,side):
    k=p.form('Foot.'+side)
    # The ball at y=0 is the pivot. The inner arch rises first.
    shape=[(-.021,.023,.017,.025),(-.011,.04,.009,.034),
           (0,.047,.0,.042),(.022,.048,.002,.052),(.046,.044,.008,.061),
           (.069,.036,.012,.069),(.09,.031,.011,.078),(.111,.031,.003,.089),
           (.135,.034,.0,.095),(.154,.031,.001,.082),(.168,.024,.008,.061),
           (.173,.014,.021,.046)]
    rows=[]
    for y,w,lo,hi in shape:
        row=[]
        for a in angles(32):
            med=exp(-((y-.061)/.031)**2)*ramp(-s*sin(a))*.018
            z=(hi+lo+med-(hi-lo-med)*cos(a))*.5
            row.append((w*sin(a)-s*.004*cos(y*19),y,z))
        rows.append(row)
    k.sheet(rows,lambda j,i:blend(SKIN,BLUSH,.15+.13*cos(TAU*i/32)),loop=True,caps=True)
    k.oval((.0,.133,.08),(.032,.033,.03),SKIN)
    p.finish(k,'足弓 '+side)
    d=p.form('Toe.'+side)
    for i in range(5):
        x=s*(-.036+.0192*i-.00083*i*i)
        y=-.043-.004*sin(i*pi*.64)+.005*i
        r=.01064-.00106*i
        d.stroke([(x,.002,.018),(x,-.02,.014),(x,y,.0116),(x+s*.001,y-r*.82,.011)],
                 [1.07*r,1.02*r,.93*r,.0044],SKIN,steps=3,n=10)
        d.oval((x,y-.0015,.0115+.886*r),(.62*r,.65*r,.0018),PEACH,'ink',n=7,k=5)
    p.finish(d,'点趾 '+side)


def build(p):
    mantle(p)
    for s,side in SIDES:
        arms(p,side)
        leggings(p,side)
        feet(p,s,side)
