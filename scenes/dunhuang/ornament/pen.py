"""Small local drawing coordinate system for the square ceiling and inclined friezes."""
from math import pi, sin, cos
from random import Random

import numpy as np
from PIL import Image, ImageDraw

INK='#321f21'
DARK='#182b32'
BLUE='#214353'
STONE='#4d7680'
TEAL='#2c6462'
MINT='#83a78b'
FOAM='#b3c5a4'
CLAY='#a54d36'
RUST='#733931'
CORAL='#c56e49'
GOLD='#d7a354'
LIGHT='#e6be73'
ROSE='#d99270'
IVORY='#f1d8a7'
PARCHMENT='#d6b483'
UMBER='#654338'
TAU=pi*2


def polar(radius,theta):
    return radius*cos(theta),radius*sin(theta)


def expand(commands,sub=12):
    """The first point is followed by lines (x,y) or cubic control points and end."""
    xy=[commands[0]]
    for c in commands[1:]:
        if len(c)==2:
            xy.append(c)
            continue
        x,y=xy[-1]
        u,v,r,s,a,b=c
        for j in range(1,sub+1):
            t=j/sub
            q=1-t
            h,i,k,l=q**3,3*t*q*q,3*t*t*q,t**3
            xy.append((h*x+i*u+k*r+l*a,h*y+i*v+k*s+l*b))
    return xy


class Brush:
    """Draw in local units, using two basis vectors to allow mirroring."""
    def __init__(self,draw,at=(0,0),X=(1,0),Y=(0,1)):
        self.draw,self.at,self.X,self.Y=draw,at,X,Y
        self.size=(X[0]**2+X[1]**2)**.5

    def point(self,x,y):
        return (self.at[0]+x*self.X[0]+y*self.Y[0],self.at[1]+x*self.X[1]+y*self.Y[1])

    def frame(self,x=0,y=0,angle=0,scale=1,flip=False):
        a,b=cos(angle)*scale,sin(angle)*scale
        xx=tuple((a*u+b*v)*(-1 if flip else 1) for u,v in zip(self.X,self.Y))
        yy=tuple(-b*u+a*v for u,v in zip(self.X,self.Y))
        return Brush(self.draw,self.point(x,y),xx,yy)

    def width(self,n):
        return max(1,round(n*self.size))

    def shape(self,points,fill,edge=INK,wide=3):
        loop=[self.point(*p) for p in expand(points)]
        if fill:
            self.draw.polygon(loop,fill)
        if edge:
            self.draw.line(loop+loop[:1],edge,self.width(wide),joint="curve")

    def line(self,points,colour=INK,wide=3):
        xy=[self.point(*p) for p in expand(points)]
        self.draw.line(xy,colour,self.width(wide),joint="curve")

    def oval(self,x,y,rx,ry,colour,edge=None,wide=2):
        if abs(rx-ry)<.01:
            a,b=self.point(x,y)
            r=self.size*rx
            self.draw.ellipse((a-r,b-r,a+r,b+r),colour,edge,self.width(wide))
        else:
            n=36 if rx+ry>28 else 20
            self.shape([(x+rx*cos(i*TAU/n),y+ry*sin(i*TAU/n)) for i in range(n)],
                       colour,edge,wide)

    def dot(self,x,y,r,colour,edge=None,wide=2):
        self.oval(x,y,r,r,colour,edge,wide)

    def square(self,r,colour,edge=None,wide=2):
        self.shape([(-r,-r),(r,-r),(r,r),(-r,r)],colour,edge,wide)


def sheet(w,h,bg,supersample=2):
    im=Image.new('RGB',(round(w*supersample),round(h*supersample)),bg)
    pen=Brush(ImageDraw.Draw(im),(0,0),(supersample,0),(0,supersample))
    return im,pen


def rosette(p, radius, colour, edge, heart=GOLD, petals=8):
    c=p.frame(scale=radius/100)
    for j in range(petals):
        q=c.frame(angle=TAU*j/petals)
        q.shape([(12,0),(35,-15,50,-27,75,-19),(88,-16,98,-4,100,0),
                 (92,18,78,24,66,21),(47,21,31,12,12,0)],colour,edge,3)
        if radius>24:
            q.line([(31,0),(58,2,68,7,87,-1)],edge,2.4)
    c.dot(0,0,24,heart,edge,4)
    c.dot(0,0,9,edge)


def cracklines(im,seed,amount):
    rng=Random(seed)
    w,h=im.size
    draw=ImageDraw.Draw(im)
    def strand(x,y,angle,life,width,level):
        for _ in range(life):
            q=angle+rng.uniform(-.65,.65)
            span=rng.uniform(.002,.009)*min(w,h)
            u=x+cos(q)*span
            v=y+sin(q)*span
            if rng.random()<.43:
                draw.line([(x+width*.67,y),(u+width*.67,v)],'#d2a576',max(1,width//2))
            draw.line([(x,y),(u,v)],rng.choice(('#432d27','#604335','#392a25')),width)
            if level and rng.random()<.067:
                strand(u,v,q+rng.choice((-1.,1.))*rng.uniform(.52,1.3),rng.randint(5,18),
                       max(1,width-1),level-1)
            x,y=u,v
            angle+=rng.uniform(-.21,.21)
    for i in range(round(48*amount*w*h/2048**2)):
        strand(rng.uniform(0,w),rng.uniform(0,h),rng.random()*TAU,
               rng.randint(12,76),max(1,round(min(w,h)/1550)),2)


def mineral(canvas,width,seed,*,wear=1.,seams=True):
    """Pigment variation and sand-sized losses synthesized with the drawing itself."""
    import cv2
    cv2.setNumThreads(1)
    h=round(canvas.height*width/canvas.width)
    canvas=canvas.resize((width,h),Image.Resampling.LANCZOS)
    if seams:
        cracklines(canvas,seed-1,wear)
    source=np.asarray(canvas)
    rng=np.random.default_rng(seed)
    def wave(px):
        field=rng.standard_normal((max(2,round(h/px)),max(2,round(width/px))),dtype='f')
        return cv2.resize(field,(width,h),interpolation=cv2.INTER_CUBIC)
    wash=.073*wave(133)+.048*wave(34)+.029*wave(8)
    scratch=.96*wave(3.9)+.79*wave(13.)+.65*wave(51.)+.61*wave(1.)
    exposed=np.clip((scratch-(3.05-.42*wear))*2.2,0.,1.)
    grit=wave(1.)
    factor=1.+wash+.026*grit
    silt=wave(9.)*9+grit*5+wash*95
    alpha=np.clip(.056*wear+.033*wave(18.)+exposed*(.58+.22*wear),.003,1.)
    out=np.empty_like(source)
    for k,under in enumerate((180.,128.,87.)):
        original=source[:,:,k].astype('f')*factor
        out[:,:,k]=np.clip(original+(under+silt-original)*alpha,.5,255.).astype('uint8')
    return Image.fromarray(out)
