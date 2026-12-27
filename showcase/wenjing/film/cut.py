"""Assemble captioned films from verified browser frames and in-game effects.

python3 cut.py 30 --contact
python3 cut.py 30 --output ./cuts
No media is downloaded. Measurement plates come from the local test records.
"""
import argparse, hashlib, json, math, os, subprocess, wave
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
if not __debug__:raise RuntimeError("Run without -O so all assertions are active.")
import numpy as np
from PIL import Image, ImageDraw, ImageFont

parser=argparse.ArgumentParser()
parser.add_argument('seconds',type=int,choices=[30,90,180,300])
parser.add_argument('--source',type=Path,default=Path('.'))
parser.add_argument('--output',type=Path,default=Path('cuts'))
parser.add_argument('--contact',action='store_true')
parser.add_argument('--audit',type=Path,help='Rebuild edit decisions and verify against this production log')
parser.add_argument('--fonts',type=Path,default=Path('/usr/share/fonts/opentype/noto'))
args=parser.parse_args()
dest=args.output
dest.mkdir(parents=True,exist_ok=True)
S=args.seconds
FPS=25
dur=S*FPS
W,H=1440,810
art=args.source
ink='#122727'
paper='#fff4d7'
gold='#e4bc7d'
dim='#b5c9bd'
red='#a53e2c'
gethash=lambda b:hashlib.sha256(b).hexdigest()
pretty=lambda x:json.dumps(x,ensure_ascii=False,indent=2)+'\n'
@dataclass
class Span:
    start:int
    end:int
    part:str
    title:str
    caption:str
    shots:tuple

@lru_cache(maxsize=32)
def font(size,family='Sans',weight='Regular'):
    return ImageFont.truetype(str(args.fonts/('Noto'+family+'CJK-'+weight+'.ttc')),size,index=2)

def vertical(d,xy,text,face,c,space):
    x,y=xy
    for i,letter in enumerate(text):
        d.text((x,y+i*space),letter,fill=c,font=face,anchor='mm')

@lru_cache(maxsize=48)
def plate(part,title,caption,data=False):
    a=Image.new('RGB',(W,H),ink)
    d=ImageDraw.Draw(a)
    d.line((71,19,71,701),fill='#43605b')
    d.line((1368,19,1368,701),fill='#43605b')
    d.line((80,723,1360,723),fill='#65725e')
    d.rounded_rectangle((19,23,59,90),5,fill=red)
    d.rounded_rectangle((22,26,56,87),3,outline='#e18e68')
    vertical(d,(39,42),'问境',font(23,'Serif','Bold'),paper,27)
    vertical(d,(39,130),'观止山河',font(24,'Serif','Bold'),paper,35)
    vertical(d,(39,606),'文化行记',font(17,'Serif'),gold,25)
    d.text((1401,38),part,font=font(20,'Serif','Bold'),anchor='mm',fill=gold)
    d.line((1388,62,1414,62),fill='#6d806e')
    vertical(d,(1401,96),title,font(21,'Serif'),paper,31)
    vertical(d,(1401,488),'测量图表' if data else '游戏录屏',font(16),dim,23)
    vertical(d,(1401,602),'见记录' if data else '分段调时',font(16),dim,23)
    face=font(32,'Sans','Bold')
    assert d.textlength(caption,font=face)<1250,caption
    d.text((720,763),caption,font=face,fill=paper,anchor='mm')
    return a

@lru_cache(maxsize=16)
def reel(source):
    data=json.loads((art/source/'reel.json').read_text())
    assert data['fps']==FPS and not data['dry'] and not data['errors']
    assert (data.get('type')=='measurement-plates' if source=='proof151' else data.get('mode')=='3d')
    assert len(set(x['name'] for x in data['marks']))==len(data['marks'])
    return {x['name']:x for x in data['marks']}

manifest=[]
@lru_cache(maxsize=512)
def take(source,name):
    info=reel(source)[name]
    frames=sorted((art/source/name).glob('*.jpg'))
    digests=[gethash(x.read_bytes()) for x in frames]
    assert info['hash']==digests and len(frames)==info['count'] and len(frames)>0,(source,name)
    manifest.append(dict(source=source,name=name,frames=len(frames),sha256=gethash(''.join(digests).encode())))
    return frames

def shot(ref,n,seek=0):
    return (ref,n,seek)
def timing(x): return round(x*FPS)
spans=[]
def show(t,part,title,line,*shots):
    a=spans[-1].end if spans else 0
    b=timing(t)
    assert b>a,(title,t)
    assert len(shots)>0
    left=b-a-sum(s[1] for s in shots if not isinstance(s,str))
    assert sum(isinstance(s,str) for s in shots)<=1
    assert left>0 if any(isinstance(s,str) for s in shots) else left==0
    spans.append(Span(a,b,part,title,line,tuple(shot(s,left) if isinstance(s,str) else s for s in shots)))

