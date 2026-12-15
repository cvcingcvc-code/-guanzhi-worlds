"""A short visual casebook. Every plate can be traced to a source render, mesh export or measured visit."""
import argparse
from pathlib import Path
from defense import AXIS,WALL,LAMP,PLAQUE,PILGRIM,FIRE,TEA,MODEL,files
from folio_layout import Book,read,PAPER,INK,BLACK,DARK,WHITE,CINNABAR,BRASS,MUTED,TEAL,SANS,SERIF

BRIDGE,STERN=files()[-2:]


def whole(b,src,tag,title,detail):
    b.photo(src,72,0,1456,819,name=title)
    b.text(tag,72,846,245,21,b.red,bold=True)
    b.text(title,338,839,251,30,b.fg,SERIF,True)
    b.text(detail,619,845,841,22,b.sub)
    b.text(f'{b.current:02d}',1462,845,66,22,b.sub,align='right')


def opening(b):
    b.new('观止 · 山河',
        '从红伞到乌篷船，两个小小的身影穿过很大的空间。北方从远处进入，南方从窗内出发。作品选择呈现真正推动场景变化的判断、试错和交付证据。',
        ['docs/vision.md','docs/roadmap.md','showcase/stills/README.md'],BLACK)
    b.photo(PILGRIM,0,0,938,900,anchor=(.874,.5),name='御桥上，撑一把红伞的人')
    b.mark(1011,78,62)
    b.text('三维场景作品集',1100,91,416,27,BRASS,SERIF,True)
    b.lines(['观止','山河'],1004,198,520,129,174,WHITE,SERIF,True)
    b.text('雪落京华     /     烟雨江南',1015,635,533,35,WHITE,SERIF,True)
    b.block(1016,740,496,1.4,b.line)
    b.text('场景设计     ·     镜头与声音     ·     实时展示',1015,786,532,24,MUTED)

    b.new('一条中轴与一段水巷',
        '这两幅代表作都取自可重开的三维工程。观察者可以先在大场景中发现小尺度参照，再沿灯光和建筑的遮挡关系寻找路径。项目发起人决定原始方向、体量反馈与视觉标准，云端制作由 Codex 辅助执行。',
        ['AGENTS.md','docs/roadmap.md','docs/handoff.md'])
    b.photo(WALL,0,0,797,573,anchor=(.4,.48),name='长廊与横吹的风雪')
    b.photo(TEA,803,0,797,573,anchor=(.35,.5),name='从茶杯后看雨巷')
    b.text('同一条视线，两种尺度',69,647,677,49,INK,SERIF,True)
    b.text('原创场景    /    Blender · Cycles · Three.js',72,763,669,24,CINNABAR)
    b.lines(['一座城从远到近，最后只剩檐下一盏灯。','一条河从近到远，茶杯后的乌篷船穿过石拱。'],801,638,744,32,54,INK,SERIF)
    b.text('创作方向与审美决策由项目发起人提出，Codex 辅助制作。',803,801,747,23,TEAL)


def palace(b):
    b.new('万重宫阙',
        '将殿前空场压在画面下方，让红墙、白石台和后排屋脊各有自己的距离。原来只有一座院子，S05 之后把同一条观看轴线向里推进。',
        ['docs/imperial-references.md','docs/production.md','docs/snapshots/S85.json'],DARK)
    whole(b,AXIS,'雪落京华    /    远望','万重宫阙','循三券门向里，过御桥与层层白石阶，目光落在阳光刚到的金瓦上。')
    b.new('从正面走到檐下',
        '沿同一组建筑从正立面走到侧廊。廊柱的间距、檐下挑出和覆雪台基定义了从明暗交界走向暖灯的距离。',
        ['docs/production.md','docs/materials.md','docs/snapshots/S82.json'])
    b.photo(LAMP,0,0,932,900,anchor=(.467,.5),name='灯下铜炉与石栏')
    b.photo(FIRE,941,0,659,437,anchor=(.67,.5),name='引凤的釉色和覆雪脊饰')
    b.text('檐上与檐下',994,500,561,55,INK,SERIF,True)
    b.lines(['脊上留一点铜金色，让边缘先接住光。','檐下收暗朱漆，露出灯笼的竹骨。','立柱后面的纸窗把人引向下一间。'],998,634,572,27,51,TEAL)
    b.text('雪落京华    /    近看',1000,814,452,22,CINNABAR,bold=True)
    b.text('04',1463,812,67,22,TEAL,align='right')


