"""Read the committed records to typeset four evidence plates for the 5 min film."""
import argparse,json,hashlib
from pathlib import Path
from functools import lru_cache
from PIL import Image,ImageDraw,ImageFont
if not __debug__:raise RuntimeError("Run without -O so all assertions are active.")
args=argparse.ArgumentParser()
args.add_argument('evidence',type=Path)
args.add_argument('--output',type=Path,default=Path('proof151'))
args.add_argument('--fonts',type=Path,default=Path('/usr/share/fonts/opentype/noto'))
cfg=args.parse_args()
marks=[]
files={}
def get(k):
    name=k+'.json'
    raw=(cfg.evidence/name).read_bytes()
    files[name]=hashlib.sha256(raw).hexdigest()
    return json.loads(raw)
ink='#193732'
paper='#f2ead6'
gold='#dfbb78'
jade='#215c50'
rust='#8e3d2e'
dim='#64573e'
@lru_cache(maxsize=30)
def font(size,serif=False,bold=False):
    family='Serif' if serif else 'Sans'
    weight='Bold' if bold else 'Regular'
    return ImageFont.truetype(str(cfg.fonts/f'Noto{family}CJK-{weight}.ttc'),size,index=2)
def write(key,n,title,scope,cols,rows,note,more,credit):
    assert len(cols)==4 and all(len(row)==4 for row in rows)
    assert len(rows) in [2,3]
    page=Image.new('RGB',(1280,720),paper)
    d=ImageDraw.Draw(page)
    d.rectangle((0,0,1279,185),fill=ink)
    def put(x,y,s,face,color,space,anchor='lm'):
        assert d.textlength(s,font=face)<=space,(key,s,space)
        d.text((x,y),s,anchor=anchor,font=face,fill=color)
    d.rectangle((60,34,81,38),fill=gold)
    put(99,37,'实测记录    /    '+n+'     ·     '+scope,font(21),gold,1118)
    put(59,112,title,font(49,True,True),'#fff8e9',1160)
    centers=[60,575,830,1089]
    def stripe(y,row,head=False):
        for c,(x,value) in enumerate(zip(centers,row)):
            face=font(21,False,True) if head else font(30 if c==0 else 32,True,c>0)
            color=dim if head else jade if c==3 else ink
            put(x,y,value,face,color,385 if not c else 248,'mm' if c else 'lm')
    stripe(230,cols,True)
    d.line((61,263,1216,263),fill='#a7966b',width=2)
    stride=246/len(rows)
    for j,row in enumerate(rows):
        stripe(263+int((j+.5)*stride),row)
        d.line((61,263+int((j+1)*stride),1216,263+int((j+1)*stride)),fill='#bfaf90')
    put(60,555,note,font(26,False,True),rust,1150)
    put(61,603,more,font(23),ink,1148)
    d.line((60,648,1218,648),fill='#b7a983')
    put(61,678,'记录    evidence/walk/'+credit,font(18),dim,1150)
    target=cfg.output/key/'0000.jpg'
    target.parent.mkdir(exist_ok=True,parents=True)
    page.save(target,quality=98,subsampling=0)
    marks.append(dict(name=key,count=1,hash=[hashlib.sha256(target.read_bytes()).hexdigest()]))
first,later=[get('141-'+name)['sets']['holdout'] for name in ['first','recheck']]
assert first['digest']==later['digest']
def counts(k):
    a=first['metrics'][k]
    b=later['metrics'][k]
    assert a['total']==b['total']
    return str(a['total']),str(a['hits']),str(b['hits'])
write('score','01','先保留第一次没接住的问题','离线规则    /    第二组预留合成题',
      ['核对内容','题数','首次命中','同题复测'],
      [['已覆盖主题',*counts('known')],['多轮接续',*counts('multi')],['全部条件同时满足',*counts('complete')]],
      '子集有交叉。修正后再看同一批题，不能当作一次新的盲测。',
      '按提交前锁定的预期核对。没有真实用户参与，未调用大模型。',
      '141-first.json    ·    141-recheck.json')
a,b=[get('154-cost-'+k)['items'] for k in ['a','b']]
areas={'river':'江南','snow':'京华'}
rows=[]
for x,y in zip(a,b):
    assert x['land']==y['land'] and x['meta']==y['meta']
    before,after=[x['meta'][k] for k in ['prior','current']]
    assert before['signature']==after['signature']
    def pair(entry):return '%0.3f → %0.3f'%(entry['result']['prior'],entry['result']['current'])
    rows.append([areas[x['land']],str(before['nodes'])+' → '+str(after['nodes']),pair(x),pair(y)])
write('map','02','游览图少建了多少节点？','第 154 轮    /    独立解析实验',
      ['图面','子元素','A 组 · 毫秒','B 组 · 毫秒'],rows,
      '合并同一屋顶内不相交的瓦垄，保留屋脊、地标和行走路线。',
      '仅计离屏解析 SVG 的线程时间，未计布局、绘制与游戏渲染。',
      '154-cost-a.json    ·    154-cost-b.json')
measurements=[get('147-material-'+x) for x in ['a','b']]
def pigment(d):return [s for s in d['samples'] if not s['moving']]
rows=[]
for s,t,label in zip(*map(pigment,measurements),['乌篷渡','桥下','宫门']):
    assert t['name']==s['name']
    rows.append([label]+['%.1f / %.1f'%(s['ms'][k],t['ms'][k]) for k in ['control','pigment','fibre']])
write('surface','03','少算一层，能省多少时间？','第 147 轮    /    SwiftShader 静止帧强制回读',
      ['取景 · 毫秒','对照组','统一材质','中性纹理'],rows,
      '每格为两轮实验的中位数，每轮十次。替换材质会损伤原画面。',
      '试验帮助定位开销。游戏保留材质，回读耗时不能换算为设备帧率。',
      '147-material-a.json    ·    147-material-b.json')
q=get('153-repeat')
assert q['complete'] and q['cycles']==40 and len(q['samples'])==41
rows=[]
for s in q['samples'][::20]:
    rows.append([str(s['index'])+' 次',str(s['nodes']),str(s['oldMaps']),str(s['jsMiB'])])
write('memory','04','切换四十次，还留下什么？','第 153 轮    /    Chromium 触屏模拟与软件渲染',
      ['切换后回到江南','文档节点','存活旧地图','JS 堆 · MiB'],rows,
      '最后一次采样在 %.1f 秒。未观察到旧地图留存，堆使用量仍增长。'%s['elapsed'],
      '每次显式回收后记录。该组使用地图合并前的构建，仍需实机检查图形资源。',
      '153-repeat.json')
(cfg.output/'reel.json').write_text(json.dumps(dict(marks=marks,fps=25,errors=[],dry=False,
     type='measurement-plates',evidence=files),indent=2)+'\n')
print(len(marks),'plates from',len(files),'committed records')
