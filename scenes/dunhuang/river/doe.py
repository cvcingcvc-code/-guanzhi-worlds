"""A white doe drinks and lifts her head. All poses are constructed in three dimensions."""
from math import cos,sin,pi
import numpy as np
from .stroke import Mesh,V,X,Y,Z,steps,bands,line,flat


ROOT=V((-.151,9.887,0.))
PALE='fff3cf'
BROWN='794333'
DARK='432d29'
OCHRE='d7924c'
GOLD='e6b166'
MIST='e3b980'


def oval(k,p,forward,side,up,length,width,height,m,n=10):
    rows=[]
    for t in steps(6):
        u=3.124*(t-.5)
        rows.append([p+forward*(length*sin(u))+cos(u)*(side*(width*cos(2*pi*v))+
                         up*(height*sin(2*pi*v))) for v in steps(n)[:-1]])
    k.strip(rows,m,closed=True)


def volume(k,ink,stations,sides,ups,details=False):
    # Outline and the painted relief follow the anatomical axes of each cross section.
    def point(j,t):
        centre,w,h=stations[j]
        return centre+sides[j]*(w*cos(t))+ups[j]*(h*sin(t))
    angles=[2*pi*i/24 for i in range(25)]
    field=[[point(i,t) for i in range(len(stations))] for t in angles]
    pigment=[MIST,PALE,PALE,PALE,PALE,PALE,PALE,PALE,PALE,PALE,PALE,'f5dfa4',
             'ecbf76','e7ac5f','f0c689','fbe8bd','dfac71',MIST,MIST,MIST,'d69458',
             'edb972','eabb78',MIST]
    bands(k,field,[ink(c) for c in pigment])
    for a,w in ((pi*.546,.014),(pi*1.38,.011)):
        line(k,[point(i,a)-sides[i]*.009 for i in range(len(stations))],
             w if details else w*.773,ink(BROWN),a,n=5)
    return point


def still(ink,bank):
    k=Mesh()
    # A tapered flank, higher over the hindquarters. Far limbs are in warmer shade.
    body=[(-.683,.806,.042,.066),(-.629,.781,.124,.157),(-.506,.763,.173,.211),
          (-.397,.766,.189,.223),(-.291,.764,.169,.201),(-.171,.754,.156,.195),
          (-.047,.739,.167,.222),(.111,.733,.175,.224),(.218,.741,.183,.219),
          (.376,.759,.168,.211),(.463,.741,.121,.17),(.519,.743,.049,.068)]
    stations=[(ROOT+V((x,0.,z+.338)),w,h) for x,z,w,h in body]
    point=volume(k,ink,stations,[Y]*len(body),[Z]*len(body),True)
    for i in range(2,9):
        for j in range(2):
            if j and i%2:
                continue
            p=point(i,pi*(1.07+.112*j))-Y*.006
            oval(k,p,X,Y,Z,.023,.009,.02,ink('fff0bf'),7)
    start=ROOT+V((-.621,0.,1.215))
    k.tube([start,start+V((-.097,-.006,-.017)),start+V((-.18,-.028,-.126))],
           [.033,.058,.012],ink('eed39b'),9)
    line(k,[start+Z*.032,start-X*.106+Z*.031,start-X*.181-Z*.122],.013,ink(BROWN))
    # Independently splayed knee, hock, pastern and hoof positions.
    legs=[
        ((-.424,.108,.771),(-.32,.136,.61),(-.559,.15,.34),(-.496,.14,.109),(-.452,.143,.0)),
        ((-.479,-.102,.758),(-.413,-.145,.579),(-.676,-.153,.363),(-.771,-.169,.089),(-.73,-.174,.0)),
        ((.339,.091,.743),(.29,.124,.574),(.322,.144,.364),(.263,.147,.113),(.289,.147,.0)),
        ((.374,-.101,.767),(.385,-.113,.521),(.479,-.142,.374),(.623,-.14,.104),(.657,-.153,.0))]
    feet=[]
    for i,limb in enumerate(legs):
        x=ROOT.x+limb[-1][0]
        y=ROOT.y+limb[-1][1]
        hit,p,_,_=bank.ray_cast(V((x,y,1.4)),-Z)
        assert hit and .24<p.z<.43,(x,y,p)
        feet.append((x,y,p.z))
        pts=[ROOT+V((a,b,c+p.z)) for a,b,c in limb]
        a,b,c,d,e=pts
        far=i%2==0
        side=Y*(1 if far else -1)
        path=[a,a.lerp(b,.547),b,b.lerp(c,.468),c,c.lerp(d,.3),d,d.lerp(e,.5)]
        radii=[.116,.098,.07,.046,.041,.029,.027,.032] if i<2 else [
               .092,.074,.047,.039,.038,.029,.024,.026]
        k.tube(path,radii,ink('c77f49' if far else 'f7dfaa'),9)
        if not far:
            line(k,[q-Y*r*.84-X*r*.561 for q,r in zip(path,radii)],.011,ink(BROWN))
        hoof=e+Z*.025
        k.tube([d,hoof,hoof+X*.063-Z*.009],[.026,.042,.014],ink(DARK),8)
    ob=ink.put(k,'白鹿 · 四蹄立定')
    ob['dh_contact']=list(np.array(feet).flatten())
    k=Mesh()
    for x,y,z in feet:
        row=[V((x-.26+.352*t,y-.042*sin(pi*t),z+.008)) for t in steps(10)]
        flat(k,row,.051,Y,ink('a5693e'))
    ink.put(k,'白鹿 · 蹄影')