def bay(b):
    b.new('先做完整的一间',
        '从 S10 的真实单间试装开始。抽开构件，使板瓦的纵向水路和筒瓦所覆盖的接缝都能看清。随后复用到正殿。柱间距是模型尺寸，作品没有对历史建筑做测绘。',
        ['docs/structure.md','docs/snapshots/S10.json','showcase/films/studies/joinery/joinery.mp4'])
    b.photo(MODEL+'mingjian/bay-48.png',0,0,622,900,name='从柱础到筒瓦的八层试装')
    b.text('承霁殿    /    明间',689,67,813,24,CINNABAR,bold=True)
    b.text('从两根柱子开始',685,121,854,55,INK,SERIF,True)
    b.lines(['柱轴相隔约 6.18 米。门扇向内退半步，檐口向外挑。','从下方望去，可以看见穿过斗栱和椽头的光。'],690,241,838,27,50,TEAL)
    b.photo(PLAQUE,689,372,836,394,anchor=(.52,.419),name='完成后的匾额、彩画与斗栱')
    b.text('上部的筒瓦扣住两行板瓦，凹槽将雨水引至檐口。',690,807,746,23,TEAL)
    b.text('05',1460,805,65,22,TEAL,align='right')

    b.new('一座宫殿的颜色',
        '先在相同的样件和照明下观察反射，找出朱漆和釉面该有的差别。回到主场景，再看背风处的积雪是否真的遮住了构件。两张灰模由 S05 和精修工程在同机位复拍。',
        ['docs/materials.md','showcase/breakdown/README.md','docs/production.md'],BLACK)
    b.photo(MODEL+'swatch-snow/Enamel.png',0,0,913,514,name='朱髹、石绿、琥珀釉、铜与四种冷色材料')
    b.text('雪压在瓦上',980,80,561,54,WHITE,SERIF,True)
    b.text('材质试样    /    同光照 · 同形体',982,180,559,24,BRASS)
    b.lines(['釉面把光收成一个亮点。','旧漆沿木纹留着细碎的刷痕。','雪的轮廓交给另一层网格，','背风的瓦沟里有了厚薄。'],982,248,554,28,49,MUTED)
    for i,(src,cap) in enumerate([('old/A-rise-study','早期灰模    /    S05'),('model/A-rise','精修灰模    /    S70')]):
        x=66+i*744
        b.photo(MODEL+'snow/'+src+'.png',x,551,726,264,anchor=(.5,.37),name=cap)
        b.text(cap,x,837,525,22,WHITE)
    b.text('06',1469,836,66,22,MUTED,align='right')


def cove(b,id,stem):
    sample=Path(f'evidence/jiangnan/{id}/R02/{stem}.png')
    picture=Path(f'showcase/stills/river/{id}print/{stem}.png')
    return str(sample if b.study and not picture.exists() else picture)


def canal(b):
    b.new('南埠雨歇',
        '从河道的另一面回望。原来两岸整齐的一排房子，改为各自进退的茶棚和小楼。旧白墙上开一扇花窗，河埠放下一篮橘子。参照同一条船在水边和高处的大小。',
        ['docs/cove.md','docs/snapshots/J132H.json','scenes/jiangnan/south.py'],DARK)
    whole(b,cove(b,'J132H','J-porcelain'),'烟雨江南    /    远望','南埠雨歇','沿左岸的粉墙与雨棚向里看，亮处有桥。小船驶过，右岸湿阶刚刚露出水面。')

    b.new('东廊听雨',
        '船灯、桥心和斗笠三处以外，让更多地方留在暗里。透过真实的拱洞看远岸，低机位保留橹划过的整段水面。柳梢和明亮天空相接的地方需要在运动中检查。',
        ['docs/jiangnan.md','docs/air.md','docs/snapshots/J133.json'],BLACK)
    whole(b,STERN,'烟雨江南    /    倚栏','东廊听雨','廊里只挂一盏近灯，远处一扇亮窗正好落在船夫身后。')

    b.new('摇一支长橹',
        '从船壳到上层篷架，再把船灯、竹篮和缆绳放回去。右边从原始三维结构拆开七组。运动还要检查人手、橹和水面是否接触。',
        ['docs/structure.md','docs/cove.md','docs/snapshots/Skiff.json','showcase/films/studies/skiff/skiff.mp4'])
    b.photo(cove(b,'J132P','J-weir'),0,0,792,630,anchor=(.827,.5),name='水边的舟子和橹尖')
    b.photo(MODEL+'skiff/skiff-48.png',809,40,776,817,mode='contain',name='七组原件，包含船骨、甲板和篷架')
    b.text('船篷之下',63,674,713,46,INK,SERIF,True)
    b.lines(['沿船壳排开肋骨，弯起竹条，系牢篷布。','手扶长橹，波纹从入水的那一点散开。'],66,764,715,26,46,TEAL)
    b.text('09',664,686,63,22,TEAL,align='right')

    b.new('桨声过拱',
        '回到桥南一侧。桥题从右向左读，檐下暖窗照亮斗笠后方的一小块空气。移动相机时，桥外用于提亮船的光源曾经露进画面，因此同一秒需要复拍。',
        ['docs/motion-river.md','docs/snapshots/J134.json','evidence/motion/comparison/bridge/comparison.json'],DARK)
    whole(b,BRIDGE,'烟雨江南    /    回首','桨声过拱','拱顶和篷顶一大一小，沿同一方向弯下去。斗笠下的人影刚好经过亮窗。')


