"""The lotus in the dancer's palm falls into water and becomes a lamp."""
from math import sin,cos,pi
from random import Random
from mathutils import Matrix
import numpy as np
from .colour import Palette,paint,Mesh,V,TWO,X,Y,Z,path,ease
from . import court,horizon,pool,music,pennons
from .birds import frames
from ..stage import camera,track,group,attach
from ..earth import place

ORIGIN=V((3.314,-12.548,0.))


class Lamplight(Palette):
    night=True
    shades={'lattice':'aa4d29','window':'eb842e','honey':'ffbf59','pin':'ffde88',
            'pearl':'fff4d1','brass':'df9a41','tarnish':'71402e','ember':'fa6a27',
            'gleam':'ffcc69','heat':'fff7bc','willow':'36887b','burnt':'b6372f',
            'petal':'eb7244','edge':'ffaf5c','inner':'ffc96f','cream':'ffedb0',
            'thread':'72262a','heart':'ffc04d','night':'12273d','wisp':'ac9763',
            'moon':'fae6a4','indigo':'294358','sea':'1d4860','tide':'476d6e',
            'oxblood':'842322','foot':'542125','pearlpink':'ffdda1','seal':'aa3530'}
    def __missing__(self,key):
        if key in self.shades:
            mat=paint('入夜 · '+key,self.shades[key],wash=key in (
                'tarnish','petal','inner','lattice','window','honey','moon','brass'),flat=True)
            self[key]=mat
            return mat
        mat=super().__missing__(key)
        # Blue on warm stone and lapis. Keep ochre glints where the night catches gold.
        tint=(.177,.199,.354)
        if key in ('jade','lake','green','water','pine','blue','azure','darkwater','shade'):
            tint=(.121,.267,.513)
        elif key in ('gold','sun','amber','ivory','white','plaster'):
            tint=(.415,.303,.274)
        elif key in ('red','coral','rouge','wine','dark','brown','earth','pink'):
            tint=(.361,.195,.243)
        base=tuple(x*y for x,y in zip(mat['dh_color'],tint))
        mat['dh_color']=base
        mat.diffuse_color=(*base,1.)
        nt=mat.node_tree
        e=next(n for n in nt.nodes if n.type=='EMISSION')
        src=e.inputs[0]
        if src.is_linked:
            multiply=place(nt,'MixRGB',119,631,'青夜罩染')
            multiply.blend_type='MULTIPLY'
            multiply.inputs[0].default_value=1
            multiply.inputs[2].default_value=(*tint,1.)
            nt.links.new(src.links[0].from_socket,multiply.inputs[1])
            nt.links.new(multiply.outputs[0],src)
        else:
            src.default_value=(*base,1.)
        return mat


def heavens(g,m):
    k=Mesh()
    centre=V((-110.2,108.,50.36))
    d=V((104.,-128.,0.)).normalized()
    u=Z.cross(d)
    for i,(r,h) in enumerate(((10.96,'tide'),(10.59,'pin'),(10.49,'indigo'),
                              (9.81,'wisp'),(9.58,'pearl'),(9.41,'moon'))):
        music.disk(k,centre+d*(i*.072),u,Z,r,m[h],144)
    for j in range(99):
        theta=j*TWO/99.
        p=centre+d*.451+(u*cos(theta)+Z*sin(theta))*10.123
        k.ball(p,(.081,)*3,m['pin'],5,3)
    # Silvered clouds on the moon are strokes on a curved path, with no text or bitmap.
    for j in range(3):
        pts=[]
        for t in np.linspace(0,1,57):
            a=TWO*t-(j-1)*.24
            r=1.91*t
            x=(-4.61+2.6*j)+r*cos(a)
            z=(1.781-j*1.61)+r*sin(a)
            pts.append(centre+u*x+Z*z+d*.51)
        path(k,pts,.102,m['cream'],.945,5)
    rng=Random(728)
    for i in range(482):
        p=V((rng.uniform(-195.,105.),146.,rng.uniform(21,93)))
        size=rng.uniform(.043,.186)
        k.ball(p,(size,)*3,m['pin' if i%4==0 else 'pearl'],6,4)
        if i%17==0:
            for axis in (u,Z):
                path(k,[p-3.9*size*axis,p,p+3.9*size*axis],size*.51,m['pin'],.973)
    k.finish('望舒 · 珠轮',g)


