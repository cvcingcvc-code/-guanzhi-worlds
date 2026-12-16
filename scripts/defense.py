"""Build the editable Chinese defense with slide notes and links to the actual shot comparisons."""
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
import argparse
from folio_layout import Book,read,PAPER,INK,BLACK,DARK,WHITE,CINNABAR,BRASS,MUTED,TEAL,SANS,SERIF

STILLS='showcase/stills/'
SNO=STILLS+'snow/'
JIANG=STILLS+'river/'
MODEL='showcase/breakdown/'
AXIS=SNO+'Aprint/A-rise.png'
WALL=SNO+'Bprint/B-gallery.png'
LAMP=SNO+'C/C-lantern.png'
PLAQUE=SNO+'P2/C-plaque.png'
PILGRIM=SNO+'E/C.png'
FIRE=SNO+'D/D-sky.png'
TEA=JIANG+'J83print/J-after.png'
SHOT_NAMES=['万重宫阙','风雪长廊','檐下灯','隔水问茶','桨声过拱','东廊听雨']


def files():
    return [AXIS,WALL,LAMP,TEA,JIANG+'J134print/J-archway.png',JIANG+'J133print/J-stern.png']


def first(b):
    b.new('观止 · 山河',
        '《观止·山河》把一条皇城中轴和一段水巷并置。两处都通过门洞、桥和灯来引导视线。先看观众会看到的画面，再回到可检查的结构、动作与性能。',
        ['docs/vision.md','docs/roadmap.md'],BLACK)
    b.photo(AXIS,0,0,1600,656,anchor=(.5,.164),name='雪后中轴，五雁越过承霁殿')
    b.mark(74,720,72)
    b.text('观止 · 山河',182,695,602,80,WHITE,SERIF,True)
    b.text('原创三维场景设计与交互展示',818,702,706,38,WHITE,SERIF,True,'right')
    b.text('雪落京华    /    烟雨江南',822,784,702,25,BRASS,align='right')
    b.text('毕业设计答辩' if not b.study else '毕业设计答辩  ·  校样',185,813,565,22,MUTED)

    b.new('同一盏灯，两种观看距离',
        '在宫城，人首先是一把伞，走近才能看清檐下的彩画。江南从一杯热茶开始，视线最后落在河上。比较两幅图中最亮的暖色，看它们怎样分别暗示尺度和生活。这里借鉴传统建筑关系，承霁殿和听雨桥均为原创场景设计。',
        ['docs/vision.md','docs/imperial-references.md','docs/new-references.md'])
    b.header('创作命题','怎样用一盏灯，带人走过两个地方？','空间叙事')
    for i,(img,title,desc) in enumerate([(PILGRIM,'京华  /  由远及近','穿过三券门，沿着石阶，走到一盏檐灯下。'),
                                          (TEA,'江南  /  由近及远','视线从茶壶移到船灯，再穿过桥拱。')]):
        x=72+i*741
        b.photo(img,x,218,715,402,name=title)
        b.text(title,x,658,705,36,INK,SERIF,True)
        b.text(desc,x,730,708,26,TEAL)
    b.foot('承霁殿前的朱伞与台阶，临水茶案的壶嘴与舱灯')

    b.new('用相同镜头看灰模',
        '第一张是保存的 S05 灰模。把 S70 第 84 帧相机反放回旧工程，在同一方向的中性光下比较。此处先看两侧体量、中轴的层层遮挡和门券内部。没有把后来的调色或飞雪当成几何改进。',
        ['showcase/breakdown/README.md','docs/production.md','scripts/plates.py'])
    b.header('雪落京华    /    形体','去掉颜色之后，皇城还有几层？','同一机位    ·    960 × 540')
    for i,(src,color,detail) in enumerate([('old/A-rise-study','S05   ·   制作起点','三券门、御桥和重檐的主次关系已经成立。'),
                                          ('model/A-rise','S70   ·   精修后同机复拍','门洞里能看见门扇，檐下有了细小的投影。')]):
        x=72+i*741
        b.photo(MODEL+'snow/'+src+'.png',x,216,715,402,name=color)
        b.text(color,x,653,700,32,b.red,SERIF,True)
        b.text(detail,x,719,705,25)
    b.foot('第 84 帧    /    同向中性光    /    Cycles 8 样    /    3 次反弹')

    b.new('先做承霁殿的一个开间',
        '明间指中间的一个开间。先只做约 6.18 米宽的一间，检查门扇是否在柱后，斗栱能否将视线带向屋檐，雨水从哪里排出。拆件使用 S10 同一批网格，拆开距离只为阅读。和主机位一起核对后才扩展到整排。模型没有做结构承载计算。',
        ['docs/structure.md','scenes/v3/joinery.py','scenes/v3/roof.py','scripts/parts.py'])
    b.header('雪落京华    /    构造','先做一个开间，再接成整排','承霁殿明间    ·    S10')
    b.photo(MODEL+'mingjian/bay-48.png',927,188,562,645,'contain',name='柱础至筒瓦的八层实物拆解')
    b.photo(MODEL+'mingjian/bay-01.png',581,364,345,407,'contain',name='复装后的明间')
    for i,(label,detail) in enumerate([
            ('瓦面排水',['板瓦接水，筒瓦扣住接缝。','滴水和瓦当在檐口交替出现。']),
            ('斗栱承接挑檐',['在柱头和跨中逐层挑出，','分开梁底、飞椽和檐缘。']),
            ('柱网定尺度',['两柱轴线相距约 6.18 米。','隔扇后退，柱前留下阴影。'])]):
        b.point(75,231+187*i,512,label,detail,'0'+str(i+1),25,38)
    b.foot('按可见构造设计    /    拆件位移仅为说明    /    尺寸为模型设定')

    b.new('细节应该从什么距离成立',
        '一间做完以后，先比较相同取景下的门和檐。先比较哪些轮廓值得保留，再由脚本将选中的结构沿柱网复用。打开 S10 的匾、门环和中轴图，可以分辨近处是实做的门钉、金回纹与铺首，退后则主要读到挑檐和阴影。',
        ['docs/production.md','evidence/v3/S10/Full.png','evidence/v3/S10/A.png'],DARK)
    b.photo(PLAQUE,0,0,942,900,anchor=(.495,.5),name='承霁殿匾额与彩画')
    b.text('雪落京华    /    尺度',1004,69,523,21,BRASS,bold=True)
    b.lines(['近看门与瓦，','远看阴影。'],1001,159,543,56,84,WHITE,SERIF,True)
    b.lines(['门心向内收，窗纸透出暖色。','上檐做出一整排瓦口，挑檐下','的梁枋和彩画留在暗部。'],1005,392,521,28,48,MUTED)
    for i,(key,tag) in enumerate([('S05b','旧开间'),('S10','精修试装')]):
        x=1005+i*263
        b.photo('evidence/v3/'+key+'/Full.png',x,614,246,138,name=tag)
        b.text(tag,x,767,235,22,WHITE)
    b.text('05',1380,838,148,22,MUTED,align='right')


