"""A reverse angle up the canal. The low timber landing staggers the last stretch of white wall."""
from math import pi
from meshkit import bpy,Mesh,V,Z,group


def roofs(k,x,y,z,w,reach,h,mat,ridge,hip=.16,up=.47):
    # Principal ridge, four folded slopes and hips. Long sides face the water.
    def pt(a,t,s):
        width=.5*w*(1-hip*(1.-t))
        lift=h*(1.-t)*(1.-.395*t)+up*abs(a)**4*(.35+.65*t)
        return V((x+a*width,y+s*t*reach,z+lift))
    for s in (-1,1):
        rows=[[pt(s*(j/10-1),i/8,s) for j in range(21)] for i in range(9)]
        k.strip(rows,mat,smooth=True)
        k.tube(rows[-1],.137,mat,7)
        for a in (-1,1):k.tube([pt(a,i/8,s)+Z*.087 for i in range(9)],.118,ridge,8)
        # Rounded eave tubes stand proud of the underlying boards.
        for j in range(25):
            k.tube([pt(j/12-1,i/8,s)+Z*.029 for i in range(9)],.049,ridge,6)
    for a in (-1,1):
        l=[[pt(a,i/8,s) for s in (-1,1)] for i in range(1,9)]
        k.strip(l if a>0 else l[::-1],mat,smooth=True)
        k.tube(l[-1],.131,mat,7)
    k.tube([pt(i/10,0,1)+Z*.187 for i in range(-10,11)],.166,ridge,8)


def waterfront(k,m,x,y,w,depth,upper,shade,portico,quiet=False,lattice=False):
    h=upper
    t=m['临河杉木']
    dark=m['旧杉 · 扇梃']
    slate=m['小青瓦 · 玄']
    ridge=m['小青瓦 · 铅']
    wall=m['石灰白垩']
    rock=m['驳岸石 · 2']
    k.block((x,y-.5*depth,.31),(w,depth+1.235,1.38),rock)
    k.block((x,y-.5*depth,h*.5+.49),(w-.34,depth,h-.96),wall)
    k.block((x,y-.5*depth,h-.11),(w+.32,depth+.33,.29),t)
    for i in range(10):k.block((x+(i-4.5)*w/10,y+.49,1.09),(w/10-.017,.379,.196),m['驳岸石 · '+str(i%5)])
    stories=[(1.43,3.37),(4.27,h-.34)] if h>6.22 else [(1.38,h-.34)]
    count=max(3,round((w-.39)/1.87))
    room=(w-.48)/count
    for n,(bottom,top) in enumerate(stories):
        if top<=bottom+.74:continue
        k.block((x,y+.133,bottom),(w-.28,.32,.147),t)
        k.block((x,y+.133,top),(w-.28,.32,.215),t)
        for j in range(count):
            a=x+room*(j-.5*(count-1))
            pane=m['纱格 · '+str((j+n+shade)%3)] if j+3*n!=shade else m['温纸 · 1']
            glowing=pane==m['温纸 · 1']
            if quiet and glowing:pane=m['温纸 · '+('3' if h>5 else '0')]
            k.block((a,y+.033,.5*(top+bottom)),(room-.116,.101,top-bottom),dark)
            for s in (-1,1):
                k.block((a+s*.22*room,y+.099,bottom+.58*(top-bottom)),(.376*room,.064,.632*(top-bottom)),pane)
                k.block((a+s*.22*room,y+.143,bottom+.78*(top-bottom)),(.377*room,.039,.038),t)
                if lattice and glowing:
                    # Narrow lights with a low rail in front of the warm paper.
                    k.block((a+s*.22*room,y+.146,bottom+.58*(top-bottom)),(.063,.036,.631*(top-bottom)),t)
                    k.block((a+s*.22*room,y+.159,bottom+.418*(top-bottom)),(.376*room,.032,.069),t)
                    k.block((a+s*.22*room,y+.16,bottom+.683*(top-bottom)),(.376*room,.028,.048),t)
            k.block((a,y+.144,.5*(bottom+top)),(.065,.048,top-bottom),t)
    if portico:
        for i in range(count+1):
            a=x+(i-count/2)*room
            k.rod((a,y+.36,.34),(a,y+.36,3.918),.111,t,9)
        k.block((x,y+.36,3.58),(w+.16,.21,.26),t)
        roofs(k,x,y-.07,3.638,w+1.04,1.558,.948,ridge,slate,.18,.287)
    roofs(k,x,y-.5*depth,h+.08,w+1.226,depth*.5+.91,depth*.319,slate,ridge,.239,.514)


