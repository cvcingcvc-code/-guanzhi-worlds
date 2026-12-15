"""Screen doors and a deep street frontage. Lot coordinates, negative Y faces the towpath."""
from math import pi,sin,cos
from meshkit import Mesh,V,X,Y,Z,TAU,lamp
from palette import finish


def paints(m):
    m['stile']=finish('旧杉 · 扇梃',(.073,.028,.009),.432)
    m['panel']=finish('旧杉 · 绦环板',(.119,.048,.018),.562)
    m['lath']=finish('老榉 · 棂',(.164,.072,.026),.471)
    m['oil']=finish('黑漆 · 门槛',(.023,.011,.007),.372)
    m['hinge']=finish('铜活 · 黄铜',(.396,.196,.042),.361,.737)
    m['screen']=finish('屏后 · 深靛',(.021,.034,.039),.637)
    m['granite']=finish('阶条 · 白麻',(.278,.268,.239),.542)
    m['umber']=finish('水阁 · 旧梁',(.039,.014,.006),.496)


def hook(k,m,p,scale=1.):
    d=.04*scale
    p=V(p)
    k.rod(p,p-Y*d*.527,d*.668,m['hinge'],12)
    k.rod(p-Y*d*.222,p-Y*d*.963,d*.194,m['oil'],8)
    k.tube([p-Y*d*.891+Z*d*(sin(i*TAU/16)-.747)+X*d*.784*cos(i*TAU/16) for i in range(17)],
           .0057*scale,m['hinge'],7)


def lattice(k,m,x,y,z,w,h,pattern,near=True):
    """The short crossing rails have a shallow relief over the vertical stiles."""
    lo,hi=z-h*.5,z+h*.5
    a,b=x-w*.5,x+w*.5
    wood=m['lath']
    count=3 if w>.466 else 2
    def rail(v,width=w,depth=.021):
        k.block((x,y-.016,v),(width,.034,depth),wood)
    def upright(u,p=lo,q=hi):
        k.block((u,y,(p+q)*.5),(.018,.033,q-p),m['stile'])
    def slant(u,v,r,s):
        if near:k.rod((u,y-.012,v),(r,y-.012,s),.0097,wood,5)
    if pattern==0:
        for j in range(1,count+1):upright(a+w*j/(count+1))
        for s in [-1,1]:
            rail(z+s*h*.292)
            rail(z+s*h*.363)
        rail(z,.998*w,.015)
    elif pattern==1:
        for s in [-1,1]:
            upright(x+s*w*.306)
            rail(z+s*h*.379)
            rail(z+s*h*.316,depth=.014)
        fit=max(2,round(h*.739/(.61*w)))
        for j in range(fit):
            height=.759*h/fit
            v=z-.3795*h+j*height
            for s in [-1,1]:
                slant(x,v,x+s*w*.306,v+height*.5)
                slant(x,v+height,x+s*w*.306,v+height*.5)
    else:
        for j in range(1,count+1):upright(a+w*j/(count+1))
        for v in [lo+.093,hi-.093,z-h*.267,z+h*.267]:rail(v)
        if near:
            for s in (-1,1):
                for j in range(count+1):
                    xx=a+w*(j+.5)/(count+1)
                    v=z+s*h*.43
                    upright(xx,v-.067,v+.067)


def leaf(k,m,x,y,width,lo,hi,paper,pattern=0,door=False,handle=0,rich=True):
    h=hi-lo
    for s in [-1,1]:
        k.block((x+s*(width*.5-.026),y,(lo+hi)*.5),(.05,.081,h),m['stile'])
    inner=width-.092
    base=lo+(.668 if door else .342 if h>1.296 else .112)
    top=hi-.114
    for z,d in [(lo+.048,.095),(base-.044,.089),(top+.057,.114)]:
        k.block((x,y,z),(inner,.083,d),m['stile'])
    if base-lo>.222:
        z=(lo+base)*.5
        k.block((x,y+.014,z),(inner,.039,base-lo-.115),m['panel'])
        if rich:
            for s in [-1,1]:
                k.block((x+s*(inner*.5-.026),y-.016,z),(.024,.038,base-lo-.197),m['lath'])
                k.block((x,y-.018,z+s*((base-lo)*.5-.111)),(inner-.041,.038,.025),m['lath'])
            if door:
                k.block((x,y-.016,z+.123),(inner-.041,.041,.037),m['stile'])
                for s in [-1,1]:
                    k.block((x+s*(inner*.5-.086),y-.019,z+.183),(.019,.039,.119),m['stile'])
    height=top-base
    if height>.039:
        z=(top+base)*.5
        k.block((x,y+.022,z),(inner,.024,height+.038),paper)
        lattice(k,m,x,y-.013,z,inner,height,pattern,rich)
    if door and handle:
        hook(k,m,(x+handle*(width*.5-.083),y-.047,lo+.922),1.17)
        for z in (lo+.318,hi-.296):
            k.block((x-handle*(width*.5-.047),y-.046,z),(.08,.026,.067),m['hinge'])


