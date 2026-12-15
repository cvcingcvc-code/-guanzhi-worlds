"""Three interlocking watersheds above the far bend. South-facing cameras only."""
from math import exp,sin,cos
from mathutils import noise
from meshkit import V,Mesh,bpy

# Along/across the valley, in metres. No camera-relative transforms or flat backdrops.
ALONG=V((-.1075,-.9942,0.)).normalized()
ACROSS=V((ALONG.y,-ALONG.x,0.))
ORIGIN=V((1.362,0.,0.))

# First the low shoulder on the west bank, then a notch, then the high saddle in the east.
RIDGES=[
    (70.,18.44,9.34,[(-20.,6.74,11.),(-9.,2.64,7.),(19.,4.82,10.),(31.,5.42,6.)]),
    (115.,29.41,12.94,[(-33.,6.73,12.),(-9.5,8.86,12.),(14.,1.12,7.),(25.,9.23,16.),(39.,5.31,8.)]),
    (182.,45.8,15.471,[(-52.,12.61,22.),(-3.,4.19,20.),(14.,13.8,9.),(26.,13.56,14.),(52.,8.56,13.)])]


def terrain(spec,i,revision):
    away,w,low,summits=spec
    total=away+32.68
    def pt(x,v):
        # Offset the spurs laterally down the slope. The original crest does not repeat at other depths.
        c=3.717*i
        y=away+v*w+3.12*sin(.073*x+c)+.74*sin(.213*x+c*2.74)
        s=x+v*(3.86*sin(.083*x+c)+.324*w)
        peak=low+sum(h*exp(-((s-p)/radius)**2) for p,h,radius in summits)
        if revision>=119:
            # A little room above the profile, especially over the western saddle.
            if i==2:peak-=3.52+1.75*cos(s*.087-1.24)
            if i==1:peak-=1.44+1.21*cos(s*.133+2.65)
        bank=1.-abs(v)**1.468
        def f(scale):
            return noise.noise((s*scale,y*scale*.613,c+9.81),noise_basis='PERLIN_NEW')
        detail=3.27*f(.13)+1.74*f(.31)+.813*f(.765)+.369*f(1.82)+.257*f(4.26)
        z=-1.732+bank*(peak+1.732+detail*(.43+.004*total))
        return ORIGIN+ACROSS*x+ALONG*y+V((0.,0.,z))
    return [[pt(j*total/1300,t/20) for j in range(-515,516)] for t in range(-20,21)]


def lay(sc,revision):
    group=bpy.data.collections['52 · 南埠']
    stats=[]
    for i,spec in enumerate(RIDGES):
        old=sc.objects['苍岭 · 南埠'+str(i)]
        old.hide_render=True
        old.hide_set(True)
        material=old.data.materials[0]
        if revision>=120:material=drifts(material,i)
        bank=terrain(spec,i,revision)
        k=Mesh()
        k.strip(bank,material,smooth=True)
        ob=k.finish('南岭 · '+('茶坡','回涧','叠嶂')[i],group)
        stats.append(dict(object=ob.name,original=old.name,shade=material.name,
            centre=spec[0],min_z=min(v[2] for v in k.v),max_z=max(v[2] for v in k.v)))
        if revision>=121 and i<2:stats[-1]["cover"]=brush(group,bank,i,material,revision)
    return stats


