"""Original painted details for the independent upper-hall view."""
from math import sin,cos,pi
from meshkit import bpy,Mesh,group,lamp,V,TAU,X,Y,Z
from carpentry import BAY,profile,boss


def snow_return(scene,g,watts):
    # The sun is already established. A broad soft bounce at the snow line
    # separates only the bearing timbers in the long shadow of the rake.
    receiver=bpy.data.collections.new('雪地反射 · 斗栱与椽')
    for ob in scene.objects:
        if ob.type=='MESH' and any(k in ob.name for k in (' · 柱头平身科',' · 飞椽',' · 斗彩')):
            receiver.objects.link(ob)
    origin=(-3,-25.45,9.7)
    target=(1,-17.3,18.2)
    rgb=(.78,.88,1.)
    ob=lamp(g,'丹陛 · 雪地散射',origin,rgb,watts,14.,target)
    ob.data.shape='RECTANGLE'
    ob.data.size_y=5.
    ob.visible_glossy=False
    ob.light_linking.receiver_collection=receiver
    return dict(bounce=watts,location=origin,target=target,color=rgb,size=[14.,5.],
                receiver=receiver.name,members=len(receiver.objects))


def bracket_lines(g,y,z,w,tag):
    """Pigment laid against the shoulder, lower return and tip of each arm."""
    d=Mesh()
    m=bpy.data.materials
    chalk,gold=m['蛤粉'],m['泥金']
    def p(x,v,h):
        return V((x,y-v,z+h))
    for index in range(3):
        x=w*(index/3-.5)
        head=index==0
        for floor in range(3):
            h=-1.67+.362*floor
            v=.18+floor*.655
            f=v+.637
            length=.498+.142*floor+(.074 if head else 0.)
            half=.148 if head else .1205
            # The outside of the cloud-shaped shoulder curls around the red tenon.
            for side in (-1,1):
                contour=[(.002,.154),(.088,.069),(.195,.031),(.265,-.032)]
                pts=[p(x+side*(length-u),v+.121,h+t) for u,t in contour]
                pts.extend([p(x+side*t,v+.121,h-.032) for t in (.222,half+.003)])
                d.tube(pts,(.008,.014,.014,.016,.015,.011),
                       gold if floor!=1 else chalk,6)
                # A tapering leaf follows the curve into the centre. The projecting
                # timber underneath receives the same line on both long faces.
                pts=[p(x+side*(half+.011+(length-.187-half)*i/10),v+.123,
                       h+.071+.031*sin(pi*.2*i)) for i in range(11)]
                d.tube(pts,[.005+.021*sin(pi*i/10) for i in range(11)],chalk if floor!=1 else gold,6)
                pts=[p(x+side*(half+.003),vv,h+t) for vv,t in [
                    (v+.117,.009),(f-.074,.009),(f+.028,-.052),(f+.137,-.049),(f+.137,.008),(f+.065,.068)]]
                d.tube(pts,.015,gold,6)
                # Narrow, mineral-green flanges below the heel define the mortise.
                d.block(p(x+side*(half-.027),v+.379,h-.018),(.036,.511,.012),chalk)
            d.block(p(x,f+.061,h-.084),(.192,.065,.014),gold)
            # A gilt stud on the front dou.
            if floor==2:
                d.rod(p(x,f+.162,h+.313),p(x,f+.181,h+.313),.046,gold,8)
            d.block(p(x,v,h-.058),(.109,.121,.027),m['丹砂'])
    d.finish(tag+' · 斗彩勾头',g)


def scrollwork(g,y,z,w,tag):
    """Two-handed scroll on each return of the central rosette."""
    d=Mesh()
    m=bpy.data.materials
    green,lapis,gold,chalk=[m[n] for n in ('石绿','石青','泥金','蛤粉')]
    for s in (-1,1):
        def q(t,h=0.,v=.481):
            return V((s*t,y-v,z-2.38+h))
        # Scalloped panel set inside the existing white rules. A double line
        # steps down around a small floral hub in the field by the post.
        end=w*.5-.762
        panel=[(.254,-.056),(.295,-.114),(.453,-.114),(.557,-.15),
               (end-.185,-.15),(end-.087,-.095),(end-.047,0.)]
        panel+=[(t,-h) for t,h in panel[-2::-1]]
        profile(d,[q(t,h,.445) for t,h in panel],-Y*s,.012,green)
        d.tube([q(t,h,.454) for t,h in panel+[panel[0]]],.014,gold,6)
        # Interlaced sprays, with a fading chalk stroke in each open space.
        for sign in (-1,1):
            pts=[]
            for i in range(24):
                a=i/23
                t=.335+(end-.74)*a
                h=.086*sin(a*TAU)*sign
                pts.append(q(t,h,.464+sign*.006))
            d.tube(pts,[.008+.014*sin(pi*i/23)**.48 for i in range(24)],
                   chalk if sign*s==1 else gold,6)
            for k in (0,1):
                p=.61+.64*k
                pts=[q(p+.278*i/8,sign*(.063*sin(pi*i/8)),.476) for i in range(9)]
                d.tube(pts,[.005+.022*sin(pi*i/8) for i in range(9)],lapis,6)
        for r,v,mat in [(.135,.475,gold),(.108,.485,lapis)]:
            t=end-.293
            d.rod(q(t,0,.45),q(t,0,v),r,mat,16)
        boss(d,q(end-.293,0,.496),.085,gold,6)
        # Return across the green field onto the narrow column collar.
        tip=w*.5-.24
        for a in (-1,1):
            ps=[q(tip-u,a*h,.492) for u,h in [
                (0,.169),(.113,.169),(.168,.094),(.245,.094),(.35,.018),(.379,0)]]
            d.tube(ps,.016,chalk,6)
        d.rod(q(tip-.09,0,.475),q(tip-.09,0,.507),.052,gold,6)
    d.finish(tag+' · 卷草与旋子',g)


def fascia(g,rev):
    from elevation import repeat
    for y,z,w,tag in [(-17.9,18.13,BAY,'腰檐'),(-14.825,24.32,61.85/11,'重檐')]:
        repeat(g,lambda:bracket_lines(g,y,z,w,tag),[i*w for i in range(-4,5)])
        if rev>=103 and tag=='重檐':
            # The timber in the middle is covered by the plaque and two hangers.
            repeat(g,lambda:scrollwork(g,y,z,w,tag),[i*w for i in range(-4,5) if i])


def apply(scene,revision):
    g=group('近观 · 承霁彩作')
    cfg=dict(study=revision)
    if revision>=102:fascia(g,revision)
    cfg.update(snow_return(scene,g,440))
    return cfg
