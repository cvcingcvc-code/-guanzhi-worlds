"""A visitor on the bridge, in metres. The silhouette and every parasol rib are geometry."""
from math import cos,sin,floor
from random import Random
from meshkit import bpy,group,Mesh,V,X,Y,Z,TAU,Matrix
from palette import finish
from pigments import Surface,scale


def deck(y):
    # Interpolate between the real paver corners in banks.py.
    k=(y+85)*1.2
    j=max(0,min(23,floor(k)))
    u=max(.007,min(.993,k-j))
    def level(x):return .045+1.46*max(0,1-(x/12.-1)**2)**1.28
    return level(j+.007)+(level(j+.993)-level(j+.007))*(u-.007)/.986


def weave(name,rgb,sheen=.21):
    m=finish(name,rgb)
    surface=Surface(m)
    weave=surface.field(223.,63,2,(1,.64,1.82))
    yarn=surface.field(18.,-378,3,(1.21,1,.61))
    col=surface.ramp(yarn,[(.224,scale(rgb,.625)),(.736,scale(rgb,1.344))],-627,33,'绢色')
    surface.complete(col,weave,yarn,.614,.00038,.341)
    surface.feed(surface.bs,'Sheen Weight',sheen)
    return m


def garments():
    return dict(ink=weave('鹤氅 · 黛青',(.0084,.027,.049)),band=weave('镶边 · 缂丝',(.046,.124,.163)),
             red=weave('油纸 · 朱砂',(.54,.017,.008),.024),thread=weave('束发与流苏',(.219,.011,.007)),
             fur=weave('披领 · 月白',(.786,.722,.61),.591),plum=weave('瑞梅 · 蕊',(.951,.684,.413),.096),
             trim=finish('绣线 · 金',(.621,.413,.146),.4,.38),dark=finish('乌木 · 伞顶',(.015,.006,.004),.265),
             bamboo=finish('伞骨 · 水竹',(.39,.177,.068),.43),hair=finish('发髻',(.014,.009,.009),.44),
             boot=finish('靴 · 皂',(.018,.012,.011),.551),skin=finish('肤 · 背光',(.45,.246,.164),.634))


