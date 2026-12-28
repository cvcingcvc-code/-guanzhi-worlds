"""Original dyes and painted ornaments, constructed as paths from coordinates.

No scan, font, network lookup or file texture is involved. Each bitmap is
created directly in memory and packed as PNG into the editable project.
"""
from io import BytesIO
from math import sin, cos, pi
from PIL import Image, ImageDraw
import bpy

from .form import ts, angles


def pack(name,image):
    file=BytesIO()
    image.save(file,format='PNG',compress_level=4)
    data=file.getvalue()
    bitmap=bpy.data.images.new(name,width=image.width,height=image.height,alpha=image.mode=='RGBA')
    bitmap.filepath_raw='//'+name+'.png'
    bitmap.source='FILE'
    bitmap.pack(data=data,data_len=len(data))
    return bitmap


def lotus(draw,p,r,petals,angle,edge,fill,heart,stroke=2):
    """Rounded leaves alternate with narrow spear-like petals."""
    x,y=p
    for j,a in enumerate(angles(petals)):
        a+=angle
        length=r*(.79 if j%2 else 1.)
        def point(t,s):
            h=length*(.09+.91*t)
            w=r*(.25 if petals<=8 else .143)*sin(pi*t)**.76*s*(.65+.55*t)
            return (x+h*cos(a)-w*sin(a),y+h*sin(a)+w*cos(a))
        leaf=[point(t,1.) for t in ts(13)]+[point(t,-1.) for t in reversed(ts(13))]
        draw.polygon(leaf,fill=fill)
        draw.line(leaf+[leaf[0]],fill=edge,width=stroke,joint='curve')
        if length>21:
            draw.line([point(.24,0.),point(.74,0.)],fill=edge,width=max(1,stroke-1))
    for radius,tone in ((r*.236,edge),(r*.165,heart),(r*.061,edge)):
        draw.ellipse((x-radius,y-radius,x+radius,y+radius),fill=tone)


def embroidery(name,skirt):
    """One repeat per pleat. A narrow row of stamped flowers follows the hem."""
    w,h=(256,2304) if skirt else (512,256)
    tile=Image.new('RGBA',(w,h),(0,0,0,0))
    draw=ImageDraw.Draw(tile,'RGBA')
    bronze=(139,70,24,213)
    gold=(250,201,108,224)
    pearl=(250,223,148,238)
    blue=(16,71,73,134)
    red=(185,57,23,231)
    if skirt:
        for y in (134,386,638,890,1142,1394,1646):
            for x in (0,256):
                q=[(x+104*cos(a),y+133*sin(a)) for a in angles(4)]
                draw.line(q+[q[0]],fill=(239,180,74,117),width=4,joint='curve')
                lotus(draw,(x,y),59,8,.0,(223,192,95,154),blue,red,3)
            lotus(draw,(128,y+114),28,8,pi/4,(215,191,114,151),blue,pearl,3)
        for y in (30,104,352,391,479,741):
            draw.line([(0,y),(256,y)],fill=gold,width=5)
        for x in range(8,257,24):
            draw.ellipse((x-4,60,x+4,68),fill=pearl)
        for y in (220,610):
            q=[(128,y-112),(250,y),(128,y+112),(6,y),(128,y-112)]
            draw.polygon(q,fill=blue)
            draw.line(q,fill=gold,width=8,joint='curve')
            lotus(draw,(128,y),84,12,.0,pearl,bronze,red,5)
            for x in (10,246):
                for s in (-1,1):
                    draw.ellipse((x-8,y+s*58-8,x+8,y+s*58+8),fill=gold)
    else:
        for y in (12,36,220,244):
            draw.line([(0,y),(512,y)],fill=gold,width=5)
        for x in range(8,513,32):
            for y in (24,232):
                draw.ellipse((x-4,y-4,x+4,y+4),fill=pearl)
        for x in range(0,513,256):
            lotus(draw,(x,128),56,8,.0,gold,bronze,pearl,4)
            for s in (-1,1):
                q=[(x+58*s,128),(x+128*s,85),(x+198*s,128),(x+128*s,171),(x+58*s,128)]
                draw.line(q,fill=gold,width=5,joint='curve')
                draw.ellipse((x+128*s-10,118,x+128*s+10,138),fill=pearl)
    return pack(name,tile)


def adorn(materials):
    for tag,name in [('damask','十四褶 · 小团窠'),('silkroad','披帛 · 穿珠莲')]:
        mat=materials['silk'].copy()
        mat.name=name
        nt=mat.node_tree
        bs=nt.nodes.get('Principled BSDF')
        base=bs.inputs['Base Color'].links[0].from_socket
        art=nt.nodes.new('ShaderNodeTexImage')
        art.image=embroidery(name,tag=='damask')
        art.location=(-580,470)
        art.extension='REPEAT'
        art.interpolation='Linear'
        gild=nt.nodes.new('ShaderNodeMixRGB')
        gild.location=(-185,415)
        nt.links.new(art.outputs['Alpha'],gild.inputs[0])
        nt.links.new(base,gild.inputs[1])
        nt.links.new(art.outputs['Color'],gild.inputs[2])
        nt.links.new(gild.outputs['Color'],bs.inputs['Base Color'])
        scale=nt.nodes.new('ShaderNodeMath')
        scale.operation='MULTIPLY'
        scale.location=(-184,600)
        scale.inputs[1].default_value=.43
        nt.links.new(art.outputs['Alpha'],scale.inputs[0])
        nt.links.new(scale.outputs[0],bs.inputs['Metallic'])
        materials[tag]=mat
