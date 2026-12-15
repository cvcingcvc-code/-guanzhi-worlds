"""Fired sections over the continuous ridge bed, not a single glossy pipe."""
from meshkit import Mesh,V,X,Y,Z,group,sin,cos,pi,TAU
from roof import Pitch


def fit(m):
    g=group('40 · 脊筒分节')
    ring=Mesh()
    trims=Mesh()
    p=Pitch()
    def q(t):return p.pt(p.w-t,t,.268+.444*max(0,1-t/2.7)**2)
    look=V((-1,-1,0)).normalized()
    def arm(t):return (q(t+.002)-q(t-.002)).normalized()
    def radial(t,a,depth=.334,dz=-.093):
        up=arm(t).cross(look)
        return q(t)+Z*dz+depth*(cos(a)*look+sin(a)*up)
    pieces=[]
    t=-.184
    for i in range(16):
        step=.497+.024*sin(i*2.6)
        pieces.append(t)
        t+=step
    # Overlap bead and rebate are different widths, exposing a thin dark seat.
    for k,t in enumerate(pieces):
        def mould(rise,r,shape,key):
            rows=[[radial(t+.675*s,TAU*i/36,r+h,rise) for i in range(36)] for s,h in shape]
            ring.strip(rows,m[key],True,True)
        mould(-.093,.327,[(-.049,-.031),(-.042,.004),(-.026,.012),
                          (-.013,.021),(.028,.02),(.043,.012),(.051,-.028)],'ochre')
        mould(-.093,.327,[(-.022,.011),(-.017,.023),(-.009,.028),(.007,.026),(.012,.009)],'honey')
        mould(.134,.214,[(-.026,-.036),(-.017,.011),(-.01,.016),(.013,.017),(.029,-.02)],'topaz')
        if k==len(pieces)-1:continue
        b=pieces[k+1]
        # A low moulded cloud, its tips following the lateral curve of the hip.
        for side in (-1,1):
            def point(u,v,extra=.0):
                f=(t+b)*.5+u*(b-t)
                return radial(f,v if side==1 else pi-v,.326+extra)
            trace=[(-.364,-.011),(-.298,.073),(-.216,.091),(-.163,.02),(-.091,.078),(-.07,.231),
                   (-.033,.305),(.0,.331),(.036,.304),(.066,.229),(.095,.053),(.156,.009),
                   (.204,.092),(.285,.071),(.363,-.019)]
            for offset in (0,-.093):
                trims.tube([point(u,a+offset) for u,a in trace],
                           [.004+.009*(1-abs(u)/.4) for u,a in trace],m['honey'],7)
            for sign in (-1,1):
                trims.tube([point(sign*(.188+.059*cos(a)),.015+.139*sin(a),.002)
                            for a in [-.346+i*.337 for i in range(16)]],.009,m['honey'],6)
            trims.ball(point(0,.079,.002),.024,m['topaz'],8,5)
    ring.finish('东南角 · 叠合筒口',g)
    trims.finish('东南角 · 卷草压纹',g)
