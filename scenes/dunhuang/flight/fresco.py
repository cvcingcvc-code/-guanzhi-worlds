"""Original ochre, azurite, malachite and gilt mural on a separate plaster wall."""
from math import pi, sin, cos
from random import Random
import bpy
import numpy as np
from PIL import Image, ImageDraw

from .form import TAU, ts, angles, attach, collection, color
from .ink import pack, lotus
from .pose import FRAMES, lift, night, signal

PPM=800
WIDTH,HEIGHT=4320,2880
LEFT,BOTTOM=-2.70,-.20
TOP=BOTTOM+HEIGHT/PPM


def xy(x,z):
    return round((x-LEFT)*PPM), round((TOP-z)*PPM)


def path(draw,pts,col,d=.003):
    draw.line([xy(x,z) for x,z in pts],fill=col,width=max(1,round(d*PPM)),joint='curve')


def dot(draw,x,z,r,fill):
    draw.ellipse([xy(x-r,z+r),xy(x+r,z-r)],fill=fill)


def curve(a,b,c,d):
    return [tuple((1.-t)**3*i+3*(1.-t)**2*t*j+3*(1.-t)*t*t*k+t**3*l
                  for i,j,k,l in zip(a,b,c,d)) for t in ts(44)]


def scroll(draw,x,z,size,sign=1,dark=False):
    """One ruyi tail and two clouds, proportioned by a common cubic path."""
    edge='#9c7955' if dark else '#ce9b5b'
    body='#30585b' if dark else '#447669'
    blush='#4b796e' if dark else '#788d6a'
    def trace(points,tone,wide):
        path(draw,[(x+u*size*sign,z+v*size) for u,v in points],tone,wide*size)
    arcs=[curve((0.,0.),(-.186,.02),(-.185,-.14),(-.09,-.156)),
          curve((-.09,-.156),(-.012,-.18),(.013,-.091),(-.045,-.096)),
          curve((-.069,.022),(-.043,.144),(.108,.177),(.127,.085)),
          curve((.127,.085),(.141,.009),(.017,-.017),(.055,.059)),
          curve((.135,.101),(.225,.133),(.288,.023),(.192,-.005)),
          curve((.012,-.079),(.24,-.108),(.281,.061),(.585,-.082)),
          curve((.056,-.105),(.273,-.123),(.318,.009),(.675,-.106)),
          curve((.139,-.133),(.329,-.124),(.355,-.053),(.51,-.072))]
    for a in arcs[:-2]:
        trace(a,'#1e3b43',.041)
        trace(a,body,.033)
        trace(a,blush,.015)
    for a in arcs:
        trace(a,edge,.0036)
    trace(curve((-.316,-.018),(-.16,.061),(-.075,-.016),(.044,-.039)),blush,.009)
    trace(curve((-.22,-.065),(-.17,-.021),(-.114,-.02),(-.061,-.026)),edge,.003)


def frieze(draw,z,side):
    def stripe(v,tone,h):
        draw.rectangle((0,xy(0,z+side*v)[1]-round(.5*h*PPM),WIDTH,
                        xy(0,z+side*v)[1]+round(.5*h*PPM)),fill=tone)
    stripe(.0,'#3a2020',.20)
    stripe(.0,'#b57d47',.177)
    stripe(.0,'#813923',.161)
    stripe(.0,'#244749',.129)
    stripe(.0,'#bc8554',.106)
    stripe(.0,'#6b2d20',.097)
    for j in range(-20,21):
        x=j*.154
        diamond=[(x+.073*cos(a),z+.05*sin(a)) for a in angles(4)]
        draw.polygon([xy(*p) for p in diamond],fill='#447966' if j%2 else '#2b5452')
        path(draw,diamond+[diamond[0]],'#e3b571',.004)
        lotus(draw,xy(x,z),.041*PPM,8,0.,'#c69650','#c36739','#354647',2)
        for s in (-1,1):
            dot(draw,x+.077,z+s*.029,.008,'#caa467')
            dot(draw,x,z+s*.073,.005,'#d8a366')
            for k in (-1,1):
                path(draw,[(x+.077*k,z+s*.059),(x+.015*k,z+s*.075),
                           (x+.037*k,z+s*.059)],'#e2aa5a',.003)
        if side==1.:
            for s in (-1.,1.):
                path(draw,[(x+.076*s,z-.10),(x+.055*s,z-.125),
                           (x+.022*s,z-.129),(x,z-.156)],'#3a322c',.012)
                path(draw,[(x+.076*s,z-.10),(x+.055*s,z-.125),
                           (x+.022*s,z-.129),(x,z-.156)],'#c19b5e',.005)
            dot(draw,x,z-.169,.006,'#d4aa76')


