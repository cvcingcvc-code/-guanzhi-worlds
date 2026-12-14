"""Hipped roof. Ridges, eaves, glazed tiles and snow are different meshes."""
from meshkit import *
import random

def roof(g,M,x0,y0,e,w,d,rise,label,detail=True,lift=.74):
    rng=random.Random(491)
    r=w-d
    assert r>0
    def z(x,y):
        t=min(1,max(abs(y),abs(x)-r)/d)
        return e+rise*(1-t)**1.52+lift*max(0,(abs(x)-w*.58)/(.42*w))**2.85
    def pt(x,y,h=0):
        return V((x0+x,y0+y,z(x,y)+h))
    base=Mesh()
    snow=Mesh()
    tiles=Mesh()
    ornament=Mesh()
    def side(k,u,t):
        # Follow a hip from ridge to eave. End panels close the short sides.
        if k%2==0:
            return (u*(r+d*t),(-1 if k==0 else 1)*d*t)
        return ((1 if k==1 else -1)*(r+d*t),u*d*t)
    for k in range(4):
        count=(round((w if k%2==0 else d)*2/.206) if detail else 23)
        seg=38 if detail else 8
        def curve(t,h,n=32):
            return [pt(*side(k,2*j/n-1,t),h) for j in range(n+1)]
        def layer(lo,hi,offset,m):
            base.strip([curve(i/seg,h) for i,h in [(0,lo)]+[(j,lo) for j in range(1,seg+1)]+
                        [(seg,hi)]+[(j,hi) for j in range(seg-1,-1,-1)]],m,smooth=True)
        layer(-.215,0,0,M['dark'])
        for h,rad,m in [(-.219,.066,'red'),(-.12,.035,'gold'),(-.05,.07,'slate')]:
            base.tube(curve(1,h),rad,M[m],8)
        rows=[]
        across=5*count if detail else count
        for j in range(seg+2):
            row=[]
            for a in range(across+1):
                u=2*a/across-1
                t=min(j/seg,1)
                x,y=side(k,u,t)
                if j>=seg:
                    t=1-(.017+.011*sin(x*3+y*6)+.007*sin(x*14+y*17)) if detail else 1
                    x,y=side(k,u,t)
                h=.196+.019*sin(3*x+2*y)+.008*sin(8*y-2*x)
                if detail:
                    lane=(x if k%2==0 else y)
                    h+=.015*cos(2*pi*(lane/(2*(w if k%2==0 else d)/count)+count/2))
                    h-=.082*max(0,(t-.53)/.47)**1.4*(.57+.43*sin(lane*2.2+1.7*y))
                    h-=.039*max(0,sin(lane*1.71+y+.45))**5
                if j>seg:
                    h=.063
                row.append(pt(x,y,h))
            rows.append(row if k<2 else row[::-1])
        snow.strip(rows,M['snow'],smooth=True)
        if not detail:
            continue
        for j in range(count+1):
            u=2*j/count-1
            x,y=side(k,u,1)
            limit=(max(0,abs(x)-r) if k%2==0 else abs(y))/d
            if limit>=.995:
                continue
            def pos(t):
                a,b=(x,d*t*(-1 if k==0 else 1)) if k%2==0 else ((r+d*t)*(-1 if k==3 else 1),y)
                return pt(a,b,.048)
            pts=[pos(limit+(1-limit)*i/9) for i in range(10)]
            f=(pts[-1]-pts[-2]).normalized()
            edge=pts[-1]+.092*f
            pts.append(edge)
            tiles.tube(pts,.083,M['tile'],8)
            tiles.rod(edge,edge+f*.034,.093,M['tile'],12)
            tiles.rod(edge+f*.034,edge+f*.043,.065,M['slate'],12)
            tiles.rod(edge+f*.043,edge+f*.052,.038,M['gold'],8)
            if j<count:
                a,b=side(k,(j+.5)*2/count-1,1)
                q=pt(a,b,-.195)
                tiles.rod(q-f*.77,q+f*.025,.054,M['green'],7)
                tiles.rod(q+f*.025,q+f*.04,.039,M['gold'],7)
    base.finish(label+' · 翼角檐底',g)
    tiles.finish(label+' · 筒瓦瓦当与椽头',g)
    for sx in [-1,1]:
        for sy in [-1,1]:
            def hip(t,h):
                return pt(sx*(r+t*d),sy*d*t,h+.26*max(0,(t-.79)/.21)**2)
            line=[hip(i/24,.13) for i in range(25)]
            ornament.tube(line,.158,M['tile'],10)
            ornament.tube([p+Z*.144 for p in line],.079,M['tile'],9)
            snow.tube([p+Z*.212 for p in line],.079,M['snow'],9)
            if not detail:
                continue
            # Small cast ridge ornaments with separate saddle, head, ears and tail.
            for j in range(6):
                t=.675+j*.057
                p=hip(t,.36)
                f=V((sx,sy,0)).normalized()
                size=1.24 if j==0 else .78
                ornament.ball(p,(.128*size,.11*size,.122*size),M['tile'],8,4)
                ornament.ball(p+(.096*f+.117*Z)*size,.086*size,M['tile'],8,4)
                for delta in [-.045,.045]:
                    a=p+(.095*f+.164*Z+Y*delta)*size
                    ornament.rod(a,a+Z*.098*size,(.036,.006),M['gold'],6)
                ornament.tube([p-.06*f,p-.155*f+.12*Z,p-.136*f+.19*Z],[.068,.04,.009],M['tile'],7)
                snow.ball(p+.124*Z,(.098,.086,.039),M['snow'],7,4)
            p=hip(.976,-.18)
            ornament.rod(p,p-.24*Z,.013,M['bronze'],6)
            ornament.turn(p-.39*Z,[(.11,-.04),(.085,.035),(.073,.115),(.025,.145)],M['bronze'],10)
            ornament.ball(p-.47*Z,.032,M['gold'])
    rz=e+rise
    ornament.block((x0,y0,rz+.13),(2*r,.34,.32),M['tile'])
    for h,rad,mat in [(.03,.208,'tile'),(.32,.195,'tile'),(.46,.092,'snow')]:
        b=snow if mat=='snow' else ornament
        b.rod((x0-r,y0,rz+h),(x0+r,y0,rz+h),rad,M[mat],14)
    for j in range(int(2*r/.32)):
        p=(x0-r+.19+.32*j,y0-.184,rz+.17)
        ornament.rod(p,V(p)-Y*.023,.062,M['gold'],10)
    for s in [-1,1]:
        p=V((x0+s*r,y0,rz))
        def q(u,v):
            return p+X*s*u+Z*v
        ornament.tube([q(-.26,.17),q(.01,.27),q(.115,.55),q(.079,.79),q(-.065,.97),q(-.26,1.045)],
                      [.196,.257,.218,.16,.086,.02],M['tile'],12)
        ornament.tube([q(-.13,.31),q(-.29,.51),q(-.265,.79)],[.146,.107,.01],M['tile'],10)
        ornament.tube([q(.14,.43),q(.339,.60),q(.37,.78)],[.109,.087,.008],M['tile'],8)
        snow.tube([q(.165,.78),q(.02,.965),q(-.24,1.07)],[.09,.084,.04],M['snow'],9)
        for i in range(4):
            ornament.rod(q(.08,.54+i*.08)-Y*.175,q(.08,.54+i*.08)+Y*.175,.038,M['gold'],8)
    ornament.finish(label+' · 正脊吻兽与檐铃',g)
    snow.finish(label+' · 瓦垄积雪',g)
