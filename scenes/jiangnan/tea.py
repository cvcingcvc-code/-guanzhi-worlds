"""Original teahouse lettering converted to curves then local solids. Ceramic tea caddies and stall lights."""
from math import pi,cos,sin
from random import Random
from meshkit import Mesh,bpy,attach,V,X,Y,Z,TAU,lamp
from palette import finish
from tablet import FONT
from .firelight import paper


def lettering(k,g,chars,poses,size,ink,across=X):
    font=bpy.data.fonts.load(FONT)
    for ch,origin in zip(chars,poses):
        curve=bpy.data.curves.new('题字','FONT')
        curve.font=font
        curve.body=ch
        curve.extrude=.009
        curve.bevel_depth=.00124
        curve.bevel_resolution=1
        curve.resolution_u=4
        temp=attach('排字',curve,g)
        bpy.context.view_layer.update()
        mesh=bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(temp,do_unlink=True)
        bpy.data.curves.remove(curve)
        if len(mesh.vertices)<80:raise ValueError(ch)
        x,y,_=zip(*(v.co for v in mesh.vertices))
        ox,oy=(min(x)+max(x))*.5,(min(y)+max(y))*.5
        factor=size/max(max(x)-min(x),max(y)-min(y))
        n=len(k.v)
        normal=across.cross(Z)
        k.v.extend(tuple(origin+factor*(across*(v.co.x-ox)+Z*(v.co.y-oy)+normal*v.co.z)) for v in mesh.vertices)
        for face in mesh.polygons:k.face(tuple(n+i for i in face.vertices),ink)
        bpy.data.meshes.remove(mesh)
    bpy.data.fonts.remove(font)


def wares(m):
    m['porcelain']=finish('茶罐 · 影青',(.614,.681,.627),.186)
    m['blue']=finish('瓷绘 · 青花',(.018,.071,.159),.291)
    m['jar']=finish('酒坛 · 酱釉',(.108,.031,.011),.259)
    m['tea']=finish('提梁 · 紫砂',(.261,.078,.031),.571)
    m['sage']=finish('釉陶 · 竹青',(.087,.172,.136),.311)
    m['ink']=finish('店招 · 靛黑',(.017,.038,.041),.384)
    m['gold']=finish('店招 · 淡金',(.811,.508,.176),.396,.367,.062)


def ware(k,m,base,r,h,mat,glaze=True):
    bottom=V(base)
    profile=[(.001,0),(.67,0),(.684,.057),(.864,.142),(.968,.369),(1,.615),
             (.974,.757),(.913,.791),(.674,.865),(.642,.907),(.684,.94),(.553,.952),
             (.553,.874),(.742,.793),(.601,.481),(.001,.434)]
    k.turn(base,[(r*a,h*b) for a,b in profile],mat,26)
    if glaze:
        ink=m['blue'] if mat==m['porcelain'] else m['tea']
        for z,w in ((.153,.887),(.207,.916),(.711,.992),(.754,.987),(.921,.682)):
            k.turn(base,[(w*r,(z-.009)*h),(w*r,(z+.009)*h)],ink,26)
        for i in range(8):
            k.tube([bottom+V((cos(t)*r*1.003,sin(t)*r*1.003,(.471+.13*cos(j*pi/8*2))*h))
                    for j,t in enumerate([TAU/8*(i+j/8) for j in range(9)])],r*.016,ink,5)
        k.turn(base,[(r*.76,h*.91),(r*.657,h*1.001),(r*.26,h*1.029),(.0,h*1.022)],mat,22)
        k.ball(bottom+Z*h*1.041,r*.14,ink,10,6)


def inn(b,g,m):
    wares(m)
    board,ink,lamps,rims,wood,ceramic=Mesh(),Mesh(),Mesh(),Mesh(),Mesh(),Mesh()
    rng=Random(b.seed)
    f=b.floor+.349
    c=V((0,-.286,3.773))
    for width,thick,height,depth,key in [(1.731,.133,.478,0,'oil'),(1.669,.042,.422,-.065,'gold'),
                    (1.609,.04,.391,-.078,'panel'),(1.557,.039,.356,-.089,'ink')]:
        board.block(c+Y*depth,(width,thick,height),m[key])
    lettering(ink,g,'枕河茶寮',[c-Y*.113+X*(1.5-j)*.364 for j in range(4)],.284,m['gold'])
    for s in [-1,1]:
        x=s*1.226
        hook=V((x,-1.069,3.776))
        board.rod((x,.031,3.848),hook,.038,m['umber'],10)
        board.rod((x,-.08,3.432),(x,-.741,3.809),.021,m['panel'],10)
        p=V((x,-1.047,3.098+(.056 if s==1 else 0)))
        top=paper(lamps,rims,p,.203,.479,m,1)
        rims.rod(hook,top,.009,m['rope'],6)
        lamp(g,b.prefix+'迎客灯',b.point(*p),(1.,.348,.087),39.1,.217)
    # Back bar. The lower row is partly occluded by the counter and two stacked half-doors.
    for r in range(4):
        for j in range(12):
            if rng.random()<.17:continue
            x=(j-5.5)*.323
            size=rng.uniform(.086,.138)
            col=rng.choice([m['porcelain'],m['porcelain'],m['sage'],m['jar']])
            ware(ceramic,m,(x,2.886,f+.657+.432*r),size,size*rng.uniform(1.61,2.24),col)
    wood.block((.348,1.91,f+.483),(2.182,.429,.924),m['stile'])
    wood.block((.348,1.91,f+.983),(2.264,.562,.071),m['panel'])
    for i in range(4):
        wood.block((.348+.526*(i-1.5),1.689,f+.485),(.451,.036,.715),m['panel'])
        if i!=1:ware(ceramic,m,(.361+.427*(i-1.5),1.828,f+1.019),.076,.16,m['porcelain'])
    lamp(g,b.prefix+'暖架',b.point(.843,2.329,3.13),(1.,.562,.211),37.8,.293)
    b.fit(board,'枕河茶寮 · 木牌与灯架',g,.006)
    b.fit(ink,'枕河茶寮 · 字',g)
    b.fit(wood,'茶案',g,.007)
    b.fit(ceramic,'瓷坛与器皿',g)
    b.fit(lamps,'迎客 · 朱纸',g).visible_shadow=False
    b.fit(rims,'迎客 · 竹圈',g).visible_shadow=False