def nimbus(draw,x,z,r):
    """An empty aureole stays on the plaster after its figure departs."""
    for k in range(32):
        a=TAU*k/32
        pts=[]
        for b in (1,-1):
            for s in (ts(22) if b==1 else reversed(ts(22))):
                d=a+b*.083*sin(s*pi)**.72+.076*s
                t=r*(.95+s*(.218 if k%2 else .159))
                pts.append((x+t*cos(d),z+t*sin(d)))
        draw.polygon([xy(*p) for p in pts],fill='#548470' if k%2 else '#8c512e')
        path(draw,pts+[pts[0]],'#cd9d56',.0031)
    for radius,tint in [(1.,'#2b352e'),(.988,'#bd8043'),(.961,'#d5a262'),
                        (.954,'#7f4626'),(.879,'#d8a156'),(.854,'#4c806a'),
                        (.83,'#d6ac68'),(.807,'#9a5d34'),(.79,'#b47844')]:
        dot(draw,x,z,r*radius,tint)
    for a in angles(62):
        dot(draw,x+.918*r*cos(a),z+.918*r*sin(a),.0049,'#f2c97d')
    for a in angles(16):
        points=curve((x,z),(x+.18*cos(a-.2),z+.18*sin(a-.2)),
                     (x+.115*cos(a+.4),z+.115*sin(a+.4)),(x+.20*cos(a),z+.20*sin(a)))
        path(draw,points,'#c4934e',.002)


def motes(draw,rng):
    for _ in range(236):
        x,z=rng.uniform(-2.1,2.1),rng.uniform(.91,2.28)
        if ((x+.367)/.35)**2+((z-1.96)/.35)**2<1:
            continue
        if rng.random()>.18:
            dot(draw,x,z,rng.uniform(.001,.004),rng.choice(('#e2b061','#80a78f','#a76e46')))
        else:
            r=rng.uniform(.009,.038)
            lotus(draw,xy(x,z),r*PPM,8,rng.uniform(0,1),
                  '#b18d59','#8d4637' if rng.random()>.4 else '#477768','#dca866',1)