def ripple(ink):
    """Two open rings with their centre at the wet tip of the muzzle."""
    for j in range(2):
        k=Mesh()
        for n,c in enumerate(('ede4ae','9cd29f')):
            q=.811-.16*n
            points=[V((q*cos(a),q*sin(a),0.))
                    for a in ((t-.5)*1.306*pi for t in steps(34))]
            line(k,points,.029-.009*n,ink(c),n,n=5)
        ob=ink.put(k,'饮水 · 回漪 '+str(j+1),True)
        for f,r,z in ((1,.164,.012),(38,.524,.012),(79,.819,.011),(92,.938,-.067),(216,.938,-.067)):
            ob.location=V((.866,9.869,z))
            u=r*(1.-.37*j)
            ob.scale=(u,u,1.)
            ob.keyframe_insert('scale',frame=f)
            ob.keyframe_insert('location',frame=f)


def pose(ink,theta,phi,yaw,flick,blink):
    """Rotate a curved neck from the shoulder. The skull and both ears follow their own arcs."""
    k=Mesh()
    base=ROOT+V((.399,0.,1.047))
    f=X*cos(yaw)+Y*sin(yaw)
    side=Y*cos(yaw)-X*sin(yaw)
    tip=base+.812*(f*cos(theta)+Z*sin(theta))
    stations=[]
    ups=[]
    for t in steps(14):
        bow=.078*sin(pi*t)
        rise=f*(-sin(theta))+Z*cos(theta)
        p=base.lerp(tip,t)+rise*bow
        alpha=theta+.31*cos(pi*t)
        w=.061+.096*(1.-t)**2+.024*t**6
        stations.append((p,w,w*.94))
        ups.append(Z*cos(alpha)-f*sin(alpha))
    skin=volume(k,ink,stations,[side]*len(stations),ups)
    line(k,[skin(i,pi*.72)-side*.004 for i in range(1,14)],.009,
         ink('bc7545'),n=4)
    # Round orbital bones taper down into the narrow bridge of the nose.
    f=X*cos(yaw*1.38)+Y*sin(yaw*1.38)
    side=Y*cos(yaw*1.38)-X*sin(yaw*1.38)
    along=f*cos(phi)+Z*sin(phi)
    up=Z*cos(phi)-f*sin(phi)
    section=[(-.087,.036,.03,.026),(-.051,.081,.077,.024),(.013,.101,.118,.013),
             (.073,.105,.119,.004),(.129,.09,.107,-.0),(.185,.085,.091,-.018),
             (.236,.061,.066,-.023),(.329,.049,.054,-.02),(.367,.038,.043,-.014),
             (.388,.026,.037,-.003)]
    head=[(tip+along*q+up*z,w,h) for q,w,h,z in section]
    volume(k,ink,head,[side]*len(head),[up]*len(head))
    oval(k,tip+along*.376+up*.001,along,side,up,.029,.042,.032,ink(DARK))
    for s in (-1.,1.):
        out=side*s
        eye=tip+along*.114+out*.099+up*.019
        oval(k,eye,along,out,up,.038,.012,.023*blink,ink('95472d'))
        oval(k,eye+out*.006+along*.004,along,out,up,.026,.012,.019*blink,ink('2c221f'))
        oval(k,eye+out*.018+along*.012+up*.007,along,out,up,.006,.004,.006*blink,ink('fff6e0'),6)
        line(k,[eye+along*(.111*t-.065)+up*(.014+.019*sin(t*pi))*blink+out*.006
                for t in steps(9)],.008,ink(DARK))
        points=[tip+along*v+out*w+up*h for v,w,h in
                ((.269,.056,-.031),(.313,.05,-.035),(.359,.047,-.027),(.376,.038,-.014))]
        line(k,points,.0061,ink(BROWN))
        # Ears twist independently at the poll.
        ear=tip+out*.056+up*.073-along*.028
        end=ear+out*(.131+.033*flick*s)+Z*(.213+.062*flick*s)-f*(.167-.077*flick*s)
        direction=(end-ear).normalized()
        away=out.cross(direction).normalized()
        if away.dot(f)<.0:
            away=-away
        u=direction.cross(away).normalized()
        length=(end-ear).length
        mid=ear.lerp(end,.513)
        oval(k,mid,direction,u,away,length*.536,.066,.035,ink(BROWN),8)
        oval(k,mid+away*.011,direction,u,away,length*.456,.052,.03,ink(PALE),8)
        oval(k,mid+away*.032,direction,u,away,length*.393,.034,.011,ink('cc7755'),8)
    return k


