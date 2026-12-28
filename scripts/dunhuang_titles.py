#!/usr/bin/env python3
"""Paint the silk slip and publisher's seal in the original HD raster. Frame numbers start at 1."""
from functools import lru_cache
from pathlib import Path
import argparse
import hashlib
import json
import math
import re
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, __version__
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
sys.path.insert(0,str(ROOT/'scripts'))
from coordination.relay import guard
from coordination.protocol import require
from film_titles import seal

TYPE=Path('/usr/share/fonts/opentype/noto')
FACES=('NotoSerifCJK-Bold.ttc','NotoSerifCJK-Regular.ttc','NotoSansCJK-Regular.ttc')
RES=(1920,1080)
OCHRE='#974126'
LAKE='#103e42'
GOLD='#e8b869'
PAPER='#f5dfaa'
INK='#392021'
JADE='#2a7367'


def digest(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def fade(x):
    a=max(0,min(1.,x))
    return a*a*(3-2*a)


class Leaf:
    def __init__(self,w,h,factor=3):
        self.ss=factor
        self.size=w,h
        self.page=Image.new('RGBA',(w*factor,h*factor))
        self.pen=ImageDraw.Draw(self.page)

    def coord(self,q):
        return tuple(round(v*self.ss) for v in q)

    def rect(self,*r,fill):
        self.pen.rectangle(self.coord(r),fill=fill)

    def text(self,label,x,y,sz,gap,colour,face=0,vertical=True):
        f=ImageFont.truetype(str(TYPE/FACES[face]),sz*self.ss,index=2)
        for j,ch in enumerate(label):
            dx=(j-.5*(len(label)-1))*gap
            u,v=self.coord((x if vertical else x+dx,y+dx if vertical else y))
            a,b,c,d=f.getbbox(ch)
            self.pen.text((round(u-(a+c)*.5),round(v-(b+d)*.5)),ch,font=f,fill=colour)

    def dot(self,x,y,r,col):
        self.pen.ellipse(self.coord((x-r,y-r,x+r,y+r)),fill=col)

    def poly(self,points,tone):
        self.pen.polygon([self.coord(p) for p in points],fill=tone)

    def line(self,points,tone,weight):
        self.pen.line([self.coord(p) for p in points],fill=tone,width=round(weight*self.ss),joint='curve')

    def floret(self,x,y,r):
        for i in range(8):
            theta=i*math.pi/4
            def q(a,b):
                s,t=math.cos(theta),math.sin(theta)
                return x+r*(a*s-b*t),y+r*(a*t+b*s)
            self.poly([q(.11,0.),q(.358,-.19),q(.711,-.214),q(1.,0.),q(.711,.214),q(.358,.19)],
                      OCHRE if i%2 else JADE)
            self.line([q(.226,0),q(.681,0)],PAPER,1.17)
        self.dot(x,y,r*.28,INK)
        self.dot(x,y,r*.214,GOLD)
        self.dot(x,y,r*.097,OCHRE)

    def finish(self,grain=.0):
        out=self.page.resize(self.size,Image.Resampling.LANCZOS)
        if grain:
            a=np.array(out,dtype=np.float32)
            rng=np.random.default_rng(172)
            x=rng.normal(size=a.shape[:2])
            y=rng.normal(size=(a.shape[0],1))
            factor=np.clip(1.+x*grain+y*grain*.529,.843,1.176)
            a[:,:,:3]*=factor[:,:,None]
            out=Image.fromarray(np.clip(a,0,255).astype('uint8'))
        return out


@lru_cache(maxsize=3)
def plaque():
    leaf=Leaf(298,704)
    for inset,c in ((0,INK),(3,GOLD),(6,LAKE),(14,INK),(16,PAPER),(23,OCHRE),(24,PAPER)):
        leaf.rect(111+inset,6+inset,291-inset,692-inset,fill=c)
    for h in (68,630):
        leaf.floret(201,h,24)
        for s in (-1,1):
            leaf.line([(201+s*29,h),(201+s*51,h)],OCHRE,1.4)
            leaf.dot(201+s*52,h,2.6,OCHRE)
    for j in range(43):
        for x in (121.4,280.3):
            leaf.dot(x,27.+j*15.32,1.99,GOLD)
    leaf.text('千年敦煌',201,345,103,124,INK,0)
    for inset,c in ((0,INK),(2,GOLD),(4,LAKE),(9,OCHRE),(10,LAKE)):
        leaf.rect(6+inset,72+inset,94-inset,411-inset,fill=c)
    leaf.text('一梦飞天',50,239,47,64,'#ffebbd',0)
    leaf.dot(50,97,3.42,GOLD)
    leaf.dot(50,385,3.42,GOLD)
    card=leaf.finish(.042)
    card.alpha_composite(seal(66),(17,428))
    return card


@lru_cache(maxsize=2)
def signature():
    leaf=Leaf(416,83)
    leaf.text('观止 山河',190,36,36,41,'#ffe5b4',0,False)
    leaf.dot(190,37,3.1,GOLD)
    leaf.line([(301,16),(301,58)],GOLD,1.3)
    leaf.text('卷三',352,37,25,33,'#f3c583',1,False)
    card=leaf.finish()
    card.alpha_composite(seal(59),(6,6))
    return card


def emblem(f):
    if 10<f<94:
        return plaque(),(1457,138),fade((f-10)/17.)*fade((94-f)/17.)
    if 1431<f<=1488:
        return signature(),(1390,924),fade((f-1431)/17.)
    return None


def letter(image,frame):
    layer=emblem(frame)
    if not layer:
        return image
    source,(x,y),opacity=layer
    w,h=image.size
    require(w*9==h*16,'use an undistorted stage')
    factor=w/1920.
    if factor!=1:
        source=source.resize(tuple(round(i*factor) for i in source.size),Image.Resampling.LANCZOS)
    x,y=round(x*factor),round(y*factor)
    result=image.convert('RGBA')
    shadow=Image.new('RGBA',source.size,'#1b1110')
    shadow.putalpha(source.getchannel('A').point(lambda d:round(d*.55*opacity)))
    pad=math.ceil(22*factor)
    shade=Image.new('RGBA',(source.width+2*pad,source.height+2*pad))
    shade.alpha_composite(shadow,(pad,pad))
    result.alpha_composite(shade.filter(ImageFilter.GaussianBlur(6*factor)),(x-pad,y-pad+round(4.*factor)))
    ink=source.copy()
    ink.putalpha(ink.getchannel('A').point(lambda d:round(d*opacity)))
    result.alpha_composite(ink,(x,y))
    return result.convert('RGB')


def main():
    guard()
    ap=argparse.ArgumentParser()
    ap.add_argument('take')
    args=ap.parse_args()
    require(bool(re.fullmatch('L[0-9]+',args.take)),'use a new take')
    out=ROOT/'build/dunhuang/edit'/args.take
    require(out.resolve()==out and not out.exists(),'retain prior lettering studies')
    out.mkdir(parents=True)
    record=dict(pillow=__version__,source=digest(__file__),mark=digest(ROOT/'scripts/film_titles.py'),
                fonts={x:digest(TYPE/x) for x in FACES},proofs={})
    plaque().save(out/'silk.png')
    signature().save(out/'signature.png')
    for frame,p in [(28,'evidence/dunhuang/river/R11-0001.png'),
                    (56,'evidence/dunhuang/river/R11-0056.png'),
                    (86,'evidence/dunhuang/river/R11-0086.png'),
                    (1488,'evidence/dunhuang/within/N04/dusk-0168.png')]:
        with Image.open(ROOT/p) as source:
            im=letter(source,frame)
            q=out/('proof-'+str(frame)+'.png')
            im.save(q)
            record['proofs'][str(frame)]={'trial_image':p,'size':im.size,'sample':digest(q)}
    (out/'notes.json').write_text(json.dumps(record,indent=2)+'\n')


if __name__=='__main__':
    main()
