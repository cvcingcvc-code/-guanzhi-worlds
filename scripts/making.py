"""A separate 24-second process film built exclusively from registered plates, moving parts and actual footage."""
import argparse
import json
from functools import lru_cache
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from film_titles import seal,TYPE,FACES,smooth
from present import sha,save

ROOT=Path(__file__).resolve().parents[1]
SHOW=ROOT/'showcase'
DIMS=(1280,720)
SEGMENT=96
DARK='#0d2022'
CHARCOAL='#152d2d'
PAPER='#f4f0e7'
PALE='#b5c5c2'
GOLD='#dfb779'
RED='#a13c28'
SLATE='#415955'
PROJECTS=['雪落京华','烟雨江南']
STEPS=['场景','构件','材质']
LABELS=[['S05    早期体块','S70    精修灰模','S85    光影与积雪'],
        ['J00    早期体块','J56    精修灰模','J133    光影与雨雾']]
SETS=[
    ('snow/old/A-rise-study','snow/model/A-rise','snow/Aprint/A-rise','snow/P2/C-plaque'),
    ('river/J00-clay/J-stern-study','river/J56-clay/J-stern-study','river/J133print/J-stern','river/J132Pprint/J-weir')]
PARTS=['joinery','skiff']
PART_TITLES=['承霁殿明间','一叶乌篷']
DETAILS=[('八层木构与瓦作    /    柱心距约 6.18 米','筒瓦盖住板瓦接缝，斗栱逐层挑出。'),
         ('七组船体构件    /    船身长约 6.12 米','船板围住舱骨，篾篷搭在篷弓上。')]
TYPES=[('朱髹    石绿    琥珀釉    炉铜','金砖    青白石    河冰    积雪'),
       ('白垩    青瓦    浸润石    旧杉','油篾    蓝印花布    紫砂    影青')]


def read(p):
    return json.loads(p.read_bytes())


def info(path):
    records=(path.parent/'frames.jsonl').read_bytes().splitlines()
    row,=[r for r in map(json.loads,records) if r['image']==path.name]
    if sha(path)!=row['sha256']:raise ValueError('Changed input '+str(path))
    return row


def base(which,stage):
    if stage==4:return SHOW/'breakdown'/('swatch-river' if which else 'swatch-snow')/'Enamel.png'
    return SHOW/('breakdown' if stage<2 else 'stills')/(SETS[which][stage]+'.png')


@lru_cache(None)
def sources(which):
    records=[info(base(which,i)) for i in range(5)]
    group='canal' if which else 'court'
    pairs=read(ROOT/'evidence/web/plates.json')['alignment']
    for i,key in enumerate(['old','model']):
        pair,=[r for r in pairs if r['key']==group+'-'+key]
        if (pair['source']!=records[i]['sha256'] or pair['final']!=records[2]['sha256'] or
            any(pair[k]!=records[i][k] or pair[k]!=records[2][k] for k in ('eye','rotation','lens','shift'))):
            raise ValueError('Camera registration differs')
        for r in (records[i],records[2]):
            w,h=r['size']
            if w*9!=h*16:raise ValueError('Changed aspect')
    return {str(base(which,i).relative_to(ROOT)):r['sha256'] for i,r in enumerate(records)}


@lru_cache(None)
def font(size,face):
    return ImageFont.truetype(str(TYPE/FACES[face]),size,index=2)


def write(page,txt,x,y,size,fill,face=2,align='lm'):
    d=ImageDraw.Draw(page)
    style=dict(font=font(size,face),anchor=align)
    l,t,r,b=d.textbbox((x,y),txt,**style)
    if l<0 or t<0 or r>1280 or b>720:raise ValueError(('Off screen',txt,(l,t,r,b)))
    d.text((x,y),txt,fill=fill,**style)


def rule(page,coords,color,width=1):
    ImageDraw.Draw(page).line(coords,fill=color,width=width)


def badge(page,which,index,light=False):
    stamp=seal(31)
    page.paste(stamp,(48,37),stamp)
    write(page,PROJECTS[which],94,52,20,CHARCOAL if light else PAPER,0)
    write(page,'0'+str(1+index+3*which)+'    /    '+STEPS[index],49,111,18,RED if light else GOLD)


def resize(image,size):
    return image.resize(size,Image.Resampling.LANCZOS)


@lru_cache(None)
def asset(which,n,size):
    sources(which)
    with Image.open(base(which,n)) as src:return resize(src.convert('RGB'),size)


@lru_cache(None)
def title(which):
    page=Image.new('RGB',DIMS,DARK)
    badge(page,which,0)
    for i,c in enumerate(('万重宫阙','东廊听雨')[which]):write(page,c,107,225+73*i,54,PAPER,0,'mm')
    rule(page,(66,550,150,550),GOLD)
    write(page,'同机位对照',108,597,19,PALE,2,'mm')
    return page


