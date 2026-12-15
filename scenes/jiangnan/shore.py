"""A boat hire's drying rail, reed baskets and hand-twisted mooring line."""
from math import pi,sin,cos
from random import Random
from meshkit import Mesh,V,X,Y,Z,TAU,group,bpy
from palette import finish
from .village import Lot
from .quay import LANDINGS
from .provisions import basket


def towel(k,m,start,reach,refine=False):
    # Folds follow a wooden rail over the wash tub and spill around the bend.
    radius=.02563 if refine else .033
    cloth,trim=m['blue'],m['cotton']
    previous=None
    for j in range(58):
        u=j/57
        if j<=23:
            z=.328*(j/23-1)
            y=-radius
        elif j<=34:
            a=(j-23)*pi/11
            y=-radius*cos(a)
            z=radius*sin(a)
        else:
            z=-.245*(j-34)/23
            y=radius
        row=[]
        for i in range(37):
            x=i/36
            t=TAU*x
            fold=(.024*sin(3*t+.7*u)+.016*cos(t-.2)+.016*sin(5*t-.51*u))*max(0,-z)**.692
            pos=start+X*((x-.5)*reach+.026*z)+Y*(y+fold+.13*z*sin(t))
            pos.z+=z+(.00174 if refine else .004)*(1+sin(4*t+u))+.066*x*z
            if refine:
                pos.y=start.y+y+(pos.y-start.y-y)*min(1.,(z/.063)**2)
                pos.z+=.122*min(z,0.)*(x-.411)
                pos.x+=z*z*(.31+.053*sin(1.67*t+u))
            row.append(pos)
        if previous:
            k.strip([previous,row],trim if j in (2,4,5,16,48,52) else cloth,False,True)
        previous=row


def goods(strands=False,refine=False):
    g=group('47 · 埠上人家')
    data=bpy.data.materials
    m={key:data[name] for key,name in [('reed','箍篾 · 老竹'),('joint','箍篾 · 淡竹'),('rope','竹篾'),
                                       ('wood','旧杉 · 扇梃'),('pin','桩头 · 锻铁')]}
    m['blue']=finish('蓝印 · 花布',(.012,.052,.094),.771)
    m['cotton']=finish('蓝印 · 棉线',(.452,.557,.513),.647)
    hemp=finish('苎麻缆',(.207,.115,.046),.723)
    if strands:
        hemp=[finish('苎麻缆 · '+str(j),rgb,.676) for j,rgb in enumerate(
               [(.187,.084,.032),(.365,.196,.081),(.252,.145,.059)])]
    citrus=[finish('柑'+str(j),color,.419) for j,color in enumerate(
        [(.433,.112,.011),(.782,.236,.014),(.461,.213,.028),(.636,.17,.005)])]
    for key in ((1,4),(-1,3)):
        b=Lot(*key)
        k,w,cord=Mesh(),Mesh(),Mesh()
        x,s,depth=LANDINGS[key]
        edge=x+s*1.841
        c=V((edge,-depth-.11,1.1065))
        if key==(-1,3):
            tub=c+Y*.745+Z*(.00054 if refine else 0)
            k.turn(tub,[(.012,.0),(.251,.0),(.304,.298),(.279,.303),(.224,.036),(.001,.036)],m['reed'],36)
            for j in range(26):
                a=j*TAU/26
                v=X*cos(a)+Y*sin(a)
                k.rod(tub+v*.252,tub+v*.305+Z*.298,.003,m['wood'],5)
            for z in (.079,.257):
                size=.255+.18*z
                k.turn(tub,[(size,z-.013),(size,z+.013)],m['pin'],36)
            for i in (-1,1):
                foot=tub+X*.341*i
                k.rod(foot,foot+Z*.822,.023,m['reed'],10)
                k.block(foot+Z*.033,(.079,.424,.066),m['wood'])
            p=tub+Z*.81
            k.rod(p-X*.427,p+X*.418,.025,m['joint'],10)
            towel(w,m,p+X*.041,.422,refine)
            basket(k,m,c+Z*(.00151 if refine else 0)+Y*1.293,.195,.147)
        else:
            box=c+Z*(.00171 if refine else 0)+Y*(.635 if strands else .552)
            basket(k,m,box,.266,.244)
            basket(k,m,c+Z*(.00147 if refine else 0)+Y*(1.112 if strands else 1.016)+X*.099,.148,.266,False)
            rng=Random(3991)
            for n,r,z in [(12,.201,.232),(7,.126,.283),(3,.053,.326)]:
                for j in range(n):
                    t=j*TAU/n-.21*n
                    rad=rng.uniform(.045,.058)
                    k.ball(box+V((r*cos(t),r*sin(t),z+rng.uniform(-.014,.014))),(rad,rad,rad*.916),
                           rng.choice(citrus),11,7)
        pile=c+X*(s*.203)-Y*.168
        if strands:
            rig(b,g,pile,key,hemp,refine)
        else:
            # Continue from the last existing turn above the water onto the bullnose of the quay.
            path=[pile+V((.126*cos(t),.126*sin(t),.128+.006*t)) for t in (TAU*j/21 for j in range(22))]
            catch=c-X*.056*s+Y*.204
            path.extend([c+V((.127,.008,.092)),c+V((.082,.091,.036)),c+V((.069,.182,.019))])
            for j in range(297):
                t=TAU*j/37
                r=.092+.00325*t
                path.append(catch+V((r*cos(t),r*.738*sin(t),.015+.003*sin(3*t))))
            cord.tube(path,.0091,hemp,7)
        b.place(k.finish(b.prefix+'扁担、盆箍与笸箩',g))
        b.place(w.finish(b.prefix+'蓝布手巾',g))
        b.place(cord.finish(b.prefix+'桩脚盘缆',g))