def craft(b):
    b.new('相同形状如何表现两地气候',
        '从真实工程读取材料节点，放在直径 41 厘米的同一几何试件上。先在每张图内部比较相同光源下的高光和凹处。两组为突出各自纹理，棚灯不同，不能据此测两地的反射率差。江南的墙有水痕，青瓦吸收天光，京华的釉却会留下亮边。',
        ['docs/materials.md','scripts/swatches.py','scenes/v3/rubbed.py','scenes/jiangnan/soak.py'],DARK)
    b.header('材料试验','同一块浮雕，换上两地的表面','直径 410 mm    ·    真实材质节点')
    for i,(which,title,first,last) in enumerate([
        ('snow','雪落京华    /    S68','朱髹、石绿、琥珀釉、炉铜','金砖、青白石、河冰、积雪'),
        ('river','烟雨江南    /    J80','石灰白垩、小青瓦、浸润石、旧杉','油篾、蓝印花布、紫砂、影青')]):
        x=72+i*741
        b.photo(MODEL+'swatch-'+which+'/Enamel.png',x,211,715,402,name=title+'八样')
        b.text(title,x,639,694,30,BRASS,SERIF,True)
        b.lines([first,last],x,705,700,25,39,WHITE)
    b.foot('上排和下排均从左向右读    /    每组各用一套固定棚光')

    b.new('雪薄的地方更能读出人的活动',
        '观察风雪长廊的屋顶，坡上有裸露的瓦，屋脊和翼角留有厚度不同的雪层。再看廊下的扫痕和台阶。雪皮沿表面建出形状，表面着色负责颗粒、硬壳和湿光。两种工作无法互相替代。',
        ['docs/materials.md','scenes/v3/drifts.py','scenes/v3/landing.py','evidence/v3/S26/Steps.png'])
    b.header('雪落京华    /    气候','雪落在什么地方，人又从哪里走过？','风雪长廊    ·    S55')
    b.photo(WALL,72,213,902,568,name='不同坡面和翼角的覆雪')
    b.photo('evidence/v3/S26/Steps.png',1002,213,526,280,name='踏步的扫雪痕迹')
    b.text('屋面留雪，台阶留路',1003,539,520,35,INK,SERIF,True)
    b.lines(['沿踏面、平台与基座分别铺雪。','边缘堆高，中间露出湿石。','反光交代干湿，厚度交给轮廓。'],1005,622,514,26,46,TEAL)
    b.foot('左图看雪层的分布    /    右图看御阶局部试验 S26')

    b.new('水巷也要先看灰模',
        '两张灰模用同一镜头回拍，近景、桥和远岸在这个阶段先分开。石桥的拱下必须允许一条载人的船通过。后面的试验会把斗笠、篷顶和长橹一起带进桥洞，沿每一帧检查风险。',
        ['showcase/breakdown/README.md','docs/jiangnan.md','scripts/voyageqa.py'])
    b.header('烟雨江南    /    构图','让桥成为画框，留出船的去路','东廊    ·    同机位灰模')
    for i,(name,title,caption) in enumerate([('J00','J00   ·   第一遍放样','先定河宽和桥位，船身只是一个尺度参照。'),
                                              ('J56','J56   ·   空间复核','借近岸立柱和柳梢，把船与远岸分开。')]):
        x=72+i*741
        b.photo(MODEL+'river/'+name+'-clay/J-stern-study.png',x,216,715,402,name=title)
        b.text(title,x,653,700,32,b.red,SERIF,True)
        b.text(caption,x,719,698,25)
    b.foot('先看遮挡与轮廓，再叠加材质、水汽和倒影')

    b.new('橹、篷与水面如何协调',
        '左侧是由真实篷船按功能分开的零件。为说清受力关系，拆件图把长橹稍微移出篷架。右侧是东廊画面中的行船。在动画里，船体沿弧长前行，橹绕支点摆动，入水点决定水面扰动。自船首发出的波与舵后尾迹分开计算。',
        ['docs/structure.md','scenes/jiangnan/voyage.py','scenes/jiangnan/wake.py','scripts/scullqa.py'])
    b.header('烟雨江南    /    动作','从一根橹，追到水面上的一圈波纹','乌篷船   ·   约 6.12 米')
    b.photo(MODEL+'skiff/skiff-48.png',60,182,608,635,'contain',name='乌篷船零件和长橹')
    b.photo(files()[5],724,216,804,374,anchor=(.5,.82),name='船灯和船尾周围的水面')
    for i,(title,desc) in enumerate([('01   船体','沿弧长前进'),('02   长橹','绕支点摆动'),('03   水面','入水处起波')]):
        x=734+271*i
        b.text(title,x,645,246,29,CINNABAR,SERIF,True)
        b.text(desc,x,708,249,26,INK)
        if i!=2:b.block(x+234,641,1.4,109,b.line)
    b.foot('左图为拆件示意，动作轨道与零件展示分别保存在工程中')

    b.new('转焦交给一盏舱灯',
        '从靠窗的茶盏到桥下的船，镜头实际平移约 19 厘米。起镜要看清壶上的刻柳，中途保留茶汽，船灯出现后交接焦点。按屈光度插值，避免远端停得太早。检查最后的壶嘴和雾是否抢过船灯。',
        ['docs/jiangnan.md','docs/motion-river.md','scenes/jiangnan/teaglide.py','scenes/jiangnan/steam.py'],DARK)
    b.header('烟雨江南    /    运镜','拿茶壶上的柳，接窗外的柳','隔水问茶    ·    J90')
    for i,(f,title,desc) in enumerate([(1,'先看壶身','刻纹、杯沿和蒸汽'),(84,'船灯将入画','焦点还留在茶席'),(168,'交给河面','船灯和乌篷成为主体')]):
        x=72+490*i
        b.photo(f'evidence/jiangnan/J90/J-after-{f:04}.png',x,229,476,268,name=title)
        b.text(f'{f:03d}    /    '+title,x,533,472,29,WHITE,SERIF,True)
        b.text(desc,x,596,460,24,MUTED)
    b.block(72,714,1456,3,'486466')
    a,c=(72+(f-1)*1456/167 for f in (92,129))
    b.block(a,709,c-a,13,BRASS)
    b.text('0 秒',72,739,160,22,MUTED)
    b.text('第 92–129 帧转焦',a-50,739,414,24,BRASS,align='center')
    b.text('7 秒',1364,739,164,22,MUTED,align='right')
    b.foot('摄影机平移约 19 厘米    /    三维茶汽随时间变化    /    每秒 24 帧')


