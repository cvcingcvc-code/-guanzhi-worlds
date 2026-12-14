from meshkit import *
import random
from roof import roof

def parapet(B,M,x,y,z,size=1):
    p=V((x,y,z))
    def tier(half,h,t,mat):
        B.block(p+Z*h*size,(half*2*size,half*2*size,t*size),M[mat])
    for a,h,t,mat in [(.166,.088,.176,'ash'),(.143,.193,.054,'stone'),(.112,.543,.68,'stone'),
                      (.149,.879,.067,'stone'),(.125,.936,.042,'ash'),(.138,.976,.045,'stone')]:
        tier(a,h,t,mat)
    B.turn(p,[(a*size,h*size) for a,h in [(.085,.99),(.078,1.06),(.116,1.13),(.104,1.204),(.04,1.27)]],M['stone'],10)
    B.ball(p+Z*1.228*size,(.12*size,.123*size,.068*size),M['snow'],10,5)

def platform(g,M):
    rng=random.Random(820)
    B=Mesh()
    for width,dep,h,z,m in [(16.2,7.88,.21,.11,'ash'),(16.03,7.74,.64,.497,'ash'),
                             (16.14,7.81,.126,.808,'stone'),(16.36,7.98,.156,.922,'stone')]:
        B.block((0,-.3,z),(width,dep,h),M[m])
    B.finish('台基 · 石须弥座',g,.024)
    B=Mesh()
    snow=Mesh()
    for s in [-1,1]:
        for j in range(6):
            x=s*(3.05+j*.88)
            B.block((x,-4.184,.502),(.856,.055,.417),M['stone'])
            B.block((x,-4.215,.502),(.718,.03,.329),M['ash'])
        for j in range(4):
            x=s*(2.99+j*1.622)
            parapet(B,M,x,-3.861,1)
            if j<3:
                x+=s*.811
                for h,w,d,mat in [(1.18,.19,.168,'stone'),(1.451,.319,.10,'ash'),
                                 (1.644,.058,.16,'stone'),(1.762,.116,.176,'stone')]:
                    B.block((x,-3.861,h),(1.486,d,w),M[mat])
                for j2 in range(5):
                    B.block((x+(j2-2)*.26,-3.93,1.452),(.151,.062,.274),M['stone'])
                snow.tube([(x+u*.72,-3.861,1.82+rng.uniform(.0,.03)) for u in [-1,-.5,0,.5,1]],
                          [.053,.095,.083,.093,.05],M['snow'],9)
        for j in range(4):
            y=-2.28+1.582*j
            parapet(B,M,s*7.86,y,1)
            B.block((s*7.86,y-.792,1.411),(.113,1.39,.565),M['stone'])
            B.block((s*7.86,y-.792,1.75),(.193,1.45,.17),M['stone'])
            snow.block((s*7.86,y-.792,1.854),(.192,1.45,.062),M['snow'])
        a=V((s*2.79,-6.71,.083))
        b=V((s*2.79,-4.22,1.072))
        B.tube([a,b],.276,M['stone'],4,False)
        snow.tube([a+Z*.238,b+Z*.238],[.087,.108],M['snow'],9)
        parapet(B,M,s*2.79,-6.606,.04,.73)
        snow.block((s*5.45,-3.65,1.024),(5.17,1.15,.055),M['snow'])
    B.finish('望柱与栏板',g,.01)
    B=Mesh()
    for i in range(7):
        z=1-i/7
        y=-4.296-(i+.5)*.343
        for j in range(5):
            B.block(((j-2)*1.065,y,z-.12),(1.06,.355,.24),M['stone' if j!=2 or i%2 else 'ash'])
        for s in [-1,1]:
            a=rng.uniform(.85,2.24)
            snow.ball((s*(2.58-a/2),y,z+.012),(a/2+.087,.172,.044+rng.uniform(0,.023)),M['snow'],12,5)
            for _ in range(5):
                snow.ball((s*rng.uniform(.03,2.64),y+.094,z+.008),(.23,.074,.019),M['snow'],8,4)
    B.finish('七级踏跺 · 条石',g,.012)
    snow.finish('槛边与踏面 · 雪窝',g)

