"""Willows for the water town. Curved limbs, weighted whips and lanceolate leaf blades."""
from math import pi,sin,cos,atan2
from random import Random
from meshkit import Mesh,V,X,Y,Z,TAU,group
from procession import curve
from palette import finish
from pigments import Surface,scale


def palette():
    bark=finish('垂柳 · 雨皮',(.083,.056,.031),.744)
    a=Surface(bark)
    bark_ridges=a.field(6.964,564,4,(2.021,1.902,.243),1.716)
    broad=a.field(1.38,139,5,(1.67,1.4,.616),.257)
    pits=a.field(79.41,-186,3)
    color=a.ramp(a.mix(broad,bark_ridges,.383,-721,313),
                 [(.232,(.013,.009,.005)),(.542,(.061,.046,.032)),(.701,(.147,.148,.093))],-287,283)
    a.complete(color,a.mix(bark_ridges,pits,.314,-154,-132),broad,.603,.0086,.534)
    shoot=finish('垂柳 · 春梢',(.113,.119,.036),.526)
    leaves=[]
    for j,color in enumerate([(.017,.041,.017),(.041,.092,.013),(.059,.112,.026),
                              (.094,.132,.028),(.141,.191,.056),(.257,.28,.063),(.132,.143,.081)]):
        mat=finish('垂柳 · 叶'+str(j),color,.471)
        tree=mat.node_tree
        bs=tree.nodes.get('Principled BSDF')
        bs.inputs['Coat Weight'].default_value=.129
        trans=tree.nodes.new('ShaderNodeBsdfTranslucent')
        trans.location=(-64,414)
        trans.inputs['Color'].default_value=(*scale(color,2.13),1.)
        blend=tree.nodes.new('ShaderNodeMixShader')
        blend.location=(294,333)
        blend.inputs[0].default_value=.26
        tree.links.new(bs.outputs[0],blend.inputs[1])
        tree.links.new(trans.outputs[0],blend.inputs[2])
        tree.links.new(blend.outputs[0],tree.nodes.get('Material Output').inputs[0])
        leaves.append(mat)
    return bark,shoot,leaves


def blade(k,p,d,r,m,turn):
    # Crown ridge, drooping point, tip torsion. No alpha mask.
    axis=d.normalized().cross(Z)
    if axis.length<.01:axis=X.copy()
    axis.normalize()
    n=d.cross(axis).normalized()
    w=r*(axis*cos(turn)+n*sin(turn))
    ridge=p+d*.354+Z*(r*1.03)
    rear=p+d*.704+Z*(r*.626)+w*.083
    n0=len(k.v)
    k.v.extend(tuple(v) for v in (p,ridge-w,ridge+n*r*.242,ridge+w,rear-w*.652,
                                   rear+n*r*.172,rear+w*.655,p+d))
    for face in ((0,1,2),(0,2,3),(1,4,5,2),(2,5,6,3),(4,7,5),(5,7,6)):
        k.face(tuple(n0+i for i in face),m,True)


def whip(stem,tips,rng,p,d,length,m,full=1.):
    bark,twig,colors=m
    phase=rng.uniform(0,TAU)
    side=Z.cross(d).normalized()
    def loc(t):
        down=length*(1.19*t*t-.19*t)
        x=.33*(1.-(1.-t)**4)+.074*cos(t*4+phase)*t
        return p+d*x+side*t*(.076*sin(t*4.373+phase))+X*.124*t*t-Z*down
    path=[loc(i/12) for i in range(13)]
    stem.tube(path,[.0056*(1.-.839*i/12) for i in range(13)],twig,5)
    def add_wind(mesh,t,count):
        if hasattr(mesh,'wind'):
            # Arc-dependent flex and a material phase shared by leaf and branch.
            mesh.wind.extend([(min(length,2.411)*t**1.52,phase*.188+.72*p.x-.167*p.y+.918*t)]*count)
    for j in range(13):add_wind(stem,j/12,5)
    n=round((length+.238)*rng.uniform(13.5,18.86)*full)
    for j in range(n):
        t=.057+.927*(j+rng.random())/n
        a=phase+j*2.394+rng.uniform(-.289,.283)
        length0=rng.uniform(.097,.199)*(1-.33*t**3)
        v=V((cos(a),sin(a),-.477-1.128*t))+.379*d
        q=loc(t)
        col=rng.choices(colors,weights=(1,3,6,5,3,1,1))[0]
        add_wind(tips,t,8)
        blade(tips,q,v.normalized()*length0,rng.uniform(.0092,.017),col,rng.uniform(-.89,.89))