def mural_image():
    rng=Random(407)
    paper=Image.new('RGB',(WIDTH,HEIGHT),'#243c44')
    d=ImageDraw.Draw(paper)
    # Bluish plaster above, retained green below, darker at both horizons.
    for i in range(HEIGHT):
        z=TOP-i/PPM
        t=max(0.,min(1.,(z-.69)/1.8))
        light=sin(pi*t)**.92
        rgb=tuple(round((.55+.45*light)*(a*(1.-t)+b*t)) for a,b in zip((68,112,92),(42,90,103)))
        d.line([(0,i),(WIDTH,i)],fill=rgb)
    # Waves are individual brush paths. They share direction without tiling.
    for j in range(8):
        y=.958+.032*j
        crest=[]
        for t in ts(540):
            x=t*5.4-2.7
            z=y+.055*sin(5.55*x+j*.08)+.042*sin(2.16*x+.4)+.018*sin(11.*x+.4*j)
            crest.append((x,z))
        path(d,crest,'#4d7764' if j%2 else '#2e5756',.013)
        if j%3==0:
            path(d,crest,'#a38353',.003)
    for x,z,scale,sign,muted in [
            (-1.42,1.38,1.31,1,False),(-1.13,2.12,.93,-1,False),
            (-.9,1.94,.52,1,True),(-.74,1.09,1.06,1,False),
            (.47,1.95,1.21,1,True),(1.18,1.31,1.24,-1,False),
            (1.47,2.04,.74,-1,False),(-.03,1.67,.63,-1,True),
            (1.92,1.62,1.,-1,False),(-1.91,1.78,1.,1,True)]:
        scroll(d,x,z,scale,sign,muted)
    for x,z,r in [(-1.32,1.012,.202),(.695,1.065,.109),(1.379,2.204,.133),(-1.64,1.835,.165)]:
        for a in angles(13):
            end=(x+r*1.41*cos(a),z+r*1.41*sin(a))
            path(d,curve((x,z),(x+r*cos(a-.22),z+r*sin(a-.22)),(x+r*cos(a+.44),z+r*sin(a+.44)),end),
                 '#c29c5e',.003)
            dot(d,*end,.0051,'#d2a261')
        lotus(d,xy(x,z),r*PPM,16,.23,'#b99161','#2e5955','#c58140',3)
        lotus(d,xy(x,z),r*PPM*.65,12,.0,'#deac72','#a15233','#53442c',3)
    motes(d,rng)
    nimbus(d,-.367,1.96,.247)
    frieze(d,.795,-1.)
    frieze(d,2.407,1.)
    return pack('画壁 · 持莲原设色',paper)


def losses():
    """Discontinuous scoring and a few branching shrinkage fissures."""
    rng=Random(191)
    raw=Image.new('L',(WIDTH,HEIGHT),0)
    draw=ImageDraw.Draw(raw)
    def run(x,z,ang,length,w,depth):
        curve=[(x,z)]
        d=0.
        while d<length:
            step=rng.uniform(.005,.022)
            ang+=rng.uniform(-.42,.42)
            x+=cos(ang)*step
            z+=sin(ang)*step
            curve.append((x,z))
            if depth>0 and rng.random()<.098:
                run(x,z,ang+rng.choice((-1,1))*rng.uniform(.54,1.14),
                    (length-d)*rng.uniform(.14,.57),max(1.,w*.53),depth-1)
            if rng.random()<.27:
                dot(draw,x,z,rng.uniform(.0005,.0015)*w,143)
            d+=step
        path(draw,curve,239 if w>1.3 else 141,w/PPM)
    for x,z,ang,dist in [(-1.29,2.53,-.85,.86),(-1.24,.69,.95,.59),(.347,.52,1.49,.69),
                          (1.26,2.52,-1.72,1.11),(.15,2.44,-1.3,.49),(-.068,.74,2.09,.39),
                          (1.81,1.1,2.28,.73),(-.96,1.81,-.25,.27)]:
        run(x,z,ang,dist,2.7,3)
    for _ in range(342):
        x,z=rng.uniform(-2.23,2.23),rng.uniform(.61,2.62)
        run(x,z,rng.uniform(0,TAU),rng.uniform(.021,.146),rng.uniform(.35,1.3),1)
    return pack('画壁 · 泥层裂线',raw.convert('RGB'))


def new(nt,kind,x,y):
    node=nt.nodes.new('ShaderNode'+kind)
    node.location=(x,y)
    return node


def sample(nt,origin,art,x,y):
    uv=new(nt,'TexCoord',x,y)
    uv.object=origin
    ink=new(nt,'TexImage',x+218,y)
    ink.image=art
    ink.extension='EXTEND'
    nt.links.new(uv.outputs['Object'],ink.inputs['Vector'])
    return ink.outputs['Color']


def tint_ramp(nt,value,rows,x,y):
    node=new(nt,'ValToRGB',x,y)
    elem=node.color_ramp.elements
    for i,(position,rgb) in enumerate(rows):
        stop=elem[i] if i<2 else elem.new(position)
        stop.position=position
        stop.color=(*color(rgb),1.)
    nt.links.new(value,node.inputs['Fac'])
    return node.outputs['Color']


