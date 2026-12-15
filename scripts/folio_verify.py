"""Read the native notes, embedded image blobs, page text and visible ink bounds of a presentation."""
import argparse,json,unicodedata,collections,hashlib
from io import BytesIO
from pathlib import Path
import fitz
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE
from PIL import Image


def hx(data):return hashlib.sha256(data).hexdigest()
def text(s):return ''.join(unicodedata.normalize('NFKC',s).split())
def compare_or_record(path,data):
    if path.exists():
        if path.read_bytes()!=data:raise ValueError('Changed proof '+str(path))
        return
    with path.open('xb') as fp:fp.write(data)


def read(folder,stem,preview):
    def f(end):return folder/(stem+end)
    meta=json.loads(f('-layout.json').read_text())
    ppt=Presentation(f('.pptx'))
    pdf=fitz.open(f('.pdf'))
    notes=f('-notes.md').read_text()
    if len(meta['slides'])!=len(pdf) or len(ppt.slides)!=len(pdf):raise ValueError('Changed slide count')
    if meta['sha256']!=hx(f('.pptx').read_bytes()):raise ValueError('Different native deck')
    for file,row in meta['images'].items():
        if hx(Path(file).read_bytes())!=row['source_sha256']:raise ValueError('Changed image '+file)
    summary=[]
    thumbs=[]
    for slide,page,entry in zip(ppt.slides,pdf,meta['slides']):
        i=entry['slide']
        if abs(page.rect.width/page.rect.height-16/9)>.0001:raise ValueError('Incorrect aspect ratio')
        if abs(ppt.slide_width/ppt.slide_height-16/9)>.0001:raise ValueError('Incorrect slide ratio')
        native=[]
        png=[]
        for shape in slide.shapes:
            if shape.has_text_frame and shape.text:native.append(shape.text)
            if shape.shape_type==MSO_SHAPE_TYPE.PICTURE:png.append(hx(shape.image.blob))
            if (shape.left<0 or shape.top<0 or shape.left+shape.width>ppt.slide_width+2
                 or shape.top+shape.height>ppt.slide_height+2):raise ValueError((i,'Off slide',shape.name))
        labels=[v['text'] for v in entry['elements'] if v['kind']=='text']
        required=[meta['images'][v['path']]['media_sha256']for v in entry['elements'] if v['kind']=='image']
        if labels!=native or collections.Counter(required)-collections.Counter(png):
            raise ValueError((i,'Changed text or images'))
        talk=slide.notes_slide.notes_text_frame.text
        if not talk or talk.split('\n')[0] not in notes:raise ValueError((i,'Missing or mismatched notes'))
        for source in talk.split('查阅资料\n',1)[-1].splitlines():
            if not Path(source).exists():raise ValueError((i,'Missing source',source))
        content=text(''.join(native))
        converted=text(page.get_text())
        if collections.Counter(content)!=collections.Counter(converted):raise ValueError((i,'Lost characters'))
        boxes=[]
        strings=[]
        for block in page.get_text('dict',flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES)['blocks']:
            if block['type']!=0:continue
            for line in block['lines']:
                spans=line['spans']
                s=text(''.join(p['text'] for p in spans))
                if not s:continue
                strings.append(s)
                l,t,r,b=line['bbox']
                if min(l,t)<-1 or r>page.rect.width+1 or b>page.rect.height+1:raise ValueError((i,'Off page',s))
                # Check the middle of each line, ignoring the empty font ascender/descender area.
                line=fitz.Rect(l,t+.19*(b-t),r,b-.19*(b-t))
                for q,label in boxes:
                    if (line&q).get_area()>2:raise ValueError((i,'Overlapping text',s,label))
                boxes.append((line,s))
                for v in entry['elements']:
                    if v['kind']!='image':continue
                    x,y,w,h=v['box']
                    photo=fitz.Rect(.6*x,.6*y,.6*(x+w),.6*(y+h))
                    if (line&photo).get_area()>2:raise ValueError((i,'Text over image',s,v['path']))
        if not all(text(k) in converted for k in native):raise ValueError((i,'Split label'))
        if not all(any(t in v[3] for v in page.get_fonts()) for t in ['Noto']):raise ValueError('Missing fonts')
        raster=page.get_pixmap(matrix=fitz.Matrix(.5,.5),alpha=False)
        thumb=Image.open(BytesIO(raster.tobytes('png'))).convert('RGB')
        if thumb.getextrema()[0][1]-thumb.getextrema()[0][0]<64:raise ValueError('Nearly empty page')
        thumbs.append(thumb)
        summary.append(dict(slide=i,images=len(png),texts=len(native),characters=len(content),
            note_length=len(text(talk.split('查阅资料')[0])),preview_rgb=hx(thumb.tobytes())))
    if preview:
        w,h=thumbs[0].size
        sheet=Image.new('RGB',(3*(w+4),((len(pdf)+2)//3)*(h+4)),(73,88,91))
        for i,im in enumerate(thumbs):sheet.paste(im,(2+(i%3)*(w+4),2+(i//3)*(h+4)))
        encoded=BytesIO()
        sheet.save(encoded,'JPEG',quality=92,subsampling=0)
        compare_or_record(f('-overview.jpg'),encoded.getvalue())
    evidence=dict(edition='study' if meta['study'] else 'delivery',
        pdf=hx(f('.pdf').read_bytes()),deck=meta['sha256'],notes=hx(f('-notes.md').read_bytes()),
        rendered_pages=len(pdf),original_images=len(meta['images']),
        tests=['16:9 dimensions','native notes and reference paths','source and placed media hashes',
               'native strings and PDF text including punctuation','page and slide bounds',
               'line centre overlaps with text and renderings','rasterize every page'],slides=summary)
    compare_or_record(f('-verify.json'),(json.dumps(evidence,indent=2)+'\n').encode())
    print(len(pdf),'pages,',sum(e['texts'] for e in summary),'text boxes,',
          sum(e['note_length'] for e in summary),'non-space speaker characters')
    pdf.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('stem')
    cli.add_argument('--preview',action='store_true')
    read(**vars(cli.parse_args()))