def compare(which,t):
    page=title(which).copy()
    x,y,w,h=210,53,1024,576
    cut=0 if t<48 else 1
    f=smooth((t-15-41*cut)/23.)
    line=round(f*w)
    page.paste(asset(which,cut,(w,h)),(x,y))
    if line:
        page.paste(asset(which,cut+1,(w,h)).crop((w-line,0,w,h)),(x+w-line,y))
        if line<w:rule(page,(x+w-line,y,x+w-line,y+h-1),GOLD,3)
    # Track the visible fraction of both plates while a comparison is in flight.
    for i,label in enumerate(LABELS[which]):
        left=x+i*353
        share=(1-f if i==cut else f if i==cut+1 else 0.)
        write(page,label,left,667,23,GOLD if share>.005 else PALE,2)
        if share>.005:rule(page,(left,642,left+round(106*share),642),GOLD,3)
    return page


@lru_cache(None)
def study(which):
    page=Image.new('RGB',DIMS,PAPER)
    badge(page,which,1,True)
    write(page,PART_TITLES[which],46,192,55,CHARCOAL,0)
    page.paste(asset(which,3,(544,306)),(48,259))
    write(page,DETAILS[which][0],48,609,25,RED,0)
    write(page,DETAILS[which][1],48,656,23,SLATE)
    rule(page,(635,46,635,673),'#c7c0b2')
    return page


def parts(which,image,n):
    page=study(which).copy()
    scale=min(583/image.width,676/image.height)
    w,h=(round(v*scale) for v in image.size)
    image=resize(image,(w,h))
    page.paste(image,(951-w//2,360-h//2),image if image.mode=='RGBA' else None)
    if n>55:
        labels=page.copy()
        for txt,y,right in ([('篾篷',137,892),('篷弓',225,902),('舱骨',446,825)] if which else
                            [('筒瓦',92,830),('板瓦',203,842),('斗栱',350,863)]):
            write(labels,txt,670,y,23,SLATE)
            rule(labels,(731,y+1,right,y+1),'#b78e6f',2)
            ImageDraw.Draw(labels).ellipse((right-3,y-2,right+3,y+4),fill=RED)
        page=Image.blend(page,labels,smooth((n-55)/7.))
    return page


@lru_cache(None)
def palette(which):
    page=Image.new('RGB',DIMS,DARK)
    badge(page,which,2)
    write(page,['檐下灯影','隔水问茶'][which],45,202,51,PAPER,0)
    write(page,'原场景材质试样',48,268,23,GOLD,0)
    page.paste(asset(which,4,(352,198)),(48,350))
    highlights=[['朱髹','炉铜'],['紫砂','油篾']][which]
    for j,words in enumerate(TYPES[which]):
        for i,label in enumerate(words.split()):
            focus=label in highlights
            x,y=97+84*i,322+250*j
            write(page,label,x,y,20,GOLD if focus else PALE,0 if focus else 2,'mm')
            if focus:rule(page,(x-19,y+19,x+19,y+19),GOLD,2)
    rule(page,(48,623,398,623),'#3e5250')
    detail=['朱漆映出一整道亮边，铜炉的高光聚在棱上。','焦点从紫砂上的刻柳移向桥下的油篾船篷。'][which]
    write(page,detail,432,632,25,PAPER,2)
    write(page,'每件直径 41 厘米',48,664,18,GOLD)
    return page


def surfaces(which,image):
    page=palette(which).copy()
    page.paste(resize(image,(800,450)),(432,135))
    return page


def test_frame(which,n,step,work):
    if step==0:return compare(which,n)
    if step==1:
        stem,folder=('skiff','Skiff') if which else ('bay','Mingjian')
        rec=max(7,min(42,n-13))
        path=work/(folder+'-move')/f'{stem}-{rec:02d}.png'
        ref=info(path)
        if ref['frame']!=rec:raise ValueError('Part edit')
        with Image.open(path) as img:return parts(which,img,n)
    f=(73 if which else 1)+n
    path=work/('reel-J90R' if which else 'reel-C3')/f'{"J-after" if which else "C-lantern"}-{f:04d}.png'
    info(path)
    with Image.open(path) as img:return surfaces(which,img.convert('RGB'))


def proof(dest,work,steps,n):
    dest.mkdir(parents=True,exist_ok=False)
    frames={}
    for step in steps:
        for which in (0,1):
            picture=test_frame(which,n,step,work)
            out=dest/f'{which*3+step+1:02}-{n+1:02}.png'
            picture.save(out,compress_level=2)
            frames[out.name]=sha(out)
    save(dest/'study.json',dict(selection=steps,frame=n+1,frames=frames,
        source=[sources(i) for i in (0,1)],script=sha(__file__),uses_ungraded_dailies=True))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('destination',type=Path)
    cli.add_argument('--work',type=Path,default=ROOT/'build')
    cli.add_argument('--step',type=int,nargs='+',default=[0,1,2],choices=[0,1,2])
    cli.add_argument('--sample',type=int,default=46,choices=range(1,97))
    args=cli.parse_args()
    proof(args.destination,args.work,args.step,args.sample-1)