def passage(b,shell,g,m):
    k,steps,room=Mesh(),Mesh(),Mesh()
    z=b.floor+.349
    w,h=b.w,b.h
    half=w*.5
    split=(w-.34)/3
    lintel=h-.429
    gate=lintel-.224
    for s in [-1,1]:
        shell.block((s*(half-.107),b.depth*.5,(b.floor+h)*.5),(.214,b.depth,h-b.floor),m['wall'])
        steps.block((s*(half-.129),-.009,z+.174),(.243,.286,.352),m['granite'])
    shell.block((0,b.depth-.138,(b.floor+h)*.5),(w-.25,.276,h-b.floor),m['wall'])
    k.block((0,b.depth*.5,h-.084),(w-.354,b.depth,.105),m['umber'])
    for s in [-1,1]:
        for x in (s*1.5*split,s*.5*split):
            k.block((x,-.046,(z+h)*.5),(.124,.21,h-z),m['stile'])
            steps.block((x,-.039,z+.105),(.168,.252,.214),m['granite'])
    # A stone threshold sits two low steps above the wet lane. Side bays carry stall windows.
    k.block((0,-.062,z+.063),(w-.203,.242,.133),m['oil'])
    k.block((0,-.081,lintel),(w-.112,.226,.158),m['stile'])
    k.block((0,-.116,gate),(w-.138,.16,.066),m['panel'])
    width=split-.126
    for j in range(3):
        centre=(j-1)*split
        for i in range(4):
            x=centre+width*((i+.5)/4-.5)
            k.block((x,-.018,gate+.094),(width/4,.066,.147),m['paper'][0])
            for a in (-1,1):
                k.rod((x+a*width/8,-.077,gate+.034),(x-a*width/8,-.077,gate+.148),.011,m['lath'],7)
        if j!=1:
            base=z+.446
            steps.block((centre,.018,z+.223),(width,.196,.446),m['mortar'])
            k.block((centre,-.058,base),(width+.01,.274,.125),m['stile'])
            for i in range(3):
                x=centre+(i-1)*width/3
                leaf(k,m,x,-.096,width/3-.004,base+.045,gate-.024,
                     m['lit'][0 if i==0 else 3] if j==0 else m['paper'][0],0 if j==0 else 1)
        else:
            panel=.478
            for s in [-1,1]:
                leaf(k,m,s*(width/2-panel*.371),.073,panel,z+.118,gate-.028,m['paper'][2],2,True,-s)
                leaf(k,m,s*(width/2-panel*.033),.19,panel,z+.118,gate-.028,m['paper'][1],0,True)
    steps.block((0,-.197,z-.091),(split+.455,.385,.182),m['granite'])
    steps.block((0,-.427,z-.243),(split+.629,.493,.172),m['mortar'])
    for i in range(16):
        length=(w-.385)/16
        room.block(((i-7.5)*length,1.641,z+.017),(length-.003,3.32,.034),m['panel'])
    room.block((0,3.185,(z+h)*.5),(w-.298,.105,h-z),m['screen'])
    for i in range(6):
        room.block(((i-2.5)*.719,3.097,(z+h)*.5),(.067,.16,h-z),m['stile'])
    for j in range(4):room.block((0,2.997,z+.624+.432*j),(w-.369,.516,.061),m['panel'])
    for j in range(4):
        room.block((0,.34+.85*j,h-.224),(w-.225,.139,.214),m['umber'])
    lamp(g,'西四 · 茶室',b.point(-.52,1.931,3.163),(1.,.461,.158),38.4,.351)
    b.fit(k,'格扇与横披',g,.0041)
    b.fit(steps,'槛窗与上巷踏步',g,.011)
    b.fit(room,'穿堂、座板与后架',g,.005)
