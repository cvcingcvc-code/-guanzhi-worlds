"""Chinese chapter lettering and the original roof/bridge seal. All title frame numbers start at zero."""
from functools import lru_cache
from pathlib import Path
import argparse,json
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,__version__
from present import save,sha

DIMS=(1280,720)
TOTAL=1080
CUT=168
TYPE=Path('/usr/share/fonts/opentype/noto')
FACES=['NotoSerifCJK-Bold.ttc','NotoSerifCJK-Regular.ttc','NotoSansCJK-Regular.ttc']
CREAM='#fff5e1'
BRASS='#e8c295'


def smooth(x):
    t=min(1.,max(0.,x))
    return (3.-2*t)*t*t


def marks():
    return dict(pillow=__version__,fonts={k:sha(TYPE/k) for k in FACES},face=2,program=sha(__file__),
                design=sha('web/site/mark.svg'),size=DIMS,rate=24,
                shots=[dict(name=name,cut=i*CUT) for i,name in enumerate(['万重宫阙','风雪长廊','檐下灯','隔水问茶','桨声过拱','东廊听雨'])])


def seal(side):
    s=6*side/48
    f=lambda pt:tuple(round(x*s) for x in pt)
    im=Image.new('RGBA',f((48,52)))
    p=ImageDraw.Draw(im)
    p.polygon(list(map(f,[(1,2),(47,1),(46,51),(2,50)])),fill='#ad3e28')
    def line(pts):
        p.line(list(map(f,pts)),fill=CREAM,width=round(2.25*s),joint='curve')
    def stroke(a,b,c):
        a,b,c=map(np.array,(a,b,c))
        line([a*(1-t)**2+b*(2*t*(1-t))+c*t*t for t in np.linspace(0,1,48)])
    stroke((7,20),(18,20),(24,8))
    stroke((24,8),(30,20),(41,20))
    line([(8,23),(40,23)])
    line([(17,17),(31,17)])
    line([(11,28),(11,35)])
    line([(37,28),(37,35)])
    stroke((7,38),(24,17),(41,38))
    stroke((8,43),(16,39),(24,43))
    stroke((24,43),(32,46),(40,42))
    return im.resize((side,round(side*52/48)),Image.Resampling.LANCZOS)


def glyphs(im,txt,pos,size,advance,face=0,fill=CREAM,vertical=False):
    font=ImageFont.truetype(str(TYPE/FACES[face]),size*3,index=2)
    v=Image.new('RGBA',tuple(s*3 for s in im.size))
    p=ImageDraw.Draw(v)
    for j,ch in enumerate(txt):
        offset=(j-(len(txt)-1)/2)*advance
        x,y=pos[0]+(0 if vertical else offset),pos[1]+(offset if vertical else 0)
        if ch=='·':p.ellipse(((x-4)*3,(y-4)*3,(x+4)*3,(y+4)*3),fill=BRASS)
        else:
            left,top,right,bottom=font.getbbox(ch)
            p.text((round(x*3-.5*(right+left)),round(y*3-.5*(bottom+top))),ch,font=font,fill=fill)
    im.alpha_composite(v.resize(im.size,Image.Resampling.LANCZOS))


def wash(cx,cy,rx,ry,max_alpha):
    y,x=np.mgrid[:720,:1280].astype('f')
    falloff=np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)
    rgb=Image.new('RGBA',DIMS,'#0b1417')
    rgb.putalpha(Image.fromarray(np.asarray(falloff*max_alpha,dtype=np.uint8)))
    return rgb


