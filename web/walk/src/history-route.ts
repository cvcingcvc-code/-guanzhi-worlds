import {records,questions,heard,recordAt,finalNote} from './histories'
import {recording,type PathMemory,type Bound} from './path-memory'
import {isThought} from './night'
import {activity} from './history-task'
import {icon} from './icons'
import {findPin} from './places'
import {notes,type Observation} from './culture'

export type PathActivity={dispose:()=>void;pause:(value:boolean)=>void}
export type PathPage='home'|'activity'|'compare'|'finish'|'work'
type PathControls={
  display:(text:string)=>void;routes:()=>void;begin:()=>void;leave:()=>void
  show:(page:PathPage,index?:number)=>void;choose:(option:number,paper:boolean)=>void
  rewrite:()=>void;accept:()=>void;finish:(line:string)=>void
  preview:(frame:Observation)=>Promise<HTMLCanvasElement>;sound:(delay:number)=>Promise<void>
}
const num=(i:number)=>'一二三'[i]
const pin=(i:number)=>findPin(recording.stops[i])!
const where=(i:number)=>records[i].where+'　·　借景 '+pin(i).name
const source=(i:number)=>`<a class="h-reference" href="${recordAt(i).links[0]}" target="_blank" rel="noopener noreferrer">${recordAt(i).book} ↗</a>`
const act=(id:string,text:string,on=true)=>`<button class="${on?'primary':'secondary'}" data-path="${id}">${text}</button>`
const free=()=>act('pause','暂歇漫游',false)
const warning=(book:PathMemory)=>book.local?'':`<p class="h-alert" role="status">${book.damaged?'本机旧手记损坏，已保留原件。':'本次无法存入浏览器。'}离开页面会丢失新进度，请在完成后导出。</p>`
function ledger(picks:readonly number[]){
  return `<ol class="h-stations">${recording.stops.map((_,i)=>{
    const passed=i<picks.length
    return `<li class="${passed?'past':''}"><span class="seal ${passed?'stamped':''}">${passed?pin(i).token:num(i)}</span>
      <div><h3>${records[i].name}</h3><small>${where(i)}</small>
      <p>${passed?records[i].captions[picks[i]]:records[i].mission}</p></div>
    </li>`
  }).join('')}</ol>`
}
function home(book:PathMemory,flat:boolean){
  const caption=book.draft?book.complete?'继续题跋':book.pending!==undefined?'回到原典对读':'继续 · '+pin(book.index).name:book.works.length?'再走一遍':'执笔 · 去东廊'
  return `<section class="h-route" data-page="home">
    <header><span>京华 · 三站手记</span><h2 id="heading">如果由你来<br>记录历史</h2></header>
    <div class="h-body">
      <p class="h-intro">同一件事，谁的声音会留下？亲手击缶、展卷、比算，最后带走一份自己的手记。</p>
      ${ledger(book.draft?.picks||[])}
      <p class="caption">三站借景虚构京华，战国渑池会与西汉两篇各有时地。先作当代取舍，再与《史记》对读。${flat?'当前为游览图与器物示意。':''}</p>
      ${warning(book)}
      <div class="h-actions">${book.active?free():act('routes','换旅程',false)}${act('start',caption)}</div>
      ${book.works.length?`<button class="h-past" data-path="saved">${icon('journal')} 我的历史手记 · ${book.works.length} 份 ${icon('down')}</button>`:''}
    </div></section>`
}
function compare(i:number,pick:number,book:PathMemory){
  const chapter=records[i]
  return `<section class="h-body h-comparison" data-page="compare">
    <p class="eyebrow"><span></span>第${num(i)}站 · 原典对读</p>
    <h2 id="heading">${['两方各自的一行','请求与诏令','未建的台也入了史'][i]}</h2>
    <div class="h-my"><b>我的记录 · 今人拟写</b><p>${chapter.captions[pick]}</p></div>
    <p class="h-origin">${where(i)}　/　原文整理</p>
    ${heard(i,pick).map(({voice,words})=>`<div class="h-quote"><small>${voice}</small><blockquote>${words}</blockquote></div>`).join('')}
    ${source(i)}
    <p class="caption">${chapter.warning}</p>
    <p class="h-ask">${chapter.contrasts[pick]}</p>
    ${warning(book)}
    <div class="h-actions">${act('rewrite','重新执笔',false)}${act('keep',i===2?'收录 · 写题跋':'收录 · 去'+pin(i+1).name)}</div>
    <button class="h-rest" data-path="pause">暂停这条旅程</button>
  </section>`
}
function finish(book:PathMemory){
  return `<section class="h-body" data-page="finish">
    <p class="eyebrow"><span></span>三站齐 · 为自己作跋</p>
    <h2 id="heading">未落笔的，还有谁？</h2>
    <p class="h-intro">${finalNote({...book.draft!,line:''})}</p>
    <div class="h-prompts">${questions.map((q,i)=>`<button data-line="${i}">${q}${icon('down')}</button>`).join('')}</div>
    <label class="h-line">或写自己的话 · 只存本机
      <input autocomplete="off" placeholder="1 至 24 字，可用常见标点" maxlength="48">
    </label>
    <p id="h-help" role="status" class="h-alert">上方任选一句即可落款，也可以自己写。请勿填写私人信息。</p>
    ${warning(book)}
    <div class="h-actions">${free()}${act('sign','写入行记')}</div>
  </section>`
}
function result(book:PathMemory,at:number){
  const work=book.works[at]
  return `<section class="h-body" data-page="work">
    <p class="eyebrow"><span></span>我的三站手记 · ${work.paper?'含轻量示意':'三维游历'}</p>
    <h2 id="heading">${recording.title}</h2>
    <p class="h-own"></p>
    <p class="h-intro">${finalNote(work)}</p>
    ${book.works.length>1?`<label class="h-pick">重开手记 <select id="h-past">${book.works.map((_,i)=>`<option value="${i}" ${i===at?'selected':''}>第 ${book.works.length-i} 份 · ${records[0].choices[book.works[i].picks[0]]}</option>`).join('')}</select></label>`:''}
    ${warning(book)}
    <div class="h-actions">${act('restart','重游',false)}${act('export',icon('picture')+' 导出手记')}</div>
    <div id="h-art" role="status"></div>
    ${ledger(work.picks)}
    <p class="caption">上列为我的编排。游戏地点均为虚构借景，以下三篇分别对读。</p>
    <nav class="h-refs">${recording.stops.map((_,i)=>`<details><summary>${num(i)} · ${records[i].where}　${records[i].name}</summary>
      ${heard(i,work.picks[i]).map(e=>`<div class="h-quote"><small>${e.voice}</small><blockquote>${e.words}</blockquote></div>`).join('')}
      ${source(i)}<p class="caption">${records[i].warning}</p></details>`).join('')}</nav>
    <div class="h-actions">${act('routes','换旅程',false)}${act('pause','回到游境')}</div>
  </section>`
}
export function historyRoute(sheet:HTMLDialogElement,book:PathMemory,page:PathPage,at:number,flat:boolean,cb:PathControls):PathActivity{
  const ctrl=new AbortController(),{signal}=ctrl
  if(page==='work'&&!book.works[at]||(page==='finish'&&!book.complete))page='home'
  const i=book.index
  if(page==='activity'){
    const task=activity(i,book.draft!.picks,flat,cb,signal)
    return {dispose(){ctrl.abort()},pause:task.pause}
  }
  const shown=page==='work'?result(book,at):page==='finish'?finish(book):page==='compare'?compare(i,book.pending!,book):home(book,flat)
  cb.display(shown)
  if(page==='work'){
    const selected=book.works[at]
    sheet.querySelector('.h-own')!.textContent=selected.line
    const list=sheet.querySelector<HTMLSelectElement>('#h-past')
    list?.addEventListener('change',()=>cb.show('work',Number(list.value)),{signal})
  }
  let paused=false
  sheet.addEventListener('click',event=>{
    const target=(event.target as Element).closest('button')
    if(paused||target?.disabled||!target)return
    const {path,line}=target.dataset
    if(line!==undefined&&questions[Number(line)]){
      const input=sheet.querySelector('input')!
      input.value=questions[Number(line)]
      for(const b of sheet.querySelectorAll('[data-line]'))b.setAttribute('aria-pressed',String(b===target))
      return
    }
    switch(path){
      case 'start':cb.begin();break
      case 'pause':cb.leave();break
      case 'routes':cb.routes();break
      case 'keep':cb.accept();break
      case 'rewrite':cb.rewrite();break
      case 'saved':cb.show('work');break
      case 'restart':cb.show('home');break
      case 'sign':{
        const input=sheet.querySelector('input')!,value=input.value.trim()
        if(!isThought(value)){
          sheet.querySelector('#h-help')!.textContent='请选一句，或写 1 至 24 字。可用中文、字母、数字和常用标点。'
          input.focus()
        }else cb.finish(value)
        break
      }
      case 'export':void makePrint(sheet,book.works[at],cb,flat,signal,target);break
    }
  },{signal})
  sheet.querySelector('input')?.addEventListener('input',()=>{
    for(const b of sheet.querySelectorAll('[data-line]'))b.setAttribute('aria-pressed','false')
  },{signal})
  return {dispose(){ctrl.abort()},pause(value){paused=value}}
}

