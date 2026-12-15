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
    return dict(offset_max_m=changes)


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