# A short lead-in, then play recorded motion in order at 25 fps.
# A stable final frame can be held for reading. Choose the interval
# explicitly where an approach takes longer than the planned shot.
def select(part):
    time=part.start
    for ref,n,seek in part.shots:
        if '/' not in ref:ref='night151/'+ref
        src,key=ref.split('/',1)
        images=take(src,key)
        a=len(images)+seek if seek<0 else seek
        assert n>=1 and 0<=a<len(images),(ref,n,seek)
        for j in range(n):
            yield time,images[min(len(images)-1,a+j)]
            time+=1
    assert time==part.end

def srt(n):
    t=n*40
    return f'{t//3600000:02d}:{t//60000%60:02d}:{t//1000%60:02d},{t%1000:03d}'
def stamp(n):
    return f'{n//1500:02d}:{n//25%60:02d}'
sounds=[]
def cue(t,name,level=1.0,length=None):
    sounds.append((t,name,level,length))
def river(a,b):
    i=a
    while i<b:
        cue(i,'river',.6,min(16,b-i))
        i+=15.4
def wind(a,b):
    i=a
    while i<b:
        cue(i,'snow',.7,min(16,b-i))
        i+=15.4
def paddle(*times):
    for t in times:cue(t,'oar',1.55)
def walk(*times):
    for t in times:cue(t,'step',4)
def short():
    show(3,'一','出发','一趟路，非得走到终点才有意义吗？','canal')
    show(6.56,'一','问境','带着问题，走进《雪夜访戴》。',shot('question',49),shot('angle',18),'answer')
    show(9.2,'一','掌橹','我在乌篷渡掌橹，循着灯火去访友。','oar')
    show(12.08,'一','到门','到了门前。敲门、静候、回船，还是赏景？',shot('door',17,-17),'choices')
    show(14.6,'一','静候','我想再等一会儿。','waiting')
    show(17.84,'一','对读','《世说新语》里，王子猷却转身回去了。','ancient')
    show(20.28,'二','听雨桥','带着这份不同，我回到桥边。',shot('approach',61,-61))
    show(22.8,'二','辨声','这声钟，我想留在水上。','listen')
    show(25.4,'三','照雪梅','风一吹，柳絮像不像落雪？','willow')
    show(27.6,'三','题句','我写下「隔水一舟听暮钟」。','line')
    show(30,'三','行记','留影、选择和诗句，收进一张行记。','edition')
    river(0,22.95);wind(22.6,30)
    paddle(.23,1.61,6.69,7.94,18.08,19.29)
    cue(20.14,'crossing',1.98);cue(27.62,'stamp',.58)


def core():
    show(3.2,'序','夜航','一趟路，非得走到终点才有意义吗？','canal')
    show(6.64,'序','选旅程','在问境，可以从自己的问题出发。',shot('routes',32),'question')
    show(10.52,'序','先确认','这一次，我想谈谈出发和抵达。','angle')
    show(14.6,'序','选读法','本地规则推荐《雪夜访戴》，我选了三站旅程。',shot('answer',49),'plan')
    show(18,'一','乌篷渡','先藏起书里的结局，让我自己走一次。',shot('cast',46),'board')
    show(20.64,'一','掌橹','按住前进键，亲手把船划向桥洞。','oar')
    show(24.76,'一','引航','也能交给引航，沿水路去寻灯。','canal')
    show(28.48,'一','上岸','这座水驿是游戏借景。我循着灯火走到门前。',shot('quay',18),shot('land',42),'door')
    show(32.48,'一','到门','敲门、静候、回船、赏景，你想做什么？','choices')
    show(35,'一','静候','我先停下来，给对方一点时间。','waiting')
    show(39.08,'一','对读','《世说新语》写的却是王子猷到了门前，掉头而归。','ancient')
    show(42.64,'一','出处','「吾本乘兴而行，兴尽而返，何必见戴？」','reference')
    show(46,'一','随想','我的回答是「把雪看完，也是抵达」。','echo')
    show(49.6,'二','再上船','翻开行记，我的选择和书中记载各有位置。',shot('afloat',29),'log')
    show(53.6,'二','听雨桥','我又把船停在桥下，想听听远处。',shot('approach',65),'bell')
    show(57,'二','桥外','先听桥外。', 'far')
    show(60.6,'二','水上','再听水上。哪一声离你更近？','listen')
    show(65.12,'二','对读','「夜半钟声到客船。」张继的「到」，在我耳边响了一次。',shot('heard',63),'poetry')
    show(68.56,'三','照雪梅','下一站，从江南换到京华的雪里。',shot('snow',41),'simile')
    show(71,'三','试盐','抓一把盐，直直地撒下来。','salt')
    show(73.6,'三','试絮','换成柳絮，看它怎样借风转弯。','willow')
    show(77,'三','题句','我试着拼了一句，还是想写自己的。',shot('pair',40),'line')
    show(80.72,'三','回望','「隔水一舟听暮钟。」这一句有了来处。','review')
    show(84.12,'记','纪念笺','画面、原句、三枚印章，和我自己的题句。','edition')
    show(87,'记','自己决定','想带走什么由我选。我把随想藏起来。','hide')
    show(90,'记','留影','再拍一张。今天的路，就是我的行记。',shot('find',25),'own')
    river(0,3.6);river(14,29);river(32,65.3)
    wind(28,47);wind(64.8,90)
    paddle(.27,1.62,18.08,19.36,20.82,22.11,23.52,46.21,49.92,51.31)
    walk(25.56,25.98,26.4,26.82)
    cue(35.18,'stamp',.55)
    cue(53.74,'far',2.3,3.5);cue(57.18,'crossing',1.58)
    cue(65.36,'step',3);cue(65.8,'step',3)
    cue(80.76,'stamp',.61);cue(88,'stamp',.54)

