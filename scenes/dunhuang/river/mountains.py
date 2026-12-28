"""Volumetric folded rock. Each lifted crest and its mineral bands share a profile."""
from math import pi,cos,sin
from random import Random
from scipy.interpolate import PchipInterpolator
from .stroke import Mesh,V,X,Y,Z,steps,bands,line

# Lining, two widths of unpainted face, lower slope, crown, eyebrow, back slope.
FAMILY = (
    ('78533e','d19c62','f5e6c1','b7d1ac','569c85','247867','154e51','799f84'),
    ('614840','ba8556','f0ddb1','a5c2ab','548e91','286676','223e58','527880'),
    ('823b2d','c8784b','f0cc8f','e09659','bc553d','923b2b','632f2b','b66245'),
    ('675540','c99960','eeebcd','b0d1af','72b496','3a907b','17535c','48776b'),
)


def crest(k,ink,seed,x,y,z,w,d,h,yaw,style,haze,low=False):
    g=Random(seed)
    m=[ink(c,haze) for c in FAMILY[style]]
    along=V((cos(yaw),sin(yaw),0.))
    inward=V((-sin(yaw),cos(yaw),0.))
    mid=V((x,y,z))
    # Draw an asymmetric skyline with one shoulder and a bent, rounded summit.
    styles=[
        [.012,.079,.136,.347,.414,.652,.964,1.,.869,.571,.456,.239,.19,.066,.005],
        [.011,.034,.071,.126,.252,.304,.63,.69,.608,.891,1.,.911,.452,.076,.009],
        [.004,.237,.591,.912,.973,.926,.674,.427,.341,.399,.319,.24,.117,.032,.002],
        [.004,.069,.086,.241,.644,.699,.843,.966,.974,.95,.704,.308,.179,.061,.009],
        [.005,.139,.213,.248,.364,.52,.673,.712,.931,1.,.943,.674,.649,.291,.001],
        [.003,.113,.478,.562,.414,.617,.789,.849,.931,.874,.581,.473,.217,.162,.006]]
    profile=styles[seed%len(styles)]
    if low:
        profile=[.014,.105,.247,.431,.552,.693,.674,.926,1.,.936,.653,.517,.342,.171,.002]
    profile=[v*g.uniform(.948,1.046) for v in profile]
    if g.random()<.5:
        profile.reverse()
    apex=PchipInterpolator(steps(len(profile)-1),profile)
    a=g.uniform(0.,6.28)
    bend=g.uniform(-.45,.45)
    shift=g.uniform(-.17,.17)
    def at(u,t):
        # The crest runs left to right. t runs from the foot to the crest and back.
        s=1.-abs(t-1.)
        q=2.*u-1.
        sweep=sin(pi*u)
        rise=s**.88*(1.+.063*sin(6.18*s+1.43)*sin(pi*s))
        ripple=(.037*cos(16.1*u+a)+.012*cos(39.2*u+1.3*a))*sin(pi*s)
        height=h*float(apex(u))*(rise+ripple)
        dx=q*(1.-.132*s)+sweep*(bend*s+.063*sin(6.28*s+.93*a)*sin(pi*s))
        dy=(t-1.)*(.65+.35*sweep)+.13*sin(9.17*u+a)+shift*q+.08*sin(4.*t+7.2*u)
        return mid+along*(w*dx)+inward*(d*dy)+Z*height
    # Deliberately vary the depth of the unpainted cliff face under the green cap.
    stop=.29 if low else g.uniform(.24,.63)
    def lane(u,v):
        wiggle=(.102*sin(8.1*u+a)+.054*cos(17.1*u+.73*a))*sin(pi*v)
        return at(u,v+wiggle)
    arc=steps(52 if haze<.2 else 36)
    vs=(0.,.063,.17,stop,stop+.072,.823,.928,.984,1.,1.154,1.457,2.)
    colours=(3,4,4,3,4,5,4,6,5,7,7) if low else (1,3,2,3,4,5,4,6,5,7,7)
    slices=[0.]
    paints=[]
    for v,i in zip(vs[1:],colours):
        t0=slices[-1]
        count=max(1,round((v-t0)*(16 if v<=1 and haze<.4 else 3)))
        for j in range(1,count+1):
            slices.append(t0+(v-t0)*j/count)
            paints.append(m[i])
    bands(k,[[lane(u,t) for u in arc] for t in slices],paints)
    thin=max(.021,min(.088,w*.0073))
    for i,(v,j,r) in enumerate(((1.,0,1.37),(.928,1,1.17),(stop,0,.96))):
        line(k,[lane(u,v)+Z*thin*.31 for u in arc],thin*r,m[j],a+i,end=.42)
    # The veins turn at the base. They follow the cliff in depth and never face the camera.
    if haze<.46:
        for i in range(g.randrange(3,6)):
            u0=.156+i*.143+g.uniform(-.039,.044)
            t0=g.uniform(.1,.36)
            t1=g.uniform(.63,.867)
            pts=[]
            for v in steps(19):
                u=u0+.049*sin(3.8*v+a)+.087*v+.017*sin(8.62*v)
                pts.append(lane(u,t0+v*(t1-t0))-inward*thin*.91)
            line(k,pts,thin*g.uniform(.83,1.51),m[(0,4,1,5)[i%4]],phase=a+i)
        for i in range(2):
            x0=.067+i*.117+g.random()*.13
            t0=.612-.102*i
            pts=[lane(x0+.453*t,t0+.129*sin(pi*t)-.245*t)-inward*thin*.87 for t in steps(33)]
            line(k,pts,thin*.97,m[1 if i else 2],phase=seed+i)
    if haze<=.14 and style!=2:
        # Groups of small pointed shrubs follow the rising skyline, as in the spring hills.
        for start in (8,33):
            if g.random()<.3:
                continue
            for j in range(g.randint(3,6)):
                u=arc[start+j*2]
                root=lane(u,1.)-Z*.041
                size=g.uniform(.31,.814)
                lean=g.uniform(-.24,.38)
                levels=((.0,.011),(.19,.167),(.39,.225),(.64,.146),(.816,.128),(1.,.007))
                for side in (-1.,1.):
                    rows=[]
                    for z,r in levels:
                        sprig=root+Z*(z*size)+along*(z*lean*size)
                        radius=r*size
                        rows.append([sprig-inward*radius*.676,sprig+along*(side*radius),
                                     sprig+inward*radius*.58])
                    k.strip(rows,m[5 if side>0 else 6])
                line(k,[root,root+Z*size*.36-inward*size*.159,
                        root+Z*size*.889+along*lean*size],.014,m[1])


