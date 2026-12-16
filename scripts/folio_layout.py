"""Editable layouts for the Guanzhi presentations and exhibition prints. Input photographs come from checked renders."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path

from PIL import Image,ImageFont
from pptx import Presentation
from pptx.enum.text import PP_ALIGN,MSO_ANCHOR,MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Pt,Emu
from film_titles import seal

PAPER='F4F0E7'
WHITE='FFF8EA'
INK='152D30'
DARK='112729'
NEAR='203432'
BLACK='111F22'
TEAL='345556'
DIM='536868'
MUTED='B6C8C1'
CINNABAR='A33F28'
BRASS='E3B27C'
TAN='CEBEA8'
SERIF='Noto Serif CJK SC'
SANS='Noto Sans CJK SC'
LINE='CBC7B9'
FONTS=Path('/usr/share/fonts/opentype/noto')
W,H=1600,900
U=lambda x:Emu(round(x*7620))
C=RGBColor.from_string
def digest(b):return sha256(b).hexdigest()
def read(f):return json.loads(Path(f).read_text())


class Book:
    """Coordinates are relative to a 1600 × 900 surface. All labels are native, editable text."""
    version='16:9'

    def __init__(self,title,study=False):
        self.p=Presentation()
        self.p.slide_width=U(W)
        self.p.slide_height=U(H)
        props=self.p.core_properties
        props.title=title
        props.author='观止·山河'
        props.subject='中国建筑与水乡的原创三维场景设计'
        props.keywords='Blender, Three.js, 观止·山河'
        props.language='zh-CN'
        self.fonts={}
        self.notes=[]
        self.records=[]
        self.files={}
        self.images={}
        self.study=study
        self.title=title

    def new(self,name,notes,sources=(),bg=PAPER):
        self.s=self.p.slides.add_slide(self.p.slide_layouts[6])
        self.current=len(self.p.slides)
        self.name=name
        self.elem=[]
        self.notes.append((name,notes,list(sources)))
        self.s.notes_slide.notes_text_frame.text=notes+'\n\n查阅资料\n'+'\n'.join(sources)
        self.records.append(dict(title=name,slide=self.current,elements=self.elem))
        self.bg=bg
        fill=self.s.background.fill
        fill.solid()
        fill.fore_color.rgb=C(bg)
        self.dark=bg in (DARK,INK,BLACK)
        self.fg=WHITE if self.dark else INK
        self.sub=MUTED if self.dark else DIM
        self.red=BRASS if self.dark else CINNABAR
        self.line='426063' if self.dark else LINE
        return self.s

    def _info(self,kind,x,y,w,h,**extra):
        if not(0<=x and 0<=y and w>0 and h>0 and U(x+w)<=self.p.slide_width+2 and U(y+h)<=self.p.slide_height+2):
            raise ValueError((self.current,kind,'outside',x,y,w,h))
        self.elem.append(dict(kind=kind,box=[x,y,w,h],**extra))

    def block(self,x,y,w,h,c):
        self._info('shape',x,y,w,h)
        ob=self.s.shapes.add_shape(MSO_SHAPE.RECTANGLE,U(x),U(y),U(w),U(h))
        ob.fill.solid()
        ob.fill.fore_color.rgb=C(c)
        ob.line.fill.background()
        ob.shadow.inherit=False
        for effect in ob._element.xpath('./p:style/a:effectRef'):effect.set('idx','0')
        return ob

    def _font(self,face,bold):
        key=face,bold
        if key not in self.fonts:
            family='Serif' if face==SERIF else 'Sans'
            style='Bold' if bold else 'Regular'
            self.fonts[key]=ImageFont.truetype(str(FONTS/f'Noto{family}CJK-{style}.ttc'),200,index=2)
        return self.fonts[key]

    def text(self,t,x,y,w,size=26,c=None,face=SANS,bold=False,align='left'):
        if '\n' in t or not t:raise ValueError('Use separate lines')
        width=round(self._font(face,bold).getlength(t)*size/200,2)
        if width>w+.2:raise ValueError((self.current,t,width,w))
        h=round(1.38*size,2)
        self._info('text',x,y,w,h,text=t,measured_width=width,size=size)
        ob=self.s.shapes.add_textbox(U(x),U(y),U(w),U(h))
        ob.name=t
        box=ob.text_frame
        box.clear()
        box.auto_size=MSO_AUTO_SIZE.NONE
        box.word_wrap=False
        box.margin_left=box.margin_right=box.margin_top=box.margin_bottom=0
        box.vertical_anchor=MSO_ANCHOR.MIDDLE
        p=box.paragraphs[0]
        p.alignment={'left':PP_ALIGN.LEFT,'right':PP_ALIGN.RIGHT,'center':PP_ALIGN.CENTER}[align]
        p.space_after=Pt(0)
        p.space_before=Pt(0)
        p.line_spacing=1.
        r=p.add_run()
        r.text=t
        font=r.font
        font.name=face
        font.size=Pt(size*.6)
        font.bold=bold
        font.color.rgb=C(c or self.fg)
        attrs=r._r.get_or_add_rPr()
        attrs.set('lang','zh-CN')
        ea=OxmlElement('a:ea')
        ea.set('typeface',face)
        attrs.append(ea)
        return ob

    def lines(self,lines,x,y,w,size=26,lead=42,c=None,face=SANS,bold=False):
        for i,t in enumerate(lines):self.text(t,x,y+i*lead,w,size,c,face,bold)

    def photo(self,source,x,y,w,h,mode='cover',anchor=(.5,.5),name=None,raw=False):
        path=Path(source)
        key=str(path)
        if key not in self.images:
            original=path.read_bytes()
            with Image.open(BytesIO(original)) as im:
                iw,ih=im.size
                blob=BytesIO()
                if 'A' in im.getbands() or raw:
                    im.save(blob,'PNG')
                else:
                    im.convert('RGB').save(blob,'JPEG',quality=95,subsampling=0,optimize=True)
            checksum=digest(original)
            manifest=path.with_name('frames.jsonl')
            if manifest.is_file():
                row,=[r for r in map(json.loads,manifest.read_text().splitlines()) if r.get('image')==path.name]
                if row['sha256']!=checksum:raise ValueError('Changed source '+key)
            self.files[key]=dict(source_sha256=checksum,media_sha256=digest(blob.getvalue()),
                                 size=[iw,ih],frame_manifest=manifest.is_file())
            self.images[key]=(blob.getvalue(),iw,ih)
        payload,iw,ih=self.images[key]
        cover=max(w/iw,h/ih)
        if mode=='contain':
            k=min(w/iw,h/ih)
            x+=anchor[0]*(w-k*iw)
            y+=anchor[1]*(h-k*ih)
            w,h=k*iw,k*ih
            cover=k
        self._info('image',x,y,w,h,path=key)
        shape=self.s.shapes.add_picture(BytesIO(payload),U(x),U(y),U(w),U(h))
        shape.name=name or path.stem
        shape._element.nvPicPr.cNvPr.set('descr',name or path.name)
        dx=max(0,1.-w/(iw*cover))
        dy=max(0,1.-h/(ih*cover))
        shape.crop_left=dx*anchor[0]
        shape.crop_right=dx*(1.-anchor[0])
        shape.crop_top=dy*anchor[1]
        shape.crop_bottom=dy*(1.-anchor[1])
        return shape

    def mark(self,x,y,side):
        body=BytesIO()
        seal(224).save(body,'PNG')
        body.seek(0)
        self.s.shapes.add_picture(body,U(x),U(y),width=U(side)).name='观止 · 檐桥印'

    def header(self,section,title,right=''):
        self.text(section,72,39,920,22,self.red,bold=True)
        self.text(title,69,86,1420,48,self.fg,SERIF,True)
        if right:self.text(right,1046,39,482,20,self.sub,align='right')
        self.block(72,178,1456,1.5,self.line)

    def foot(self,label='',override=None):
        c=override or self.sub
        self.text('观止  ·  山河',72,841,238,19,c,SERIF,True)
        if label:self.text(label,316,841,1014,19,c)
        self.text(f'{self.current:02d}',1390,838,138,22,c,align='right')

    def point(self,x,y,w,title,detail,n=None,size=25,lead=39):
        if n:
            self.text(n,x,y+3,60,22,self.red,bold=True)
            x+=63
            w-=63
        self.text(title,x,y,w,31,self.fg,SERIF,True)
        self.lines(detail,x,y+61,w,size,lead,self.sub)

    def save(self,folder,stem):
        folder=Path(folder)
        folder.mkdir(exist_ok=True,parents=True)
        target=folder/(stem+'.pptx')
        if target.exists():raise FileExistsError(target)
        self.p.save(target)
        data=dict(study=self.study,title=self.title,slides=self.records,images=self.files,
                  version=self.version,file=target.name,sha256=digest(target.read_bytes()))
        (folder/(stem+'-layout.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
        paragraphs=['# '+self.title+' · 讲述提纲','']
        for i,(name,word,links) in enumerate(self.notes,1):
            paragraphs+=['## %02d　%s'%(i,name),'',word,'',' · '.join(
                '['+p.split('/')[-1]+'](../../'+p+')' for p in links),'']
        (folder/(stem+'-notes.md')).write_text('\n'.join(paragraphs))
        print(target,len(self.records),'slides,',len(self.images),'source images,',target.stat().st_size,'bytes')