def farther(sc,revision):
    g=group('52 · 南埠')
    m=bpy.data.materials
    prior=sc.objects['下塘 · 南岸']
    prior.hide_render=True
    prior.hide_set(True)
    shapes=Mesh()
    for spec in [
        (-18.11,-30.8,7.72,5.156,6.33,4,True),(-10.165,-32.83,8.127,5.287,7.32,2,False),
        (-2.91,-31.62,6.218,4.9,4.54,2,False),(4.148,-29.351,7.82,6.121,6.87,3,True),
        (11.76,-30.184,7.22,5.136,5.189,7,False),(18.492,-31.481,6.068,5.047,7.088,1,True),
        (-7.28,-41.763,7.364,5.86,8.293,1,False),(.912,-44.166,8.669,5.74,6.835,4,True)]:
        waterfront(shapes,m,*spec,quiet=revision>=106,lattice=revision>=108)
    shapes.block((.43,-36.982,.10),(43,8.417,1.542),m['驳岸石 · 0'])
    shapes.finish('小埠 · 临水茶棚与两进后街',g,.0)
    # The northern hills already have the verified air output. Instance only mesh data.
    hills=[ob for ob in sc.objects if ob.name.startswith('横山 · 水汽')]
    if len(hills)!=3:raise ValueError('Check the original ridge set')
    for i,source in enumerate(hills):
        ob=source.copy()
        ob.name='苍岭 · 南埠'+str(i)
        g.objects.link(ob)
        from mathutils import Matrix
        op=Matrix.Translation((.0,0.,-2.7))@Matrix.Rotation(pi+.157,4,'Z')
        ob.matrix_world=op@source.matrix_world
    return dict(changed=prior.name,base_hills=[ob.name for ob in hills])


def distances(sc):
    # Shift the distant high ridge out of the line of the small stepped gables.
    from mathutils import Matrix
    for i,step in enumerate((.59,.65,.688)):
        ob=sc.objects['苍岭 · 南埠'+str(i)]
        ob.matrix_world=Matrix.Rotation(-.231+i*.114,4,'Z')@Matrix.Diagonal((1.,1.,step,1.))@ob.matrix_world
    return [.59,.65,.688]


def screen(sc,revision):
    # North side of the east sixth lot faces the boat. Avoid the weather strip at the upper storey.
    from .gables import wheel
    from .village import Lot
    lot=Lot(1,6)
    mats=bpy.data.materials
    swatch={k:mats[v] for k,v in dict(mortar='屋脊 · 灰泥',tile='小青瓦 · 铅',stone='驳岸石 · 2',
        timber='旧杉 · 扇梃',shade='虚室').items()}
    k=Mesh()
    point=V((-.5*lot.w,lot.depth*.5+.018,5.566))
    if revision>=99:
        point.y-=1.235
        point.z+=.077
    radius=.643 if revision==98 else .524
    wheel(k,point,-1,radius,swatch,mats['纱格 · 1'])
    ob=lot.fit(k,'南望 · 八瓣花窗',bpy.data.collections['52 · 南埠'],.0)
    return dict(name=ob.name,radius=radius,world_center=list(lot.point(*point)))


def airing(sc):
    # Two damp pieces over the timber handrail. Both faces of each fold share the overhang.
    from math import cos,sin
    from meshkit import X,Y
    from .village import Lot
    from .gallery import stations
    lot=Lot(-1,6)
    g=bpy.data.collections['52 · 南埠']
    m=bpy.data.materials
    left,middle,right=stations(lot)[-3:]
    edge=-lot.jetty-lot.gallery*.77
    crown=lot.split+.719+.0385
    pieces=Mesh()
    record=[]
    for cx,width,fall,inset,tint,hem,phase in [
        (.5*(middle+right),.998,1.188,.527,'蓝印花布 · 靛青','窗帘边 · 象牙',.42),
        (.5*(left+middle)+.224,.503,.675,.332,'窗帘边 · 象牙','蓝印 · 花布',2.537)]:
        def pt(s,d):
            outside=max(0.,d-.098)
            inside=max(0.,-.098-d)
            a=max(-.5*pi,min(.5*pi,d*16.03))
            u=s-.5
            crease=(.014*cos(s*19+phase+outside*.92)+.01*sin(34*s+.5*phase+inside))
            x=cx+width*u*(1.-.067*outside)+outside*.034*cos(phase)
            y=edge-.067*sin(a)-.015-.123*outside**.46+.104*inside**.42+crease*(outside+inside)
            z=crown+.019+.069*(cos(a)-1)-outside-inside+.003*sin(28*s+phase)
            z+=(.012*sin(8*s+phase)+.024*u)*(outside+inside)
            return V((x,y,z))
        samples=[-.098-inset*(1.-i/18) for i in range(18)]+[.098*(i/7-1) for i in range(15)]
        samples+=[.098+fall*i/33 for i in range(1,34)]
        grid=[[pt(j/41,t) for j in range(42)] for t in samples]
        pieces.strip(grid,m[tint],False,True)
        for k in [0,-1]:pieces.tube([r[k] for r in grid],.0053,m[hem],6)
        for delta,w in [(0,.013),(.042,.011),(.078,.021),(.133,.006)]:
            pieces.strip([[pt(j/41,.098+fall-h)-Y*.003 for j in range(42)] for h in (delta+w,delta)],
                         m[hem],False,True)
        if width>.9:
            for i in range(-5,6):
                for row in range(6):
                    cxu=.5+i*.084
                    h=.25+.148*row+.029*(i%2)
                    motif=[pt(cxu+ds,h+t)-Y*.003 for ds,t in [(0,-.024),(.018,0),(0,.024),(-.018,0),(0,-.024)]]
                    pieces.tube(motif,.004,m[hem],5)
        record.append([cx,width,fall])
    lot.fit(pieces,'雨歇 · 晾蓝布',g)
    return dict(pieces=record,height=crown)


