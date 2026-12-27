import {englishIndex,indexHeading} from './archive/vocabulary'
import {englishStops} from './archive/stops'
import {graph,roles,sameLabel,type Edge} from './archive/graph'
import {knowledge,facets,byCode,type Facet,type Entry} from './archive/knowledge'
import {icon} from './icons'
import {stories} from './stories'

const el=(id:string)=>document.getElementById(id)!
const dialog=document.querySelector('dialog')!
const input=document.querySelector('input')!
const kind=document.querySelector('select')!
const params=new URLSearchParams(location.search)
const linked=byCode(params.get('entry'))
let entry=linked||byCode('letter')!
let active:Edge|undefined
let en=params.get('lang')==='en'
const metadata:Record<Facet,string>={
  person:'人物包括作者、文中人物及相关称谓，不表示他们在同一时代。',
  place:'地点可能是文中场所或相关地名，不能用作实地导航。',
  object:'有的物件出自文中，有的只在游戏里作为观察线索。',
  period:'时代可指所述年代或追记年代。具体时间请以单篇为准。',
  event:'同一件事可以有不同的记载和后人解读。',
  theme:'这是今天的提问方式，不代替原作者的意图。'
}
const order:Facet[]=['person','theme','place','period','object','event']
const iconOf={person:'person',theme:'star',place:'map',period:'wind',object:'eye',event:'letter'}
const titleFor=(s:string)=>s==='煮茶法未指一地'?'煮茶场所':s==='史传中的城下水边'?'城下水边':s==='史载拟建露台'?'拟建露台':s
const t=(zh:string,eng:string)=>en?eng:zh
const role=(type:Facet)=>t(roles[type],indexHeading[type])
const name=(item:Entry)=>t(item.name,item.en.name)
const term=(type:Facet,word:string)=>t(word,englishIndex(type,word)??word)
const description:Record<Facet,string>={
  person:'This index includes authors and people in the texts. They may have lived centuries apart.',
  place:'These places help locate the stories. The map is fictional.',
  object:'Some objects appear in the source. Others were added for observation in the game.',
  period:'The date may refer to an event or a later account. Check the source.',
  event:'Different accounts can give different readings of one event.',
  theme:'Each theme is a question for readers today. The author may have had a different aim.'
}
const mode=params.get('mode')==='map'
const gameLink=(action='')=>'./'+(action||mode?'?':'')+action+(action&&mode?'&amp;':'')+(mode?'mode=map':'')
const reader=(code?:string)=>{
  const q=new URLSearchParams()
  if(code)q.set('leaf',code)
  if(en)q.set('lang','en')
  return './library.html'+(q.size?'?'+q:'')
}
const excerpt=(item:Entry)=>item.leaf?t('天一阁读本','Tianyi reader'):t('三维故事','Game story')
const nav=(item:Entry)=>item.leaf?reader(item.leaf):gameLink('story='+item.id+(en?'&amp;lang=en':''))
const call=(item:Entry)=>item.leaf?t('圈读原文','Read the text'):t('去'+item.stage.name,'Visit the '+englishStops[item.stage.pin].toLowerCase())
const go=(item:Entry)=>`<a class="primary" href="${nav(item)}">${icon(item.leaf?'journal':'route')}${call(item)}</a>`
const branches=`<svg class="twigs" aria-hidden="true" viewBox="0 0 1000 300" preserveAspectRatio="none">
  <g fill="none" vector-effect="non-scaling-stroke">
    <path d="M270 50C362 50 337 150 454 150M270 150H730M270 250C362 250 337 150 454 150M730 50C638 50 663 150 546 150M730 250C638 250 663 150 546 150"/>
    <path stroke-dasharray="3 9" d="M500 0V300"/>
  </g>
</svg>`
const hills=`<svg class="hills" viewBox="0 0 680 150" preserveAspectRatio="none" aria-hidden="true">
  <path fill="#a2b098" opacity=".13" d="M0 0 63 53 77 47 121 82 149 76 170 93 190 84 230 120 297 110 310 113 348 86 364 91 418 56 429 65 441 59 476 86 532 39 565 73 625 53 680 88V150H0Z"/>
  <path fill="#051e22" opacity=".65" d="M0 26 73 71 92 72 155 101 183 97 271 141 365 109 403 125 475 98 503 104 522 88 532 96 615 24 648 50 680 13V150H0Z"/>
  <path fill="none" stroke="#c8b280" stroke-width=".7" opacity=".35" d="M0 74L46 80 65 89 123 86 131 94 193 106 288 134 399 128 501 111 543 115 577 83 591 84 646 51 680 57"/>
</svg>`
const subtitle=document.querySelector('.fine')!
const caution=subtitle.textContent!
function controls(){
  document.documentElement.lang=t('zh-Hans','en')
  document.querySelector('h1')!.textContent=t('文化图谱','Explore links')
  el('stats').textContent=t(`${knowledge.length} 篇 · ${graph.entities.length} 条索引`,`${knowledge.length} texts · ${graph.entities.length} terms`)
  const current=new URLSearchParams(location.search)
  el('message').textContent=current.has('entry')&&!byCode(current.get('entry'))?
    t('未收录这个条目。下方先显示《缇萦的上书》，也可以另行搜索。','This entry is unavailable. Start with A daughter’s petition below or try a search.'):''
  const labels:Record<string,[string,string]>={graph:['六类关联','Six types of links'],quick:['本篇','This entry'],
      edges:['相关内容','Related texts'],entry:['原文与任务','Text and tasks'],cancel:['收起搜索','Close search']}
  for(const [id,pair] of Object.entries(labels))el(id).setAttribute('aria-label',t(...pair))
  el('lang').textContent=t('English','中文')
  el('lang').lang=t('en','zh-Hans')
  el('home').textContent=t('回游境','Walk')
  el('library').textContent=t('天一阁读本','Tianyi reader')
  el('library').setAttribute('href',reader())
  el('home').setAttribute('href',gameLink())
  document.querySelector('.brand')!.setAttribute('href',gameLink())
  el('search').querySelector('span')!.textContent=t('搜索人物、物件或故事','Search people, objects or stories')
  subtitle.textContent=t(caution,'Links show shared references or themes. The people may never have met. Both game settings are fictional. The excerpts have passed automated checks and still need expert review.')
  el('cancel').innerHTML=icon('close')
  el('choose').textContent=t('找一篇故事','Find a text')
  input.placeholder=t('试试汉文帝、天一阁、陶缶','Try tea')
  input.setAttribute('aria-label',t('搜索关键词','Search term'))
  kind.setAttribute('aria-label',t('检索范围','Category'))
  const before=kind.value
  kind.innerHTML=`<option value="">${t('全部','All')}</option>`+facets.map(f=>`<option value="${f}">${role(f)}</option>`).join('')
  kind.value=before
}