def wall(g,M,x,y,length,ang,h,label,detail=True):
    B=Mesh()
    for z,width,depth,mat in [(h*.5,h,.63,'wall'),(.36,.72,.724,'ash'),(.74,.108,.766,'stone'),
                              (h-.12,.17,.74,'wood'),(h+.005,.127,.856,'tile'),(h+.125,.148,1.03,'slate')]:
        B.block((0,0,z),(length,depth,width),M[mat])
    for s in [-1,1]:
        B.strip([[(-length/2,0,h+.536),(length/2,0,h+.536)],
                 [(-length/2,.635*s,h+.182),(length/2,.635*s,h+.182)]],M['tile'])
        B.strip([[(-length/2,0,h+.612),(length/2,0,h+.612)],
                 [(-length/2,.61*s,h+.287),(length/2,.61*s,h+.287)]],M['snow'])
        B.rod((-length/2,s*.601,h+.256),(length/2,s*.601,h+.256),.051,M['snow'],8)
        if detail:
            n=round(length/.194)
            for i in range(n):
                u=((i+.5)/n-.5)*length
                B.rod((u,0,h+.53),(u,s*.642,h+.174),.076,M['tile'],8)
                B.rod((u,s*.63,h+.182),(u,s*.68,h+.159),.079,M['tile'],10)
    B.rod((-length/2,0,h+.594),(length/2,0,h+.594),.106,M['tile'],9)
    B.rod((-length/2,0,h+.684),(length/2,0,h+.684),.082,M['snow'],9)
    obj=B.finish(label,g,center=False)
    obj.location=(x,y,0)
    obj.rotation_euler[2]=ang

def court(g,M,far):
    rng=random.Random(64)
    B=Mesh()
    B.block((0,-4,-.152),(120,108,.235),M['ash'])
    for j in range(27):
        y=-6.48-(j+.5)*.789
        for k in range(-3,4):
            x=k*1.19+(.228 if j%2 else -.147)
            B.block((x,y,-.047+rng.random()*.009),(1.18,.781,.107),rng.choice([M['paving'],M['paving2']]))
    B.finish('院落 · 沾水墁地',g,.012)
    for s in [-1,1]:
        B=Mesh()
        # Irregular windblown, receding margin of compacted snow.
        rows=[]
        for j in range(252):
            y=-28+j*.128
            edge=2.05+.48*sin(y*1.29+s)+.23*sin(y*3.66)+.13*sin(y*15)+rng.uniform(-.16,.16)
            if y>-6.75:
                edge=2.695
            row=[]
            for k in range(31):
                x=edge+(k/30)**1.85*16
                height=.077+.025*sin(2*x+.54*y)+.019*sin(y*2.51-.2*x)+.012*rng.random()
                z=-.019+(height+.025)*min(1,k/6)
                row.append((x*s,y,z))
            rows.append(row[::s])
        B.strip(rows,M['snow'],smooth=True)
        for j in range(258):
            y=rng.uniform(-21,-6.7)
            x=rng.uniform(.77,3.6)+.31*sin(y*2)
            a=rng.uniform(.03,.29)
            B.ball((s*x,y,.008),(a*1.3,.63*a,a*.084),M['ice' if j%3 else 'snow'],8,4)
        for j in range(86):
            y=rng.uniform(-19,-1)
            x=rng.uniform(3.7,15)
            a=rng.uniform(.32,1.79)
            B.ball((s*x,y,.048),(a,.79*a,rng.uniform(.058,.24)),M['snow'],11,5)
        B.finish('庭雪 · 风积与消融',g)
        wall(g,M,15.495*s,0,16.5,0,3.52,'宫墙 · 黄瓦雪帽')
        wall(g,M,14.1*s,-12.4,24.8,pi/2,3.22,'院墙 · 折返')
        for j in range(4):
            B=Mesh()
            u=s*(8.4+3*j)
            B.ball((u,-.49,.08),(2.23,.81,.296),M['snow'],12,6)
            B.finish('墙脚雪堆',g)
    for i,(x,y,h,w,d) in enumerate([(-13,13,5.36,7.2,3.89),(11.9,17,6.49,8.68,4.16),
                                     (-23,25,7.84,10,4.21),(23,8.2,5.56,6.64,3.13),(-3,31,8.49,9.7,4.73)]):
        B=Mesh()
        B.block((x,y,h*.5-.14),(2*w-2.4,d*1.37,h),M['wall'])
        B.block((x,y,h-.42),(2*w-1.5,d*1.5,.51),M['dark'])
        B.finish('远殿 · 体量',far)
        roof(far,M,x,y,h,w,d,2.12,'远殿 %d'%i,False,.555)
