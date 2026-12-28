"""Bent reed pens, lotus veins and reflected eaves. All coordinates in the water's world."""
from math import pi,cos,sin
from random import Random

import bpy
import numpy as np

from .colour import TWO, X,Y,Z,V,Mesh,path,thread,bez
from ..stage import group
from ..earth import place,linear
from .court import terrace,fence


def wave(ob,frames,amount=1.,origin=0):
    """Two weighted standing waves combine into a travelling ripple."""
    basis=ob.shape_key_add(name='镜',from_mix=False)
    arr=np.empty(len(basis.data)*3,'f')
    basis.data.foreach_get('co',arr)
    xyz=arr.reshape(-1,3)
    x,y,z=xyz.T
    phase=.531*x+4.03*y+.854*np.sin(x*1.43-y*.57)
    r=np.hypot(x-.906,y+3.059)
    q=6.092*r+.341*np.sin(1.41*x+.94*y)
    for label,off in (('起',0.),('伏',pi*.5)):
        key=ob.shape_key_add(name=label,from_mix=False)
        key.slider_min=-1.
        vals=xyz.copy()
        vals[:,2]+=amount*(.0094*np.cos(phase+off)+.00417*np.sin(q+off)+
                           .00308*np.cos(.521*y+1.19*x+off))
        key.data.foreach_set('co',vals.ravel())
        for f in sorted(set(range(1,frames+1,3))|{frames}):
            key.value=.884*cos(1.873*(f-1+origin)/24.+off)
            key.keyframe_insert('value',frame=f)


def pool(sc,m,g):
    material=m['darkwater']
    nt=material.node_tree
    out=nt.nodes.get('Material Output')
    emit=next(n for n in nt.nodes if n.type=='EMISSION')
    reflect=place(nt,'BsdfAnisotropic',448,-258,'水下复色')
    close=sc['dh_shot'] in ('bloom','pond')
    origin=143 if sc['dh_shot']=='pond' else 0
    reflect.inputs['Color'].default_value=(.196,.234,.219,1.) if close else (.234,.31,.286,1.)
    if getattr(m,'night',False):
        reflect.inputs['Color'].default_value=(.473,.446,.403,1.)
    reflect.inputs['Roughness'].default_value=.0
    mix=place(nt,'AddShader',695,186)
    nt.links.new(emit.outputs[0],mix.inputs[0])
    nt.links.new(reflect.outputs[0],mix.inputs[1])
    nt.links.new(mix.outputs[0],out.inputs['Surface'])
    out.location=(916,178)
    k=Mesh()
    xs=np.linspace(-32,32,185 if m.preview else 366)
    ys=np.linspace(-34,36,274 if m.preview else 499)
    k.strip([[(x,y,0) for x in xs] for y in ys],material,smooth=True)
    obj=k.finish('池面 · 殿影',g,center=False)
    obj['dh_water']=True
    wave(obj,sc.frame_end,origin=origin)

    rng=Random(322)
    k=Mesh()
    for j in range(526):
        x=rng.uniform(-21.8,21.7)
        y=rng.uniform(-25.,8.)
        spread=rng.uniform(.278,1.38)
        count=rng.randint(1,4)
        for i in range(count):
            length=spread*(1.-i*.197)
            yy=y+i*.108
            offset=x+.258*i
            phi=rng.random()*.541
            points=[V((offset+t*length,yy+.077*sin(t*2.8+phi),.026+.0023*i))
                    for t in ((j-5)*.2 for j in range(11))]
            pen=rng.choices(['lake','malachite','foam','green','rill','sun','blue'],
                             [4,2,1.2,3,5,.61,2])[0]
            path(k,points,rng.uniform(.008,.031)*(.437 if close else 1.),m[pen],.946,3)
    foam=k.finish('风过 · 水纹皴线',g,center=False)
    wave(foam,sc.frame_end,origin=origin)


def key_sway(ob,sc,seed,span):
    ob['dh_motion']=1
    ob['dh_period']=span
    for f in sorted(set(range(1,sc.frame_end+1,6))|{sc.frame_end}):
        t=(f-1+(143 if sc['dh_shot']=='pond' else 0))/24
        ob.rotation_euler=(.025*sin(seed+.82*t),span*(.61*sin(t*1.61+seed)+.382*cos(3.13*t+.6*seed)),
                           .066*sin(1.36*t+seed))
        ob.keyframe_insert('rotation_euler',frame=f)