function tree(){
  const groups=graph.branches(entry)
  el('graph').innerHTML=`${hills}${branches}<div class="pivot">
      <span>${excerpt(entry)}</span>
      <h2 tabindex="-1">${name(entry)}</h2>
      <div class="diamond" aria-hidden="true"></div>
    </div>
    ${order.map(type=>{
      const nodes=groups.find(g=>g.type===type)!.options
      const node=nodes.find(o=>o.label===active?.label&&type===active.type)||nodes[0]
      const on=active?.type===type
      return `<button class="node" data-axis="${type}" aria-pressed="${on}" aria-controls="edges">
        <small>${icon(iconOf[type])}${role(type)}${nodes.length>1?` · ${nodes.length}`:''}</small>
        <strong>${en?term(type,node.label):titleFor(node.label)}</strong>
      </button>`
    }).join('')}`
  el('quick').innerHTML=`<button id="view">${icon('journal')}${t('查看出处','View source')}</button>${go(entry)}`
}
function card(item:Entry,why:string){
  return `<button data-item="${item.id}">
    <div class="stamp" aria-hidden="true">${icon(item.leaf?'journal':item.stage.pin)}</div>
    <span><strong>${name(item)}</strong><small>${why}</small></span>
    <span class="arrow">${icon('down')}</span>
  </button>`
}
function connections(){
  const filter=active,rows=graph.neighbours(entry,filter)
  const group=filter&&graph.branches(entry).find(g=>g.type===filter.type)
  const list=group?group.options.map((s,i)=>`<button data-node="${i}" aria-pressed="${filter?.label===s.label}">${term(s.type,s.label)} <small>${s.members.length}</small></button>`).join(''):''
  const top=rows.slice(0,filter?rows.length:3)
  const body=top.map(({item,common})=>card(item,filter?t(item.summary,item.en.point):common.slice(0,2)
    .map(e=>role(e.type)+' · '+term(e.type,e.label)).join('　'))).join('')
  const title=filter?t('同一'+roles[filter.type]+'下的篇目','Related texts'):t('从这篇接着读','Read next')
  const empty=t('这条索引只连到当前一篇。换一个词，或点上方其他类别。','Only this text uses that term. Try another term or choose a different category.')
  el('edges').innerHTML=`<div class="edge-title"><h3>${title}</h3>
    ${filter?`<button id="clear">${t('全部关联','All links')}</button>`:`<span>${t('点图上任一类，查看关联','Select a category above')}</span>`}</div>
    ${filter?`<div class="chips">${list}</div><p class="explanation">${t(metadata[filter.type],description[filter.type])}</p>`:''}
    <div class="rows">${body||`<p class="lonely">${empty}</p>`}</div>`
}
function reading(){
  const {stage,source}=entry
  const hero=entry.leaf?'folios.svg':'art/'+stories[stage.pin].art+'.webp'
  const kind=en?entry.en.kind:entry.kind
  const title=en?entry.en.name:entry.name
  const query=entry.leaf?`<a href="${gameLink('stop='+stage.pin)}" class="visit">${t('去'+stage.name+'看借景','Visit the '+englishStops[stage.pin].toLowerCase())} ${icon('route')}</a>`:''
  el('entry').innerHTML=`<header class="${entry.leaf?'paper':'scenery'}">
    <img src="./${hero}" alt="">
    <div>
      <div class="subject"><span>${kind}</span><button id="en" lang="${en?'zh-Hans':'en'}">${en?'中文':'English'}</button></div>
      <h2>${title}</h2>
    </div>
  </header>
  <div class="record">
    <p class="first">${en?entry.en.point:entry.summary}</p>
    <blockquote lang="zh">${source.quote}</blockquote>
    <cite lang="zh">${source.title}</cite>
    <div class="refs">${source.links.map((url,i)=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${en?'Source':'查原文'}${source.links.length>1?' '+(i+1):''} ↗</a>`).join('')}
      <span lang="zh">${source.edition} · ${source.format}</span>
    </div>
    <p class="limit">${en?'Modern English notes. Expert review pending. The game setting is fictional.':entry.limit}</p>
    <div class="task">
      <h3>${en?'Look closer':'观察任务'}<span>${en?englishStops[stage.pin]+' · ':''}<span lang="zh-Hans">${stage.name}</span> · ${t('虚构借景','Fictional setting')}</span></h3>
      <p>${en?entry.en.watch:entry.look}</p>
      ${en?'':`<p>${entry.action}</p>`}
      <p class="reflection">${en?entry.en.today:entry.reflect}</p>
    </div>
    ${en?`<p class="language-note">${entry.leaf?'The reader includes English notes. ':''}Read stories, make tea or strike the jar in English. Walking and other activities use Chinese controls.</p>`:''}
    <div class="action">${go(entry)}${query}</div>
    <details lang="zh-Hans"><summary lang="${t('zh-Hans','en')}">${en?'Editorial record (Chinese)':'编审信息'}</summary>
      <p>${entry.id} · ${entry.review} · ${entry.audience.join(' / ')}</p>
      <p>${entry.placeInText}</p>
      <p>${entry.rights}</p>
      <p>${entry.revisions.map(r=>r.date+' '+r.note).join(' / ')}</p>
    </details>
  </div>`
}
function refresh(){
  controls()
  document.title=name(entry)+t(' · 文化图谱',' · Explore links')
  tree();connections();reading()
}
function search(){
  const f=facets.find(type=>kind.value===type)
  const matches=graph.match(input.value,f)
  el('total').textContent=matches.length?
    t('找到 '+matches.length+' 篇 · 选择一篇查看关联',matches.length+(matches.length===1?' match':' matches')+' · Choose a text to see links'):
    t('没有相关条目。可试「范钦」或「家庭」。','No matches. Try Fan Qin or family.')
  el('results').innerHTML=matches.map(item=>card(item,f?item.nodes[f].map(s=>term(f,s)).join(t('、',', ')):excerpt(item)+' · '+t(item.kind,item.en.kind))).join('')
  el('results').scrollTop=0
}
function branch(edge?:Edge){
  el('message').textContent=''
  active=edge?{label:edge.label,type:edge.type}:undefined
  remember();tree();connections()
  const aim=active?el('graph').querySelector<HTMLButtonElement>('button[aria-pressed=true]'):el('graph').querySelector('h2')
  aim?.focus({preventScroll:true})
  if(innerWidth<900&&el('edges').getBoundingClientRect().top>innerHeight-180)el('edges').scrollIntoView({block:'center'})
}
function remember(create=false){
  const p=new URLSearchParams({entry:entry.id})
  if(en)p.set('lang','en')
  if(mode)p.set('mode','map')
  history[create?'pushState':'replaceState']({id:entry.id,active},'','?'+p)
}
document.addEventListener('click',event=>{
  const b=(event.target as Element).closest('button')
  if(!b)return
  const {item,axis,node}=b.dataset
  const next=byCode(item)
  if(b.id==='search'){
    search();dialog.showModal();input.focus()
  }else if(b.id==='cancel')dialog.close()
  else if(next){
    entry=next
    const term=input.value.trim()
    const group=graph.branches(entry).filter(g=>!kind.value||g.type===kind.value)
    const exact=dialog.open&&term?group.flatMap(g=>g.options).find(o=>sameLabel(o,term)):undefined
    active=exact?{type:exact.type,label:exact.label}:undefined
    dialog.close()
    el('message').textContent=''
    remember(true);refresh()
    window.scrollTo(0,0)
    el('graph').querySelector('h2')!.focus({preventScroll:true})
  }else if(axis){
    const first=graph.branches(entry).find(g=>g.type===axis)?.options[0]
    branch(active?.type===axis?undefined:first)
  }else if(node&&active){
    const selected=entry.nodes[active.type][Number(node)]
    if(selected){
      active={label:selected,type:active.type}
      remember();tree();connections()
      el('edges').querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus({preventScroll:true})
    }
  }else if(b.id==='clear')branch()
  else if(b.id==='view'){
    el('entry').focus({preventScroll:true})
    el('entry').scrollIntoView({block:'start'})
  }else if(b.id==='en'||b.id==='lang'){
    en=!en;remember();refresh()
    if(b.id==='en'&&innerWidth<=900)el('entry').scrollIntoView({block:'start'})
    el(b.id).focus({preventScroll:true})
  }
})
window.addEventListener('popstate',e=>{
  const p=new URLSearchParams(location.search)
  entry=byCode(p.get('entry'))||byCode('letter')!
  en=p.get('lang')==='en'
  const saved=e.state?.active
  const match=graph.branches(entry).flatMap(g=>g.options).find(o=>o.type===saved?.type&&o.label===saved?.label)
  active=match?{type:match.type,label:match.label}:undefined
  dialog.close()
  refresh()
})
kind.addEventListener('change',search)
input.addEventListener('input',search)
dialog.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&event.target===input&&!event.isComposing){
    event.preventDefault()
    el('results').querySelector<HTMLButtonElement>('button')?.click()
  }
})
refresh()
