"""Joinery of a fictional three-bay gate. No external asset references."""
from meshkit import *

def lantern(g,L,M,p,scale,light):
    p=V(p)
    s=scale
    B=Mesh()
    def a(u,v,w):
        return p+s*V((u,v,w))
    levels=[(.17,-.411),(.275,-.37),(.361,-.255),(.408,-.108),
            (.417,0),(.408,.108),(.361,.255),(.275,.37),(.17,.411)]
    for j in range(len(levels)-1):
        B.turn(p,[(r*s,h*s) for r,h in levels[j:j+2]],M['heart' if 2<=j<=5 else 'silk'],32)
    for j in range(20):
        t=TAU*j/20
        B.tube([a(r*cos(t),r*sin(t),h) for r,h in levels],.009*s,M['rope'],5)
    for sign in [-1,1]:
        for r,z,h,mat in [(.191,.423,.076,'bronze'),(.22,.395,.023,'gold'),(.148,.473,.031,'gold')]:
            B.rod(a(0,0,sign*z-h*.5),a(0,0,sign*z+h*.5),r*s,M[mat],24)
        for h,r in [(.306,.327),(.325,.31)]:
            B.turn(p,[(r*s,(sign*h-.008)*s),(r*s,(sign*h+.008)*s)],M['gold'],28)
    B.rod(a(0,0,.46),(p.x,p.y,5.28),.017,M['bronze'])
    B.rod(a(0,0,-.49),a(0,0,-.635),.022*s,M['rope'])
    B.ball(a(0,0,-.61),.063*s,M['gold'])
    B.turn(p,[(.085*s,-1.01*s),(.055*s,-.704*s),(.035*s,-.65*s)],M['rope'])
    for j in range(12):
        t=j*TAU/12
        B.rod(a(.078*cos(t),.078*sin(t),-1.04-.03*sin(7*t)),a(.035*cos(t),.035*sin(t),-.674),.009*s,M['rope'],5)
    B.finish('悬灯 · 绢面铜箍与流苏',g)
    lamp(L,'灯笼 · 返照',a(0,.535,0),(1,.245,.062),115*s*s*light,.56*s)
    lamp(L,'灯笼 · 檐下暖光',a(0,0,.617),(1,.29,.076),39*s*s*light,.434*s)

def grid(g,M,cx,cy):
    B=Mesh()
    B.block((cx,cy,1.516),(4.18,.46,1.05),M['wall'])
    B.block((cx,cy,3.32),(4.22,.27,2.65),M['wood'])
    for z,w,h,d,m in [(1.17,4.22,.29,.62,'ash'),(1.96,4.21,.135,.55,'dark'),
                      (2.066,4.24,.096,.58,'red'),(4.5,4.23,.17,.435,'red')]:
        B.block((cx,cy,z),(w,d,h),M[m])
    for i in range(4):
        x=cx+(i-1.5)*.913
        B.block((x,cy-.146,3.33),(.825,.041,2.1),M['paper' if i in (1,2) else 'paper2'])
        for s in [-1,1]:
            B.block((x+s*.429,cy-.213,3.295),(.082,.14,2.34),M['red'])
            B.block((x+s*.382,cy-.246,3.33),(.021,.064,2.12),M['gold'])
            for z in [2.248,4.404]:
                B.block((x,cy-.23,z),(.823,.124,.091),M['wood'])
        for j in range(1,5):
            B.block((x-.38+.152*j,cy-.205,3.33),(.033,.055,2.08),M['dark'])
        for j in range(1,14):
            B.block((x,cy-.208,2.29+j*.1485),(.79,.056,.031),M['dark'])
        for z in (2.736,3.925):
            for dx in (-.23,.23):
                B.block((x+dx,cy-.239,z),(.19,.044,.045),M['red'])
                B.block((x+dx,cy-.24,z),(.04,.044,.17),M['red'])
    B.finish('槛窗 · 格心与窗纸',g,.006)

def doors(g,M):
    for s in [-1,1]:
        B=Mesh()
        C=Mesh()
        x=1.064*s
        B.block((x,.01,2.805),(2.103,.23,3.56),M['dark'])
        for j in range(9):
            xx=s*(.024+(j+.5)*.232)
            B.block((xx,-.12,2.797),(.23,.098,3.502),M['door'])
            for i in range(9):
                if i==4 and j in (1,2):
                    continue
                z=1.352+.366*i
                C.rod((xx,-.17,z),(xx,-.198,z),.057,M['bronze'],12)
                C.ball((xx,-.2,z),(.045,.032,.045),M['gold'],10,5)
        for z in (1.104,4.504):
            B.block((x,-.193,z),(2.086,.075,.128),M['red'])
        for dx in (.046,2.064):
            B.block((s*dx,-.195,2.8),(.072,.082,3.44),M['wood'])
        for z in [1.512,4.13]:
            B.block((s*1.956,-.213,z),(.262,.066,.12),M['bronze'])
        p=V((.478*s,-.211,2.79))
        C.rod(p,p-.048*Y,.186,M['bronze'],8)
        C.ball(p-Y*.052,(.112,.085,.108),M['gold'],14)
        for j in range(12):
            t=TAU*j/12
            C.ball(p+V((.155*cos(t),-.061,.155*sin(t))),(.037,.032,.037),M['gold'],8,4)
        C.tube([p+V((.114*cos(i*pi/12),-.133,-.127+.114*sin(i*pi/12))) for i in range(25)],.023,M['gold'],8)
        B.finish('门扇 · '+('东' if s>0 else '西'),g,.008)
        C.finish('铺首与门钉',g)
        grid(g,M,4.51*s,.02)
    B=Mesh()
    for x in (-2.261,2.261):
        B.block((x,0,2.824),(.261,.59,3.67),M['red'])
    B.block((0,-.045,1.064),(4.41,.46,.142),M['wood'])
    B.block((0,-.036,4.638),(4.6,.562,.197),M['wood'])
    B.finish('上槛与门枕',g,.017)