def noise(nt,scale,detail,x,y):
    grain=new(nt,'TexNoise',x,y)
    grain.inputs['Scale'].default_value=scale
    grain.inputs['Detail'].default_value=detail
    grain.inputs['Roughness'].default_value=.72
    return grain.outputs['Fac']


def mix(nt,kind,left,right,factor,x,y):
    node=new(nt,'MixRGB',x,y)
    node.blend_type=kind
    for slot,item in enumerate((factor,left,right)):
        if hasattr(item,'node'):
            nt.links.new(item,node.inputs[slot])
        else:
            node.inputs[slot].default_value=item
    return node.outputs[0]


def wall(sc):
    g=collection(sc,'飞天 · 画壁')
    ref=attach(g,'画壁 · 染色坐标')
    ref.location=(LEFT,0,BOTTOM)
    ref.rotation_euler.x=pi*.5
    ref.scale=(WIDTH/PPM,HEIGHT/PPM,1)
    ref.empty_display_size=.12
    art=mural_image()
    cracks=losses()
    mat=bpy.data.materials.new('画壁 · 丹青剥蚀')
    mat.use_nodes=True
    nt=mat.node_tree
    bs=nt.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.88
    bs.inputs['Specular IOR Level'].default_value=.19
    paint=sample(nt,ref,art,-1690,810)
    chipped=sample(nt,ref,cracks,-1660,-516)
    cracks.colorspace_settings.name='Non-Color'
    dust=noise(nt,23.,6.3,-1750,240)
    sand=noise(nt,555.,2.1,-1690,-96)
    glaze=tint_ramp(nt,dust,[(.25,'55331f'),(.653,'f4e2bd')],-1330,305)
    rough=tint_ramp(nt,sand,[(.20,'6e5c49'),(.725,'f2e7cc')],-1330,-103)
    variations=mix(nt,'MULTIPLY',paint,glaze,.64,-1040,723)
    damp=mix(nt,'MULTIPLY',variations,rough,.48,-803,680)
    peel=tint_ramp(nt,dust,[(.317,'f1f1f1'),(.407,'070707')],-1008,194)
    exposed=mix(nt,'MIX',damp,(*color('906346'),1.),peel,-512,470)
    out=mix(nt,'MIX',exposed,(*color('2c211c'),1.),chipped,-248,351)
    dim=mix(nt,'MULTIPLY',out,(.19,.44,.53,1.),.0,-55,725)
    for frame in FRAMES:
        dim.node.inputs[0].default_value=.30+.65*lift(frame)+.61*night(frame)
        dim.node.inputs[0].keyframe_insert('default_value',frame=frame)
    nt.links.new(dim,bs.inputs['Base Color'])
    grit=new(nt,'Bump',-772,-177)
    grit.inputs['Strength'].default_value=.36
    grit.inputs['Distance'].default_value=.003
    nt.links.new(sand,grit.inputs['Height'])
    cut=new(nt,'Bump',-422,-93)
    cut.invert=True
    cut.inputs['Strength'].default_value=.59
    cut.inputs['Distance'].default_value=.009
    nt.links.new(grit.outputs['Normal'],cut.inputs['Normal'])
    nt.links.new(chipped,cut.inputs['Height'])
    nt.links.new(cut.outputs['Normal'],bs.inputs['Normal'])
    pts=[]
    faces=[]
    m,n=138,205
    for j in range(m):
        z=BOTTOM+j/(m-1)*HEIGHT/PPM
        for i in range(n):
            x=LEFT+i/(n-1)*WIDTH/PPM
            h=.003*sin(12*x+7*z)+.002*cos(24*x-19*z)+.0017*sin(58*x)*cos(38*z)
            pts.append((x,.005+h,z))
            k=len(pts)-1
            if i and j:
                faces.append((k-n-1,k-n,k,k-1))
    mesh=bpy.data.meshes.new('画壁 · 麻泥地仗')
    mesh.from_pydata(pts,[],faces)
    mesh.materials.append(mat)
    mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype='?'))
    mesh.update()
    attach(g,'画壁 · 设色',mesh)
    return ref,cracks

