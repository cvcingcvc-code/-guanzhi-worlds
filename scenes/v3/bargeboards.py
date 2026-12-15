"""Flush-panel gable infill and independent painted frame at five gate structures."""
from math import sin, cos, pi
from meshkit import bpy, V, Z, Mesh, group, TAU
from roof import Pitch, rosette, solid_strip
from gatehouse import pieces


def detail(g,w,d,h,rise,sign,variant,fix=False):
    p=Pitch(w,d,h,rise,1 if sign==1 else 3,wing=min(2.04,rise*.235))
    along,normal=p.along,p.out
    width=.52*d
    high=rise*(1-.48**1.61)
    A,B,C=Mesh(),Mesh(),Mesh()
    M=bpy.data.materials
    def at(y,z,x=0):
        return p.pt(y,.48*d,z)+normal*x
    def height(y):
        return rise*((1-abs(y)/d)**1.61-.48**1.61)
    def edge(y):
        return at(y,height(y),.062)
    # A sealed back plane and the inset boards run behind the original mullions.
    for s in (-1,1):
        strips=[]
        for j in range(25):
            y=width*j*s/24
            z=height(y)
            strips.append([at(y,a,b) for a,b in [(-.18,-.21),(-.18,-.092),(z+.037,-.092),(z+.037,-.21)]])
        solid_strip(A,strips if s==1 else strips[::-1],M['绛木'],False)
        for j in range(9):
            rows=[]
            for y in (s*width*(j+.034)/9,s*width*(j+.965)/9):
                hi=max(.025,height(y)-.038)
                rows.append([at(y,z,x) for z,x in [(-.12,-.138),(-.12,-.035),(hi,-.035),(hi,-.138)]])
            solid_strip(A,rows if s==1 else rows[::-1],M['丹砂' if variant!=1 else '朱髹'],False)
        # Bargeboard sits just under the glazed tile edge. Cap its crest with a fine gold line.
        path=[edge(s*width*j/24) for j in range(25)]
        profile=[(-.349,-.178),(-.349,.048),(-.058,.048),(-.058,-.178)]
        solid_strip(B,[[q+Z*z+normal*x for z,x in profile] for q in path],M['石青'],False)
        for z,mat,rad in [(-.305,'泥金',.015),(-.085,'泥金',.019),(-.354,'朱髹',.043)]:
            B.tube([q+Z*z+normal*.061 for q in path],rad,M[mat],8)
        for j in range(14):
            y=s*width*(j+.5)/14
            rosette(C,edge(y)+normal*.051-Z*.195,normal,along,.069,M['泥金'],6)
    B.block(at(0,.256,.083),(.23,2*width-.15,.319),M['石绿'])
    for z in (.119,.373):
        B.rod(at(-width+.21,z,.201),at(width-.21,z,.201),.021,M['泥金'],8)
    # Original drop finial and lotiform relief. Symmetry is restricted to the built frame.
    mid=at(0,high*.557,.132)
    B.block(at(0,high*.527,.073),(.218,.368,high*.834),M['朱髹'])
    C.rod(mid,mid+normal*.134,.63,M['石青'],32)
    for radius,dx,r,mat in [(.608,.135,.033,'泥金'),(.519,.15,.026,'石绿'),(.125,.219,.041,'鎏金')]:
        C.tube([mid+normal*dx+radius*(along*cos(TAU*i/36)+Z*sin(TAU*i/36)) for i in range(37)],r,M[mat],8)
    rosette(C,mid+normal*.139,normal,along,.452,M['泥金'],8)
    C.rod(mid+normal*.173,mid+normal*.282,(.121,.058),M['鎏金'],12)
    if fix:
        # The curls belong to a single plank let into the green lower rail.
        # Beneath the gold, the panel thickness and painted outlines remain legible.
        span=width*.548
        if high<3.42:span-=.114
        for side in (-1,1):
            def point(y,z,x):return at(side*y,z,x)
            # Ends of the plaque follow the falling line of the bargeboard.
            form=[]
            for i in range(25):
                y=.155+(span-.155)*i/24
                top=min(1.27,height(y)-.197,1.424-.376*y/span+.048*cos(y*4))
                form.append([point(y,zz,xx) for zz,xx in [(.367,.031),(.367,.188),(top,.188),(top,.031)]])
            solid_strip(B,form,M['石青'],False)
            for iz in [1,2]:
                C.tube([row[iz]+Z*(.048 if iz==1 else -.044)+normal*.012 for row in form],
                       .018,M['泥金'],6)
            # Taper a branch into volutes of decreasing radius instead of a floating wire.
            vine=[]
            for j in range(38):
                t=j/37
                vine.append(point(.132+t*(span-.195),.765+.11*sin(2.586*pi*t)-t*.186,.203))
            C.tube(vine,[.034-.016*j/37 for j in range(38)],M['泥金'],7)
            for j,(u,h0,r) in enumerate([(.431,.841,.199),(.928,.847,.149),(1.47,.764,.121)]):
                curl=[]
                for k in range(31):
                    t=k/30
                    rr=r*(1-.911*t)
                    a=t*TAU*1.29-.61*pi
                    curl.append(point(u+rr*cos(a),h0+rr*sin(a),.204))
                C.tube(curl,[.026-.015*j/30 for j in range(31)],M['泥金'],7)
                C.rod(curl[-1],curl[-1]+normal*.029,(.036,.023),M['鎏金'],10)
            B.block(point(.155,.756,.218),(.172,.088,.761),M['朱髹'])
            B.rod(point(.155,.376,.311),point(.155,1.115,.311),.021,M['泥金'],8)
            for i in range(1,10):
                C.rod(point(.363*i,.249,.185),point(.363*i,.249,.217),(.036,.019),M['泥金'],8)
        # Inset lotus petals catch light differently at the eave.
        for j in range(12):
            a=TAU*j/12
            u=along*cos(a)+Z*sin(a)
            r=along*sin(a)-Z*cos(a)
            edge=[mid+normal*.153+u*(.383+.065*cos(TAU*k/16))+r*.038*sin(TAU*k/16) for k in range(17)]
            C.tube(edge,.011,M['石绿'],6)
        # A snow lip under the ridge, draped across the external sill.
        from mathutils import noise
        sill=[]
        for i in range(121):
            y=(i/60-1)*(width-.09)
            a=noise.noise((y*3,1,variant))
            b=noise.noise((y*7,2,variant))
            t=(1-abs(y)/width)**.21
            depth=.055+.055*a+.024*b
            sill.append([at(y,.405+z*t*depth,x+.028*b) for x,z in [(0,-.267),(.22,-.27),(.213,.41),(.167,1.13),(.07,1.26),(0,.91)]])
        solid_strip(A,sill,M['snow'])
    else:
        for s in (-1,1):
            for j in range(2):
                base=at(s*(.974+.652*j),.767,.11)
                for k in range(2):
                    r=.296-.092*k
                    axis=r*along
                    C.tube([base+axis*s*(.2*k-.88+cos(i*.184))+
                            Z*(.2*(1-k)+r*sin(i*.184)) for i in range(29)],.024,M['泥金'],7)
    A.finish('山花 · 丹板',g)
    B.finish('山花 · 云绦',g,.007)
    C.finish('山花 · 莲华',g)

def install(fix=False):
    g=group('31 · 山花与博风')
    for variant,(x,y,a,b,height,base) in enumerate([
        (0,-156,38,15,15.15,8.68),(67,-156,18,14,14.3,8.85),(66,-204,16,14,15.2,8.5)]):
        r=height/26.92
        w=a*.5+.875*r
        d=b*.5+.875*r
        positions=[(v,y,0) for v in ([-x,x] if x else [0])]
        for sign in [-1,1]:
            pieces(g,lambda:detail(g,w,d,base+16.22*r,9.38*r,sign,variant,fix),positions,(1,1,1))
