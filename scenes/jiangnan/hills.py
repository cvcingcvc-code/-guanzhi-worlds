"""Folded hills and one original distant octagonal lookout at the second bend."""
from math import cos,sin,pi,exp
from mathutils import noise
from meshkit import Mesh,V,X,Y,Z,TAU,group,bpy
from palette import finish


def horizon(g):
    for i,(origin,peak) in enumerate([(115.,18.73),(172.,35.62),(244.,59.8)]):
        k=Mesh()
        col=[(.087,.148,.109),(.081,.113,.122),(.114,.154,.173)][i]
        mat=finish('横山 · '+str(i),col,.894)
        def point(u,v):
            x=u*origin
            y=origin-v*origin*.227+sin(u*4.74)*6
            z=peak*(.894+.231*sin(u*9.13+i*2.34)+.164*cos(u*14.68-i*2.13))
            def f(s):return noise.noise((x*s,y*s,24.962+4.79*i))
            z*=1+.284*f(.029)+.116*f(.075)+.064*f(.24)+.041*f(.526)
            return x,y,-3.35+z*(1.-v*v)
        k.strip([[point(j/166,k1/14) for j in range(-238,219)] for k1 in range(-14,15)],
                mat,smooth=True)
        k.finish('横山 · 水汽'+str(i),g)


def tower(g):
    wood,cap,frame=Mesh(),Mesh(),Mesh()
    mats=bpy.data.materials
    m=mats['临河杉木']
    tile=mats['小青瓦 · 黛']
    ridge=mats['小青瓦 · 铅']
    lime=mats['石灰白垩']
    paper=mats['虚室'] if '虚室' in mats else mats['纱格 · 1']
    stone=mats['桥石 · 鱼肚']
    base=V((.386,77.94,0.))
    def direction(t):return X*cos(t)+Y*sin(t)
    wood.turn(base,[(5.63,-1.),(5.687,1.11),(5.44,1.417),(4.884,1.617),(4.023,3.34)],stone,8,False)
    for j in range(5):
        floor=2.643+3.728*j-.071*j*j
        h=3.821-.147*j
        z=floor+h-.374
        r=3.146-j*.324
        w=r+1.682-j*.102
        mid=base+Z*floor
        wood.turn(mid,[(r,0),(r,h)],lime,8,False)
        for a,b in [(.129,.151),(.49,.057),(h-.3,.138),(h-.61,.145)]:
            wood.turn(mid,[(r+.027,a),(r+.097,a),(r+.097,a+b),(r+.026,a+b)],m,8,False)
        for i in range(8):
            a=direction(TAU*i/8)
            b=direction(TAU*(i+1)/8)
            top=mid+a*r+Z*(h-.198)
            wood.rod(mid+a*r,top,.119,m,8)
            for n in range(3):
                q=a.lerp(b,.206+n*.293)
                height=h-1.57
                width=r*.218
                v=(b-a).normalized()
                u=q.normalized()
                cent=mid+q*(r+.026)+Z*(.775+height*.5)
                wall=cent+u*.024
                frame.strip([[wall-v*width*.5-Z*height*.5,wall+v*width*.5-Z*height*.5],
                    [wall-v*width*.5+Z*height*.5,wall+v*width*.5+Z*height*.5]],paper)
                for t in (-1,1):
                    pt=wall+v*t*width*.492
                    frame.rod(pt-Z*height*.513,pt+Z*height*.513,.047,m,7)
            def surface(t,u):
                p=w*(1-u)+(.089 if j==4 else r-.116)*u
                crest=(1.-u)**2*(abs(2*t-1)**3)*.497
                dz=(1.92 if j==4 else 1.084)*u*(.717+.283*u)
                return base+a.lerp(b,t)*p+Z*(z-.284+crest+dz)
            points=[[surface(t/12,u/7) for t in range(13)] for u in range(8)]
            cap.strip(points,tile,smooth=True)
            cap.tube(points[0],.092,ridge,8)
            path=[surface(0,i/12)+Z*.061 for i in range(13)]
            cap.tube([path[0]+a*.32+Z*.483,path[0]+a*.23+Z*.131]+path,.114,tile,9)
            cap.rod(path[0]-Z*.113,path[0]-Z*.478,.021,m,5)
            cap.ball(path[0]-Z*.543,(.077,.077,.109),stone,10,6)
            if j>0:
                low=mid+Z*.774
                frame.rod(low+a*(r+.526),low+b*(r+.526),.061,m,8)
                for n in range(4):
                    p=low+a.lerp(b,n/4)*(r+.526)
                    frame.rod(p+Z*.077,p-Z*.817,.046,m,6)
    cap.turn(base+Z*(z+1.57),[(.27,0),(.237,.348),(.103,.511),(.115,1.893),(.012,2.846)],m,12)
    for i in range(5):
        cap.ball(base+Z*(z+2.186+i*.251),(.376-.033*i,.376-.033*i,.109),tile,14,6)
    wood.finish('河尽处 · 八角楼身',g)
    frame.finish('河尽处 · 隔牖',g)
    cap.finish('河尽处 · 五层攒尖',g)


def distant():
    g=group('09 · 远岫')
    horizon(g)
    tower(g)