def product():
    show(3.84,'序','问境','带着自己的问题，走进这片山河。',shot('wander151/wharf',33),shot('wander151/walk',48),'wander151/glance')
    show(7.84,'序','观止山河','在江南和京华，我走了三趟。每次，想找的东西都不同。',shot('wander151/eyes',46),shot('wander151/turn',14),'snow')

    def f(name): return 'family151/'+name
    def first(t,title,line,*shots):show(t,'一',title,line,*shots)
    first(11.68,'问家业','第一趟，带上一个做父母的疑问。',shot(f('opening'),25),f('input'))
    first(15.84,'问家业','「儿子不愿意接班。」最让我牵挂的，究竟是什么？',f('fork'))
    first(20.4,'定读法','我选了「接手事业，还是接续一种责任？」',f('plan'))
    first(24.84,'借景行读','问境用本地规则找到天一阁的故事。三站都借游戏里的景。',f('entry'))
    first(28.52,'临水茶寮','我在茶寮打开书匣。家藏有三册，交给谁照看？',shot(f('arrive-tea'),33),shot(f('hold-tea'),16),f('lid'))
    first(32,'合力守书','我选了分担照看的事，把书留在一起。',f('voice-tea'))
    first(36.52,'追到原句','全祖望写下「吾闻」。我读到的是他的转述。',f('book-tea'))
    first(40.32,'西廊书案','换到书案，两家各有一份书目，我替对方找出缺的那册。',shot(f('arrive-letter'),30),shot(f('hold-letter'),35),f('title'))
    first(43.96,'两家互通','既然要合力守书，我愿意再抄一份给他。',f('voice-letter'))
    first(48.4,'读一封回信','王世贞的回信谈到互通书目。哪些书真的借过，还得另查。',f('book-letter'))
    first(52.64,'承霁殿','再把散开的三张题签，照年份排好。',shot(f('arrive-terrace'),26),shot(f('hold-terrace'),10),shot(f('pick-0'),8),shot(f('switch-0'),21),shot(f('pick-1'),8),f('switch-1'))
    first(55.92,'留一行','我想记下，东西从哪里来到我手里。',f('voice-terrace'))
    first(59.88,'看整理者','钱大昕在序里，也说到了如何留线索给后来的人。',f('book-terrace'))
    first(64.04,'今天的回答','回到家，我想先约儿子一起整理旧照片。',f('seal'))
    first(68.96,'带走家书','三次选择，三段原句，收进一封能带走的家书。',shot(f('work'),45),f('card'))

    def second(t,title,line,*shots):show(t,'二',title,line,*shots)
    second(72.92,'问抵达','第二趟，我想知道，非得到达目的地才算成功吗？',shot('question',51),'angle')
    second(76.44,'乌篷渡','这次，我从乌篷渡出发，跟着灯火去访友。',shot('plan',40),shot('cast',9),'board')
    second(80.4,'亲手掌橹','按住前进键，自己掌橹穿过桥洞。',shot('oar',62),'canal')
    second(84.76,'循灯上岸','靠岸，抬头看一眼灯，再走到门前。',shot('canal',35,-35),shot('quay',18),shot('land',42),'door')
    second(88.56,'门前一念','敲门、静候、回船，还是再看看雪？',shot('door',32,14),'choices')
    second(91.48,'等一等','我把脚步停在门外。','waiting')
    second(95.68,'对读','《世说新语》写王子猷到了门口，转身回去了。','ancient')
    second(99.56,'写下我的话','读完「兴尽而返」，我写下了自己的答案。',shot('reference',39),'echo')
    second(103.32,'再上船','留住不同的答案，回船找一声钟。',shot('afloat',33),'log')
    second(107.4,'听雨桥','把船停在桥下。先听桥外的钟。',shot('approach',62),shot('bell',13),'far')
    second(111.52,'听远近','换个位置再听，哪一声像是到了船边？','listen')
    second(115.12,'读张继','「夜半钟声到客船。」我想再读一遍这个「到」。',shot('heard',37),'poetry')
    second(118.24,'照雪梅','京华落雪了。雪更像盐，还是柳絮？',shot('snow',42),'simile')
    second(122.6,'亲手试一试','手里的盐落得快，柳絮却能跟风走。',shot('salt',48),'willow')
    second(125.84,'题句','我借了桥下的一声钟，为自己题一句。',shot('pair',25),'line')
    second(129.96,'纪念笺','「隔水一舟听暮钟。」随想是否入笺，也由我决定。',shot('review',29),shot('edition',35),'hide')

    def h(name):return 'history151/'+name
    def third(t,title,line,*shots):show(t,'三',title,line,*shots)
    third(134.08,'问史笔','第三趟，如果由我来记录历史，谁会被写进去？',h('entry'))
    third(137.68,'渑池之会','在东廊敲响陶缶，读战国时的渑池之会。',shot(h('arrive-drum'),36),shot(h('hold-drum'),18),h('strike'))
    third(141.2,'并记两方','我把鼓瑟与击缶并列，给两边各留一行。',h('voice-drum'))
    third(145.04,'读史记','《史记》记下的两行里，一个「令」字，分量落在谁身上？',h('book-drum'))
    third(149.44,'翻开上书','再读西汉缇萦上书。这里把不同时地的故事放在了一条路上。',shot(h('arrive-letter'),32),shot(h('hold-letter'),24),shot(h('turn'),27),h('last'))
    third(153.08,'保留追问','这回，我留下了她对改过出路的追问。',h('voice-letter'))
    third(156.64,'两种声音','把她的请求，同史书里的诏令对照着读。',h('book-letter'))
    third(160.6,'一座露台','汉文帝想建一座露台。百金，在书里意味着什么？',shot(h('arrive-terrace'),27),shot(h('hold-terrace'),29),*[shot(h('coin-'+str(i)),8) for i in range(1,6)],h('coin-6'))
    third(164.36,'看见十户','我在天平上添到十户，看懂了书里的比方。',*[shot(h('coin-'+str(i)),10) for i in range(6,10)],h('voice-terrace'))
    third(168.4,'对读','我想让人先看见十户人家的家产，再读那句「何以台为」。',h('book-terrace'))
    third(172.48,'写给自己','三站之后，留给我的问题是「谁还没有开口？」',h('seal'))
    show(176,'记','交给同行者','把这一页给同伴看，听听他会怎么写。',shot(h('work'),36),h('card'))
    show(180,'记','再出发','问境 · 观止山河　下一趟，想带什么问题来？',shot('find',32),'own')
    river(0,4.1);wind(5.9,8.2);river(8.2,36.8);wind(36.6,68.68)
    river(72.9,85);wind(84.75,102.4);river(100.08,115.5);wind(115,180)
    walk(1.34,1.76,2.18,2.6,82.6,83.03,83.45,83.87)
    paddle(76.52,77.78,79.08,80.45,99.72,103.44,104.76)
    cue(59.92,'stamp',.38);cue(66,'stamp',.49)
    cue(91.7,'stamp',.53);cue(106.31,'far',2.56,3.05);cue(108.13,'crossing',1.46)
    cue(118.61,'snow',.21,2.86);cue(127.18,'stamp',.38)
    cue(136.57,'drum',.68);cue(146.2,'step',2.5);cue(165.3,'stamp',.37)
    cue(173.98,'stamp',.6)

