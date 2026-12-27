// One small, local source for the rehearsal sheets, phone reader and
// vector masters. No dependence on the visitor's questions or browser data.
import assert from 'node:assert/strict'

export const pages=[
  {
    id:'system',tag:'技术架构',title:'问境与网页怎样接入游戏',
    subtitle:'浏览器在本机完成问路、渲染和记录。接入网页时，先核对双方可用的能力。',
    action:'看网页接入',href:'embed.html',
    note:'完成状态默认不回传。开启前先核对同源、窗口和消息类型，题句与照片不随完成事件发送。',
    source:'contract.ts   ·   embed.ts   ·   renderer.ts   ·   progress.ts',
    boxes:[
      [0,0,'问境导览','确认主题与受众','交给游戏一个已知入口'],
      [2,0,'同源网页','查询能力并校验参数','提出路线、故事或地点'],
      [1,0,'山河行记','读取入口，恢复本机进度','处理操控、寻路和文化触发'],
      [0,1,'三维世界','Three.js 与 WebGL 2','按需载入江南或京华'],
      [1,1,'本机行记','进度留在当前浏览器','相册使用 IndexedDB'],
      [2,1,'轻量游览图','三维不可用时继续读故事','可以返回尝试三维']
    ],
    path:'branch'
  },{
    id:'guide',tag:'AI 与知识检索',title:'为什么推荐《雪夜访戴》',
    subtitle:'示例提问　「没有达到目的，走这一趟还有意义吗？」',
    action:'去问境',href:'guide.html',
    note:'当前使用本地规则与条目检索。未接入真实大模型。问题原句留在导览页内存，不加入路线地址。',
    source:'guide/signals.ts   ·   guide/intent.ts   ·   guide/retrieve.ts   ·   archive/graph.ts',
    boxes:[
      [0,0,'读取问题','分句，分辨否定与多个意图','保留已确认的同行者与语言'],
      [1,0,'判断是否要追问','不确定时请读者补充','确认要讨论的现实问题'],
      [2,0,'定位文化命题','此例选中「何为抵达」','主条目指向乌篷渡'],
      [2,1,'核对资料','查原句、版本、链接','核对地点和观察任务'],
      [1,1,'查相邻条目','先看读者指定的其他需求','再按线索补充，合计最多三条'],
      [0,1,'交给旅程','打开三站雪夜旅程','保留「何为抵达」的读法']
    ],
    path:'guard'
  },{
    id:'play',tag:'三维交互',title:'到门前，先把决定留给玩家',
    subtitle:'玩家的路径、古籍里的人物轶事和今天的理解，分别留在画面上。',
    action:'试走三站',href:'?route=snow-bell',
    note:'玩家可中途停下，从行记接续。乌篷渡和水驿为游戏借景，王子猷所行的山阴至剡另作交代。',
    source:'boat.ts   ·   night.ts   ·   hearing.ts   ·   poetry.ts   ·   journey-print.ts',
    boxes:[
      [0,0,'从乌篷渡出发','登舟、掌橹、寻找灯火','可以引航，也能随时接管'],
      [1,0,'停在门前','叩门　　静候','回船　　赏景'],
      [2,0,'看自己的选择','本次选「静候」','灯光渐暖，门仍关着'],
      [0,1,'对读原典','王子猷至门而返','读《世说新语》，再写随想'],
      [1,1,'在桥下换听位','先听桥外，再回到水上','把听钟的位置带到下一站'],
      [2,1,'题句与成笺','试过盐和柳絮，再题一句','三印、决定与古文分列']
    ],
    path:'play'
  },{
    id:'publish',tag:'文化内容生产',title:'从选材到试走',
    subtitle:'以一篇桥边的讲稿为例。编辑可以保留不同版本，再把试走中的问题交回案头。',
    action:'进工作台',href:'curate.html',
    note:'版本标签和个人自查不能代替专家签核。未审核稿仅在本机试走，是否公开和商用需另行确认。',
    source:'curation/schema.ts   ·   curation/archive.ts   ·   curation/tour.ts   ·   curation/booklet.ts',
    boxes:[
      [0,0,'选材与溯源','选已有条目或登记资料','标明原句、版本和使用边界'],
      [1,0,'编写中英文任务','分开写原文与当代讲解','安排观察、选择与反馈'],
      [2,0,'关联三维场景','在江南选一个可到达的位置','调触发点，排定站次'],
      [2,1,'校验与留版','核必填项与自查意见','保存完整版本，检查冲突'],
      [1,1,'进入游戏试走','到场读稿，对照引用与反馈','核对站次、触发范围和措辞'],
      [0,1,'交出复核稿','导出中英讲稿与方案备份','保留版本及待审问题']
    ],
    path:'return'
  }
]
const no=i=>String(i+1).padStart(2,'0')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pine='#123f38',ink='#192e29',paper='#faf5e9',gold='#bc9354',red='#923923',slate='#3e554e'
const x=i=>76+i*484,y=i=>222+i*311
const pick=[2,1,1,4]
const label=(x,y,s,px,fill=ink,extra='')=>`<text x="${x}" y="${y}" font-size="${px}" fill="${fill}" ${extra}>${escape(s)}</text>`
const title='class="title" font-weight="700"'
const rule=(x1,y1,x2,y2,col,width=2)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${col}" stroke-width="${width}"/>`
const arrow=(d,kind='green')=>`<path d="${d}" stroke="${kind==='green'?pine:red}" stroke-width="3" fill="none" marker-end="url(#${kind})"/>`
const marker=(id,col)=>`<marker id="${id}" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="${col}" stroke-width="1.5"/></marker>`
function flows(key){
  const right=(j,i)=>arrow(`M${x(i)+405} ${y(j)+103}h69`)
  const left=(j,i)=>arrow(`M${x(i)-6} ${y(j)+103}h-69`)
  let links=right(0,0)
  if(key==='branch')return links+left(0,2)+arrow('M760 435V528')+
    arrow('M760 482H296Q276 482 276 502V528')+arrow('M760 482H1224Q1244 482 1244 502V528')
  links+=right(0,1)
  if(key==='play'){
    return links+right(1,0)+right(1,1)+arrow('M1244 435V463Q1244 482 1225 482H295Q276 482 276 501V528')+
      label(610,468,'玩家行动后，再打开书页',22,red)
  }
  links+=left(1,2)+left(1,1)+arrow('M1244 435V528')
  if(key==='guard'){
    return links+arrow('M760 435V462Q760 482 740 482H683','red')+
      label(80,491,'资料外就提示边界　·　缺少必要出处就不推荐',24,red)
  }
  return links+arrow('M760 528V436','red')+label(789,490,'退回修改，另存新版本',22,red)
}
function box(row,i,focus){
  const [c,r,name,a,b]=row,base=focus?pine:'#efe8d7',word=focus?paper:ink,body=focus?'#fff2d2':slate
  return `<g transform="translate(${x(c)} ${y(r)})">
    <rect width="400" height="207" rx="3" fill="${base}"/>
    ${rule(0,0,400,0,focus?gold:pine,3)}
    ${label(26,53,no(i),23,focus?'#efd29a':red)}
    ${label(80,55,name,31,word,title)}
    ${rule(26,80,374,80,focus?'#76958a':'#cbbf9e',1)}
    ${label(26,127,a,24,body)}
    ${label(26,169,b,24,body)}
  </g>`
}
export function plate(page,i){
  assert.equal(page.boxes.length,6)
  const lines=page.boxes.map((r,k)=>box(r,k,pick[i]===k)).join('\n')
  const text=page.boxes.map((r,k)=>no(k)+'　'+r.slice(2).join('，')).join('。')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1520" height="950" viewBox="0 0 1520 950" role="img" aria-labelledby="title desc">
<title id="title">${page.title}</title><desc id="desc">${text}。${page.note}</desc>
<defs>
  <style>text{font-family:"Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif}.title{font-family:"Noto Serif CJK SC","Songti SC",serif}</style>
  ${marker('green',pine)}${marker('red',red)}
</defs>
<rect width="1520" height="950" fill="${paper}"/>
${rule(76,49,123,49,red,5)}
${label(144,57,'问境 · 观止山河　 /　'+page.tag,23,red)}
${label(1443,57,no(i)+'    /    04',24,pine,'text-anchor="end"')}
${label(73,127,page.title,50,pine,title)}
${label(77,178,page.subtitle,25,slate)}
${flows(page.path)}
${lines}
${rule(76,787,1444,787,gold,1)}
${label(76,847,page.note,23,pine)}
${label(76,905,'web/walk/src/   ·   '+page.source,19,slate)}
</svg>`
}

const links=pages.map((p,i)=>`<a href="#${p.id}">${no(i)}　${p.tag}</a>`).join('')
const notes={
  system:'网页请求与问境导览都先进入游戏。三维和轻量是两种呈现方式。',
  guide:'资料外就提示边界，缺少必要出处就不推荐。',
  play:'玩家先行动，再揭开原典。选择会改变眼前的反馈与自己的行记，古文保持原貌。',
  publish:'发现问题就回到编写任务，修改后另存新版本。'
}
export function explain(token){
  const sections=pages.map((p,i)=>{
    const name='diagram-'+p.id+'.svg'
    return `<section id="${p.id}" tabindex="-1" aria-labelledby="${p.id}-h">
      <div class="mast"><small>${no(i)}　/　${p.tag}</small><h2 id="${p.id}-h">${p.title}</h2><p>${p.subtitle}</p></div>
      <img width="1520" height="950" src="./${name}" alt="${p.tag}图，另有逐步说明">
      <div class="controls">
        <button hidden aria-expanded="true" aria-controls="steps-${p.id}">逐步读</button>
        <a href="./${name}" target="_blank" rel="noopener">单独看图 ↗</a>
        <a class="app" hidden href="./app/${p.href}" target="_blank" rel="noopener">${p.action} ↗</a>
        <a class="top" href="#start">回目录 ↑</a>
      </div>
      <article id="steps-${p.id}">
        <p class="logic">${notes[p.id]}</p>
        <ol>${p.boxes.map(([, ,heading,a,b])=>`<li><h3>${heading}</h3><p>${a.startsWith('叩门')?'叩门、静候、回船或赏景。':a+'。'+b+'。'}</p></li>`).join('')}</ol>
        <aside>${p.note}</aside>
        <p class="src">源文件　web/walk/src/<br>${escape(p.source)}</p>
      </article>
    </section>`
  }).join('\n')
  return `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#123f38"><meta name="referrer" content="no-referrer">
<link href="./app/seal.svg" rel="icon" type="image/svg+xml">
<title>四图答辩 · 问境 · 观止山河</title>
<link rel="stylesheet" href="./explain.css"><script defer src="./explain.js"></script>
</head><body>
<header id="start"><div><a href="./index.html">← 行前演练</a><span>问境 · 观止山河</span></div>
<h1>四图答辩</h1>
<p id="how">打开图后可逐步阅读。用本机演练服务打开，还有对应的实操入口。</p>
<nav>${links}</nav></header>
<main>${sections}</main>
<footer><a href="./index.html">回到行前演练</a><p>内部演练　·　游戏构建 <code>${token}</code></p></footer>
</body></html>`
}
