"""Typeset a portrait A2 exhibition sheet from in-engine PNG plates."""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
from io import BytesIO
import hashlib
import json
import fitz
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A2
from reportlab.pdfgen import canvas
from fontTools.ttLib import TTFont
from fontTools import subset
from pypdf import PdfReader

parser = ArgumentParser()
parser.add_argument("hero", type=Path)
parser.add_argument("sequence", type=Path)
parser.add_argument("output", type=Path)
parser.add_argument("--fonts", type=Path, default=Path("/usr/share/fonts/opentype/noto"))
args = parser.parse_args()
W, H = A2
k = W / 1190
base = BytesIO()
c = canvas.Canvas(base, pagesize=A2, invariant=1, pageCompression=1)
c.scale(k, k)
c.setTitle("问境 · 观止山河 | 雪夜访戴")
c.setAuthor("问境 · 观止山河")
c.setSubject("三维文化探索平台 · 内部展演海报")
H = H / k
ink, warm, red, white = "#102829", "#edbb75", "#a53e2f", "#fff4df"
paper, body, light, accent = "#f6f0e3", "#354748", "#bdc6be", "#79552e"
font_files = {"Song": "Serif-Regular", "Biao": "Serif-Bold", "Kai": "Sans-Regular", "Hei": "Sans-Bold"}
words = []
def box(x, y, w, h, color, radius=0):
    c.setFillColor(HexColor(color))
    c.roundRect(x, H-y-h, w, h, radius, stroke=0, fill=1)
def line(x, y, X, Y, color, width=1):
    c.setLineWidth(width)
    c.setStrokeColor(HexColor(color))
    c.line(x, H-y, X, H-Y)
def dot(x, y, r, color):
    c.setFillColor(HexColor(color))
    c.circle(x,H-y,r,stroke=0,fill=1)
def art(folder, name, x, y, w, h):
    metadata = json.loads((folder/"plates.json").read_text())
    info = next(p for p in metadata["shots"] if p["name"] == name)
    path = folder/(name+".png")
    assert hashlib.sha256(path.read_bytes()).hexdigest() == info["sha256"]
    scale = max(w/info["width"],h/info["height"])
    a,b = info["width"]*scale, info["height"]*scale
    c.saveState()
    p = c.beginPath()
    p.rect(x,H-y-h,w,h)
    c.clipPath(p,stroke=0,fill=0)
    c.drawImage(str(path),x-(a-w)/2,H-y-h-(b-h)/2,a,b)
    c.restoreState()
def vignette(doc,page):
    # The layout uses one vector soft mask to avoid seams between printed
    # transparency bands on the masthead and at the base of the photograph.
    def obj(value,stream=None):
        x=doc.get_new_xref()
        doc.update_object(x,value)
        if stream is not None: doc.update_stream(x,stream.encode("ascii"))
        return str(x)+" 0 R"
    def ramp(a,b):
        return "<< /FunctionType 2 /Domain [0 1] /C0 [%s] /C1 [%s] /N 1 >>"%(a,b)
    grey=obj("""<< /ShadingType 2 /ColorSpace /DeviceGray /Coords [0 0 0 807]
      /Function << /FunctionType 3 /Domain [0 1]
      /Functions [%s %s %s %s %s] /Bounds [.042 .202 .77 .964] /Encode [0 1 0 1 0 1 0 1 0 1] >>
      /Extend [true true] >>""" % tuple(ramp(*a) for a in ((1,1),(1,0),(0,0),(0,1),(1,1))))
    mask=obj("""<< /Type /XObject /Subtype /Form /BBox [0 0 1190 807]
      /Group << /S /Transparency /CS /DeviceGray >>
      /Resources << /Shading << /Tint %s >> >> >>"""%grey,"/Tint sh")
    state=obj("<< /Type /ExtGState /SMask << /S /Luminosity /G %s >> >>"%mask)
    kind,resources=doc.xref_get_key(page.xref,"Resources")
    if kind=="xref":
        doc.xref_set_key(int(resources.split()[0]),"ExtGState/Fog",state)
    else:
        doc.xref_set_key(page.xref,"Resources/ExtGState/Fog",state)
    draw="q %f 0 0 %f 0 %f cm /Fog gs .062745 .156863 .160784 rg 0 0 1190 807 re f Q\n"%(1,1,(H-1051))
    # The first XObject paints the hero. All typography remains above it.
    content=page.get_contents()
    assert len(content)==1
    stream=doc.xref_stream(content[0])
    split=stream.index(b"Q",stream.index(b"Q",stream.index(b" Do"))+1)+1
    doc.update_stream(content[0],stream[:split]+b"\n"+draw.encode()+stream[split:])
def label(x, y, s, size, font="Kai", color=ink, align="left", track=0):
    words.append((x,y,s,size,font,color,align,track))