def tree(g,m,base,name,seed,strength=1.,angle=0.,detail=1.,offset=0,lush=False,open_crown=False,wind=False):
    rng=Random(seed)
    hard,stem,tips=Mesh(),Mesh(),Mesh()
    if wind:stem.wind,tips.wind=[],[]
    bark,twig,colors=m
    trunk=[(0,0,-.151),(.063,.037,.293),(.121,.042,.761),(.066,.19,1.494),
           (.254,.283,2.044),(.421,.258,2.451),(.371,.37,2.924),(.618,.417,3.421),
           (.653,.331,3.901),(.488,.232,4.156),(.681,.24,4.641),(.773,.038,5.061)]
    if lush:
        trunk=[(x+.29*min(4.11,max(0.,z-.36)),y-.139*sin(z),z) for x,y,z in trunk]
    spine=curve(trunk)
    hard.tube(spine,[.021+.214*(1.-i/(len(spine)-1))**.85 for i in range(len(spine))],bark,13)
    for j in range(7):
        v=X*cos(TAU*j/7)+Y*sin(TAU*j/7)
        hard.tube([spine[5],Z*.12+.22*v,.43*v-Z*.01,v*.65-Z*.106],
                  [.118,.103,.041,.004],bark,7)
    for i in (4,12,17):
        hard.ball(spine[i]-X*.096,(.112,.126,.12),bark,10,7)
    # Paths are specified at branch junctions, not distributed radially.
    targets=[(4,(2.28,-.387,3.481)),(5,(1.446,1.032,4.097)),
             (6,(-.829,.153,4.213)),(7,(2.051,-.167,4.898)),
             (7,(.802,-1.004,4.654)),(8,(1.842,1.436,5.433)),
             (9,(-1.246,1.116,5.543)),(10,(-.362,-.817,5.767)),
             (11,(1.401,-.712,6.124)),(11,(.656,.682,6.317))]
    for j,(loc,end) in enumerate(targets):
        a=V(trunk[loc])
        b=V(end)
        if lush:b+=V((1.01 if j not in (2,6,7) else .647,.102,.21 if j>5 else -.13))
        if open_crown:
            if j==2:b=V((-1.594,.39,5.181))
            if j==6:b=V((-1.091,1.241,6.256))
            if j==7:b=V((1.564,-.927,6.272))
        d=b-a
        side=Z.cross(d).normalized()
        bow=curve([a,a+d*.249+side*rng.uniform(-.183,.195)-Z*.124,
                   a+d*.531+side*rng.uniform(-.318,.183)+Z*.187,
                   a+d*.793-side*.067+Z*rng.uniform(.03,.223),b])
        hard.tube(bow,[.014+.077*(1.-i/(len(bow)-1))**1.172 for i in range(len(bow))],bark,9)
        for k in range(5):
            joint=bow[-1-k*2]
            direction=V((d.x,d.y,.0)).normalized()
            d1=(direction*rng.uniform(.263,.911)+side*rng.uniform(-1.22,1.22)).normalized()
            end0=joint+d1*rng.uniform(.396,.939)+Z*rng.uniform(-.294,.516)
            bus=curve([joint,(joint+end0)*.5+Z*.181+side*rng.uniform(-.137,.171),end0])
            hard.tube(bus,[.029-.024*i/(len(bus)-1) for i in range(len(bus))],twig,6)
            for si in (-1,1):
                start=bus[rng.randint(3,7)]
                lead=(side*si+d1*.873).normalized()
                tip=start+.421*lead+Z*rng.uniform(-.119,.206)
                branch=curve([start,(start+tip)*.5+Z*.068,tip])
                hard.tube(branch,[.011-.007*i/(len(branch)-1) for i in range(len(branch))],twig,5)
                for q in range(1 if detail<.56 else 2):
                    p=branch[-1] if q==0 else branch[4]
                    drop=rng.uniform(.828,2.533)
                    if p.y>1.167:drop=min(drop,p.z-3.208)
                    if p.x<-.489 or (p.x<.23 and p.y<-.913):drop=min(drop,p.z-3.017)
                    if p.x>1.727:drop*=1.13
                    if open_crown:
                        if p.x<.956:drop=min(drop,p.z-4.736+.213*abs(p.x))
                        if p.y>.452:drop=min(drop,p.z-3.521)
                    whip(stem,tips,rng,p,(lead+side*rng.uniform(-.431,.19)).normalized(),max(.313,drop),m,detail)
                    if lush:
                        bunch=Random(seed*181+j*1300+k*72+si*13+q)
                        for n in (-1,1):
                            at=branch[bunch.randint(2,7)]
                            offset_dir=lead+side*bunch.uniform(.273,.776)*n
                            extra=offset_dir.normalized()+X*bunch.uniform(-.175,.164)
                            hang=max(.345,drop*bunch.uniform(.68,1.447))
                            if at.y>1.:hang=min(hang,max(.406,at.z-3.14))
                            if open_crown:
                                if at.x<.926:hang=min(hang,max(.369,at.z-4.678+.212*abs(at.x)))
                                if at.y>.393:hang=min(hang,max(.481,at.z-3.426))
                            whip(stem,tips,bunch,at,extra,hang,m,detail*1.19)
    for mesh,part in ((hard,'老干'),(stem,'垂枝'),(tips,'长叶')):
        ob=mesh.finish(name+' · '+part,g,center=False)
        ob.location=base
        ob.rotation_euler.z=angle
        ob.scale=(strength,)*3
        ob['tree_id']=seed
        ob['phase']=offset
        if wind and hasattr(mesh,'wind'):sway(ob,mesh.wind)


