"""Editable A2 diptych, laid out using original cameras and isolated 3D assemblies."""
import argparse,json
from pathlib import Path
from pptx.util import Mm
from folio_layout import Book, SERIF, SANS, INK, TEAL, CINNABAR, LINE, DIM

PIX=Path('showcase/stills')
HIGH=Path('showcase/exhibit')
WORK=Path('showcase/breakdown')
M=78
W=1828
RIGHT=M+W

CONTENT=[
    dict(name='雪落京华',headline='万重宫阙',part='承霁殿明间',figure='layers/bay.png',
         intro=['雁阵越过宫门，晴光顺着中轴落在殿前。','沿御道走近，重檐下的彩画与金线渐渐清晰。'],
         hero='snow/Aprint/A-rise.png',plate='S85print/A-rise.png',
         subtitle='从城门到正殿，三座拱桥把雪地分成远近两重。',
         lines=['柱心相距约 6.18 米。斗栱从柱头逐层挑出，','承接飞椽。板瓦向内凹，筒瓦压住两行接缝。'],
         views=[('snow/C/C-lantern.png','檐下灯','朱漆与炉铜'),('snow/E/C.png','御桥霏雪','湿石与灯影')],
         notes='从中轴认出正殿，再看一间的承接关系。柱础、檐柱、隔扇、额枋、斗栱、飞椽、板瓦和筒瓦按组移开。移开的距离只用于讲解。',
         sources=['docs/structure.md','docs/production.md','docs/motion.md']),
    dict(name='烟雨江南',headline='一橹近岸',part='乌篷船',figure='skiff/skiff-48.png',
         intro=['船灯从桥洞里探出来，橹尖把灯影拨开。','沿着河埠抬头，楼上晾着一方蓝印花布。'],
         hero='river/J132Pprint/J-weir.png',plate='J149Pprint/J-weir.png',
         subtitle='靠近水面看，桥拱框住远处的铺面，船尾连着近岸。',
         lines=['船身长约 6.12 米。杉板围拢成船壳，','舱骨支撑船板，篷弓托住涂过油的篾席。'],
         views=[('river/J83print/J-after.png','隔水问茶','紫砂与杯釉'),('river/J139Pprint/J-porcelain.png','水巷回望','花窗与粉墙')],
         notes='船灯、船篷和长橹分别交代高度、体积与行进方向。先看水边，再看茶桌与楼上这两处视点。七组拆件来自同一条船，舟子和行船运动保留在母工程。',
         sources=['docs/structure.md','docs/cove.md','docs/motion-river.md'])]


class Panels(Book):
    version='A2'

    def __init__(self,study):
        super().__init__('观止·山河 · 双景展板',study)
        self.p.slide_width=Mm(420)
        self.p.slide_height=Mm(594)

    def board(self,n,item):
        self.new(item['name'],item['notes'],item['sources'])
        accent=CINNABAR if n==1 else '236760'
        self.mark(M,65,50)
        self.text('观止 · 山河',M+72,67,366,34,INK,SERIF,True)
        self.text('原创三维场景设计      /      0'+str(n),1135,72,RIGHT-1135,27,TEAL,bold=True,align='right')
        self.block(M,155,W,2,accent)
        self.text(item['name'],M-6,170,826,130,INK,SERIF,True)
        self.lines(item['intro'],971,208,930,37,60,INK,SERIF)
        hero=PIX/item['hero'] if self.study else HIGH/item['plate']
        self.photo(hero,M,380,W,W*9/16,name=item['headline'],raw=True)
        self.text(item['headline'],M,1441,338,42,accent,SERIF,True)
        row,=[r for r in map(json.loads,hero.with_name('frames.jsonl').read_text().splitlines()) if r['image']==hero.name]
        self.block(338,1455,2,36,LINE)
        self.text(item['subtitle'],400,1447,1176,34,TEAL)
        self.text(f"{row['lens']:.2f} mm",1585,1453,RIGHT-1585,29,TEAL,align='right')
        self.block(M,1540,W,2,LINE)
        self.photo(WORK/item['figure'],M,1610,694,941,mode='contain',name=item['part'],raw=True)
        labels=([('筒瓦',1714,248),('板瓦',1873,273),('斗栱',2071,283),('隔扇',2306,216),('石础',2497,260)],
                [('篾篷',1830,338),('篷弓',1930,337),('舱骨',2163,251),('船壳',2301,267)])[n-1]
        for word,y,end in labels:
            self.text(word,M,y-23,81,29,TEAL,bold=True)
            self.block(M+75,y,end-M-75,2,'BD8C69' if n==1 else '739A90')
            self.block(end-4,y-3,8,8,accent)
        self.text(item['part'],837,1597,1030,54,INK,SERIF,True)
        self.lines(item['lines'],840,1700,1064,38,59,INK)
        for j,(path,title,material) in enumerate(item['views']):
            x=840+543*j
            center=((.35,.94),(.12,.23))[n-1][j]
            self.photo(PIX/path,x,1906,522,429,anchor=(center,.5),name=title,raw=True)
            self.text(title,x,2372,500,40,accent,SERIF,True)
            self.text(material,x,2440,500,34,TEAL)
        self.block(M,2619,W,2,accent)
        self.text('离线影像    /    Blender Cycles',M,2667,833,27,TEAL,bold=True)
        self.text('实时交互    /    Three.js',923,2667,RIGHT-923,27,TEAL,bold=True,align='right')


def main(dest,study):
    sheet=Panels(study)
    for n,item in enumerate(CONTENT,1):sheet.board(n,item)
    sheet.save(dest,'panels')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dest',type=Path)
    parser.add_argument('--study',action='store_true',help='test the same layout using 1080p originals')
    main(**vars(parser.parse_args()))