def lily(m,g,at,r,height,angle,sc,*,flower=False,white=False,near=False,moving=False):
    """Lotus petals have separated cups and are edged in umber and shell white."""
    k=Mesh()
    tip=V((.115*r*cos(angle),.149*r*sin(angle),height))
    a=bez([(0,0,-.062),(.124*r,-.153*r,height*.46),(-.081*r,0,height*.842),tip],7)
    thread(k,a,.019*r,m['pine'],m['gold'],X)
    if not flower:
        n=36 if near else 23
        def curve(phi,t):
            h=phi+angle
            w=r*t*(1.+.043*sin(5*phi)+.026*sin(phi*13.))
            return tip+V((w*cos(h),w*sin(h)*.933,r*(t**1.742*(.133+.051*cos(h*7)
                                  +.091*sin(h*4))+.173*t*cos(h+.125))))
        ts=[.049+(TWO-.098)*i/n for i in range(n+1)]
        rows=[ [curve(phi,t) for phi in ts] for t in (.01,.211,.522,.771,.972,1.)]
        for i,col in enumerate(('lake','jade','green','jade','malachite')):
            k.strip(rows[i:i+2],m[col],smooth=True)
        path(k,rows[-1],.013*r,m['pine'],.04)
        for phi in ts[::2]:
            points=[curve(phi,i/7)+Z*r*.011 for i in range(1,8)]
            path(k,points,.0068*r,m['foam'],.882,3)
        if near and sc['dh_shot']=='bloom':
            # Dew sits at the same parametric point on the moving leaf.
            for i in range(5):
                phi=(.598+.21*i+.062*sin(i*1.57)+angle)%TWO
                size=r*(.044-.0069*i)
                p=curve(phi,.394+.126*cos(i*1.07))+.58*size*Z
                k.ball(p,(size,size,.759*size),m['pine'],10,6)
                k.ball(p+Z*.183*size,(.916*size,.916*size,.687*size),m['malachite'],10,6)
                k.ball(p+.312*size*(Y-X)+.73*size*Z,.277*size,m['white'],7,5)
    else:
        fill=(('coral','peach','pink'),('plaster','rose','ivory'))[white]
        outline='wine' if not white else 'brown'
        for layer in range(3):
            petals=(10,8,6)[layer] if near else (8,6,5)[layer]
            for i in range(petals):
                h=i*TWO/petals+layer*.399+angle
                look=cos(h)*X+sin(h)*Y
                cross=Z.cross(look)
                def petal(t,s):
                    rise=(.334+layer*.239)*t**(1.45-layer*.28)
                    length=(.965-.293*layer)*t**.82
                    shoulder=sin(pi*t)**.754
                    z=rise+.16*s*s*shoulder+.058*cos(h*4.)*t+.04*layer
                    return tip+r*(look*length+cross*(.321-layer*.033)*shoulder*s+Z*z)
                rows=[[petal(t,v) for v in (-1.,-.39,0.,.39,1.)]
                      for t in (.009,.119,.31,.58,.765,.94,1.)]
                k.strip(rows[:4],m[fill[layer]],smooth=True)
                k.strip(rows[3:],m[fill[min(layer+1,2)]],smooth=True)
                path(k,[r[0] for r in rows]+[r[-1] for r in rows[-2::-1]],
                     r*.013,m[outline],.499)
                if near:
                    path(k,[row[2]-Z*.008*r for row in rows],r*.009,m['sun' if white else 'wine'],.98)
        k.ball(tip+.312*r*Z,(r*.225,r*.225,r*.201),m['gold'],10,6)
    ob=k.finish(('莲华' if flower else '荷盖')+' · '+str(round(angle,2)),g,center=False)
    ob.location=at
    if moving:
        key_sway(ob,sc,angle,.082 if flower else .076)
    return ob


def flowers(sc,g,m):
    rng=Random(172)
    sites=[(-5.2,-19.23),(-2.91,-18.58),(1.02,-16.74),(2.78,-14.78),
           (-5.28,-14.01),(-7.21,-12.29),(-3.68,-10.65),(5.71,-9.66),
           (-5.11,-8.04),(6.82,-6.04),(5.46,-4.9),(-8.83,-3.17),
           (1.91,-3.24),(-1.31,-3.51),(-5.91,1.83),(7.99,.71)]
    for i,(x,y) in enumerate(sites):
        r=rng.uniform(.343,.551)
        h=rng.uniform(.509,1.411)
        lily(m,g,(x,y,0.),r,h,i*1.216,sc,flower=True,near=i<7,white=i%3==1,moving=i<9)
        for j in range(2+(not m.preview)*2):
            angle=rng.random()*TWO
            b=rng.uniform(.565,1.271)
            lily(m,g,(x+cos(angle)*b,y+sin(angle)*b,0.),rng.uniform(.374,.725),
                 rng.uniform(.164,.432),angle,sc,near=i<7,moving=j==0 and i<5)


