"""Tailor the rush mantle around both moving shoulders on the landing views."""
import numpy as np


def modify(ob,fn):
    # Apply the same world-metre offset to the rest pose and both extremes.
    keys=ob.data.shape_keys.key_blocks
    if len(keys)!=3 or len(ob.modifiers):raise ValueError(ob.name)
    basis=np.array([p.co[:] for p in keys[0].data])+np.array(ob.location)
    delta=fn(basis)
    for key in keys:
        coords=np.empty(basis.size,dtype=np.float32)
        key.data.foreach_get('co',coords)
        result=coords.reshape(-1,3)+delta
        key.data.foreach_set('co',result.astype(np.float32).ravel())
    ob.data.vertices.foreach_set('co',np.asarray(basis+delta-np.array(ob.location),dtype=np.float32).ravel())
    ob.data.update()
    return np.linalg.norm(delta,axis=1).max().item()


def drape(sc,revision):
    changes={}
    def mantle(p):
        x,y,z=p.T
        r=y+2.247
        spread=np.exp(-((z-1.603)/.116)**2)
        s=np.clip(abs(r)/.155,0.,1.)**1.44
        outward=np.sign(r)*spread*s*.0813
        return np.stack(((x-.018)*.084*s*spread,outward,.032*spread*s),axis=1)
    for part in ('蓑衣内胎','草蓑','叠蓑'):
        ob=sc.objects['舟子 · '+part]
        changes[part]=modify(ob,mantle)
    def sleeve(p):
        x,y,z=p.T
        front=np.clip((x+.172)/.169,0,1)
        top=np.clip((z-1.433)/.195,0,1)*front
        return np.stack((-(x-.023)*.117*top,(y+2.246)*(-.092)*top,-.018*top),axis=1)
    ob=sc.objects['舟子 · 衣袖']
    changes['衣袖']=modify(ob,sleeve)
    if revision>=124:
        shoulders(ob)
    if revision>=125:
        coat=sc.objects['舟子 · 短褐']
        mod=coat.modifiers.new('膝弯与衣摆','SUBSURF')
        mod.subdivision_type='CATMULL_CLARK'
        mod.levels=mod.render_levels=2
        mod.boundary_smooth='PRESERVE_CORNERS'
    if revision>=126:trousers(coat,revision)
    if revision>=128:cuffs(sc)
    settings=dict(offset_max_m=changes)
    if revision>=129:
        from meshkit import aim
        light=sc.objects['船尾 · 对岸漫反光']
        if not light.parent or light.parent.name!='乌篷 · 船体轴':raise ValueError('Unknown lamp frame')
        light.location=(-1.201,-2.967,1.654)
        light.data.energy=10.922
        light.data.size=.833
        if revision>=130:
            light.location=(-1.317,-2.588,1.772)
            light.data.color=(.958,.862,.733)
            light.data.energy=3.183
            light.data.size=1.096
        aim(light,(-.092,-2.234,1.722))
        settings['bounce']=dict(position=list(light.location),diameter=light.data.size,watts=light.data.energy,rgb=list(light.data.color))
    if revision>=131:settings["fringe"]=fringe(sc,revision)
    return settings


def shoulders(ob):
    # The stern-side grip moves by a greater radius than the elbow. The upper
    # sleeve should follow the shoulder seam instead of rotating with the pole.
    blocks=ob.data.shape_keys.key_blocks
    if [k.name for k in blocks]!=['静止','推橹','回橹']:raise ValueError(ob.name)
    basis=np.array([v.co[:] for v in blocks[0].data])
    ids=np.arange(len(basis))%126
    if len(basis)!=252:raise ValueError('Unexpected stitching')
    basis[ids<18,2]-=.0116
    ob.data.vertices.foreach_set('co',basis.astype(np.float32).ravel())
    blocks[0].data.foreach_set('co',basis.astype(np.float32).ravel())
    x,y,z=(basis+np.array(ob.location)).T
    weight=np.clip((z-.548)/.82,0.,1.)
    move=np.stack((-.038*weight-.023*np.clip((z-1.065)/.84,0.,1.),
                   .014*weight+.027*weight*(x-.14),-.024*weight),axis=1)
    for sign,key in zip((-1.,1.),list(blocks)[1:]):
        original=np.array([q.co[:] for q in key.data])
        alpha=np.where(ids<18,1.,np.where(ids<36,.818,0.))[:,None]
        shift=alpha*(basis+move*sign-original)
        key.data.foreach_set('co',np.asarray(original+shift,dtype=np.float32).ravel())
    ob.data.update()