def bridge_span(label):
    record=read('evidence/motion/comparison/bridge/comparison.json')
    rows=record['measurements']['R04']
    if (record['frames']!=list(range(80,104)) or len(rows)!=6 or rows[-1]['xy']!=[844,252]
        or record['samples']!=[80,88,95,103]):
        raise ValueError('Unexpected bridge comparison')
    values=[Decimal(str(row[label]['span'])) for row in rows[:-1]]  # last patch is an unaffected control
    return '–'.join(str(v.quantize(Decimal('.01'),rounding=ROUND_HALF_UP)) for v in [min(values),max(values)])


def willow_share(label):
    record=read('evidence/jiangnan/air/K03track/tracking.json')
    rows=record['composites'][label]
    if [r['frame'] for r in rows]!=list(range(152,158)) or any(r['count']!=208*112 for r in rows):
        raise ValueError('Unexpected willow sample')
    value=sum(r['over25'] for r in rows)/sum(r['count'] for r in rows)
    if value!=record['summary'][label]['fraction_gt25']:raise ValueError('Different pixel totals')
    return f'{value:.2%}'


def review(b):
    b.new('静帧看不见的白角',
        '在第 84 帧选静帧时，桥没露出明显问题。连续看时，船上的反射补光穿过桥拱，石头上冒出白角。缩小光源，把它移近船体，再拍相同一秒。两次的曝光、机位、种子与采样一致。右侧是两条相同调色的短片，跟踪五处出现白斑的九乘九小窗，24 帧内每个小窗的平均亮度极差都降了。第六处未出现白斑，单独用作对照。',
        ['docs/motion-river.md','evidence/motion/comparison/bridge/comparison.json',
         'evidence/motion/pilots/J70/bridge-test.mp4','evidence/motion/pilots/J82/bridge-fix.mp4'])
    b.header('运动复核    /    遮挡','一帧选得好，为什么运动时还会穿帮？','听雨桥    ·    第 80–103 帧')
    b.photo('evidence/motion/comparison/bridge/spot.png',72,250,857,451,name='上排 J70，下排 J82，四个时刻的桥拱',raw=True)
    for i,f in enumerate((80,88,95,103)):
        b.text('第 '+str(f)+' 帧',73+215*i,210,211,21,b.sub,align='center')
    b.text('上排  J70 原补光      /      下排  J82 调整后的补光',74,736,840,24,b.sub)
    b.text('问题出在船灯',992,228,526,36,INK,SERIF,True)
    b.lines(['反射补光随船穿进石拱，','第 95 帧能看见白角。','缩小光源，再把它移近船身。'],994,313,522,26,44,TEAL)
    b.block(993,498,535,1.5,b.line)
    b.text('原补光',993,554,128,24,b.sub)
    b.text(bridge_span('J70'),1132,534,394,43,b.sub,SERIF)
    b.text('调小后',993,648,128,24,b.red)
    b.text(bridge_span('J82'),1131,620,394,56,b.red,SERIF,True)
    b.text('五处石面亮度极差，调整前与调整后',994,743,532,24,b.sub)
    b.foot('左图取原片    /    右表取 R04 调色片    /    24 帧内跟踪 5 处 9 × 9 像素窗口，亮度范围 0–255')

    b.new('逆光柳枝的边缘',
        '旧方法先混合一束像素里的远近深度，再把深度变成雾量。在柳叶和天空交界处，两者的混合给叶尖染上了浅青色。新方法在每条可见光线上先计算雾量，分开输出表面覆盖率与雾权重。左图取相同坐标。右侧另用一小段低采样连续片检查时间变化。两版均在第 152 到 157 帧的柳梢取相同范围。超过阈值的像素从 8,526 个降到 2,702 个。风、遮挡和光流误差也会影响结果。',
        ['docs/air.md','scenes/jiangnan/air.py','evidence/jiangnan/air/K03track/tracking.json',
         'scripts/willow_review.py'],DARK)
    b.header('运动复核    /    空气透视','柳梢的青边从哪里来？','东廊    ·    同机位同随机种子')
    for i,(key,desc) in enumerate([('old','按平均深度加雾'),('weighted','逐条光线计算雾量')]):
        y=215+298*i
        b.photo('evidence/jiangnan/air/K01/'+key+'-0155.png',72,y,600,257,name=desc,raw=True)
        b.text(desc,697,y+102,245,24,BRASS if i else MUTED)
    b.text('旧',980,269,73,30,MUTED)
    b.text(willow_share('old'),1064,238,408,71,MUTED,SERIF)
    b.text('新',980,408,73,30,BRASS)
    b.text(willow_share('weighted'),1064,365,408,84,WHITE,SERIF,True)
    b.block(982,527,523,2,'486466')
    b.lines(['亮度残差超过 25 的像素占比','取 8 帧里的中间 6 帧比较，','每版共统计 139,776 个像素。'],982,567,539,26,45,MUTED)
    b.foot('左图为第 155 帧的同位置裁片    /    右侧为独立的连续帧光流复核')

    b.new('六镜剪辑与原创声场',
        ('这份校样以精修静帧预演 45 秒的剪辑节奏。' if b.study else '现在播放 45 秒短片。')+
        '头三镜从中轴走到灯下，后面三镜由壶身转到船灯。最后三秒给落款。声音用合成的拨弦、风雪和水声。后半段从轨道读入三条镜头共 504 个时刻，每条取五个橹动峰值。落水点的左右位置决定声像，距离决定延迟，听感用实剪再核对。',
        ['docs/edit.md','docs/music.md','scripts/soundscape.py','showcase/films/soundtrack/wind.json']+
        ([] if b.study else ['showcase/films/reel/guanzhi.mp4']))
    b.header('短片    /    视听节奏','从檐灯切到茶席，水声先到','24 帧每秒    ·    双声道 48 kHz')
    for i,img in enumerate(files()):
        x=72+(i%3)*490
        y=207+(i//3)*302
        b.photo(img,x,y,476,214,name=SHOT_NAMES[i])
        b.text(f'{7*i:02d} s',x,y+231,81,22,CINNABAR,bold=True)
        b.text(SHOT_NAMES[i],x+85,y+223,362,28,INK,SERIF,True)
    b.foot('以精修静帧示意    /    每镜 7 秒，片尾 3 秒    /    15 次橹声取自运动轨道    /    母带 −20.0 LUFS')

    b.new('为相机移动留下背后的表面',
        '这组三张是真实的浏览器画面。第一张用量化的模型和固有色。第二张把离线计算得到的光投到可见表面。左移后原来被船头挡住的水面露了出来，单张图没有这部分光。为它们另拍移去遮挡的宽视野底图，并用深度选择匹配的表面。这样网页允许有限范围的视差。大幅自由绕行会暴露未覆盖区域。',
        ['docs/realtime.md','web/tools/extract.py','web/tools/light_pass.py','web/src/shading.ts',
         'web/src/software.ts'])
    b.header('实时展示    /    取光','相机横移后，船头后面为什么多了一块灰？','东廊试验    ·    Three.js')
    for i,(code,title) in enumerate([('W01','模型固有色'),('W03','船头后面缺光'),('W05','补回被遮挡的水面')]):
        x=72+490*i
        path=f'evidence/web/{code}/left.png'
        b.photo(path,x,206,476,268,name=title,raw=True)
        item=b.photo(path,x,487,476,157,name=title+'，船头局部',raw=True)
        width,height=b.files[path]['size']
        if (width,height)!=(1024,576):raise ValueError('Expected full matched WebGL view')
        item.crop_left=189/width
        item.crop_right=(width-189-476)/width
        item.crop_top=339/height
        item.crop_bottom=(height-339-157)/height
        b.elem[-1]['pixel_box']=[189,339,476,157]
        b.text(code,x,676,91,22,b.red,bold=True)
        b.text(title,x+80,665,386,30,INK,SERIF,True)
    b.block(72,739,1456,1.4,b.line)
    b.text('Blender 求值模型     →     视域裁切、两档减面     →     量化 GLB 和 WebP     →     浏览器读取深度并着色',73,761,1446,26,TEAL)
    b.foot('三幅均为网页早期同一左移机位    /    下排取船头对应区域    /    观察范围受贴图覆盖限制')


def playback(b):
    # The first actual frame includes the viewer module import. Distinguish it from a mere fetch or decode.
    run='W41' if b.study else 'release'
    root=Path('evidence/web/switch')/run
    def visit(name):
        if b.study:
            v=read(root/(name+'.json'))['visits']
        else:
            # Three fresh contexts per layout. Percentages and timing values refer to different experiments.
            from present import sha
            summary=read(root/(name+'-summary.json'))
            sources=[root/(name+suffix+'.json') for suffix in ('','2','3')]
            if (summary['recordings']!=[sha(file) for file in sources] or
                not summary['checked_build'] or summary['intervals']!=24 or summary['profile']!=name):
                raise ValueError('Measure this release with three complete series')
            v=[dict(firstPixel=r['first_ms'],assetTransferred=r['asset_transfer'],**r) for r in summary['visits']]
        if len(v)!=8 or [row['shot'] for row in v[:6]]!=['axis','gallery','lantern','tea','arch','stern']:
            raise ValueError('Need a complete six-shot measurement')
        if any(row['assetTransferred']!=0 for row in v[-2:]):
            raise ValueError('Revisit used new transfers')
        return v[0]['firstPixel']/1000,min(r['fps'] for r in v),max(r['fps'] for r in v),v[0]['canvas']
    meta=read('web/dist/manifest.json')
    if not b.study:
        from present import sha
        a=sha('web/dist/index.js')
        h=sha('web/dist/manifest.json')
        for p in (root/'desktop.json',root/'touch.json'):
            if read(p)['bundle']!=a or read(p)['assets']!=h:raise ValueError('Stale browser results')
        reel=Path('showcase/films/reel')
        rec=read(reel/'check.json')
        if rec['count']!=1080 or rec['sha256']!=sha(reel/'guanzhi.mp4'):raise ValueError('Verify film first')
    size=sum(row['bytes'] for row in meta.values())/1e6
    b.new('软件绘制的性能边界',
        '数据来自同一台云机器上的 Chromium。在环回地址从冷启动到读回第一幅三维画面，接着按顺序进入六镜，再回访两镜。帧率来自连续播放中的帧读回。右表中的两档都在同一套云端处理器上运行。触屏视口是模拟，不能据此代表实际手机、用户网络或独立显卡。第一次只取选中的机位，其他镜头按需加载。低速设备可以先看短片，再按需进入三维。',
        ['docs/realtime.md','web/tests/switch.mjs',str(root/'desktop.json'),str(root/'touch.json')]+
        ([] if b.study else ['web/tools/visit_report.py',str(root/'desktop-summary.json'),str(root/'touch-summary.json')]))
    b.header('实时展示    /    性能','从点击到第一幅三维画面','云端 Chromium    ·    环回 HTTP')
    b.text(f'{size:.2f} MB',70,236,519,67,INK,SERIF,True)
    b.lines([f'双景 {len(meta)} 项场景资产的文件总量。','模型按机位分档，首镜按需加载。'],75,371,520,25,43,TEAL)
    b.text('0 B',70,513,490,67,CINNABAR,SERIF,True)
    b.lines(['再次进入中轴与东廊时，','未发生新的场景资产传输。'],75,640,512,25,41,TEAL)
    xs=[624,983,1232]
    for x,t,w in zip(xs,['视口与画布','首次可见','六镜与回访帧率'],[323,227,290]):
        b.text(t,x,251,w,24,CINNABAR,bold=True)
    for i,(label,profile) in enumerate([('桌面','desktop'),('模拟触屏','touch')]):
        t,lo,hi,(w,h)=visit(profile)
        y=333+i*169
        b.block(619,y-24,909,1.7,b.line)
        b.text(label,624,y+2,320,32,INK,SERIF,True)
        b.text(f'{w} × {h}',624,y+61,281,24,b.sub)
        b.text(f'{t:.2f} 秒',981,y+19,241,32,INK,SERIF,True)
        b.text(f'{lo:.2f}–{hi:.2f}',1230,y+19,299,32,INK,SERIF,True)
    b.block(619,650,909,1.7,b.line)
    condition='与渲染并发的 W41 实测' if b.study else '各测三次，逐镜取中位数'
    b.text(condition+'，两档均使用云端 CPU。',620,696,909,24,b.sub)
    b.foot('场景资产总量不含脚本与影片    /    触屏为浏览器模拟    /    需在目标硬件和网络上再测')


def end(b):
    b.new('工程如何交接',
        '工程有两条输出路径。离线部分保留版本化三维文件、镜头、真实帧记录和调色参数。网页侧保留按视域处理的几何、光照贴图和组件。下面的验证案例来自 W80 的独立导出。重建复用了归档的光照底图，不能推断换机器重渲 Cycles 时仍会逐像素相同。',
        ['docs/handoff.md','web/README.md','scripts/restore.py','web/tools/rebuild.py','evidence/web/rebuild/W80/check.json'],DARK)
    b.header('技术架构    /    交接','从同一个场景，交付影片和网页','工程保留可编辑的相机、节点与网格')
    b.photo(LAMP,72,224,545,329,name='渲染输出的光照基准')
    b.text('原始场景',73,588,481,33,WHITE,SERIF,True)
    b.lines(['按快照取回 .blend','核对工程摘要与相机参数'],74,659,535,25,43,MUTED)
    b.block(696,238,2,469,'557274')
    for i,(kind,a,detail) in enumerate([('01   离线影像','Cycles 实渲    →    调色    →    短片',
                      ['记录每帧的相机、采样与图像校验值。','逐帧检查轨迹，再解码比对影片。']),
                     ('02   浏览器','网格筛选    →    GLB    →    Three.js',
                      ['按镜头组织模型和光照，按需载入。','提供脚本挂载与独立嵌入页两种入口。'])]):
        y=222+285*i
        b.block(695,y+46,51,2,BRASS)
        b.text(kind,786,y+2,719,24,BRASS,bold=True)
        b.text(a,784,y+52,742,33,WHITE,SERIF,True)
        b.lines(detail,787,y+128,719,26,44,MUTED)
    b.foot('W80 六工程重建    /    复用归档光照，51 项资产逐字节相同')

    b.new('创作决定与工具分工',
        '选题、作品用途、双景方向和质量标准由项目发起人提出。发起人选择 S05 的皇城方向，并允许自主精修。Codex 依据这些要求在云端执行程序建模、构图试验、渲染、声音合成、网页开发和测试。参考资料用于研究，不把软件或辅助执行归为独立手工劳动。答辩者只补充本人确实完成并能出示记录的工作。',
        ['AGENTS.md','docs/roadmap.md','docs/references.md','docs/assets.md'])
    b.header('创作说明','哪些决定来自创作者，哪些工作由工具完成？','创作范围与局限')
    for i,(tag,title,para) in enumerate([
            ('01','创作者的决定',['提出双景选题和展示用途，确定视觉优先级。','要求皇城有更深的空间，选定 S05 作为精修起点。']),
            ('02','Codex 辅助执行',['在授权云端编写建模和渲染脚本，比较真实图像。','制作运镜、合成声音、开发网页并整理测试证据。']),
            ('03','适用边界',['建筑按镜头需要进行原创设计，未做测绘或承载检验。','网页采用限幅视差，硬件表现仍需按实际设备复测。'])]):
        y=235+184*i
        b.text(tag,75,y,110,32,CINNABAR,SERIF,True)
        b.text(title,194,y-3,425,34,INK,SERIF,True)
        b.lines(para,628,y,892,28,48,TEAL)
        if i<2:b.block(73,y+133,1455,1.6,b.line)
    b.foot('证据包括版本记录、可复开的工程、同条件反例与云端实测')

    b.new('谢谢观看',
        '最后请看东廊听雨。桥拱、柳梢和远塔带出纵深，小舟和暖灯把视线带回水面。接下来可以演示灰模滑块、明间拆件、实时切镜或逐帧证据。',
        ['showcase/stills/README.md','web/README.md'],DARK)
    b.photo(files()[5],0,0,1181,900,anchor=(.72,.5),name='烟雨江南，东廊回望')
    b.mark(1257,124,60)
    b.lines(['观止','山河'],1252,245,322,91,129,WHITE,SERIF,True)
    b.text('谢谢观看',1258,684,310,36,BRASS,SERIF,True)
    b.text('雪落京华   /   烟雨江南',1258,772,324,22,MUTED)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out',type=Path)
    cli.add_argument('--study',action='store_true')
    opt=cli.parse_args()
    b=Book('观止 · 山河    /    毕业设计答辩',opt.study)
    for fn in [first,craft,review,playback,end]:fn(b)
    b.save(opt.out,'defense')


if __name__=='__main__':main()