def defence():
    w=lambda k:'wander151/'+k
    f=lambda k:'family151/'+k
    h=lambda k:'history151/'+k
    p=lambda k:'present151/'+k
    host=lambda k:'host151/'+k
    table=lambda k:'proof151/'+k
    def piece(part):
        return lambda t,title,line,*shots:show(t,part,title,line,*shots)
    play=piece('一')
    play(4.32,'技术答辩','问境 · 观止山河　如果把读到的故事，变成你要做的决定呢？',shot('canal',108,5))
    play(8.2,'自由漫游','先走一段。方向与视线可以分开控制。',shot(w('wharf'),18),shot(w('walk'),48),w('glance'))
    play(12,'两种视角','走到河边，切到第一人称看柳树，再回到身后。',shot(w('eyes'),70),w('turn'))
    play(16.2,'停舟登岸','以《雪夜访戴》为例。玩家靠岸，上岸，推近门前。',shot('quay',26),shot('land',42),'door')
    play(20.36,'先选','此刻隐去书中结局。敲门、静候、回船，或再看看雪。','choices')
    play(24,'等一等','我在门外静候。画面先回应我的动作。','waiting')
    play(28.4,'再读','再读《世说新语》。王子猷到了门前，却转头回去了。','ancient')
    play(32.56,'对证','原句和来源留在这里。门前的四个选项是今天的设计。','reference')
    play(36.68,'行记','选择写入本机行记。下一次打开，还能和书里的决定比较。',shot('echo',31),'log')
    play(41.08,'听位','到桥下，先听远处的钟，再换到水上。',shot('approach',35,26),shot('far',27),'listen')
    play(45.68,'一字','张继写「夜半钟声到客船」。换个听位，体会那个「到」。',shot('heard',33),'poetry')
    play(49.72,'比喻','咏雪时，撒盐和柳絮用了两种运动。你可以都试一遍。',shot('salt',44),'willow')
    play(54,'纪念笺','三站合成纪念笺。导出前，可以把自己的随想收起来。',shot('edition',49),'hide')
    guide=piece('二')
    guide(58.64,'换个起点','第二条路从一句真切的困惑开始。这是我们输入的模拟问题。',shot(f('opening'),24),f('input'))
    guide(63.2,'不替人决定','「儿子不愿意接班」可能指向不同的需要。先让提问的人选。',f('fork'))
    guide(67.44,'选择路径','选择传承，接着做三件事。守书、互通、留下查找线索。',f('plan'))
    guide(71.52,'有限交接','游戏接收路线和角度。出发前核查，网址和网页存储里都没有原话。',f('entry'))
    guide(75.24,'给后来人','翻一翻题签。谁写的，怎么找到，要给后来人留下哪条线索？',shot(f('hold-terrace'),18),shot(f('pick-0'),15),shot(f('switch-0'),19),f('switch-1'))
    guide(79.68,'本地规则','这条路由本地规则匹配。对话大模型没有接入本次演示。',shot(f('seal'),42),f('card'))
    guide(85.24,'预留题','第二组有六十八题。首次，五十六个已覆盖主题中识别出五十三个。',table('score'))
    guide(90.4,'先看失误','多轮八题首次只接住六题。右列是修正以后再做同一批题。',table('score'))
    books=piece('三')
    books(94.4,'文化图谱','路线背后有一张关系网。从人物、器物、主题都能进去。',p('graph'))
    books(98.6,'按人找事','从汉文帝找到两处故事，再沿着御道读惊马案。',p('two-places'))
    books(102.84,'换个入口','搜范钦，找到王世贞的回信。两家有意互补所缺。',shot(p('catalogue'),61),p('fan'))
    books(107.44,'隔代阅读','沿「回信」找到清人钱大昕的读信记录，切到英文。',p('link'))
    books(111.8,'复核原句','回到书页，讲述、提问和引文分栏核对。译文仍需审校。',p('letter'))
    author=piece('四')
    author(115.64,'策展工作台','文化公司怎样把已有讲稿做成能走的课？',p('desk'))
    author(120.16,'改一处标题','我把第一站改成「壶边，先听还是先看」。右边马上能预览。',p('retell'))
    author(124.32,'两种语言','英语是独立稿件。改中文时还要回看英文，交给编辑核准。',p('english'))
    author(128.72,'出处','先核对书名、卷次与原句，再判断讲述有没有越过材料。',p('source'))
    author(132.48,'观察任务','给参观者一件现场能做的事，再配两种回应。',p('task'))
    author(136.52,'放置','把内容放到地图上。站在哪里，朝哪儿看，都能调整。',p('location'))
    author(140.48,'故意漏填','现在尝试把稿子送审。漏了说明，检查没有放行。',p('missing'))
    author(144.8,'保留意见','补上「原句对读完成，英文待审」。这只是演示用的编辑意见。',p('comment'))
    author(148.88,'版本','应用后保存本机版本，还可以回看三站。',shot(p('revision'),53),p('reads'))
    author(152.68,'交接','本机稿架能找回版本。另存交换文件，才便于换设备。',shot(p('shelf'),46),p('files'))
    author(157.08,'试点材料','同一套内容，生成《在江南，三次读水》试点材料。',p('pilot'))
    author(161.4,'给老师','老师手里有原文、讲解提示和现场活动。',p('teacher'))
    author(165.8,'给孩子','学生页先留一个空，让孩子记下自己看到的东西。',p('pupil'))
    author(170.68,'交付条件','再核出处、授权范围与试走记录。仍待合作方和专家确认。',shot(p('source-list'),43),shot(p('rights'),43),p('delivery'))
    author(175.4,'带入三维','带着这个草稿去试走。第一站就在茶寮。',shot(p('route'),63),p('reach-tea'))
    author(179.72,'落到现场','这里出现了刚改的题目。先观察，再选择。',shot(p('observe-tea'),63),p('answered-tea'))
    author(183.92,'第二站','走到桥上，听声音。备课时写的追问也跟着来了。',shot(p('reach-bell'),42),shot(p('observe-bell'),37),p('answered-bell'))
    author(188,'第三站','到水驿碑换一个角度，想想是谁留下这条水路。',shot(p('reach-canal'),44),p('observe-canal'))
    author(192.72,'试走小记','三站都有回应。这里记录的是我们自己的测试。',shot(p('answered-canal'),38),p('receipt'))
    api=piece('五')
    api(197.04,'嵌到网页','宿主页把游戏放进独立的网页框架，默认关闭结果回传。',host('frame'))
    api(201.6,'收回控制','点暂停，游戏停止接收操作。返回时，继续刚才的游览。',shot(host('pause'),61),host('resume'))
    api(205.96,'交接方案','宿主页准备一份导览。选客群和角度，再选语言。',host('host'))
    api(210.12,'英文导览','这里选英语，保留让孩子自己选择的角度。',host('language'))
    api(215,'有限字段','协议只交接约定字段，来源和允许的操作要分别检查。',host('contract'))
    api(219.64,'玩家确认','游戏收到的是英文提案。是否按这份方案出发，留给玩家。',host('offered'))
    verify=piece('六')
    verify(224.28,'性能边界','实录取自第 151 轮，经过剪辑和调时。速度要另测。',host('diagnose'))
    verify(229.92,'独立对照','地图反复打开时，同一屋顶的许多瓦垄可以合并。',table('map'))
    verify(235.48,'成本','江南少建了二百五十九个元素。这里只计解析，不含整页绘制。',table('map'))
    verify(240.72,'定位瓶颈','三维渲染更难。用相同视角，替换一项计算，再读回像素。',table('surface'))
    verify(246.28,'保留取舍','统一材质确实更快，却丢了表面差异。成品没有这样做。',table('surface'))
    verify(251.4,'长时间测试','再看另一组长测。四十次换境，经过三十五分钟。',table('memory'))
    verify(256.76,'待解决','回收后未见旧地图留存，脚本堆仍在涨。要继续查。',table('memory'))
    verify(262.24,'真实设备','软件渲染不能证明手机流畅。首屏三秒和稳定三十帧仍待实机验证。',host('diagnose'))
    end=piece('七')
    end(266.56,'第三条路','最后一条路，问题交给写历史的人。',h('entry'))
    end(270.96,'谁来记','渑池相会，我敲响陶缶，给两边各留一行。',shot(h('arrive-drum'),29),shot(h('strike'),32),h('voice-drum'))
    end(275.4,'对照','再读《史记》，比较两边的史官怎样下笔。',h('book-drum'))
    end(279.44,'翻到下一页','缇萦上书，先读她的请求，再读诏令。',shot(h('turn'),30),shot(h('last'),31),h('book-letter'))
    end(283.92,'把数放上秤','用十户中等人家的家产来比，才读出百金的分量。',*[shot(h('coin-'+str(i)),9) for i in range(1,10)],h('voice-terrace'))
    end(288.24,'记录者','走完了，再问自己「谁还没有开口？」',h('seal'))
    end(292.64,'试点验证','下一步，请真实参与者复述做过的选择，指出依据，分清演绎。',h('card'))
    end(296.52,'回到门前','同一段文字，每个人都能有自己的回答。',shot('door',46),'choices')
    end(300,'问境','问境 · 观止山河　到了这里，你会敲门吗？','door')
    river(0,16.3);wind(13.6,36.46);river(26.6,45.32);wind(45.28,54)
    river(54,71.56);wind(71.5,90.45);river(90.4,197.12);wind(196.98,219.71)
    river(219.64,262.25);wind(261.9,300);river(292.55,300)
    paddle(.64,2.01,3.37)
    walk(5.03,5.47,5.91,6.35,6.79,13.3,13.75,14.2,14.65,173.6,173.98,180.0,180.41,184.16,184.55,266.83,267.24)
    cue(24.3,'stamp',.47);cue(41.24,'far',2.44,3.66);cue(42.91,'crossing',1.31)
    cue(50.03,'stamp',.34);cue(77.3,'stamp',.52)
    cue(144.97,'stamp',.31);cue(188.65,'stamp',.46)
    cue(267.95,'drum',.69);cue(288.4,'stamp',.52)