def figure(o,m,g,step):
    """From the back, gazing up. One hand steadies the shaft, the other rests in the left sleeve."""
    body,coat,silk,trim,hair=Mesh(),Mesh(),Mesh(),Mesh(),Mesh()
    rng=Random(617)
    for s in (-1,1):
        x=.091*s
        y=.093*s
        z=deck(o.y+y)-o.z
        shoe=o+V((x,y,z))
        if step>=4:
            boots(body,m,shoe,s)
        else:
            body.rod(shoe,shoe+V((-.012*s,.013,.433)),(.054,.077),m['boot'],14)
            body.ball(shoe+V((.009*s,.059,.046)),(.063,.147,.053),m['boot'],16,9)
        hip=o+V((.087*s,.003,.876))
        knee=shoe+V((.012*s,.022,.488))
        body.tube([shoe+Z*.283,knee,hip],[.071,.086,.122],m['ink'],16)
        shoulder=o+V((.172*s,.014,1.311))
        elbow=o+V((s*.206,-.019 if s<0 else .024,1.036))
        wrist=o+(V((.227,.183,1.122)) if s>0 else V((-.076,.124,.898)))
        body.tube([shoulder,elbow,wrist],[.104,.102,.081],m['band'],20)
        body.rod(wrist+(elbow-wrist).normalized()*.039,wrist,.082,m['trim'],22)
        if s>0:
            hand=o+V((.248,.185,1.136))
            body.ball(hand,(.041,.046,.062),m['skin'],16,8)
            for j in range(4):
                body.ball(hand+V((-.018,.033,.032-.021*j)),(.033,.013,.012),m['skin'],13,6)
    body.ball(o+Z*1.104,(.195,.126,.305),m['ink'],22,14)
    body.rod(o+Z*1.304,o+Z*1.55,.062,m['skin'],20)
    # Collar compression and a slight wind across the long pleats.
    def fold(r,h,v,q):
        a=TAU*q
        p=h/1.4
        theta=a+.207*(1-p)+.042*sin(a*7.9+h*2.3)
        swell=(.16+.84*(1-p)**2)
        k=1.+swell*(.061*sin(13*theta+.22)+.053*cos(7*theta+1.63)+.033*cos(21*theta+.57)+.073*sin(4*theta))
        return o+V((r*cos(a)*k+.095*(1-p)**3, v*sin(a)*k-.077*(1-p)**2,
                    h+.024*(1-p)**3*(sin(5*a+.16)+.423*cos(13*a))+.047*cos(a-.493)*max(0.,p-.9)))
    hem=[(.36,.111,.27),(.361,.124,.269),(.358,.151,.268),(.353,.196,.262),(.337,.242,.251),
         (.318,.319,.243),(.286,.522,.196),(.25,.763,.164),(.228,.923,.146),
         (.247,1.068,.151),(.247,1.219,.163),(.226,1.326,.156),(.196,1.372,.136),
         (.136,1.403,.094),(.092,1.413,.07)]
    for j,(u,v) in enumerate(zip(hem,hem[1:])):
        rows=[]
        for k in range(5):
            row=tuple(a+(b-a)*k/4 for a,b in zip(u,v))
            rows.append([fold(*row,i/152) for i in range(152)])
        coat.strip(rows,m[['trim','band','ink','band','ink'][min(j,4)]],True,True)
    for j in (1,4):
        trim.tube([fold(*hem[j],i/152) for i in range(153)],.0033,m['trim'],5)
    if step>=7:shoulder_layer(o,m,g,fold,hem)
    # The double fall of the collar leaves the bun and gold pin visible.
    for number in range(2):
        points=[]
        for i in range(77):
            a=TAU*i/76
            k=.95-.113*number
            points.append(o+V((.181*cos(a)*k,.144*sin(a)*k,1.383+.06*number+.025*sin(a))))
        coat.tube(points,.061,m['fur'],12)
        for k in range(164):
            d=points[rng.randint(0,75)]
            coat.ball(d+V((rng.gauss(0,.023),rng.gauss(0,.023),.011+rng.gauss(0,.012))),
                      (.029,.033,.045),m['fur'],8,5)
    crown=o+V((-.018,.023,1.576))
    body.ball(crown+Y*.041,(.083,.087,.111),m['skin'],26,16)
    hair.ball(crown,(.101,.118,.124),m['hair'],28,18)
    hair.ball(crown+V((-.014,-.073,.082)),(.083,.073,.076),m['hair'],22,14)
    trim.rod(crown+V((.126,-.092,.117)),crown+V((-.158,-.067,.081)),.0043,m['trim'],8)
    trim.ball(crown+V((-.148,-.067,.082)),.014,m['plum'],12,8)
    for j in range(3):
        a=crown+V((-.146+.008*j,-.067,.082))
        trim.rod(a,a-Z*(.063+.018*j),.0017,m['trim'],5)
        trim.ball(a-Z*(.063+.018*j),.005,m['trim'],7,6)
    for s in (-1,1):
        a=crown+V((.045*s,-.104,.066))
        silk.tube([a,a+V((s*.014,-.034,-.172)),a+V((s*.038,-.075,-.259)),a+V((.08,-.075,-.514))],
                  [.016,.011,.013,.006],m['thread'],7)
    for ms,name in [(body,'行旅 · 袖与靴'),(coat,'鹤氅 · 挡风'),(hair,'行旅 · 云髻'),(trim,'行旅 · 簪与织金'),(silk,'行旅 · 发带')]:
        ms.finish(name,g)
    return crown


