import {familyTask} from './family-task'
import {chapters,address,identity,finding,lensLabel,opening,place,perspective,suggested,topics,visits} from './family'
import {warning,showPrint,type Presenter} from './path-screen'
import {isLens,type Bound,type PathMemory} from './path-memory'
import {isThought} from './night'
import {notes} from './culture'
import type {Entry} from './archive/knowledge'
import type {Lens} from './guide/signals'
import {icon} from './icons'

const num='一二三'
const action=(key:string,label:string,secondary=false)=>`<button type="button" class="${secondary?'secondary':'primary'}" data-family="${key}">${label}</button>`
const brief=(entry:Entry)=>`<div class="h-quote"><small>${entry.kind} · ${entry.source.format}</small><blockquote>${entry.source.quote}</blockquote></div>
  <a class="h-reference" href="${entry.source.links[0]}" target="_blank" rel="noopener noreferrer">${entry.source.title} ↗</a>
  <p class="caption">${entry.source.edition} · ${entry.limit}</p>`
const homeLink=(map:boolean)=>`<a class="f-guide" href="./guide.html${map?'?mode=map':''}" ${window.top!==window?'target="_blank" rel="noopener noreferrer"':''}>问境 · 换一个问题 ↗</a>`
const path=(lens:Lens,picks:readonly number[])=>`<ol class="h-stations">${visits(lens).map((id,i)=>{
  const r=chapters[id],covered=i<picks.length
  return `<li data-place="${id}"><span class="seal ${covered?'stamped':''}">${covered?r.seal:num[i]}</span>
    <div><h3>${r.name} <small>${place(id)}</small></h3><p>${covered?r.choice[picks[i]]:r.mission}</p></div></li>`
}).join('')}</ol>`
function home(book:PathMemory,lens:Lens,map:boolean){
  const draft=book.draft,replace=draft&&draft.lens!==lens
  const resume=book.complete?'继续写信':book.pending===undefined?'回到'+place(visits(lens)[book.index]):'回到对读'
  return `<section class="h-route f-route" data-page="home" data-viewpoint="${lens}">
    <header><span>宁波天一阁 · 借景行读</span><h2 id="heading">一个家族，<br>究竟应该传承什么</h2></header>
    <div class="h-body">
      <label for="f-lens" class="f-select">想谈什么<select id="f-lens">${topics.map(k=>`<option value="${k}" ${lens===k?'selected':''}>${lensLabel[k]}</option>`).join('')}</select></label>
      <p class="h-intro">${opening(lens)}</p>
      <p class="caption">明代范钦在天一阁聚书。下列各站借用虚构的江南与京华，没有复原真实馆址。${map?'当前为游览图和练习图。':''}</p>
      ${path(lens,replace?[]:draft?.picks||[])}
      ${warning(book)}
      ${replace?`<p class="h-alert">另有“${lensLabel[draft.lens!]}”未写完。改走新方向将放下旧草稿。已封的家书都会留存。</p>
        <div class="h-actions">${action('switch','回原稿',true)}${action('replace','放下草稿 · 新写')}</div>`:
        `<div class="h-actions">${book.active?action('pause','暂停',true):action('routes','换旅程',true)}${action('begin',draft?resume:'从'+place(visits(lens)[0])+'开始')}</div>`}
      ${book.works.length?`<button class="h-past" data-family="saved">${icon('journal')} 已封存的家书 · ${book.works.length} 封</button>`:''}
      <div class="f-about"><details><summary>查聚书出处</summary>${brief(identity)}</details>${homeLink(map)}</div>
    </div>
  </section>`
}
function compare(book:PathMemory){
  const i=book.index,draft=book.draft!,lens=draft.lens!,pick=book.pending!
  const itinerary=visits(lens),id=itinerary[i],next=itinerary[i+1],r=chapters[id]
  return `<section class="h-body f-compare" data-page="compare" data-site="${id}">
    <p class="eyebrow"><span></span>家书第${num[i]}页 · ${lensLabel[lens]}</p>
    <h2 id="heading">${{tea:'从“吾闻”读起',letter:'写的是“书目”',terrace:'给后来人查考'}[id]}</h2>
    <div class="h-my"><b>我选的做法 · 当代设想</b><p>${r.choice[pick]}</p></div>
    <p class="h-ask">${r.meaning}</p>
    ${brief(r.source)}<p class="h-echo">${r.comment[pick]}</p>
    ${warning(book)}
    <div class="h-actions">${action('rewrite','再选一次',true)}${action('accept',next?'收录 · 去'+place(next):'收录 · 写家书')}</div>
    <button class="h-rest" data-family="pause">暂停并漫游</button>
  </section>`
}
function finish(book:PathMemory){
  const draft=book.draft!,lens=draft.lens!
  return `<section class="h-body" data-page="finish">
    <p class="eyebrow"><span></span>写给后来的人 · ${lensLabel[lens]}</p>
    <h2 id="heading">${finding(lens,true)}</h2>
    <div class="h-my"><b>这是我的选择</b><p>${address({...draft,line:''})}</p></div>
    <div class="h-prompts">${suggested[lens].map((p,i)=>`<button data-final="${i}">${p}${icon('down')}</button>`).join('')}</div>
    <label class="h-line">或写下自己的心愿<input autocomplete="off" placeholder="1 至 24 字" maxlength="48"></label>
    <p id="h-help" role="status" class="h-alert">只存本机，请勿填写姓名或联系方式。可选上面一句。</p>
    ${warning(book)}
    <div class="h-actions">${action('pause','暂歇',true)}${action('save','封存家书')}</div></section>`
}
function showWork(book:PathMemory,at:number){
  const work=book.works[at],lens=work.lens!
  return `<section class="h-body" data-page="work" data-viewpoint="${lens}">
    <p class="eyebrow"><span></span>我的家书 · ${work.paper?'含轻量示意':'三维游历'}</p>
    <h2 id="heading">致后来的人</h2>
    <p class="caption">${perspective(lens)}</p>
    <p class="h-own"></p>
    <p class="h-intro">${address(work)}</p>
    ${book.works.length>1?`<label class="h-pick">翻阅家书<select id="f-past">${book.works.map((w,i)=>`<option value="${i}" ${i===at?'selected':''}>第 ${book.works.length-i} 封 · ${lensLabel[w.lens!]}</option>`).join('')}</select></label>`:''}
    ${warning(book)}
    <div class="h-actions">${action('again','重游',true)}${action('export',icon('picture')+' 导出家书')}</div>
    <div id="h-art" role="status"></div>
    ${path(lens,work.picks)}
    <p class="caption">个人选择与历史记载分列。游戏地点均为虚构借景，三册书、散帖和信件为当代练习。</p>
    <div class="h-refs">${visits(lens).map((site,i)=>`<details><summary>${num[i]} · ${chapters[site].name} · 原文</summary>${brief(chapters[site].source)}</details>`).join('')}</div>
    <div class="h-actions">${action('routes','换旅程',true)}${action('pause','回到游境')}</div>
  </section>`
}

