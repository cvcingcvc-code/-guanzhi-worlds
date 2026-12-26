import {mountainReading as text} from './stories'
import {flowersInWindow,lastView,plumView} from './plum-view'
import {icon} from './icons'
import type {View} from './renderer'
import {pairProof} from './plum-print'

const reading=`<blockquote>${text.quote}<cite>${text.by}　${text.book}</cite></blockquote>
  <p>原文说的是从不同远近看山。这里借它来试一试，换个站位，梅枝和月窗的关系会怎样变？</p>
  <p>北宋画论与东晋咏雪分属不同时代。月窗和移步取景为当代游戏设计。引文据文渊阁《四库全书》电子本，转简并加标点，待专家审校。</p>
  <a href="${text.passage}" target="_blank" rel="noopener noreferrer">读《山水训》原文</a>
  <a href="${text.authors}" target="_blank" rel="noopener noreferrer">查提要与编者</a>`

export function studyPlum(host:HTMLElement,view:View|undefined,back:()=>void,parent:AbortSignal){
  const life=new AbortController(),{signal}=life
  const article=document.createElement('article')
  article.className='plum-study'
  article.innerHTML=`<header><button data-fold-plum>${icon('down')} 观物</button><h2 id="plum-title">移步看梅</h2></header>
    <div class="plum-main"></div>`
  host.append(article)
  const main=article.querySelector<HTMLElement>('.plum-main')!
  let session:AbortController|undefined
  function clear(){
    life.abort()
    session?.abort()
    article.remove()
  }
  function fold(){
    if(!signal.aborted){clear();back()}
  }
  parent.addEventListener('abort',clear,{signal,once:true})
  article.querySelector('button')!.addEventListener('click',fold,{signal})
  function begin(){
    session?.abort()
    session=new AbortController()
    main.className='plum-main'
    host.scrollTop=0
    if(!view){
      article.dataset.phase='paper'
      main.innerHTML=`<section class="plum-notes"><strong>纸上展读</strong>
        <p>到雪落京华的三维游境，在照雪梅旁打开观物，即可自己取景。</p>${reading}</section>`
      return
    }
    const submit=(a:HTMLCanvasElement,b:HTMLCanvasElement)=>{
      session?.abort()
      session=new AbortController()
      main.classList.add('plum-result')
      try{
        pairProof(main,a,b,()=>{
          begin()
          main.querySelector<HTMLInputElement>('input')?.focus({preventScroll:true})
        },session.signal)
        article.dataset.phase='done'
      }catch{
        article.dataset.phase='failed'
        main.innerHTML='<section class="plum-notes"><p role="alert">画页暂时无法生成，原有留影未受影响。</p><button class="secondary">重新取景</button></section>'
        main.querySelector('button')!.addEventListener('click',begin,{signal:session.signal})
      }
      host.scrollTop=0
    }
    operate(view,main,article,submit,session.signal)
  }
  begin()
  host.scrollTop=0
  article.querySelector('button')!.focus({preventScroll:true})
  return {article,fold}
}

