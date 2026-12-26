import {graph,roles,type Edge} from './archive/graph'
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
const excerpt=(item:Entry)=>item.leaf?'天一阁读本':'三维故事'
const nav=(item:Entry)=>item.leaf?'./library.html?leaf='+item.leaf+(en?'&amp;lang=en':''):'./?story='+item.id
const call=(item:Entry)=>item.leaf?'圈读原文':'去'+item.stage.name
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
el('stats').textContent=`${knowledge.length} 篇 · ${graph.entities.length} 条索引`
if(params.has('entry')&&!linked)el('message').textContent='未收录这个条目。下方先显示《缇萦的上书》，也可以另行搜索。'
el('cancel').innerHTML=icon('close')
kind.innerHTML+=facets.map(f=>`<option value="${f}">${roles[f]}</option>`).join('')

function tree(){
  const groups=graph.branches(entry)
  el('graph').innerHTML=`${hills}${branches}<div class="pivot">
      <span>${excerpt(entry)}</span>
      <h2 tabindex="-1">${entry.name}</h2>
      <div class="diamond" aria-hidden="true"></div>
    </div>
    ${order.map(type=>{
      const nodes=groups.find(g=>g.type===type)!.options
      const node=nodes.find(o=>o.label===active?.label&&type===active.type)||nodes[0]
      const on=active?.type===type
      return `<button class="node" data-axis="${type}" aria-pressed="${on}" aria-controls="edges">
        <small>${icon(iconOf[type])}${roles[type]}${nodes.length>1?` · ${nodes.length}`:''}</small>
        <strong>${titleFor(node.label)}</strong>
      </button>`
    }).join('')}`
  el('quick').innerHTML=`<button id="view">${icon('journal')}查看出处</button>${go(entry)}`
}
function card(item:Entry,why:string){
  return `<button data-item="${item.id}">
    <div class="stamp" aria-hidden="true">${icon(item.leaf?'journal':item.stage.pin)}</div>
    <span><strong>${item.name}</strong><small>${why}</small></span>
    <span class="arrow">${icon('down')}</span>
  </button>`
}
function connections(){
  const filter=active,rows=graph.neighbours(entry,filter)
  const group=filter&&graph.branches(entry).find(g=>g.type===filter.type)
  const list=group?group.options.map((s,i)=>`<button data-node="${i}" aria-pressed="${filter?.label===s.label}">${s.label} <small>${s.members.length}</small></button>`).join(''):''
  const top=rows.slice(0,filter?rows.length:3)
  const body=top.map(({item,common})=>card(item,filter?item.summary:common.slice(0,2).map(e=>roles[e.type]+' · '+e.label).join('　'))).join('')
  el('edges').innerHTML=`<div class="edge-title"><h3>${filter?'同一'+roles[filter.type]+'下的篇目':'从这篇接着读'}</h3>
    ${filter?'<button id="clear">全部关联</button>':'<span>点图上任一类，查看关联</span>'}</div>
    ${filter?`<div class="chips">${list}</div><p class="explanation">${metadata[filter.type]}</p>`:''}
    <div class="rows">${body||'<p class="lonely">这条索引只连到当前一篇。换一个词，或点上方其他类别。</p>'}</div>`
}
function reading(){
  const {stage,source}=entry
  const hero=entry.leaf?'folios.svg':'art/'+stories[stage.pin].art+'.webp'
  const kind=en?entry.en.kind:entry.kind
  const title=en?entry.en.name:entry.name
  const query=entry.leaf?`<a href="./?stop=${stage.pin}" class="visit">去${stage.name}看借景 ${icon('route')}</a>`:''
  el('entry').innerHTML=`<header class="${entry.leaf?'paper':'scenery'}">
    <img src="./${hero}" alt="">
    <div>
      <div class="subject"><span>${kind}</span><button id="en" lang="${en?'zh-Hans':'en'}">${en?'中文':'English'}</button></div>
      <h2>${title}</h2>
    </div>
  </header>
  <div class="record">
    <p class="first">${en?entry.en.point:entry.summary}</p>
    <blockquote>${source.quote}</blockquote>
    <cite>${source.title}</cite>
    <div class="refs">${source.links.map((url,i)=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${en?'Source':'查原文'}${source.links.length>1?' '+(i+1):''} ↗</a>`).join('')}
      <span>${source.edition} · ${source.format}</span>
    </div>
    <p class="limit">${en?'Modern English notes. Expert review pending. The game setting is fictional.':entry.limit}</p>
    <div class="task">
      <h3>${en?'Look closer':'观察任务'}<span>${stage.name} · 虚构借景</span></h3>
      <p>${en?entry.en.watch:entry.look}</p>
      ${en?'':`<p>${entry.action}</p>`}
      <p class="reflection">${en?entry.en.today:entry.reflect}</p>
    </div>
    <div class="action">${go(entry)}${query}</div>
    <details><summary>${en?'Entry details':'编审信息'}</summary>
      <p>${entry.id} · ${entry.review} · ${entry.audience.join(' / ')}</p>
      <p>${entry.placeInText}</p>
      <p>${entry.rights}</p>
      <p>${entry.revisions.map(r=>r.date+' '+r.note).join(' / ')}</p>
    </details>
  </div>`
}
function refresh(){
  document.title=entry.name+' · 文化图谱'
  tree();connections();reading()
}
function search(){
  const f=facets.find(type=>kind.value===type)
  const matches=graph.match(input.value,f)
  el('total').textContent=matches.length?'找到 '+matches.length+' 篇 · 选择一篇查看关联':'没有相关条目。可试「范钦」或「家庭」。'
  el('results').innerHTML=matches.map(item=>card(item,f?item.nodes[f].join('、'):excerpt(item)+' · '+item.kind)).join('')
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
    const exact=dialog.open&&term?group.flatMap(g=>g.options).find(o=>o.label===term||o.aliases.some(a=>a.toLowerCase()===term.toLowerCase())):undefined
    active=exact?{type:exact.type,label:exact.label}:undefined
    dialog.close()
    el('message').textContent=''
    refresh();remember(true)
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
  }else if(b.id==='en'){
    en=!en;remember();reading();tree()
    el('en').focus({preventScroll:true})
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