def trousers(coat,revision):
    """Keep the body, hems and boot bindings. Weave new creases around the two bent knees."""
    from math import exp,sin,cos
    from meshkit import Mesh,V,TAU,bpy
    from .scull import shape
    from .ferryman import SOLE
    k=Mesh()
    cloth=bpy.data.materials['短褐 · 靛蓝']
    group=coat.users_collection[0]
    # Mask just the old tubes built by ferryman.suit. Each leg used 4x16 points,
    # followed by two boot rings and 2 bindings (2x14+4x16).
    if len(coat.data.vertices)!=690:raise ValueError(len(coat.data.vertices))
    ids=[i+offset for offset in (0,156) for i in range(64)]
    weight=coat.vertex_groups.new(name='原裤腿')
    weight.add(ids,1.,'REPLACE')
    mask=coat.modifiers.new('原裤腿 · 可恢复','MASK')
    mask.vertex_group=weight.name
    mask.invert_vertex_group=True
    for side in (-1,1):
        ankle=V((.085+.064*side,-2.244+.188*side,SOLE+.076))
        knee=V((-.053+.035*side,-2.234+.168*side,.852))
        hip=V((.152,-2.244+.087*side,1.191))
        def point(u,a):
            # Two lengths of cloth in slight tension, with slack on the inside of the joint.
            t=u*.677+.163
            kink=((t-.5)**2+.0047)**.5
            axis=knee+(knee-ankle+hip-knee)*(t-.5)+(hip+ankle-2*knee)*kink
            ease=.006*sin(5*a+1.1*side+u*2.38)+.0027*cos(8*a+u*5.42)
            b=.074+.044*u+.007*sin(u*4.42)
            def ridge(t,spread,tilt):
                if revision>=127:
                    # A separate tension line for the trailing foot.
                    tilt*=side*(.828+.181*sin(26*t))
                    t+=.056*sin(15*t+1.617*side)+.018*side
                d=(u-t+tilt*sin(a+.31*side)+.027*cos(a*2.)) / spread
                return exp(-d*d)-.569*exp(-(d-1.63)**2)
            fold=.015*ridge(.166,.032,-.062)+.009*ridge(.289,.027,.053)
            fold+=.013*ridge(.431,.031,.068)+.012*ridge(.561,.028,-.074)
            fold+=.009*ridge(.697,.038,.097)
            if revision>=127:
                fold*=.625+.112*sin(3*a-5*u+side)
                b-=.0045
                ease+=.00261*sin(11*a+u*4.88+side*1.52)
            r=b+ease+(.768+.323*cos(a))*fold
            return axis+V((cos(a)*r,sin(a)*r*.936,.011*sin(2*a+u)*u))
        rings=[[point(i/52,TAU*j/32) for j in range(32)] for i in range(53)]
        k.strip(rings,cloth,True,True)
    ob=k.finish('舟子 · 膝褶',group)
    ob.parent=coat.parent
    ob.shape_key_add(name='静止',from_mix=False)
    for sign in (-1,1):shape(ob,sign)
    keys=ob.data.shape_keys
    source=coat.data.shape_keys.animation_data
    keys.animation_data_create()
    keys.animation_data.action=source.action
    keys.animation_data.action_slot=source.action_slot
    return ob.name