def finial(k,m,p):
    k.turn(p,[(.041,0),(.057,.014),(.057,.033),(.036,.05),(.048,.068),
              (.02,.093),(.009,.118)],m['brown'],8)
    k.rod(p+Z*.013,p+Z*.023,.058,m['gold'],8)
    for i in range(6):
        rad=V((cos(i*TWO/6),sin(i*TWO/6),0))
        side=Z.cross(rad)
        a=p+rad*.031+Z*.041
        b=p+rad*.054+Z*.072
        c=p+rad*.016+Z*.118
        k.strip([[a-.004*side,a+.004*side],[b-.025*side,b+.025*side],
                 [c-.002*side,c+.002*side]],m['plaster' if i%2 else 'gold'])
    k.ball(p+Z*.127,.018,m['sun'],7,4)


def causeway(k,m,a,b,width=2.,rise=.54,decor=False):
    a,b=V(a),V(b)
    unit=(b-a).normalized()
    side=V((unit.y,-unit.x,0.)).normalized()
    def pt(t,x,z):
        return a.lerp(b,t)+side*x+Z*(rise*sin(t*pi)+z)
    n=12
    for j in range(n):
        t=j/n
        q=(j+1)/n
        k.strip([[pt(u,x,0.) for x in (-width*.5,width*.5)] for u in (t,q)],
                m['ivory' if j%4 else 'plaster'])
        for sign in (-1,1):
            x=sign*width*.5
            k.strip([[pt(u,x,z) for z in (-.41,0)] for u in (t,q)],m['red'])
            if j%3==0:
                k.rod(pt(t,x,-.174),pt(t,x,-2.94),.092,m['dark'],7)
            for h,rad,col in ((-.31,.039,'dark'),(-.163,.029,'gold'),(.04,.084,'ink'),
                              (.09,.067,'amber'),(.41,.047,'red'),(.668,.068,'wine'),(.718,.036,'gold')):
                if decor and h>.2:
                    h*=.846
                    rad*=.766
                k.rod(pt(t,x,h),pt(q,x,h),rad,m[col],6)
            if decor:
                k.rod(pt(t,x,.07),pt(t,x,.634),.044,m['wine'],7)
                k.rod(pt(t,x-.034,.1),pt(t,x-.034,.624),.013,m['earth'],5)
                finial(k,m,pt(t,x,.629))
            else:
                k.rod(pt(t,x,.07),pt(t,x,.78),.058,m['wine'],6)
                k.ball(pt(t,x,.838),(.086,.087,.122),m['ivory'],8,4)


def platform(m,g,decor=False):
    k=Mesh()
    terrace(k,m,(0.,2.29,1.25),4.54,3.175,1.344,above='plaster')
    for sign in (-1.,1.):
        causeway(k,m,(sign*4.5,2.11,1.25),(sign*10.76,.08,.87),1.689,decor=decor)
        causeway(k,m,(sign*4.52,4.64,1.25),(sign*8.96,7.48,1.5),1.86,decor=decor)
        causeway(k,m,(sign*11.69,6.31,1.5),(sign*13.04,1.79,.873),2.012,.19,decor)
        fence(k,m,(sign*4.58,-.93,1.25),(sign*4.58,1.29,1.25),.61)
        fence(k,m,(sign*4.58,-.93,1.25),(sign*1.64,-.93,1.25),.61)
        for j in range(4):
            k.block((sign*(3.917-j*.977),-.957,.661),(.024,.071,1.142),m['dark'])
        for j in range(7):
            k.block((sign*(.34+j*.591),-.977,.728),(.382,.101,.352),m['jade'],.06)
    for i in range(13):
        k.block((0,5.556+i*.275,1.149+i*.076),(3.124,.298,.245),m['earth'])
        k.block((0,5.542+i*.275,1.275+i*.076),(3.157,.302,.041),m['sun'])
    k.finish('曲栏 · 莲台与水廊',g)