export const familyRoute:Presenter=(sheet,book,page,at,flat,cb,offered)=>{
  if(page==='activity')return familyTask(book,cb,flat)
  if(page==='work'&&!book.works[at]||page==='finish'&&!book.complete)page='home'
  const ctrl=new AbortController(),{signal}=ctrl
  let lens=(page==='home'&&at>0?topics[at-1]:undefined)||offered||book.draft?.lens||book.works[0]?.lens||'succession'
  let paused=false
  const display=(id:Lens)=>{
    lens=id
    cb.display(home(book,id,flat))
  }
  if(page==='home')display(lens)
  if(page==='compare')cb.display(compare(book))
  if(page==='finish')cb.display(finish(book))
  if(page==='work'){
    cb.display(showWork(book,at))
    sheet.querySelector('.h-own')!.textContent=book.works[at].line
  }
  const input=sheet.querySelector('input')
  input?.addEventListener('input',()=>{
    for(const b of sheet.querySelectorAll('[data-final]'))b.setAttribute('aria-pressed','false')
  },{signal})
  sheet.addEventListener('change',e=>{
    if(paused||!(e.target instanceof HTMLSelectElement))return
    if(e.target.id==='f-lens'&&isLens(e.target.value)){
      lens=e.target.value
      cb.show('home',topics.indexOf(lens)+1)
    }else if(e.target.id==='f-past')cb.show('work',Number(e.target.value))
  },{signal})
  sheet.addEventListener('click',e=>{
    const button=(e.target as Element).closest('button')
    if(!button||paused||button.disabled)return
    const d=button.dataset
    if(input&&d.final!==undefined){
      input.value=suggested[book.draft!.lens!][Number(d.final)]
      for(const b of sheet.querySelectorAll('[data-final]'))b.setAttribute('aria-pressed',String(b===button))
      return
    }
    switch(d.family){
      case 'begin':cb.begin(lens);break
      case 'replace':cb.begin(lens,true);break
      case 'switch':cb.show('home',topics.indexOf(book.draft!.lens!)+1);break
      case 'pause':cb.leave();break
      case 'routes':cb.routes();break
      case 'rewrite':cb.rewrite();break
      case 'accept':cb.accept();break
      case 'save':{
        const value=input!.value.trim()
        if(isThought(value))cb.finish(value)
        else{sheet.querySelector('#h-help')!.textContent='请选一句，或写 1 至 24 字。可用中文、字母、数字和常用标点。';input!.focus()}
        break
      }
      case 'again':cb.show('home',topics.indexOf(book.works[at].lens!)+1);break
      case 'saved':cb.show('work');break
      case 'export':void save(book.works[at],button);break
    }
  },{signal})
  async function save(work:Bound,button:HTMLButtonElement){
    button.disabled=true
    const holder=sheet.querySelector<HTMLElement>('#h-art')!
    holder.textContent='正在排印家书…'
    try{
      const edition=await import('./family-print')
      if(signal.aborted)return
      const site=visits(work.lens!)[2]
      let photo:HTMLCanvasElement|undefined
      const now=document.querySelector<HTMLElement>('#game')!.dataset.scene
      if(!flat&&!work.paper&&now===chapters[site].source.stage.world){
        // The letter desk displays Tiying's petition. A landscape avoids
        // framing it as correspondence about the Fan collection.
        try{photo=await cb.preview(notes[now==='snow'?'terrace':'tea'].frames[1])}catch{ /* Print a readable letter without a picture. */ }
      }
      if(signal.aborted)return
      const img=edition.printFamily(work,photo)
      await showPrint(holder,img,button,signal,true)
    }catch{holder.textContent='暂时无法排印，家书仍可阅读。请重试。'}
    finally{button.disabled=false}
  }
  return {dispose(){ctrl.abort()},pause(value){paused=value}}
}