def cuffs(sc):
    """A gathered outer sleeve from the elbow to the original blue cuff."""
    from math import exp,cos,sin
    from meshkit import Mesh,V,X,Z,TAU,bpy
    from .scull import shape
    from .ferryman import GRIPS,staff
    indigo=bpy.data.materials['短褐 · 靛蓝']
    source=sc.objects['舟子 · 袖褶']
    source.hide_render=True
    source.hide_set(True)
    folds=Mesh()
    for sign,u in zip((-1,1),GRIPS):
        elbow=V((.017-.057*sign,-2.246+.221*sign,1.349+.023*sign))
        wrist=staff(u)+X*.057
        sleeve=wrist-elbow
        along=sleeve.normalized()
        outside=along.cross(Z).normalized()
        cross=along.cross(outside).normalized()
        def thread(t,a):
            edge=outside*cos(a)+cross*sin(a)
            # A cloth roll has no closed metal rim. Fade the ridges into a seam on the inside.
            def fold(centre,width,slant):
                d=(t-centre+slant*sin(a+.196*sign)+.014*sin(2*a))/width
                return exp(-d*d)-.29*exp(-(d-1.46)**2)
            shoulder=.101-.026*t
            edgefold=.0107*fold(.675,.031,.035)+.0104*fold(.785,.029,.019)
            offset=.0134*fold(.179,.049,-.086)+.0097*fold(.378,.046,.079)
            wobble=.0029*sin(6*a+6*t)+.0024*cos(4*a-2*t)
            radius=(shoulder+.0032+(.847+.215*cos(a+sign))*(offset+edgefold)+wobble)
            return elbow+sleeve*t+edge*radius
        rows=[[thread(i*.861/46,TAU*j/31) for j in range(31)] for i in range(47)]
        for sign_ in (-1,1):
            row=rows[0] if sign_<0 else rows[-1]
            base=elbow if sign_<0 else elbow+sleeve*.861
            seam=[base+(pt-base)*.73+along*(.007*sign_) for pt in row]
            if sign_<0:
                # Round the elbow underneath the heavier overcoat.
                rows.insert(0,[base+along*(-.045)+(pt-base)*.856 for pt in row])
                rows.insert(0,[base+along*(-.064)+(pt-base)*.428 for pt in row])
                rows.insert(0,[base+along*(-.069)+(pt-base)*.004 for pt in row])
            else:rows.append(seam)
        folds.strip(rows,indigo,True,True)
    ob=folds.finish('舟子 · 挽袖',source.users_collection[0])
    ob.parent=source.parent
    ob.shape_key_add(name='静止',from_mix=False)
    for sign in (-1,1):shape(ob,sign)
    keys=ob.data.shape_keys
    motion=source.data.shape_keys.animation_data
    keys.animation_data_create()
    keys.animation_data.action=motion.action
    keys.animation_data.action_slot=motion.action_slot


def fringe(sc,revision):
    """Blend the smooth lower edge into uneven, rain-heavy sheaves, with the original body motion."""
    from math import sin,cos,floor
    from random import Random
    from meshkit import Mesh,V,Z,TAU,bpy
    from .scull import shape
    source=sc.objects['舟子 · 蓑衣内胎']
    rest=source.data.shape_keys.key_blocks['静止']
    points=[pt.co+source.location for pt in rest.data]
    if len(points)!=4*54:raise ValueError('Unexpected mantle construction')
    def along(row,angle):
        f=54*angle/TAU
        k=floor(f)
        return points[k%54+row*54].lerp(points[(k+1)%54+row*54],f-k)
    rng=Random(719)
    tints=[bpy.data.materials['蓑衣 · '+str(i)] for i in range(4)]
    straw=Mesh()
    for i in range(123):
        start=TAU*(i+rng.uniform(-.27,.27))/123
        fall=.064+.012*sin(13*start)+.011*cos(8*start)+rng.uniform(-.023,.019)
        swing=rng.uniform(-.017,.017)
        for j in range(rng.randint(3,6)):
            a=start+rng.uniform(-.024,.024)
            n=V((cos(a),sin(a),.18))
            side=V((-sin(a),cos(a),0.))
            end=along(0,a)
            high=along(1,a-.016)
            pull=(end-high).normalized()
            d=rng.uniform(.004,.018)
            edge=end+d*n+side*swing*.5
            size=fall*rng.uniform(.55,1.27)
            widths=[.002,.0053,.0042,.0029,.00056]
            if revision>=132:
                # The bundles converge while wet. Let occasional individual fibres hang free.
                size*=.742+.142*cos(5*a+.76)+.091*sin(37*a)+.248*(j==2)
                if j!=2:swing*=.871
                edge+=side*(start-a)*.175-n*(d-.007)*.27
                widths=[.0019,.0043,.0039,.00213,.00031]
            tip=edge+(pull*.595-Z*.55)*size+side*(swing+rng.uniform(-.008,.008))
            path=[high-n*.012,high.lerp(end,.66)+n*(d+.006),edge,
                  edge.lerp(tip,.629)+n*.0021,tip]
            straw.tube(path,widths,rng.choice(tints),4)
    ob=straw.finish('舟子 · 蓑脚',source.users_collection[0])
    ob.parent=source.parent
    ob.shape_key_add(name='静止',from_mix=False)
    for sign in (-1,1):shape(ob,sign)
    keys=ob.data.shape_keys
    motion=source.data.shape_keys.animation_data
    keys.animation_data_create()
    keys.animation_data.action=motion.action
    keys.animation_data.action_slot=motion.action_slot
    return dict(name=ob.name,seed=719,strands=len(straw.v)//20)