function operate(view:View,main:HTMLElement,article:HTMLElement,submit:(a:HTMLCanvasElement,b:HTMLCanvasElement)=>void,signal:AbortSignal){
  article.dataset.phase='bloom'
  main.innerHTML=`<div class="plum-lens" role="group" aria-label="向左或向右拖动取景" aria-busy="true">
    <span>正望向月窗…</span></div>
    <section class="plum-copy">
      <div class="plum-task"><small>第一幅</small><h3>花枝入窗</h3></div>
      <p role="status">向左拖动画面，把梅花移到明亮的窗纸前。</p>
      <div class="plum-shift">
        <button aria-label="向左移步" data-shift="-1">${icon('down')}</button>
        <input aria-label="沿廊移步" type="range" min="0" max="${lastView}" value="${lastView}" step="1">
        <button aria-label="向右移步" data-shift="1">${icon('down')}</button>
      </div>
      <div class="plum-actions"><button class="primary" data-place-plum disabled>${icon('camera')}<span>拍第一幅</span></button>
        <button class="secondary" data-undo-plum hidden>重拍前幅</button>
      </div>
      <details class="plum-notes"><summary>为什么要移步？读宋人画论</summary>${reading}</details>
    </section>`
  const get=<T extends HTMLElement>(s:string)=>main.querySelector<T>(s)!
  const lens=get('.plum-lens'),range=get<HTMLInputElement>('input'),note=get('[role=status]')
  const left=get<HTMLButtonElement>('[data-shift="-1"]'),right=get<HTMLButtonElement>('[data-shift="1"]')
  const take=get<HTMLButtonElement>('[data-place-plum]'),redo=get<HTMLButtonElement>('[data-undo-plum]')
  let step=lastView,raf=0,busy=false,scrub=false,failed=false
  let drag:{id:number;x:number;step:number}|undefined
  type Frame={step:number;image:HTMLCanvasElement;preview:boolean}
  let first:Frame|undefined,current:Frame|undefined
  const ready=()=>current&&current.step===step&&!current.preview&&!failed
  function guide(){
    const inside=flowersInWindow(step,view.blossoms)
    const framed=first?inside===0:inside>0
    const description=inside?'梅枝映在窗前':'窗心留白'
    range.value=String(step)
    range.setAttribute('aria-valuetext',`第${step+1}个位置，共${lastView+1}处，${description}`)
    lens.setAttribute('aria-busy',String(!ready()&&!failed))
    left.disabled=step===0;right.disabled=step===lastView
    redo.hidden=!first
    take.disabled=!failed&&(!framed||!ready()||!!drag||scrub)
    get('[data-place-plum] span').textContent=failed?'重试取景':first?'拍下并合页':'拍第一幅'
    const message=failed?'画面暂时无法取得，可以重试或返回观物。':
      framed?first?'窗心空出来了，选一个喜欢的位置合页。':'花枝入窗了，选一个喜欢的位置拍下。':
      first?'向右移步，让花枝退出窗心，留下一片亮。':'向左拖动画面，让梅花落在明亮的窗纸前。'
    if(note.textContent!==message)note.textContent=message
  }
  // One outstanding readback. Drop superseded angles, even when a
  // pointer outruns the GPU. A preview cannot become a printed frame.
  function queue(){
    guide()
    if(!busy&&!raf&&!failed&&!ready())raf=requestAnimationFrame(()=>void paint())
  }
  async function paint(){
    raf=0
    if(signal.aborted)return
    busy=true
    const index=step,preview=!!drag||scrub
    try{
      const image=await view.detailView(plumView(index),preview?'motion':'plum')
      if(signal.aborted)return
      if(index===step){
        current={step:index,image,preview}
        image.setAttribute('role','img')
        image.setAttribute('aria-label',range.getAttribute('aria-valuetext')!)
        image.dataset.step=String(index)
        lens.replaceChildren(image)
      }
    }catch{if(index===step&&!signal.aborted)failed=true}
    finally{
      busy=false
      if(!signal.aborted){
        if(index!==step||preview&&!drag&&!scrub&&!failed)queue()
        else guide()
      }
    }
  }
  function shift(n:number){
    const to=Math.min(lastView,Math.max(0,Math.round(n)))
    if(step===to)return
    step=to;failed=false;queue()
  }
  left.addEventListener('click',()=>shift(step-1),{signal})
  right.addEventListener('click',()=>shift(step+1),{signal})
  range.addEventListener('input',()=>shift(range.valueAsNumber),{signal})
  range.addEventListener('pointerdown',e=>{
    if(!drag&&e.isPrimary){scrub=true;range.setPointerCapture(e.pointerId);guide()}
  },{signal})
  range.addEventListener('lostpointercapture',()=>{scrub=false;queue()},{signal})
  lens.addEventListener('pointerdown',e=>{
    if(drag||scrub||e.button!==0||!e.isPrimary)return
    drag={id:e.pointerId,x:e.clientX,step}
    lens.setPointerCapture(e.pointerId)
    guide()
  },{signal})
  lens.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)shift(drag.step+(e.clientX-drag.x)*lastView/(lens.clientWidth*.78))
  },{signal})
  lens.addEventListener('lostpointercapture',e=>{
    if(e.pointerId===drag?.id){drag=undefined;queue()}
  },{signal})
  take.addEventListener('click',()=>{
    if(failed){failed=false;queue();return}
    if(!current||!ready()||take.disabled)return
    if(first){submit(first.image,current.image);return}
    first=current
    article.dataset.phase='space'
    get('.plum-task small').textContent='第二幅'
    get('.plum-task h3').textContent='窗心留白'
    range.focus({preventScroll:true})
    guide()
  },{signal})
  redo.addEventListener('click',()=>{
    if(!first)return
    const previous=first
    first=undefined
    article.dataset.phase='bloom'
    get('.plum-task small').textContent='第一幅'
    get('.plum-task h3').textContent='花枝入窗'
    cancelAnimationFrame(raf);raf=0
    step=previous.step;current=previous;failed=false
    lens.replaceChildren(previous.image)
    range.focus({preventScroll:true})
    guide()
  },{signal})
  signal.addEventListener('abort',()=>cancelAnimationFrame(raf),{once:true})
  queue()
}