def passage(b):
    b.new('那束光从哪里来',
        '过桥时，舟子附近出现一个随镜头移动的白点。用同一秒的试片定位，拆开真实光源的尺寸、遮挡和受光范围。缩小灯盘并将它移近船身，再对照相同的四个时刻。',
        ['docs/motion-river.md','evidence/motion/comparison/bridge/comparison.json',
         'evidence/motion/pilots/J70/bridge-test.mp4','evidence/motion/pilots/J82/bridge-fix.mp4'])
    b.text('动态检查    /    同一秒的八个局部',73,65,768,23,CINNABAR,bold=True)
    b.text('桥洞里多了一块白光',69,118,942,54,INK,SERIF,True)
    for i,frame in enumerate((80,88,95,103)):
        b.text(f'第 {frame} 帧',74+235*i,206,230,21,b.sub,align='center')
    b.photo('evidence/motion/comparison/bridge/spot.png',73,252,941,496,name='上排为修改前，下排为修改后',raw=True)
    b.text('上排    /    补光穿过石拱',1078,282,456,29,INK,SERIF,True)
    b.lines(['船上的补光盘太大，边缘在','过桥时露了出来。静帧里的','一小点，在运动中格外显眼。'],1078,359,450,25,44,TEAL)
    b.text('下排    /    缩小灯盘后',1078,546,456,29,INK,SERIF,True)
    b.lines(['复用原有相机和船的运动轨迹。','白斑消退，斗笠仍有轮廓。'],1078,622,453,25,43,TEAL)
    b.foot('上排取自 J70，下排取自 J82。两次实渲逐帧对齐。')

    source='evidence/jiangnan/J90/' if b.study else 'evidence/portfolio/tea/'
    refs=['evidence/jiangnan/J90/qa/focus.json','docs/edit.md','docs/music.md','showcase/films/soundtrack/wind.flac']
    if not b.study:
        from present import sha
        import json
        meta=Path('showcase/films/J90')
        movie=Path('showcase/films/reel')
        approved=read(movie/'check.json')
        if approved['count']!=1080 or sha(movie/'guanzhi.mp4')!=approved['sha256']:
            raise ValueError('Supply the checked reel')
        frames=[json.loads(r) for r in (meta/'frames.jsonl').read_text().splitlines()]
        if len(frames)!=168 or [frames[0],frames[-1]]!=[json.loads(r) for r in Path(source+'frames.jsonl').read_text().splitlines()]:
            raise ValueError('Provide the first and last graded frames of the tea shot')
        refs+=['showcase/films/reel/guanzhi.mp4','showcase/films/J90/river-tea.mp4',source+'frames.jsonl']
    focus=read(refs[0])['frames']
    b.new('把视线从壶盖送到船灯',
        '两景的切点在檐下灯和茶壶之间。先听见雨，再看清楚窗外的灯。转焦从本镜第 92 帧开始，到第 129 帧落在船上，最后继续跟随船灯。云端合成的声轨按橹的角速度安排了十五次触水声。',refs,BLACK)
    for i,(j,sub) in enumerate([(1,'窗前壶盖'),(168,'桥下船灯')]):
        x=i*803
        row=focus[j-1]
        if row['frame']!=j:raise ValueError('Unexpected focus order')
        b.photo(source+f'J-after-{j:04}.png',x,0,797,448,name=sub)
        b.text(sub,x+69,481,341,31,WHITE,SERIF,True)
        b.text(f'第 {j} 帧    /    对焦 {row["focus_m"]:.3f} 米',x+438,491,298,21,BRASS,align='right')
    b.block(71,579,1456,1.3,b.line)
    b.text('听见船来',68,637,535,54,WHITE,SERIF,True)
    b.text('隔水问茶    /    七秒转焦镜头',72,745,553,24,BRASS)
    b.lines(['先听雨，再看船。茶杯还在冒热气，焦点越过壶嘴，','跟住窗外那一点灯。橹叶切水的时刻取自船的动画。'],622,640,912,30,54,WHITE,SERIF)
    b.foot('转焦试帧    /    24 帧每秒' if b.study else '45 秒双景合辑    /    1280 × 720    /    24 帧每秒    /    原创立体声')