box(0,0,1190,H,ink)
art(args.hero,"door-wait",0,249,1190,794)


# Imprint and the question, with the terminal mark hanging out to the right.
box(65,53,58,58,red,5)
c.setLineWidth(.9)
c.setStrokeColor(HexColor("#f6ddba"))
c.roundRect(70,H-106,48,48,3.3,stroke=1,fill=0)
label(94,97,"问",38,"Biao",white,"center")
label(145,82,"问境 · 观止山河",35,"Biao",white,track=2.6)
label(146,109,"WENJING",14,"Hei",warm,track=5.5)
label(1123,79,"三维文化探索平台",22,"Kai",white,"right",3.8)
label(1123,108,"INTERACTIVE CULTURAL JOURNEYS",12.5,"Hei",light,"right",2.2)
line(66,148,1124,148,"#526661",1)
label(66,209,"雪夜访戴",28,"Hei",warm,track=5.3)
line(216,198,288,198,"#b18c55",1.5)
label(311,203,"A VISIT ON A SNOWY NIGHT",15,"Kai",light,track=3.7)
label(60,324,"到了门前，你会敲门吗？",95,"Biao",white,track=4)
# Four actions are possible at the same door.
label(595,1045,"叩门　　　静候　　　回船　　　赏景",37,"Biao",warm,"center",1.3)
for x in (403.5,595,786.5):
    dot(x,1032,3.9,warm)
label(595,1110,"先做自己的决定，再读王子猷的选择。",31,"Song",white,"center",1.5)
box(0,1162,1190,H-1162,paper)
cols = [
    ("door-eyes","乌篷渡","亲手掌橹过桥，循着灯火上岸。","提起门环，你还想敲下去吗？"),
    ("row-224","听雨桥","把船停在桥下，听钟声传来。","换个距离，声音有什么不同？"),
    ("catkin-eyes","照雪梅","让盐和柳絮迎着同一阵风落下。","把自己写的诗收进行记。")
]
for i,(name,title,s1,s2) in enumerate(cols):
    x=66+360*i
    art(args.sequence,name,x,1214,338,196)
    label(x,1466,"0"+str(i+1),27,"Song",red)
    line(x+44,1455,x+74,1455,"#996344",1.5)
    label(x+91,1468,title,33,"Biao",ink,track=1)
    label(x,1515,s1,21.5,"Kai",body)
    label(x,1551,s2,21.5,"Kai",body)
line(66,1590,1124,1590,"#beafa0",1.05)
label(66,1636,"夜访取材于《世说新语·任诞》　场景为虚构借景",18.5,"Kai",accent)
label(1124,1636,"游戏引擎实景取帧　·　内部演练",18.5,"Kai",accent,"right")
c.showPage()
c.save()

with TemporaryDirectory() as tmp:
    doc=fitz.open(stream=base.getvalue(),filetype="pdf")
    page=doc[0]
    vignette(doc,page)
    fonts={}
    for font,filename in font_files.items():
        family,weight = filename.split("-")
        src=args.fonts/("Noto"+family+"CJK-"+weight+".ttc")
        face=TTFont(src,fontNumber=2,recalcTimestamp=False)
        keep=subset.Subsetter(options=subset.Options(retain_gids=True))
        keep.populate(text="".join(w[2] for w in words if w[4]==font))
        keep.subset(face)
        out=Path(tmp)/(font+".otf")
        face.save(out)
        fonts[font]=fitz.Font(fontfile=str(out))
        page.insert_font(fontname=font,fontfile=str(out))
    for x,y,s,size,f,color,align,track in words:
        assert all(fonts[f].has_glyph(ord(ch)) for ch in s)
        length=fonts[f].text_length(s,fontsize=size)+track*(len(s)-1)
        start=x-length*(.5 if align=="center" else 1 if align=="right" else 0)
        print(s,round(start,1),round(start+length,1),round(y,1))
        assert 34<start and start+length<1184
        rgb=tuple(bytes.fromhex(color[1:]))
        for piece in (s if track else [s]):
            page.insert_text((start*k,y*k),piece,fontsize=size*k,fontname=f,color=tuple(v/255 for v in rgb))
            start+=fonts[f].text_length(piece,fontsize=size)+track
    page.clean_contents()
    doc.save(args.output,garbage=4,deflate=True,clean=True,no_new_id=True)
    doc.close()
    rd=PdfReader(args.output)
    assert len(rd.pages)==1
    page=rd.pages[0]
    text="".join(page.extract_text().split())
    for _,_,s,*_ in words:
        assert "".join(s.split()) in text, s
    with fitz.open(args.output) as final:
        assert len(final[0].get_images())==4
        assert not final[0].get_links()
        print("Checked",len(words),"phrases,",len(text),"characters,",final[0].rect)