def wicks(g,m):
    k=Mesh()
    def dot(p,r):
        k.turn(p,[(r*.36,-.21),(r*.36,-.103),(r*.814,-.078),(r*.921,-.013),(r,0.)],
               m['tarnish'],9)
        k.rod(p-Z*.015,p+Z*.015,r,m['pin'],9)
        k.turn(p,[(r*.311,0.),(r*.52,.072),(r*.32,.108),(r*.023,.196)],m['heat'],8)
    for s in (-1.,1.):
        for i in range(8):
            dot(V((s*(1.899+.64*i),9.066,3.072)),.104)
        for i in range(7):
            dot(V((s*(1.752+.462*i),-.934,2.113)),.097)
        for x,y,z,r,h in ((11.43,8.93,1.5,.904,2.976),(13.34,-.48,.86,.722,2.976)):
            for j in range(4):
                q=V((s*x+(j-1.5)*1.377*r,y-2.58*r,z+2.015*r))
                k.rod(q,q+Z*(h-2.08)*r,.013,m['brass'],7)
                k.turn(q,[(.13*r,-.233*r),(.206*r,-.122*r),(.206*r,.119*r),
                          (.13*r,.215*r),(.12*r,.232*r)],m['honey'],10)
                for t in (-.212,.207):
                    k.rod(q+Z*(t-.022)*r,q+Z*(t+.025)*r,.174*r,m['tarnish'],9)
                k.rod(q-Z*.34*r,q-Z*.201*r,.024*r,m['petal'],5)
    k.finish('画阁 · 帘灯',g)