def build(ink,bank):
    still(ink,bank)
    ripple(ink)
    # Frame, neck pitch, head pitch, horizontal turn, ear movement and eyelid opening.
    poses=((1,-1.031,-1.009,-.013,.0,.97),(37,-1.014,-1.033,-.042,.17,.92),
           (56,-1.031,-1.009,-.016,-.43,.86),(63,-1.011,-1.012,-.015,.81,.94),
           (70,-.856,-.913,-.077,.21,1.),(76,-.566,-.731,-.177,-.36,1.),
           (81,-.208,-.576,-.237,-.14,1.),(86,.193,-.441,-.279,.28,1.),
           (91,.548,-.307,-.316,.64,.91),(96,.841,-.241,-.358,.48,.9),
           (102,.996,-.19,-.396,.29,1.),(111,.96,-.215,-.463,-.35,.93),
           (116,.931,-.207,-.501,.243,.14),(120,.918,-.202,-.546,.64,1.),
           (131,.89,-.203,-.65,.19,1.),(159,.83,-.236,-.76,-.16,.91),
           (216,.71,-.345,-.551,-.34,.91))
    ob=ink.put(pose(ink,*poses[0][1:]),'白鹿 · 饮水闻声',True)
    ob.shape_key_add(name='饮水')
    for i,row in enumerate(poses[1:],1):
        shape=ob.shape_key_add(name='闻声 '+str(row[0]))
        cage=pose(ink,*row[1:])
        assert len(shape.data)==len(cage.v)
        shape.data.foreach_set('co',np.asarray(cage.v,dtype='f').ravel())
        for j in range(i-1,min(i+2,len(poses))):
            shape.value=1. if j==i else 0.
            shape.keyframe_insert('value',frame=poses[j][0])