async function makePrint(sheet:HTMLElement,work:Bound,cb:PathControls,flat:boolean,signal:AbortSignal,button:HTMLButtonElement){
  const holder=sheet.querySelector<HTMLElement>('#h-art')!
  button.disabled=true
  holder.textContent='正在排印三站与题跋…'
  let frame:HTMLCanvasElement|undefined
  if(!flat&&!work.paper){
    try{frame=await cb.preview(notes.terrace.frames[0])}catch{ /* Typeset a text edition. */ }
  }
  if(signal.aborted)return
  try{
    const {printHistory}=await import('./history-print')
    if(signal.aborted)return
    const image=printHistory(work,frame)
    const save=document.createElement('a')
    save.download='观止山河-三站历史手记.png';save.href=image.src;save.textContent='另存图片'
    save.className='primary'
    const hide=document.createElement('button')
    hide.className='secondary';hide.textContent='收起'
    hide.addEventListener('click',()=>{holder.replaceChildren();button.focus()},{once:true})
    const hint=document.createElement('p')
    hint.textContent='含个人题跋。可长按图片或点另存，原典链接见下方。'
    holder.replaceChildren(image,hint,hide,save)
    holder.scrollIntoView({block:'start'})
  }catch{holder.textContent='暂时无法制图，手记仍可阅读。可检查网络后重试。'}
  finally{button.disabled=false}
}