def twisted(k,path,mats):
    # Use arclength, a transported frame and a near-constant lay length.
    import numpy as np
    pts=np.array(path)
    s=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    u=np.linspace(0.,s[-1],int(s[-1]/.006)+1)
    smooth=np.stack([np.interp(u,s,pts[:,j]) for j in range(3)],axis=1)
    for _ in range(5):smooth[1:-1]=smooth[1:-1]*.51+.245*(smooth[:-2]+smooth[2:])
    centres=[V(p) for p in smooth]
    strands=[[] for _ in range(3)]
    v=Z.copy()
    for i,c in enumerate(centres):
        d=(centres[min(i+1,len(centres)-1)]-centres[max(i-1,0)]).normalized()
        v=(v-d*v.dot(d)).normalized()
        w=d.cross(v)
        for j,line in enumerate(strands):
            theta=TAU*(j/3+u[i]/.084)
            line.append(c+.0056*(v*cos(theta)+w*sin(theta)))
    for j,line in enumerate(strands):k.tube(line,.00594,mats[j],6)


def rig(b,g,pile,key,hemp,refine):
    import bmesh
    post=bpy.data.objects[b.prefix+'系舟 · 桩与墩']
    mesh=bmesh.new()
    mesh.from_mesh(post.data)
    slot=post.data.materials.find('竹篾')
    remove={v for f in mesh.faces if f.material_index==slot for v in f.verts}
    if len(remove)!=324:raise ValueError((b.prefix,len(remove)))
    bmesh.ops.delete(mesh,geom=list(remove),context='VERTS')
    mesh.to_mesh(post.data)
    mesh.free()
    # Fang and heel overlap above and below, with the irons free of the cable.
    c,r=V(pile),.124
    path=[c+V((.201,-.132,.138)),c+V((.159,-.1,.16)),c+V((.126,-.043,.174))]
    if refine:
        r=.12586
        path=[c+V((.133,-.098,.116)),c+V((.125,-.077,.154)),c+V((.1258,-.039,.167))]
    for j in range(209):
        t=TAU*(j/48)
        z=(.167 if refine else .177)-.024*j/48
        axis=V((-.021,.042,0))*((.3035-z)/1.843) if refine else V()
        path.append(c+axis+V((r*cos(t),r*sin(t),z)))
    start=path[-1]
    p=V((c.x-.203*key[0],c.y+.36,c.z+(.01202 if refine else .012)))
    for j in range(1,18):
        v=j/18
        path.append(start.lerp(p+X*.064,v)+Z*(.017*sin(pi*v)))
    for j in range(217):
        t=TAU*j/36
        r=.064+.00423*t
        path.append(p+V((r*cos(t),r*.899*sin(t),(.00045 if refine else .004)*sin(3*t))))
    cord=Mesh()
    twisted(cord,path,hemp)
    b.place(cord.finish(b.prefix+'系舟 · 三股苎麻',g))


def patina():
    from pigments import Surface,scale
    for name in ('箍篾 · 老竹','箍篾 · 淡竹','蓝印 · 花布','蓝印 · 棉线','柑0','柑1','柑2','柑3'):
        mat=bpy.data.materials[name]
        col=mat.diffuse_color[:3]
        a=Surface(mat)
        # Anchor grain to the meshes, including moving boat parts that share bamboo.
        a.pt=a.create('TexCoord',-1772,773).outputs['Object']
        oak='竹' in name
        weave='蓝印' in name
        sx=(1.67,1.32,.18) if oak else (.88,1.187,.819)
        grain=a.field(38.21 if oak else 66.99,748,3,sx,.426)
        pits=a.field(367 if weave else 203,305,2,sx,.0)
        pool=a.field(4.121,-158,4,(1.2,1,.75),.29)
        coarse=a.mix(grain,pool,.539,-656,409)
        g=.226 if not oak else .36
        base=a.ramp(coarse,[(.234,scale(col,1.-g*2)),(.473,scale(col,.914)),
                            (.733,scale(col,1.+g))],-401,748,'斑驳')
        light=a.mix(grain,pits,.49 if oak else .814,-309,316)
        rough=.633 if weave else (.364 if oak else .328)
        a.complete(base,light,pool,rough,.00096 if weave else .00145,.382,0 if weave else .09)
        if weave:
            a.feed(a.bs,'Sheen Weight',.173)
            a.feed(a.bs,'Sheen Roughness',.63)
