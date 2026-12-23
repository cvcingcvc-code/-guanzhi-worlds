import {notes,observation} from './culture'
import {readPetition} from './petition'
import {stories} from './stories'
import {icon} from './icons'
import type {Landmark} from './places'
import type {View} from './renderer'
import type {Pier,Skiff} from './boat'

export function invitation(id:string){
  const note=notes[id]
  return `<button class="observation" data-object="${id}">
    ${icon(id)}<span>近看${note.object}<small>${id==='catkin'?'移步看梅 · 一窗两景':id==='terrace'?'檐下寻木 · 从朱柱到檐椽':note.theme}</small></span>${icon('down')}
  </button>`
}

export function openObject(sheet:HTMLDialogElement,pin:Landmark,pier:Pier,view?:View,trip?:Skiff){
  const id=pin.id,s=stories[id],n=notes[id]
  const old=sheet.querySelector<HTMLElement>('.tale')!
  const scroll=sheet.scrollTop,body=document.createElement('article')
  const controller=new AbortController()
  const {signal}=controller
  old.hidden=true
  body.className='object-page'
  body.innerHTML=`<header>
      <button data-return>${icon('down')}故事</button>
      <span>${pin.name} · 观物</span>
    </header>
    <section aria-label="观察物件">
      <div class="object-image" aria-live="polite"></div>
      <div class="object-switch" role="group" aria-label="两个观察方向">
        ${n.frames.map((f,i)=>`<button data-angle="${i}">${icon(i?'eye':id)}${f.name}</button>`).join('')}
      </div>
      <p class="cue" aria-live="polite"></p>
      ${id==='letter'?`<button class="read-scroll" data-unroll>${icon('letter')} 展读缇萦上书 ${icon('down')}</button>`:''}
      ${id==='terrace'?`<button class="read-scroll" data-timber>${icon('terrace')} ${view?'檐下寻木 · 点看构件':'纸上寻木 · 认一认构件'} ${icon('down')}</button>`:''}
      ${id==='catkin'?`<button class="read-scroll" data-plum>${icon(view?'camera':'journal')} ${view?'移步看梅 · 亲手取景':'纸上读画 · 移步看梅'} ${icon('down')}</button>`:''}
    </section>
    <section class="object-reading">
      <p class="object-meta">${s.period} · ${s.genre}　<span>虚构场景</span></p>
      <h2 id="object-title">${n.object}</h2>
      <p class="fact">${n.event}</p>
      <p class="object-word">${n.people}　·　${n.where}</p>
      <h3>${n.theme}<small>策展解读</small></h3>
      <p class="prose">${n.reading}</p>
      <p class="question">${n.question}</p>
      <details>
        <summary>原典、观察任务与审核说明</summary>
        <blockquote>${s.quote}<cite>${s.book}</cite></blockquote>
        <p>${s.note}</p>
        <p>现场任务　${s.observe}</p>
        <p>引文已比对古籍电子本，转为简体并加标点。布景、解释与问题为当代创作，待文化专家审阅。</p>
        ${s.links.map((l,i)=>`<a href="${l}" rel="noopener noreferrer" target="_blank">查古籍原文${s.links.length>1?' '+(i+1):''}</a>`).join('')}
      </details>
      <button class="primary" data-return>回到故事　${icon('journal')}</button>
    </section>`
  sheet.append(body)
  sheet.setAttribute('aria-labelledby','object-title')
  sheet.scrollTop=0
  body.querySelector<HTMLElement>('[data-return]')!.focus({preventScroll:true})
  const picture=body.querySelector<HTMLDivElement>('.object-image')!
  const buttons=Array.from(body.querySelectorAll<HTMLButtonElement>('[data-angle]'))
  const cache=new Map<number,HTMLCanvasElement>()
  let current=-1
  const requests=new Map<number,Promise<HTMLCanvasElement>>()
  let extra:ReturnType<typeof readPetition>|undefined
  const read=body.querySelector<HTMLButtonElement>('[data-unroll],[data-plum],[data-timber]')
  read?.addEventListener('click',async()=>{
    if(extra||read.disabled)return
    const last=sheet.scrollTop
    const returnToObject=()=>{
      extra=undefined
      body.hidden=false
      sheet.setAttribute('aria-labelledby','object-title')
      sheet.scrollTop=last
      read.focus({preventScroll:true})
    }
    if(id==='letter'){
      body.hidden=true
      sheet.setAttribute('aria-labelledby','letter-title')
      extra=readPetition(sheet,returnToObject,signal)
      return
    }
    read.disabled=true
    const original=read.innerHTML
    read.textContent=id==='terrace'?'正走到檐下…':'正打开月窗…'
    try{
      const study=id==='terrace'?(await import('./timber-study')).studyTimber:(await import('./plum-study')).studyPlum
      if(signal.aborted)return
      read.innerHTML=original
      body.hidden=true
      sheet.setAttribute('aria-labelledby',id==='terrace'?'timber-title':'plum-title')
      extra=study(sheet,view,returnToObject,signal)
    }catch{
      if(signal.aborted)return
      returnToObject()
      read.textContent='暂时无法打开 · 重新试试'
    }finally{read.disabled=false}
  },{signal})
  function dispose(){
    controller.abort()
    extra?.article.remove()
    extra=undefined
    body.remove()
    old.hidden=false
    sheet.setAttribute('aria-labelledby','heading')
    cache.clear()
  }
  function back(){
    if(extra){extra.fold();return}
    dispose()
    sheet.scrollTop=scroll
    old.querySelector<HTMLElement>('[data-object]')?.focus({preventScroll:true})
  }
  async function select(index:0|1){
    if(current===index||signal.aborted)return
    current=index
    const frame=observation(id,index,pier,trip)
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
    body.querySelector<HTMLElement>('.cue')!.textContent=frame.cue
    const card=(msg:string)=>picture.innerHTML=`<div class="paper-object">${icon(id)}<strong>${n.object}</strong><small>${msg}</small></div>`
    if(!view){card('纸上观物 · 回到本境三维游览可看近景');return}
    const show=(canvas:HTMLCanvasElement)=>{
      picture.replaceChildren(canvas)
      picture.removeAttribute('aria-busy')
    }
    const existing=cache.get(index)
    if(existing){show(existing);return}
    picture.setAttribute('aria-busy','true')
    card('正在取景…')
    try{
      let pending=requests.get(index)
      if(!pending){
        pending=view.detailView(frame)
        requests.set(index,pending)
      }
      const canvas=await pending
      if(signal.aborted)return
      canvas.setAttribute('aria-label',pin.name+' · '+frame.name+'，游戏内三维取景')
      canvas.setAttribute('role','img');canvas.dataset.pose=String(index)
      cache.set(index,canvas)
      if(current===index)show(canvas)
    }catch{
      if(!signal.aborted&&current===index){
        picture.removeAttribute('aria-busy')
        card('此次无法取景 · 可继续读文字')
        current=-1
      }
    }finally{requests.delete(index)}
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>void select(i===0?0:1),{signal}))
  for(const backButton of body.querySelectorAll('[data-return]'))backButton.addEventListener('click',back,{signal})
  void select(0)
  return {dispose,back,active:()=>!signal.aborted}
}
