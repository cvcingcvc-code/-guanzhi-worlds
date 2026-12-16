"""Cantilevered living galleries with posts on the bay joints, borne by masonry feet."""
from math import pi,cos,sin
from meshkit import Mesh,V,X,Y,Z,TAU


def stations(b):
    n=3 if b.w<6.78 else 4
    return [(j-n/2)*(b.w-.406)/n for j in range(n+1)]


def brackets(k,m,p,s):
    for j,(dx,drop,w,h) in enumerate(((.058,.307,.124,.087),(.093,.223,.197,.087),
                                      (.154,.149,.272,.078),(.207,.077,.422,.098))):
        k.block(p+X*(dx*s)-Z*drop,(w,.142,h),m['panel'] if j%2 else m['stile'])
    path=[p+s*X*(.086+.249*t)-Z*(.329-.221*t**.583)-Y*.078 for t in [i/13 for i in range(14)]]
    k.tube(path,.012,m['lath'],7)
    k.ball(path[8]+Z*.022,(.036,.018,.034),m['panel'],9,5)


def gallery(b,g,m):
    k,rail,joist=Mesh(),Mesh(),Mesh()
    near=-b.jetty-b.gallery*.77
    level=b.split
    top=b.height(.5*b.depth-near)-.135
    xx=stations(b)
    for z,h,w,mat in [(level-.127,.209,b.w+.277,'stile'),(level-.027,.081,b.w+.271,'panel')]:
        k.block((0,near*.5,z),(w,-near+.34,h),m[mat])
    for z,height,d,key in [(level-.145,.128,.182,'umber'),(level-.231,.069,.158,'panel'),
                           (top-.104,.194,.151,'stile'),(top-.21,.062,.181,'lath')]:
        k.block((0,near-.046,z),(b.w+.282,d,height),m[key])
    for i,x in enumerate(xx):
        # Separate taper and foot plate. The column sits clear of the doorway.
        a=V((x,near,b.floor+.145))
        c=V((x,near,top+.031))
        k.rod(a,c,(.095,.074),m['timber'],14)
        k.rod(a-Z*.033,a+Z*.118,.108,m['oil'],14)
        k.rod(a+Z*.092,a+Z*.117,.111,m['hinge'],14)
        k.block((x,near,level+.697),(.156,.166,.086),m['panel'])
        for z in (level-.267,top-.247):
            for s in [-1,1]:
                if 0<=i+s<len(xx):brackets(joist,m,V((x,near,z)),s)
        for z in (level-.26,top-.269):
            k.block((x,(near+.042)*.5,z),(.158,.481-near,.152),m['stile'])
        if i==0:continue
        left=xx[i-1]
        w=x-left
        for z,d,h,mat in [(.17,.073,.069,'stile'),(.719,.098,.077,'panel'),(.638,.047,.034,'stile')]:
            rail.block((x-w*.5,near,level+z),(w-.127,d,h),m[mat])
        for j in range(1,8):
            px=left+j*w/8
            if j%2 or b.i%2:rail.block((px,near,level+.407),(.039,.047,.463),m['stile'])
            else:
                path=[V((px+cos(pi*t/2)*w*.124,near,level+.406+sin(pi*t/2)*.225)) for t in range(5)]
                rail.tube(path,.018,m['panel'],6)
    for j in range(round(b.w/.316)):
        x=-b.w/2+.151+j*.316
        joist.block((x,near*.5,level-.223),(.055,-near+.325,.116),m['panel'])
    b.fit(joist,'撑木、牛腿与搁栅',g,.0035)
    b.fit(k,'悬廊梁柱',g,.005)
    b.fit(rail,'长栏',g,.0032)