def browser(b):
    folder=Path('evidence/web/folio/cinema' if b.study else 'evidence/web/folio/release')
    desk,pocket=[str(folder/(n+'-viewer.png')) for n in ('desk','pocket')]
    count=len(read('web/dist/manifest.json'))
    b.new('把机位交给观众',
        '桌面与模拟触屏的实际浏览器截图。每次进入一座场景的一个机位，加载对应等级的几何、光照和天气。为每幅画面限定观察范围，避免把相机带到没有表面信息的背后。可以嵌入独立网页或由网页脚本直接控制。',
        ['web/README.md','docs/realtime.md','docs/exhibition.md']+([] if b.study else [desk,pocket]),DARK)
    b.photo(desk,0,0,1086,679,name='桌面端环回测试，东廊实景',raw=True)
    b.text('触屏操作',1147,62,411,34,BRASS,SERIF,True)
    b.photo(pocket,1141,154,406,512,name='模拟触屏，裁去弹层外侧的页面',raw=True)
    b.lines(['单指拖动，双指推拉。','双击即可回到原位。'],1146,718,404,25,46,MUTED)

    b.text('在廊下，换个角度看船',61,694,967,40,WHITE,SERIF,True)
    b.text('六个三维机位，按镜头与设备载入。可拖动、切镜、调节雨雪，也可自动运镜。',64,775,1047,23,MUTED)
    b.text(f'GLB    /    Three.js    /    WebP    ·    {count} 项双档场景资源    ·    云端浏览器与模拟触屏',65,833,1055,20,BRASS)

    b.new('工作范围与交付',
        '项目发起人提出双景、创作标准和使用场景，确认皇城场面与制作路线。脚本、云端制作、原始渲染评审、声音合成和网页由 Codex 辅助完成。模型用于影像与有限机位的实时展示。',
        ['AGENTS.md','docs/roadmap.md','docs/handoff.md','docs/assets.md'])
    b.photo(WALL,942,0,658,900,anchor=(.32,.5),name='在风雪长廊回望承霁殿')
    b.mark(75,67,60)
    b.text('观止  ·  山河',170,77,577,30,INK,SERIF,True)
    b.text('创作分工与交付',69,192,816,53,INK,SERIF,True)
    for i,(title,word) in enumerate([
        ('项目发起人',['确定双景选题与叙事方向，提出画面标准。','选择皇城建筑群方案，明确毕业展示与求职用途。']),
        ('Codex 辅助制作',['编写脚本，在云端建模、渲染和审片。','完成运镜、声音合成、网页组件和技术记录。']),
        ('交付内容',['可编辑工程、精修静帧、连续镜头与拆解。','离线展示站和嵌入示例支持限定范围的三维观察。'])]):
        y=322+i*157
        b.block(74,y-20,794,1.2,b.line)
        b.text(title,75,y,227,24,CINNABAR,bold=True)
        b.lines(word,301,y,584,23,43,INK)
    b.text('Blender     ·     Cycles     ·     Python     ·     TypeScript     ·     Three.js',76,821,779,22,TEAL)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--study',action='store_true')
    opts=cli.parse_args()
    b=Book('观止 · 山河    /    三维场景作品集',opts.study)
    for section in (opening,palace,bay,canal,passage,browser):section(b)
    b.save(opts.out,'portfolio')


if __name__=='__main__':main()