def first(lush=False,open_crown=False,wind=False):
    g=group('08 · 津柳')
    tree(g,palette(),(-5.818,2.566,1.083),'津柳',7281,lush=lush,open_crown=open_crown,wind=wind)


def sway(ob,wind):
    import numpy as np
    from breeze import smooth
    if len(wind)!=len(ob.data.vertices):raise ValueError('Stale topology')
    wave=np.asarray(wind)
    points=np.empty(len(wind)*3,dtype='float32')
    ob.data.vertices.foreach_get('co',points)
    ob.shape_key_add(name='垂梢',from_mix=False)
    amplitude,p=wave.T
    amp=amplitude*.0385
    for i,offset in enumerate([0.,pi*.5]):
        key=ob.shape_key_add(name=('偏西','回荡')[i],from_mix=False)
        key.slider_min=-1.
        q=p+offset
        motion=np.stack([np.cos(q),.593*np.sin(q),.079*np.cos(q+.226)],axis=1)
        target=points.reshape(-1,3)+motion*amp[:,None]
        key.data.foreach_set('co',np.asarray(target,dtype='float32').ravel())
        for f in range(170):
            t=(f-84)/24
            phi=t*1.803+.34*sin(t*.721)+.113*sin(t*4.127)+ob['phase']
            key.value=(.798+.187*sin(t*2.16))*cos(phi+offset)
            key.keyframe_insert('value',frame=f)
    smooth(ob.data.shape_keys)