def roundel(B,M,x,y,z,r):
    p=V((x,y,z))
    for a,b,c in [(1,.018,'gold'),(.895,.03,'green'),(.69,.039,'teal'),(.258,.057,'gold')]:
        B.rod(p+Y*.006,p-Y*b,r*a,M[c],20)
    for j in range(8):
        t=j*pi/4
        B.rod(p+V((r*.3*cos(t),-.047,r*.3*sin(t))),
              p+V((r*.645*cos(t),-.047,r*.645*sin(t))),r*.063,M['gold'],6)

def joinery(g,M):
    for x in [-6.65,-2.42,2.42,6.65]:
        for y in [-2.51,.065,2.38]:
            B=Mesh()
            p=(x,y,1)
            B.turn(p,[(.36,0),(.36,.1),(.314,.15),(.285,.203),(.26,.209)],M['stone'],20)
            B.rod((x,y,1.2),(x,y,5.18),(.264,.22),M['red'],24)
            for z,h,r,m in [(1.237,.05,.268,'bronze'),(4.438,.045,.243,'gold'),(4.521,.115,.244,'green'),
                            (4.614,.036,.248,'gold'),(4.992,.19,.263,'wood')]:
                B.rod((x,y,z-h/2),(x,y,z+h/2),r,M[m],20)
            B.finish('檐柱与柱础',g)
    B=Mesh()
    for s in [-1,1]:
        B.block((7.02*s,.08,3.02),(.55,4.98,4.07),M['wall'])
        B.block((7.025*s,.01,1.395),(.666,5.15,.86),M['ash'])
    B.block((0,0,5.603),(14.35,5.62,.657),M['dark'])
    B.block((0,2.42,3.025),(13.2,.34,4.05),M['wood'])
    for y in (-2.505,.07,2.51):
        for z,h,d,mat in [(4.675,.113,.406,'red'),(4.765,.066,.482,'gold'),(4.984,.394,.45,'teal'),
                          (5.177,.04,.462,'gold'),(5.245,.109,.622,'wood'),(5.329,.084,.714,'green')]:
            B.block((0,y,z),(14.34,d,h),M[mat])
    B.finish('梁架与山墙',g,.011)
    # Layered bracket arms projecting out from the fascia.
    B=Mesh()
    for s in [-1,1]:
        for i in range(13):
            x=i*1.1083-6.65
            y=s*2.585
            for j in range(3):
                z=5.373+j*.158
                dep=.465+.59*j
                B.block((x,y+s*.26*j,z),(.244,dep,.14),M['green' if j%2==0 else 'teal'])
                B.block((x,y+s*(.49*j+.06),z+.064),(.47+.23*j,.184,.119),M['teal' if j%2==0 else 'green'])
                for k in [-1,1]:
                    xx=x+k*(.163+.112*j)
                    B.block((xx,y+s*(.49*j+.06),z+.147),(.141,.231,.083),M['red'])
                    B.block((xx,y+s*(.49*j+.06),z+.187),(.184,.265,.04),M['gold'])
                B.block((x,y+s*(.53*j+.218),z),(.26,.103,.153),M['green'])
                B.block((x,y+s*(.53*j+.275),z),(.148,.026,.091),M['gold'])
        B.block((0,3.638*s,5.77),(15.34,.31,.195),M['red'])
        B.block((0,3.658*s,5.708),(15.28,.329,.041),M['gold'])
    B.finish('檐下 · 分层挑栱',g,.009)
    B=Mesh()
    for x0,x1 in [(-6.65,-2.42),(-2.42,2.42),(2.42,6.65)]:
        mid=(x0+x1)/2
        roundel(B,M,mid,-2.755,4.983,.187)
        for s in [-1,1]:
            for i in range(3):
                dx=.28+i*.08
                p=mid+dx*s
                q=mid+s*((x1-x0)/2-.26-.08*i)
                h=.14-i*.03
                B.tube([(p,-2.753,4.983),(p+s*.11,-2.753,4.983+h),
                        (q-s*.46,-2.753,4.983+h),(q-s*.31,-2.753,4.983+.02),
                        (q-s*.17,-2.753,4.983+h),(q,-2.753,4.983+h)],.012,M['gold' if i==0 else 'green'],5)
                B.tube([(p,-2.753,4.98),(p+s*.11,-2.753,4.98-h),(q,-2.753,4.98-h)],.012,M['gold'],5)
            for j in range(4):
                roundel(B,M,mid+s*(.53+j*.214),-2.749,4.966,.066 if j%2==0 else .043)
    B.finish('旋纹 · 梁间点金',g)