def parasol(o,m,g):
    """Oiled paper on 32 bamboo ribs, with a small spray of plum flowers on one side."""
    frame,canopy,cord,pattern=Mesh(),Mesh(),Mesh(),Mesh()
    stem=o+V((.248,.185,1.136))
    peak=o+V((.14,-.137,2.123))
    axis=(peak-stem).normalized()
    u=Y.cross(axis).normalized()
    v=axis.cross(u)
    n=32
    frame.rod(stem-.276*axis,peak,.0132,m['bamboo'],16)
    frame.rod(stem-.288*axis,stem-.104*axis,.0176,m['dark'],16)
    frame.rod(peak-.421*axis,peak-.37*axis,.026,m['dark'],16)
    frame.rod(peak-.058*axis,peak+.063*axis,.034,m['dark'],20)
    frame.rod(peak+.013*axis,peak+.039*axis,.035,m['trim'],20)
    frame.ball(peak+.065*axis,.022,m['dark'],16,9)
    def p(t,a,h=0.):
        # Fraction of radial distance, angle and offset along the handle.
        sag=.0043*t*(1.-cos(a*n))
        return peak+.672*t*(u*cos(a)+v*sin(a))+axis*(-.129*t-.077*t*t+h-sag)
    for j in range(n):
        a=TAU*j/n
        frame.tube([p(t/12,a,-.0055) for t in range(13)],.0048,m['bamboo'],7)
        frame.rod(peak-axis*.412,p(.537,a,-.005),.0036,m['bamboo'],6)
        cord.tube([p(t/8,a,.0011) for t in range(9)],.00131,m['trim'],5)
        frame.ball(p(1,a,-.006),(.009,.009,.012),m['dark'],8,5)
    for t0,t1,mat in [(1.003,.982,'dark'),(.982,.969,'trim'),(.969,.939,'red'),
                      (.939,.93,'trim'),(.93,.143,'red'),(.143,.09,'trim'),(.09,.026,'dark')]:
        segments=int(1+18*(t0-t1))
        canopy.strip([[p(t0+(t1-t0)*j/segments,TAU*i/(5*n)) for i in range(n*5)] for j in range(segments+1)],
                     m[mat],True,True)
    for a0,t0,line in [(4.207,.907,.52),(4.291,.782,-.41),(4.126,.83,.031)]:
        path=[p(t0-.34*k/16,a0+line*k/16+.03*cos(.61*k),.0031) for k in range(17)]
        pattern.tube(path,[.0054-.00028*k for k in range(17)],m['dark'],6)
        for f in (5,11,15):
            base=path[f]
            for j in range(5):
                a=TAU*j/5
                pattern.ball(base+.012*(u*cos(a)+v*sin(a))+axis*.004,.0087,m['plum'],7,5)
            pattern.ball(base+.009*axis,.0073,m['trim'],6,5)
    frame.finish('伞 · 竹骨与撑杆',g)
    canopy.finish('伞 · 油纸与包边',g)
    cord.finish('伞 · 金线',g)
    pattern.finish('伞 · 梅枝',g)
    return dict(ribs=n,peak=list(peak),handle=list(stem),radius_m=.672,axis=list(axis))


def install(sc,step):
    g=group('47 · 望阙 · 桥上独立')
    m=garments()
    x,y=1.473,-70.413
    if step>=2:x,y=.721,-73.468
    base=V((x,y,deck(y)))
    crown=figure(base,m,g,step)
    layout=parasol(base,m,g)
    layout.update(base=list(base),crown=list(crown),variant=step)
    if step>=3:layout['bridge']=bridge(sc)
    if step>=5:layout['bounce']=return_light(base,g if step>=6 else None)
    return layout


