"""Hand lanterns. The paper emits with denser folds at the collars, a point lights nearby wood."""
from math import pi,sin,cos
from meshkit import Mesh,TAU,V,Z,X,Y,lamp
from palette import finish

def supplies(m):
    m['silk']=[
        finish('灯衣 · 蜜黄',(.993,.328,.057),.63,0,4.59),
        finish('灯衣 · 浅杏',(.982,.531,.136),.71,0,5.747),
        finish('灯衣 · 红笺',(.917,.117,.013),.713,0,2.47)]
    m['knot']=finish('绛穗',(.319,.023,.005),.576)
    m['lac']=finish('灯骨 · 黑漆',(.021,.009,.004),.31)
    m['hoop']=finish('灯骨 · 旧黄铜',(.338,.139,.027),.307,.571)


def paper(k,w,p,r,h,m,hue=0):
    if "silk" not in m:supplies(m)
    if "joint" not in m:
        m["joint"]=finish("灯篾",(.417,.227,.086),.534)
        m["reed"]=finish("迎客 · 竹筋",(.16,.063,.017),.45)
    p=V(p)
    def circle(t):
        r0=r*(.572+.428*sin(pi*t)**.66)
        return r0,h*(t-.5)
    rings=24
    outline=[circle(i/rings) for i in range(rings+1)]
    for i in range(rings):
        c=0 if i<5 or i>=rings-5 else 1
        if hue==2:c=2
        if hue==1:c=0 if c else 2
        k.turn(p,outline[i:i+2],m['silk'][c],32)
    for i in range(0,rings,2):
        a,z=outline[i]
        w.turn(p,[(a,z-.003*h),(a+.014*r,z),(a,z+.003*h)],m['joint'] if hue==0 else m['knot'],32)
    for j in range(12):
        a=TAU*j/12
        v=X*cos(a)+Y*sin(a)
        w.tube([p+v*(rad+.003*r)+Z*z for rad,z in outline[::2]],r*.014,m['reed'],5)
    for sign in [-1,1]:
        z=h*.498*sign
        w.turn(p+Z*z,[(.001,-h*.035),(.61*r,-h*.036),(.66*r,-h*.028),(.66*r,h*.034),
                      (.63*r,h*.044),(.001,h*.044)],m['lac'],24)
        for offset in [-.026,.026]:
            w.turn(p+Z*(z+offset*h),[(.663*r,-.005*h),(.688*r,0),(.661*r,.005*h)],m['hoop'],24)
    eye=p+Z*h*.829
    w.tube([p+X*(r*.43*cos(pi*i/16))+Z*h*(.536+.299*sin(pi*i/16)) for i in range(17)],
           .021*r,m['lac'],6)
    fringe=p-Z*(h*.586)
    w.ball(fringe,.108*r,m['hoop'],12,7)
    w.rod(fringe,fringe-Z*h*.078,r*.05,m['knot'],7)
    for j in range(16):
        q=X*cos(TAU*j/16)+Y*sin(TAU*j/16)
        w.rod(fringe-Z*h*.07+q*r*.021,fringe-Z*h*(.334+.017*sin(17*j))+q*r*.115,
              (r*.027,r*.016),m['knot'],4)
    return eye


def bow(g,m):
    if "silk" not in m:supplies(m)
    rack,skin,trim=Mesh(),Mesh(),Mesh()
    p=V((-.891,1.572,1.071))
    base=V((-.653,1.588,.423))
    top=V((-.729,1.547,1.477))
    rack.rod(base,top,(.026,.017),m['reed'],10)
    eye=paper(skin,trim,p,.136,.341,m)
    rack.rod(top+X*.097,top-X*.217,.018,m['rib'],10)
    rack.rod(eye,top-X*.163,.006,m['rope'],6)
    rack.rod(top-Z*.16,top-X*.118,.012,m['reed'],8)
    for t in (.084,.922,.978):
        wrap=[base.lerp(top,t+.003*i)+.026*V((cos(i*TAU/10),sin(i*TAU/10),0)) for i in range(23)]
        rack.tube(wrap,.004,m['rope'],5)
    rack.finish('船头 · 灯架',g)
    skin.finish('船灯 · 蜜色灯纸',g).visible_shadow=False
    trim.finish('船灯 · 竹丝、提梁与红穗',g).visible_shadow=False
    lamp(g,'船灯 · 引泊',p,(1,.362,.106),31.71,.164)
    lamp(g,'篷内 · 火色',(0,.171,.843),(1,.409,.12),6.31,.236)