def audio(sink):
    root=art/'signalC'
    basis=json.loads((root/'signals.json').read_text())
    assert basis['sampleRate']==48000 and basis['channels']==2
    bank={s['name']:s for s in basis['clips']}
    mix=np.zeros((S*48000,2),np.float32)
    for t,k,scale,cap in sounds:
        clip=root/(k+'.wav')
        assert gethash(clip.read_bytes())==bank[k]['hash'],k
        with wave.open(str(clip)) as f:
            assert f.getframerate()==48000 and f.getsampwidth()==2 and f.getnchannels()==2
            raw=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').reshape(-1,2)
        if k=='oar':
            # Round the very sharp edge of the game's short noise burst.
            kernel=np.hanning(29);kernel=kernel/kernel.sum()
            raw=np.column_stack([np.convolve(v,kernel,'same') for v in raw.T])
        i=round(48000*t)
        n=min(len(mix)-i,len(raw),round(48000*(cap if cap is not None else S)))
        assert i>=0 and n>0
        env=np.ones(n,dtype=np.float32)
        edge=min(n//2,29760 if k in ('river','snow') else 7100)
        env[-edge:]=np.linspace(1,0,edge)
        if edge>20000:env[:edge]=np.linspace(0,1,edge)
        mix[i:i+n]+=raw[:n].astype('f')*(scale/32768)*env[:,None]
    peak=np.max(np.abs(mix))
    assert peak>0
    mix*=min(6,.78/peak)
    print('Audio peak',round(float(abs(mix).max()),3),'rms',round(float(np.sqrt(np.mean(mix*mix))),4))
    with wave.open(str(sink),'wb') as f:
        f.setparams((2,2,48000,0,'NONE','none'))
        f.writeframes(np.round(mix*32767).astype('<i2').tobytes())

# A vertical capture is kept whole at left. The inset at right is a
# pixel crop from that very frame, or the game's actual export.
# Coordinates are in the 683 x 1477 portrait recording.
family_details={
    'opening':('从自己的问题开始',313),
    'input':('如果孩子不接班',435),
    'fork':('先让提问的人自己选',269),
    'plan':('把家业换成一阁藏书',232),
    'entry':('今天的三件事',545),
    'arrive-tea':('临水茶寮',422),
    'hold-tea':('第一站　守',39),
    'lid':('第一站　守',57),
    'voice-tea':('书可以放在一起',847),
    'book-tea':('两个字，标明谁在转述',430),
    'arrive-letter':('西廊书案',355),
    'hold-letter':('第二站　通',48),
    'title':('第二站　通',65),
    'voice-letter':('给另一家留一份',859),
    'book-letter':('一封回信能证明什么',627),
    'arrive-terrace':('承霁殿',350),
    'hold-terrace':('第三站　理',36),
    'pick-0':('第三站　理',30),'switch-0':('第三站　理',30),
    'pick-1':('第三站　理',30),'switch-1':('第三站　理',30),
    'voice-terrace':('给后来的人留一条线索',925),
    'book-terrace':('整理者自己的记述',467),
    'seal':('写一件能一起做的事',883),
    'work':('写给后来的人',114),
}
def family_frame(image,src,file):
    assert src.size==(683,1477),src.size
    d=ImageDraw.Draw(image)
    x=144;y=13;w=321;h=694
    d.rectangle((x-2,y-2,x+w+1,y+h+1),outline='#9d946e')
    image.paste(src.resize((w,h),Image.Resampling.LANCZOS),(x,y))
    key=file.parent.name
    if key=='card':
        with Image.open(file.parent.parent/'family.png') as card:
            assert card.size==(1080,1820)
            image.paste(card.resize((405,682),Image.Resampling.LANCZOS),(707,19))
            vertical(d,(625,225),'游戏导出原笺',font(23,'Serif'),gold,39)
        return
    title,top=family_details[key]
    ch={'voice-tea':553,'book-tea':453,'voice-letter':551,'book-terrace':453}.get(key,497)
    assert 0<=top<=src.height-ch
    left=592
    d.text((left,86),title,font=font(36,'Serif','Bold'),fill=paper,anchor='lm')
    d.text((left+683,91),'手机模拟　·　局部放大',font=font(18),fill=dim,anchor='rm')
    d.line((left,136,left+683,136),fill='#918461')
    d.line((left,136,left+42,136),fill=gold,width=4)
    image.paste(src.crop((0,top,683,top+ch)),(left,161))
    d.rectangle((left-1,160,left+683,161+ch),outline='#9d946e')
    near=x+w+12
    lo=y+round(h*top/src.height);hi=y+round(h*(top+ch)/src.height)
    d.line((near+11,lo,near,lo,near,hi,near+11,hi),fill=gold,width=2)
    d.line((near+11,lo,left-15,161),fill='#636d5b')
    d.line((near+11,hi,left-15,161+ch),fill='#636d5b')

@lru_cache(maxsize=2)
def framed(part,title,caption,file):
    image=plate(part,title,caption,file.parent.parent.name=='proof151').copy()
    with Image.open(file) as src:
        if file.parent.parent.name=='family151':
            family_frame(image,src,file)
        else:
            assert src.size==(1280,720),(src.size,file)
            image.paste(src,(80,0))
    return image

def compose(span,t,file):
    image=framed(span.part,span.title,span.caption,file).copy()
    d=ImageDraw.Draw(image)
    d.rectangle((80,805,80+round(1280*(t+1)/dur),807),fill=gold)
    return image

def export():
    name=f'WenJing-{S:03d}s'
    assert spans[-1].end==dur
    if args.audit:
        ticks=sum(1 for span in spans for _ in select(span))
        assert ticks==dur
        actual=json.loads(args.audit.read_text('utf8'))
        for k,test in [('spans',[vars(q) for q in spans]),('source',manifest),
                       ('sound_source',basis_file()),('cues',sounds)]:
            assert actual[k]==json.loads(pretty(test)),(name,k)
        print(name,len(manifest),'cuts',ticks,'frames, captions and sound events reproduced')
        return
    result=dest/(name+'.mp4')
    if not args.contact and result.exists():
        raise FileExistsError('Choose a fresh output directory to keep the existing film.')
    if args.contact:
        dest2=dest/(name+'-proof')
        dest2.mkdir(exist_ok=True)
    else:dest2=dest
    sound=dest2/(name+'.wav')
    audio(sound)
    script=[]
    for i,x in enumerate(spans):
        script.append(f'{i+1}\n{srt(x.start)} --> {srt(x.end)}\n{x.caption}\n')
    (dest2/(name+'.srt')).write_text('\n'.join(script))
    if args.contact:
        parts=dest/(name+'-boards')
        parts.mkdir(exist_ok=True)
        for i,span in enumerate(spans):
            items=list(select(span))
            t,f=items[int((len(items)-1)*.85)]
            compose(span,t,f).save(parts/f'{i+1:02d}.jpg',quality=94,subsampling=0)
        print('Boards',len(spans))
        return
    command=[
       'ffmpeg','-hide_banner','-v','error','-nostdin','-n','-filter_threads','1',
       '-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0',
       '-i',str(sound),'-vf','scale=out_color_matrix=bt709,format=yuv420p',
       '-map','0:v','-map','1:a','-c:v','libx264','-crf','16','-profile:v','high','-preset','veryfast','-threads:v','2',
       '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
       '-metadata',f'title=问境 · 观止山河 | {S} 秒 | 游戏操作录屏 · 分镜调时',
       '-c:a','aac','-b:a','192k','-movflags','+faststart',str(result)]
    p=subprocess.Popen(command,stdin=subprocess.PIPE)
    try:
        for i,span in enumerate(spans):
            print(i+1,stamp(span.start),span.caption,flush=True)
            for t,file in select(span):
                p.stdin.write(compose(span,t,file).tobytes())
    finally:
        p.stdin.close()
        if p.wait():raise RuntimeError('Video export failed')
    report=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
        'stream=codec_name,nb_frames,pix_fmt,avg_frame_rate,width,height,duration:format=duration,size','-of','json',str(result)]))
    v,a=report['streams']
    assert int(v['nb_frames'])==dur and v['avg_frame_rate']=='25/1' and v['pix_fmt']=='yuv420p'
    assert all(abs(float(x['duration'])-S)<.001 for x in [v,a,report['format']])
    report.update(sha256=gethash(result.read_bytes()),source=manifest,spans=[vars(s) for s in spans],
                  sound_source=basis_file(),cues=sounds)
    (dest/(name+'.json')).write_text(pretty(report))
    print(report['sha256'],report['format'])
def basis_file():
    return json.loads((art/'signalC'/'signals.json').read_text())['source_sha256']

if __name__=='__main__':
    {30:short,90:core,180:product,300:defence}[S]()
    export()