@lru_cache(maxsize=8)
def chapter(which,style):
    river=which==1
    label=['雪落京华','烟雨江南'][which]
    chapter=['上卷','下卷'][which]
    overlay=Image.new('RGBA',DIMS)
    if style==1:
        x=1062 if river else 201
        y=588
        lettering=Image.new('RGBA',(378,150))
        glyphs(lettering,label,(189,97),52,64,0)
        glyphs(lettering,chapter,(189,31),19,27,1,BRASS)
        draw=ImageDraw.Draw(lettering)
        draw.line((103,31,149,31),fill=BRASS,width=1)
        draw.line((229,31,275,31),fill=BRASS,width=1)
        base=wash(x,y,265,133,183)
        overlay.alpha_composite(lettering,(x-189,y-75))
    elif style==2:
        x=1144 if river else 123
        y=441
        lettering=Image.new('RGBA',(120,414))
        glyphs(lettering,label,(64,185),53,68,0,CREAM,True)
        lettering.alpha_composite(seal(33),(48,342))
        base=wash(x,y,128,245,181)
        overlay.alpha_composite(lettering,(x-64,y-181))
    elif style==3:
        x=1164 if river else 109
        y=453
        lettering=Image.new('RGBA',(120,414))
        glyphs(lettering,label,(60,177),48,65,0,CREAM,True)
        lettering.alpha_composite(seal(30),(45,325))
        base=wash(x,y-4,124,245,197 if not river else 141)
        overlay.alpha_composite(lettering,(x-60,y-177))
    else:raise ValueError(style)
    under=Image.new('RGBA',DIMS,'#090d11')
    under.putalpha(overlay.getchannel('A').filter(ImageFilter.GaussianBlur(2.9)))
    base.alpha_composite(under,(0,2))
    base.alpha_composite(overlay)
    return base


@lru_cache(maxsize=1)
def slate():
    y,x=np.mgrid[:720,:1280].astype('f')
    body=np.empty((720,1280,3),dtype='f')
    flux=np.exp(-((x-644)/565)**2-((y-259)/379)**2)
    body[:]=np.array([12.,20.,22.])+np.expand_dims(flux,2)*np.array([14.,15.,14.])
    rng=np.random.default_rng(1618)
    body+=.72*rng.standard_normal((720,1280,1))
    art=Image.fromarray(np.rint(body).astype(np.uint8)).convert('RGBA')
    art.alpha_composite(seal(42),(619,201))
    name=Image.new('RGBA',(600,230))
    glyphs(name,'观止·山河',(300,71),74,85)
    glyphs(name,'雪落京华',(217,179),20,29,1,BRASS)
    glyphs(name,'烟雨江南',(383,179),20,29,1,BRASS)
    p=ImageDraw.Draw(name)
    p.line((300,171,300,187),fill='#9b8264',width=1)
    art.alpha_composite(name,(340,285))
    return art.convert('RGB')


def composite(src,f,style=3):
    if not 0<=f<TOTAL:raise IndexError(f)
    if f>=CUT*6:
        amount=smooth((f-CUT*6+1)/12)*smooth((TOTAL-f-1)/13)
        return Image.blend(Image.new('RGB',DIMS,'#0c1416'),slate(),amount)
    if not src or src.size!=DIMS or src.mode!='RGB':raise ValueError('Require a full RGB frame')
    if f<CUT or 3*CUT<=f<4*CUT:
        i=f%CUT
        alpha=smooth((i-10)/13)*smooth((94-i)/19)
        if alpha>0:
            plate=chapter(int(f>=3*CUT),style)
            src=Image.blend(src,Image.alpha_composite(src.convert('RGBA'),plate).convert('RGB'),alpha)
    if f>=6*CUT-13:src=Image.blend(src,Image.new('RGB',DIMS,'#0c1416'),smooth((f-6*CUT+14)/14))
    return src


def proof(out,style):
    from finish import print_color,PROFILES
    out.mkdir(parents=True,exist_ok=False)
    report=marks()
    report.update(trial=style,frames=[],test_only=True)
    for index,folder,f,key in ((0,'build/reel-A',46,'T05'),(1,'evidence/jiangnan/J90',84,'R02')):
        dest=Path(folder)
        row,=[r for r in map(json.loads,(dest/'frames.jsonl').read_text().splitlines()) if r['frame']==f]
        path=dest/row['image']
        if sha(path)!=row['sha256']:raise ValueError('Mismatched source')
        with Image.open(path) as im:picture=Image.fromarray(print_color(np.array(im.convert('RGB')),PROFILES[key]))
        original=picture.size
        # The low-resolution focus study stands in only for the lettering layout.
        if picture.size!=DIMS:picture=picture.resize(DIMS,Image.Resampling.LANCZOS)
        result=out/('river.png' if index else 'snow.png')
        composite(picture,CUT*3*index+f-1,style).save(result)
        report['frames'].append(dict(frame=f,original=original,profile=key,layout_only=original!=DIMS,
                    source=sha(path),result=sha(result),image=result.name))
    composite(None,CUT*6+31).save(out/'last.png')
    save(out/'proof.json',report)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('style',type=int,choices=(1,2,3))
    a=parser.parse_args()
    proof(a.out,a.style)