def bridge(sc):
    """Jointed courses on the crown of the vault. Keep measured upper corners unchanged."""
    from roof import solid_strip
    from drifts import field
    from math import exp
    rng=Random(682)
    g=group('48 · 御桥 · 泥融')
    old=sc.objects['桥面与纵缝 · 0']
    old.hide_render=old.hide_viewport=True
    glazes=[]
    for i,color in enumerate([(.173,.176,.184),(.221,.212,.194),(.142,.156,.162)]):
        m=finish('霜浸 · '+str(i),color)
        a=Surface(m)
        vein=a.field(2.879,688,5,(.6,1.54,.5),.48)
        rough=a.field(27.,238,4,(1.1,1.03,.52))
        grit=a.field(134.,-83,2)
        water=a.field(.832,-563,6,(1.48,.851,1.0),.656)
        patina=a.ramp(vein,[(.136,scale(color,.628)),(.684,scale(color,1.255)),
                       (.352,scale(color,.77)),(.398,scale(color,1.073))],-714,641,'片麻岩 · 流纹')
        dry=a.ramp(water,[(.379,(.013,)*3),(.52,(.905,)*3)],-674,-724,'干湿交界')
        pool=a.mix((.021,.027,.029,1.),patina,dry,-228,637)
        micro=a.mix(rough,grit,.493,-612,-87)
        bump=a.mix(rough,micro,dry,-314,57)
        a.complete(pool,bump,rough,.376,.0031,.341,.182)
        a.feed(a.bs,'Roughness',a.mix((.112,)*3+(1.,),(.587,)*3+(1.,),dry,348,83))
        a.feed(a.bs,'Coat Roughness',a.mix((.093,)*3+(1.,),(.416,)*3+(1.,),dry,321,276))
        glazes.append(m)
    pavers=Mesh()
    width=12.612/8
    for j in range(24):
        for k in range(8):
            x=(k-4)*width+.006
            w=width-.012
            rows=[]
            for t in (.007,.993):
                y=-85+(j+t)/1.2
                h=deck(y)
                rows.append([(x+dx,y,h+off) for dx,off in [(w,-.098),(0,-.098),(0,0),(w,0)]])
            solid_strip(pavers,rows,rng.choice(glazes),False)
    obj=pavers.finish('桥面 · 苔青与墨灰',g,.008)
    # Thin wind-torn tongues. Recess each edge below the surface.
    ice=Mesh()
    snow=bpy.data.materials['snow']
    for s in (-1,1):
        rows=[]
        for j in range(255):
            y=-84.95+19.88*j/254
            mid=5.1+.426*sin(y*1.163+s)+.491*field(y,s,.374)
            if s<0:mid-=1.242*exp(-((y+76.62)/1.34)**2)
            row=[]
            for i in range(51):
                t=i/50
                x=s*(mid-1.18+(7.429-mid)*t)
                n=.37*field(x,y,2.42)+.124*field(x,y,7.53)+.074*field(x,y,13.23)
                z=min(.055,.098*(abs(x)-mid+n))+.025*field(x,y,3.046)
                if i==0 or j in (0,254):z=-.044
                row.append((x,y,deck(y)+z))
            rows.append(row if s>0 else row[::-1])
        ice.strip(rows,snow,smooth=True)
    ice.finish('风推 · 残边',g)
    slush=Mesh()
    # Little scraps of slush dragged in from each bridge approach.
    for i in range(786):
        y=rng.uniform(-84.61,-65.08)
        x=rng.choice((-1,1))*(4.54-2.86*rng.random()**3)
        if x>0 and abs(y+70.41)<.51 and x<1.91:continue
        r=rng.triangular(.008,.106,.018)
        for j in range(1+rng.randrange(4)):
            c=x+rng.gauss(0,.162)
            d=y+rng.gauss(0,.197)
            w=r if not j else r*rng.uniform(.129,.418)
            edge=[V((cos(k*TAU/9)*w,sin(k*TAU/9)*w*1.753,0))*rng.uniform(.672,1.297) for k in range(9)]
            def loc(q,u,h):
                a,b=q.x*u+c,q.y*u+d
                return a,b,deck(b)+h
            slush.strip([[loc(q,u,z) for q in edge] for u,z in [(1.,-.008),(.821,.063*w),(.03,.006+w*.169)]],snow,True,True)
    slush.finish('扫痕 · 凝泥与碎雪',g)
    return dict(pavers=24*8,original=old.name,top_normals=min(f.normal.z for i,f in enumerate(obj.data.polygons) if i%6==2))

def boots(body,m,shoe,s):
    """Thin snow boot sole, following the stone course even at the raised toe."""
    x,y,z=shoe
    def outline(theta,shrink,rise):
        # The ankle is set back from centre. Both toes point slightly out.
        forward=.061+.139*shrink*sin(theta)
        u=.059*shrink*cos(theta)*(1+.081*sin(theta))
        a,b=x+u+s*.119*forward,y+forward-.119*s*u
        up=deck(b)+.00013+rise+max(0.,forward-.134)**2*4.307
        return V((a,b,up))
    for colour,lo,hi in [('dark',(.962,0.),(1.,.014)),('boot',(1.,.014),(.979,.024))]:
        rows=[[outline(TAU*i/28,*k) for i in range(28)] for k in (lo,hi)]
        start=len(body.v)
        body.strip(rows,m[colour],True,True)
        if not lo[1]:body.face(tuple(reversed(range(start,start+28))),m[colour])
    rows=[]
    for j in range(12):
        t=j/11
        row=[]
        for i in range(28):
            a=TAU*i/28
            foot=outline(a,.979,.024)
            shaft=shoe+V((.058*cos(a),.066*sin(a),.149))
            p=foot.lerp(shaft,t*t)
            p.z+=.018*sin(t*TAU*.5)
            row.append(p)
        rows.append(row)
    body.strip(rows,m['boot'],True,True)
    body.rod(shoe+Z*.093,shoe+V((-.012*s,.013,.433)),(.052,.077),m['boot'],21)


