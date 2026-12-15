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


def waterfront(k,m,x,y,w,depth,upper,shade,portico):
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
            k.block((a,y+.033,.5*(top+bottom)),(room-.116,.101,top-bottom),dark)
            for s in (-1,1):
                k.block((a+s*.22*room,y+.099,bottom+.58*(top-bottom)),(.376*room,.064,.632*(top-bottom)),pane)
                k.block((a+s*.22*room,y+.143,bottom+.78*(top-bottom)),(.377*room,.039,.038),t)
            k.block((a,y+.144,.5*(bottom+top)),(.065,.048,top-bottom),t)
    if portico:
        for i in range(count+1):
            a=x+(i-count/2)*room
            k.rod((a,y+.36,.34),(a,y+.36,3.918),.111,t,9)
        k.block((x,y+.36,3.58),(w+.16,.21,.26),t)
        roofs(k,x,y-.07,3.638,w+1.04,1.558,.948,ridge,slate,.18,.287)
    roofs(k,x,y-.5*depth,h+.08,w+1.226,depth*.5+.91,depth*.319,slate,ridge,.239,.514)


def farther(sc):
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
        waterfront(shapes,m,*spec)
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