def drifts(source,i):
    """Trap the thickest air at the feet of the hills. Leave all town materials and the shared group alone."""
    mat=source.copy()
    mat.name='雾绡 · '+('茶坡','回涧','叠嶂')[i]
    g=mat.node_tree
    out=next(n for n in g.nodes if n.type=='OUTPUT_AOV' and n.aov_name=='AirWeight')
    path=out.inputs['Value'].links[0].from_socket
    def put(kind,x,y):
        n=g.nodes.new('ShaderNode'+kind)
        n.location=(x*221,-1980-y)
        return n
    def bind(arg,target):
        if isinstance(arg,(float,int)):target.default_value=arg
        else:g.links.new(arg,target)
    def op(kind,a,b,x,y=0):
        n=put('Math',x,y)
        n.operation=kind
        bind(a,n.inputs[0])
        bind(b,n.inputs[1])
        return n.outputs[0]
    p=put('NewGeometry',-3,0).outputs['Position']
    scale=put('VectorMath',-2,445)
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(.043,.037,.326)
    bind(p,scale.inputs[0])
    noise=put('TexNoise',-1,445)
    bind(scale.outputs[0],noise.inputs['Vector'])
    noise.inputs['Scale'].default_value=1.
    noise.inputs['Detail'].default_value=4.42
    noise.inputs['Roughness'].default_value=.556
    sep=put('SeparateXYZ',-2,0)
    bind(p,sep.inputs[0])
    height=op('SUBTRACT',sep.outputs['Z'],[11.6,15.4,24.3][i],-1)
    ripple=op('SUBTRACT',noise.outputs[0],.5,0,450)
    level=op('ADD',height,op('MULTIPLY',ripple,[17.,22.,28.][i],1,430),2,286)
    # The fold of each valley gradually disappears in the mist. Use world coordinates in metres.
    field=put('MapRange',3,195)
    field.interpolation_type='SMOOTHSTEP'
    for j,a in enumerate([level,-4.9,3.4,.33,1.44]):bind(a,field.inputs[j])
    through=op('SUBTRACT',1.,path,3,-151)
    clear=op('MULTIPLY',through,field.outputs[0],4)
    result=op('SUBTRACT',1.,clear,5)
    result.node.use_clamp=True
    out.location=(1370,-1810)
    bind(result,out.inputs['Value'])
    return mat


def brush(g,bank,i,mat,revision):
    """Broken scrub line. Root each tree in the sampled ground mesh."""
    from random import Random
    from meshkit import Z,X,Y,TAU
    r=Random(71561+83*i)
    k=Mesh()
    n=0
    def top(base,height,radius,lean):
        phi=r.random()*TAU
        ring=[X*cos(phi+j*TAU/7)+Y*sin(phi+j*TAU/7) for j in range(7)]
        lobes=[r.uniform(.66,1.3) for v in ring]
        def row(t,w):
            return [base+Z*(t*height+r.uniform(-.05,.05)*w*height)+lean*t+v*(radius*w*a*r.uniform(.84,1.13))
                    for v,a in zip(ring,lobes)]
        k.strip([row(-.11,.01),row(.36,.96),row(.72,.871),row(.95,.429),row(1.,.001)],mat,True,True)
    def thicket(base,h,lean,tall=False):
        # Clusters of different height in a single crown, often open to the lee side.
        centre=base+lean*.764+Z*h*.682
        if tall:k.rod(base-Z*.08,centre,.032*h,mat,5)
        else:top(base-Z*.094,.831*h,.295*h,lean*.822)
        top(centre-Z*.176*h,.546*h,.171*h,lean*.246)
        for sign in (-1,1):
            f=r.uniform(.15,.426)*sign
            point=base+lean*.613+(ACROSS*f+Z*r.uniform(.32,.65))*h
            top(point-Z*.161*h,r.uniform(.29,.451)*h,.191*h,ACROSS*f*h*.47)
            if tall:k.rod(centre-Z*.275*h,point,.028*h,mat,5)
    for j in range(56,len(bank[0])-56):
        if r.random()<.68:continue
        site=sin(.031*j+i)+.475*cos(.127*j)+.24*cos(.363*j)
        if site<-.74 and r.random()<.84:continue
        for _ in range(r.randint(1,3)):
            root=r.choice(bank[16:23])[j]
            h=r.uniform(.326,1.25)*(.97+.293*site)*(1.+.25*i)
            lean=ACROSS*r.uniform(-.24,.24)
            if revision>=122:
                if h<.67:continue
                tall=h>1.48 and r.random()<.109
                thicket(root,h*(.739 if tall else r.uniform(.22,.464)),lean*.387,tall)
                n+=1
                continue
            if h>1.18 and r.random()<.35:
                high=root+Z*h*.87+lean
                k.rod(root-Z*.13,high,.056*h,mat,5)
                top(high-Z*(.32*h),h*.935,h*.287,lean*.348)
                for d in (-.203,.267):
                    top(high-Z*(.389*h)+ACROSS*d*h,h*.56,h*.237,lean*.297)
            else:top(root-Z*.173,h,r.uniform(.274,.654)*h,lean)
            n+=1
    k.finish('杂木 · '+('茶坡','回涧')[i],g)
    return n