def flower(k,m,level,count,detailed):
    """Three whorls from the geometry of the flower carried by the apsara."""
    folds=[]
    steps,sides=(14,8) if detailed else (6,4)
    for j in range(count):
        a=j*TWO/count+.41*level
        u=X*cos(a)+Y*sin(a)
        v=Z.cross(u)
        pivot=u*.039+Z*(.01*level)
        def petal(t,b):
            spread=(.292-level*.093)*(1.+.071*sin(2.341*j+level))
            rise=(.147+level*.068)*(1.+.073*cos(3.918*j))
            return (pivot+u*(spread*t+.009*sin(2*pi*t))
                    +v*(b*(.102-level*.011)*sin(t*pi)**.764)
                    +Z*(rise*t**1.48+.027*sin(t*pi)*b*b))
        rows=[[petal(i/steps,2*a/sides-1) for a in range(sides+1)] for i in range(steps+1)]
        start=len(k.v)
        for i in range(steps):
            for a in (0,1):
                h=(('burnt','petal','edge','petal','burnt','seal'),
                   ('edge','inner','pearlpink','inner','petal','burnt'),
                   ('inner','cream','cream','pearlpink','inner','petal'))[level]
                c=h[min(5,int(i/steps*5.91+.253*a))]
                k.strip([row[a*sides//2:a*sides//2+sides//2+1] for row in rows[i:i+2]],m[c],True)
        path(k,[row[-1] for row in rows],.0049,m['thread'],.24)
        if detailed:
            path(k,[row[0]+u*.002 for row in rows],.0036,m['pin'],.4)
            for i in (-1,0,1):
                for offset in (-.0026,.0026):
                    pts=[row[sides//2+i*2]+Z*offset for row in rows]
                    path(k,pts,.0018 if i else .0025,m['pearlpink' if i else 'burnt'],.96,4)
        if detailed:
            fold=Matrix.Rotation(-(.967,.502,.151)[level],3,v)
            for idx in range(start,len(k.v)):
                p=V(k.v[idx])-pivot
                folds.append((idx,pivot+fold@(p-.327*v*p.dot(v))))
    return folds


def cup(k,m,detailed):
    layers=[flower(k,m,j,9-j,detailed) for j in range(3)]
    k.turn(V(),[(.061,-.063),(.086,-.047),(.108,-.008),(.114,.014),(.071,.043)],m['foot'],27)
    k.rod(-Z*.019,-Z*.013,.104,m['tarnish'],27)
    k.rod(Z*.009,Z*.016,.117,m['brass'],27)
    k.rod(Z*.013,Z*.022,.112,m['pin'],27)
    for j in range(15):
        a=TWO*j/15.
        k.ball(.109*(cos(a)*X+sin(a)*Y),(.009,.009,.013),m['brass'],6,4)
    k.turn(Z*.084,[(.047,-.067),(.079,-.016),(.088,.036),(.049,.058)],m['brass'],22)
    k.rod(Z*.121,Z*.141,.073,m['ember'],21)
    k.rod(Z*.126,Z*.155,.029,m['tarnish'],9)
    k.rod(Z*.127,Z*.216,.009,m['oxblood'],8)
    k.rod(Z*.187,Z*.226,.0094,m['ember'],8)
    if detailed:
        for j in range(21):
            a=TWO*j/21
            p=(X*cos(a)+Y*sin(a))*.099
            tip=p+Z*(.16+.021*sin(6*a))
            path(k,[p*.56,tip],.003,m['brass'],.512,4)
            k.ball(tip,.008,m['cream'],7,4)
    return layers


def flame(k,m):
    for shift,fac,shade in ((.0,1.,'ember'),(-.036,.797,'gleam'),(-.061,.617,'heat')):
        rows=[]
        for j in range(14):
            t=j/13.
            c=Z*(.272*t*fac)+Y*shift+X*(.034*t**2-.013*sin(pi*t*2))
            r=fac*.057*sin(pi*(.086+.914*t**.579))**1.586
            rows.append([c+r*(X*cos(j*TWO/12)+Y*sin(j*TWO/12)) for j in range(12)])
        k.strip(rows,m[shade],True,True)


def burn(sc,g,m,p,name,scale,phase,*,hero=False):
    root=attach(name,None,g)
    root.empty_display_size=.064
    root['dh_motion']=1
    k=Mesh()
    folds=cup(k,m,hero)
    obj=k.finish('莲灯 · '+name,g,center=False)
    obj.parent=root
    obj['dh_motion']=1
    if hero:
        obj.shape_key_add(name='水上盛开',from_mix=False)
        for i,layer in enumerate(folds):
            key=obj.shape_key_add(name='收拢 · '+str(i),from_mix=False)
            for idx,q in layer:
                key.data[idx].co=q
            for f in frames(sc,2):
                key.value=1.-ease((f-31.-i*4)/31.)
                key.keyframe_insert('value',frame=f)
    k=Mesh()
    flame(k,m)
    fire=k.finish('心焰 · '+name,g,center=False)
    fire.parent=root
    fire.location=Z*.208
    fire['dh_motion']=1
    if hero:
        base=fire.shape_key_add(name='直',from_mix=False)
        key=fire.shape_key_add(name='微焰',from_mix=False)
        key.slider_min=-1.
        for n,pt in enumerate(base.data):
            q=pt.co
            key.data[n].co=q+.079*X*(q.z/.272)**2.61-.015*Z*sin(11.*q.z)
        for f in frames(sc,2):
            t=(f-1)/24.
            key.value=.643*sin(t*9.27)+.307*sin(t*14.13+.32)
            key.keyframe_insert('value',frame=f)
    for f in frames(sc,1 if hero else 5):
        t=(f-1)/24.
        s=max(0.,(f-26)/24.) if hero else t
        h=.534*(1.-ease((f-1)/25.)) if hero else 0.
        dip=-.029*sin(10.*s)*np.exp(-2.53*s) if hero else 0.
        root.location=p+V((.161*s+.061*sin(2.043*s+phase),.121*s,
                          .049*scale+.009*sin(2.11*t+phase)+h+dip))
        root.rotation_euler=(.051*sin(1.82*t+phase),.066*sin(3.21*t+phase)+dip*1.3,
                             .244*s+.227*sin(1.12*t)+phase)
        root.scale=(scale,)*3
        if f==1:
            root.keyframe_insert('scale',frame=f)
        root.keyframe_insert('rotation_euler',frame=f)
        root.keyframe_insert('location',frame=f)
        size=max(.001,ease((f-47)/21.)) if hero else 1.
        fire.scale=(size,size,size*(1.+.161*sin(t*9.97+phase)+.063*sin(t*18.762)))
        fire.rotation_euler.y=.223+.126*sin(t*7.61+phase)
        fire.keyframe_insert('scale',frame=f)
        fire.keyframe_insert('rotation_euler',frame=f)
    return root


def wash(sc,m,lotus):
    """The colour follows a world-space point on the moving cup, including in close-up."""
    nt=m['darkwater'].node_tree
    output=nt.nodes['Material Output']
    p=place(nt,'NewGeometry',-975,-621)
    delta=place(nt,'VectorMath',-759,-612,'距盏底')
    delta.operation='DISTANCE'
    nt.links.new(p.outputs['Position'],delta.inputs[0])
    fall=place(nt,'MapRange',-501,-585,'灯影')
    fall.interpolation_type='SMOOTHSTEP'
    nt.links.new(delta.outputs['Value'],fall.inputs[0])
    fall.inputs['From Min'].default_value=.07
    fall.inputs['From Max'].default_value=.929
    fall.inputs['To Max'].default_value=0.
    light=place(nt,'Emission',-152,-488,'朱砂与泥金')
    light.inputs[0].default_value=(1.,.308,.052,1.)
    nt.links.new(fall.outputs['Result'],light.inputs[1])
    add=place(nt,'AddShader',957,-28)
    nt.links.new(output.inputs['Surface'].links[0].from_socket,add.inputs[0])
    nt.links.new(light.outputs[0],add.inputs[1])
    nt.links.new(add.outputs[0],output.inputs['Surface'])
    output.location=(1170,111)
    for f in frames(sc,3):
        sc.frame_set(f)
        t=(f-1)/24.
        delta.inputs[1].default_value=lotus.location
        delta.inputs[1].keyframe_insert('default_value',frame=f)
        gain=.033*ease((f-15)/17.)+ease((f-47.)/21.)*(.094+.013*sin(t*9.97))
        fall.inputs['To Min'].default_value=gain
        fall.inputs['To Min'].keyframe_insert('default_value',frame=f)
    sc.frame_set(1)


def ripples(sc,g,m):
    for i in range(3):
        k=Mesh()
        for j in range(7):
            a=TWO*j/7.+i*.711
            pts=[]
            for q in range(26):
                theta=a+(.759+.092*sin(a+2.4))*q/25.
                r=1.+.016*cos(theta*5+i)
                pts.append(V((r*cos(theta),r*sin(theta),0)))
            path(k,pts,.0064,m['gleam' if j%3==0 and i!=2 else 'tide'],.964,4)
        ob=k.finish('触水 · 涟波',g,center=False)
        ob['dh_motion']=1
        for f in frames(sc,2):
            t=(f-26.-i*6)/24.
            rad=.124+1.335*max(0.,t)**.788
            z=.033-.083*ease((t-1.072)/.884) if t>0 else -.077
            ob.location=ORIGIN+Z*z
            ob.scale=(rad,rad,.326)
            ob.keyframe_insert('location',frame=f)
            ob.keyframe_insert('scale',frame=f)


def drifting(sc,g,m):
    lotus=burn(sc,g,m,ORIGIN,'掌中莲',1.,0.,hero=True)
    wash(sc,m,lotus)
    ripples(sc,g,m)
    rng=Random(112)
    # Uneven distances make a drifting curve back to the light in the windows.
    points=[(1.17,-11.47),(-1.86,-11.51),(-3.86,-12.36),(-5.99,-13.52),
            (-9.757,-13.9),(-12.9,-12.6),(-14.3,-10.12),(-13.44,-8.61),
            (-10.79,-7.34),(-8.1,-7.43),(-4.34,-6.361),(-1.6,-5.51),
            (1.38,-5.763),(4.112,-6.64),(6.611,-8.0),(9.949,-8.56),
            (11.76,-7.84),(10.832,-5.997),(8.18,-4.03),(6.28,-2.537),
            (3.51,-2.54),(.565,-2.846),(-2.076,-3.17),(-5.84,-2.59),
            (-8.287,-5.12),(-10.411,-10.85),(.38,-9.111),(-6.3,-9.68)]
    for i,(x,y) in enumerate(points):
        burn(sc,g,m,V((x,y,0.)),'泊 '+str(i+1),rng.uniform(.536,.84),rng.random()*TWO)


def move(sc,g):
    def rail(t):
        land=ease(t/.217)
        open_=ease((t-.162)/.326)
        lift=ease((t-.424)/.569)
        eye=V((4.25-.56*land-.61*open_,-15.22+.471*open_,2.32-.907*land-.297*open_))
        target=V((3.954-.602*land+.384*open_,-12.55+.33*open_,.679-.465*land+.047*open_))
        eye=eye.lerp(V((9.813,-23.99,3.38)),lift)
        nd=(target-eye).normalized()
        far=V((-3.563,1.176,5.71))-eye
        target=eye+nd.lerp(far.normalized(),ease((t-.45)/.478)).normalized()*(2.6+lift*24.)
        return eye,target,.013*cos(1.839*pi*t)-.013*lift
    cam=camera(sc,g,'一灯 · 归池',*rail(0.)[:2],55.7)
    track(sc,cam,rail,step=2)
    for f,mm in ((1,55.7),(33,59.),(61,61.4),(92,46.),(139,30.7),(168,28.744)):
        cam.data.lens=mm
        cam.data.keyframe_insert('lens',frame=f)
    sc.frame_set(1)


def awaken(m):
    # The bud enters from the subdued wall colour. The red lake and gold leaf
    # warm together as the wick catches. The palace window tones stay fixed.
    for h in ('petal','cream','edge','burnt','pearlpink','seal','inner','brass','heart'):
        if h not in m:
            continue
        e=next(n for n in m[h].node_tree.nodes if n.type=='EMISSION')
        gain=e.inputs[1]
        if gain.is_linked:
            node=place(m[h].node_tree,'Math',304,-431,'灯明')
            node.operation='MULTIPLY'
            m[h].node_tree.links.new(gain.links[0].from_socket,node.inputs[0])
            m[h].node_tree.links.new(node.outputs[0],gain)
            gain=node.inputs[1]
        for f,v in ((1,.412),(23,.574),(46,.75),(64,1.064),(77,1.),(168,1.)):
            gain.default_value=v
            gain.keyframe_insert('default_value',frame=f)


def build(sc,preview):
    sc.frame_end=168
    m=Lamplight(preview)
    g=group('梦回 · 月上莲池')
    horizon.build(sc,m)
    heavens(g,m)
    pool.pool(sc,m,g)
    pool.platform(m,g,decor=True)
    pool.flowers(sc,g,m)
    court.court(m,preview)
    pennons.hang(sc,m)
    music.carpet(g,m)
    wicks(g,m)
    drifting(sc,g,m)
    awaken(m)
    move(sc,g)