def return_light(o,receiver):
    from meshkit import lamp
    g=group('49 · 御桥 · 檐灯回光')
    target=o+Z*1.396
    records=[]
    for tag,rel,rgb,power,width,height in [
          ('宫门侧 · 绢灯返光',(-4.763,-2.759,2.872),(1.,.664,.434),132.2,2.783,1.421),
          ('雪岸侧 · 青天光',(4.573,2.482,4.17),(.493,.681,1.),237.,3.194,2.857)]:
        if receiver:
            # Leave only a soft spill outside the actor mark.
            spill=lamp(g,tag+' · 散逸',o+V(rel),rgb,power*.095,width,target)
            spill.data.shape='RECTANGLE'
            spill.data.size_y=height
            power*=.597 if rel[0]<0 else .186
        ob=lamp(g,tag,o+V(rel),rgb,power,width,target)
        if receiver:
            ob.light_linking.receiver_collection=receiver
            ob.visible_glossy=False
        ob.data.shape='RECTANGLE'
        ob.data.size_y=height
        records.append(dict(name=tag,position=list(ob.location),target=list(target),energy=power,
                            width=width,height=height,spectrum=rgb,
                            receiver=receiver.name if receiver else 'all',
                            spill=spill.data.energy if receiver else 0.))
    return records


def shoulder_layer(o,m,g,fold,hem):
    """A scalloped silk layer above the large pleats, stitched on the bias."""
    cape,edge,embroidery=Mesh(),Mesh(),Mesh()
    def radius(z):
        for (r0,h0,v0),(r1,h1,v1) in zip(hem,hem[1:]):
            if h0<=z<=h1:
                t=(z-h0)/(h1-h0)
                return r0*(1-t)+r1*t,v0*(1-t)+v1*t
        raise ValueError(z)
    def drape(q,t,bump=0.):
        a=q*TAU
        lobes=.5+.5*cos(10*a)
        h=1.398-(.232+.036*lobes+.081*max(0,-sin(a))**8+.019*cos(a-1.8))*t
        r,v=radius(h)
        w=(.012+.027*t**2+.008*t*sin(15*a)+bump)
        return fold(r+w,h,v+w,q)
    width=200
    for t0,t1,key in [(1.015,.965,'trim'),(.965,.814,'band'),(.814,.795,'trim'),(.795,0.,'ink')]:
        size=int(2+24*(t0-t1))
        rows=[[drape(i/width,t0+(t1-t0)*j/size) for i in range(width)] for j in range(size+1)]
        cape.strip(rows,m[key],True,True)
    for t,r,key in [(1.013,.0049,'band'),(.953,.0021,'trim')]:
        edge.tube([drape(i/width,t) for i in range(width+1)],r,m[key],6)
    # Small paired leaves woven along the wide hem.
    def low(q,h):
        r,v=radius(h)
        return fold(r+.004,h,v+.004,q)
    for j in range(18):
        q=j/18
        for s in (-1,1):
            for k in range(2):
                path=[]
                for i in range(11):
                    t=i/10
                    u=q+s*((.016+.005*k)*t+.0044*sin(TAU*t))
                    h=.211+.052*t+.017*k+.018*sin(TAU*t)
                    path.append(low(u,h))
                embroidery.tube(path,[.0023+.0018*sin(i/20*TAU) for i in range(11)],m['trim' if not k else 'band'],5)
        embroidery.ball(low(q,.269),.008,m['trim'],8,5)
    # Two little tassels trail down from a woven knot between the shoulder blades.
    clasp=drape(.75,.851,.005)
    embroidery.ball(clasp,(.032,.012,.03),m['band'],20,11)
    embroidery.ball(clasp-Y*.012,(.015,.006,.017),m['trim'],14,8)
    for s in (-1,1):
        p=clasp+X*.017*s
        q=clasp+V((.047*s+.039,.013,-.27-.049*s))
        path=[]
        for i in range(16):
            t=i/15
            path.append(p.lerp(q,t)+V((-.031*sin(4.6*t),-.026*sin(5*t),0)))
        embroidery.tube(path,.0043,m['thread'],8)
        q=path[-1]
        embroidery.ball(q,.011,m['trim'],11,7)
        for j in range(8):
            a=TAU*j/8
            embroidery.rod(q,q+V((.011*cos(a)+.013,.012*sin(a),-.086)),(.0042,.0017),m['thread'],6)
    cape.finish('鹤氅 · 织锦披肩',g)
    edge.finish('鹤氅 · 滚边',g)
    embroidery.finish('鹤氅 · 织花与双穗',g)