def pigment(materials,ref,cracks):
    """Mineral colours and fissures coincide with the plaster at either end.

    Colour comes from the same 3D surfaces as in flight. A separate clay
    shading branch follows their vertex dye when they leave the wall.
    """
    for role,mat in materials.items():
        if role=='paint':
            continue
        nt=mat.node_tree
        bs=nt.nodes.get('Principled BSDF')
        output=nt.nodes.get('Material Output')
        base=bs.inputs['Base Color'].links[0].from_socket
        score=sample(nt,ref,cracks,-1670,1150)
        uv=score.node.inputs['Vector'].links[0].from_node
        vect=uv.outputs['Object']
        stain=noise(nt,23.,6.3,-1390,1530)
        coarse=noise(nt,555.,2.1,-1330,1920)
        for tex in (stain,coarse):
            nt.links.new(vect,tex.node.inputs['Vector'])
        rust=tint_ramp(nt,stain,[(.24,'613826'),(.649,'f1e6c9')],-1090,1520)
        grain=tint_ramp(nt,coarse,[(.235,'684226'),(.639,'f5e4c0')],-1065,1886)
        # Return a faint umber contour on the profile of each surface.
        axis=new(nt,'SeparateXYZ',-1360,2348)
        nt.links.new(uv.outputs['Normal'],axis.inputs[0])
        normal=new(nt,'Math',-1120,2299)
        normal.operation='ABSOLUTE'
        nt.links.new(axis.outputs['Y'],normal.inputs[0])
        rims=tint_ramp(nt,normal.outputs[0],
               [(.113,'381711'),(.257,'aa6841'),(.575,'fee5bf')],-880,2252)
        outline=mix(nt,'MULTIPLY',base,rims,.68 if role=='body' else .36,-492,1264)
        variation=mix(nt,'MULTIPLY',outline,rust,.6,-232,1404)
        rub=mix(nt,'MULTIPLY',variation,grain,.47,-13,1601)
        bare=tint_ramp(nt,stain,[(.292,'f2f2f2'),(.393,'000000')],-647,1851)
        flakes=mix(nt,'MIX',rub,(*color('8d613e'),1.),bare,213,1725)
        ochre=mix(nt,'MIX',flakes,(*color('301e14'),1.),score,427,1480)
        shade=mix(nt,'MULTIPLY',ochre,(.55,.78,1.,1.),0.,486,1776)
        layer=new(nt,'Emission',705,1443)
        nt.links.new(shade,layer.inputs['Color'])
        brightness=1.04 if role=='body' else .99 if role=='ink' else .83
        mat.cycles.emission_sampling='NONE'
        camera=new(nt,'LightPath',465,1000)
        cover=new(nt,'Math',724,1006)
        cover.operation='MULTIPLY'
        nt.links.new(camera.outputs['Is Camera Ray'],cover.inputs[0])
        for frame in FRAMES:
            motion=signal(frame) if role=='silkroad' else lift(frame)
            shade.node.inputs[0].default_value=night(frame)
            shade.node.inputs[0].keyframe_insert('default_value',frame=frame)
            layer.inputs['Strength'].default_value=brightness*(1.-.31*night(frame))
            layer.inputs['Strength'].keyframe_insert('default_value',frame=frame)
            cover.inputs[1].default_value=max(0.,1.-1.78*motion)
            cover.inputs[1].keyframe_insert('default_value',frame=frame)
        shift=new(nt,'MixShader',1023,1098)
        nt.links.new(cover.outputs[0],shift.inputs[0])
        nt.links.new(bs.outputs[0],shift.inputs[1])
        nt.links.new(layer.outputs[0],shift.inputs[2])
        output.location=(1250,902)
        nt.links.new(shift.outputs[0],output.inputs['Surface'])