def shop(sc):
    from math import sin,cos
    from random import Random
    from .provisions import basket
    from .stalls import plant
    from .village import Lot
    lot=Lot(1,7)
    g=bpy.data.collections['52 · 南埠']
    m=bpy.data.materials
    k=Mesh()
    p=V((-.93,.784,1.099))
    basket(k,dict(reed=m['箍篾 · 老竹'],joint=m['箍篾 · 淡竹'],rope=m['竹篾']),p,.243,.295,True)
    rng=Random(125)
    # The top fruit sit in the gaps between the ones below.
    for n,r,h,angle in [(11,.165,.263,.12),(6,.081,.279,.11),(8,.116,.337,.331),(3,.051,.39,.12)]:
        for i in range(n):
            a=2*pi*i/n+angle
            q=p+V((r*cos(a),r*sin(a),h+rng.uniform(-.005,.005)))
            k.ball(q,(.045,.044,.039),m['柑'+str(rng.randrange(4))],11,8)
            k.rod(q+Z*.037,q+Z*.045,.004,m['藕尖 · 叶'],6)
    k2=Mesh()
    plant(k2,dict(soil=m['盆栽 · 湿土'],leaf=[m['湿叶 · '+str(i)] for i in range(5)]),
          (.49,.852,1.099),.214,.342,Random(13),m['釉陶 · 竹青'])
    at={}
    for name,shape in [('秋柑',k),('青盆',k2)]:
        ob=shape.finish('东七 · '+name,g)
        lot.place(ob)
        at[name]=[list(ob.matrix_basis@V(c)) for c in ob.bound_box]
    return at


def stair_light(sc,revision):
    from .quay import LANDINGS
    from .village import Lot
    from .firelight import paper
    from meshkit import X,Y,lamp
    g=bpy.data.collections['52 · 南埠']
    data=bpy.data.materials
    m={key:data[value] for key,value in [('lac','灯骨 · 黑漆'),('knot','绛穗'),
       ('hoop','灯骨 · 旧黄铜'),('joint','箍篾 · 淡竹'),('reed','箍篾 · 老竹'),('rope','竹篾')]}
    m['silk']=[data['灯衣 · '+s] for s in ('蜜黄','浅杏','红笺')]
    b=Lot(-1,7)
    x,s,d=LANDINGS[b.key]
    higher=revision>=105
    side=V((x+s*1.687,-d+.577,1.106)) if higher else V((x+s*1.966,-d+.074,1.106))
    post,shade,wire=Mesh(),Mesh(),Mesh()
    top=side+Z*(1.428 if higher else 1.041)
    heel=side+s*X*.047
    post.rod(heel-Z*.021,top,(.036,.026),m['reed'],10)
    post.rod(heel-Z*.001,heel+Z*.096,.049,m['lac'],10)
    start=top-Z*.058
    tip=start-Y*.429
    post.rod(start+Y*.094,tip-Y*.042,.021,m['joint'],9)
    post.rod(start-Z*.214,start-Y*.223,.012,m['reed'],7)
    post.ball(tip-Y*.043,.028,m['hoop'],10,7)
    p=tip-Z*.413
    eye=paper(shade,wire,p,.158 if higher else .143,.363,m,2 if higher else 1)
    post.rod(eye,tip,.008,m['rope'],6)
    b.place(post.finish('西七 · 临水檠',g))
    b.place(shade.finish('西七 · 纸灯',g)).visible_shadow=False
    b.place(wire.finish('西七 · 竹编与流苏',g)).visible_shadow=False
    # A small physical source under the eaves, well outside the block and above the river.
    world=b.pt(*p)
    lamp(g,'西七 · 守渡',world,(1.,.263 if higher else .32,.076),32.61 if higher else 14.62,.137)
    if not higher:return dict(position=list(world),hook=list(b.pt(*tip)))
    cap=V((x+s*(1.841+.203),-d-.278,1.41))
    delta=p-cap
    zmin=delta.z-.937*.363-.004
    if higher and zmin<.18:raise ValueError('Check the tassels against the mooring timber')
    return dict(position=list(world),hook=list(b.pt(*tip)),pole_to_tassel_z_min=zmin,
                horizontal_to_pole=delta.xy.length)


def raking(sc,settings,azimuth):
    # Reorient the physical key and the glossy sky reflection together. Leave the two air passes intact.
    from math import sin,cos,radians
    from meshkit import aim
    day=sc.objects['斜照']
    w=settings['weather']
    el,az=map(radians,(w['elevation'],azimuth))
    sun=V((sin(az)*cos(el),cos(az)*cos(el),sin(el)))
    day.location=sun*162
    aim(day,(0,0,0))
    dot,=[n for n in sc.world.node_tree.nodes if n.type=='VECT_MATH' and n.operation=='DOT_PRODUCT']
    dot.inputs[1].default_value=sun
    w['azimuth']=azimuth
    return dict(azimuth=azimuth,vector=list(sun))