def build(ink):
    rng=Random(217)
    # Distant scarp, intermediate blue-green ranges and two diverging river banks.
    for j,(distance,n,radius,haze) in enumerate(((71,13,46,.58),(47,12,38,.34))):
        k=Mesh()
        for i in range(n):
            x=radius*(2*i/(n-1)-1.)
            height=rng.uniform(6.,16.)+(3. if x<0 else -.67)*j
            if abs(x)<10.:
                height*=.355
            if 9.<x<23. and j==1:
                height*=.628
            crest(k,ink,217+i+j*31,x,distance+rng.uniform(-2.,2.),-.9,
                  rng.uniform(7.,12.),rng.uniform(4.,6.2),height,rng.uniform(-.5,.5),
                  (1,0,3,1,3,0)[i%6],haze)
        ink.put(k,('烟岚 · 远岭','石青 · 中岭')[j])
    k=Mesh()
    for sign in (-1.,1.):
        for j,y in enumerate((-8.,4.,15.,24.,35.)):
            x=sign*rng.uniform(16.8,19.4)
            crest(k,ink,round(123+41*sign+j),x,y,-.8,8.,6.8,rng.uniform(5.,13.1),
                  -sign*.948,(1,0,1,0,3)[j],.14)
    ink.put(k,'黛石 · 侧壁')
    k=Mesh()
    for j,rock in enumerate((
        (-11.8,-2.,8.2,3.8,6.9,.52,0,False),
        (4.2,-3.5,5.,3.8,3.8,-1.01,2,False),
        (-6.1,7.1,5.2,3.1,3.5,.82,3,True),
        (11.4,7.,6.2,3.,8.8,-1.19,0,False),
        (-7.3,15.,7.9,3.,7.3,.874,1,False),
        (13.2,16.2,6.7,3.52,4.18,-1.24,2,True),
        (-12.5,22.,6.74,4.1,5.3,.75,3,True),
        (12.3,24.2,5.5,3.9,6.2,-.78,3,False),
        (-16.,32.,8.4,5.4,11.5,.32,0,False),
        (16.,33.,8.1,5.6,7.3,-.54,1,False),
    )):
        x,y,w,d,h,a,c,small=rock
        crest(k,ink,104+j,x,y,-.36,w,d,h,a,c,0.,small)
    ink.put(k,'折峰 · 近岩')
