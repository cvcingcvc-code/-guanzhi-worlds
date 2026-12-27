import type {View} from './renderer'
import {SettingTable,at,centres,slideTo,type Rail} from './rice-place'
import {acts} from './rice-note'

type Actions={back:()=>void;compare:(u:number)=>void;previous?:number}
const after={
  beside:['把筷子放在空碗前。问问他，愿意接这碗饭吗？','Chopsticks by the empty bowl. Would he like the rice?'],
  between:['添一双筷子，邀他同坐。两个人可以慢慢吃。','A second pair of chopsticks. You invite him to sit with you.'],
  apart:['盖好这碗饭，招呼一声。要不要吃，让他自己决定。','You cover the rice and step away. The choice is his.']
}
export function supper(sheet:HTMLDialogElement,pending:HTMLElement,en:boolean,view:View|undefined,actions:Actions){
  const lang=Number(en)
  const ctrl=new AbortController(),{signal}=ctrl
  const s=new SettingTable()
  const old=actions.previous
  if(old!==undefined)s.u=old
  const word=(zh:string,other:string)=>en?other:zh
  pending.outerHTML=`<section id="supper" data-view="waiting" lang="${en?'en':'zh-Hans'}">
    <header>
      <button type="button" data-return>‹ ${word('回故事','Story')}</button>
      <div><small>${word('浣纱埠 · 当代设想','River steps · Imagined today')}</small>
        <h2 id="heading">${word('一碗饭，放多近？','How close would you set the rice?')}</h2></div>
    </header>
    <div id="rice-paper" aria-hidden="true"><div><i></i><i><b></b></i></div></div>
    <div id="rice-slide" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100"
      aria-label="${word('向左靠近空碗，向右留出距离','Move left towards the empty bowl or right for space')}">
      <span aria-hidden="true">‹　›</span></div>
    <footer>
      <small id="rice-mode"></small>
      <div role="status" aria-live="polite" aria-atomic="true"><strong></strong><p></p></div>
      <div class="move-rice">
        <button data-shift="-1">‹ ${word('靠近','Closer')}</button>
        <button data-shift="1">${word('远一点','Farther')} ›</button>
        <button data-rest disabled>${word('就放这里','Set it here')}</button>
      </div>
      <div class="read-rice" hidden>
        <button data-reset>${word('重摆','Move again')}</button>
        <button data-compare>${word('对读《史记》','Read the account')} ›</button>
      </div>
    </footer>
  </section>`
  const el=sheet.querySelector<HTMLElement>('#supper')!
  const grab=<T extends HTMLElement=HTMLElement>(selector:string)=>el.querySelector<T>(selector)!
  const slider=grab('#rice-slide'),head=grab('header'),foot=grab('footer'),model=grab('#rice-paper')
  const [near,far,settle]=Array.from(el.querySelectorAll<HTMLButtonElement>('.move-rice button'))
  const back=grab('button[data-return]')
  const alternate=grab('[data-reset]'),compare=grab('[data-compare]')
  const line=grab('footer p'),lead=grab('footer strong'),mode=grab('#rice-mode')
  sheet.querySelector('.close')?.setAttribute('aria-label',word('关闭','Close'))
  let surface:ReturnType<View['mealView']>|undefined
  let rail:Rail|undefined,paused=false,raf=0,hold:number|undefined
  const paper=(error=false)=>{
    surface?.dispose();surface=undefined
    el.dataset.view='paper'
    mode.textContent=error?word('三维暂不可用 · 改用桌面示意','3D unavailable · Diagram'):word('纸上摆席 · 示意','Table diagram')
  }
  function update(){
    const {rest,which,touched}=s
    const label=acts[which][lang]
    el.dataset.setting=which
    el.dataset.rest=rest||''
    lead.textContent=rest||touched?label:old!==undefined?word('上次放在这里','Your last setting'):word('空碗在左，热饭在你手边','An empty bowl on the left')
    line.textContent=rest?after[rest][lang]:word('左右拖动饭碗，或用下方按钮摆放。','Drag the rice bowl or use the buttons.')
    grab('.move-rice').hidden=!!rest
    grab('.read-rice').hidden=!rest
    settle.disabled=!touched
    slider.tabIndex=rest?-1:0
    slider.setAttribute('aria-disabled',String(!!rest))
    slider.setAttribute('aria-valuenow',String(Math.round(s.u*100)))
    slider.setAttribute('aria-valuetext',label)
  }
  function locate(){
    if(!rail)return
    const {left,right,top}=rail
    const x=left+(right-left)*s.u
    slider.style.setProperty('--bowl-x',x+'px')
    slider.style.setProperty('--bowl-y',top+'px')
    model.style.setProperty('--plate',(at(s.u)+.75)/1.5*100+'%')
  }
  function render(){
    raf=0
    if(signal.aborted||paused||!surface)return
    try{
      if(!surface.render(s.frame)){request();return}
      el.dataset.view='river'
      el.dataset.painted=s.rest?'set-'+s.rest:s.which
    }catch{paper(true);measure()}
  }
  function request(){
    if(!raf&&surface&&!paused)raf=requestAnimationFrame(render)
  }
  function measure(){
    if(signal.aborted||paused)return
    const width=el.clientWidth,height=el.clientHeight
    if(!width||!height)return
    const above=head.offsetTop+head.offsetHeight+6,below=height-foot.offsetTop+4
    const room=Math.max(height*.32,height-above-below)
    if(surface){
      try{rail=surface.aim(above,below)}
      catch{paper(true)}
    }
    if(!surface){
      const size=Math.min(width*.87,room*2.92,height*1.38)
      model.style.width=size+'px'
      model.style.top=(above+room*.5)+'px'
      rail={left:width/2+at(0)/1.5*size,right:width/2+at(1)/1.5*size,top:above+room*.5}
    }
    locate();request()
  }
  const move=(next:number)=>{
    if(s.rest||paused)return
    const old=s.which,fresh=!s.touched
    s.move(next)
    if(fresh||s.which!==old)update()
    else slider.setAttribute('aria-valuenow',String(Math.round(s.u*100)))
    locate();request()
  }
  const step=(by:number)=>move(centres[slideTo(s.u,by)])
  const place=(ev:PointerEvent)=>{
    if(rail)move((ev.clientX-rail.left)/Math.max(1,rail.right-rail.left))
  }
  slider.addEventListener('pointerdown',e=>{
    if(hold!==undefined||s.rest||paused||e.button!==0||!rail)return
    hold=e.pointerId;slider.setPointerCapture(hold);place(e)
  },{signal})
  slider.addEventListener('pointermove',e=>{if(hold===e.pointerId)place(e)},{signal})
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
    slider.addEventListener(type,e=>{if(hold===e.pointerId)hold=undefined},{signal})
  slider.addEventListener('keydown',e=>{
    if(paused||s.rest)return
    switch(e.key){
      case 'ArrowLeft':case 'ArrowDown':step(-1);break
      case 'ArrowRight':case 'ArrowUp':step(1);break
      case 'Home':move(0);break
      case 'End':move(1);break
      case 'Enter':case ' ':if(s.touched)settle.click();else move(s.u);break
      default:return
    }
    e.preventDefault()
  },{signal})
  // A quick flick followed by a tap can have a touchend without a click.
  // For short, stationary single taps handle that release once. Leave
  // dragging off, long presses, keyboards and mouse clicks to the browser.
  function press(btn:HTMLElement,fn:()=>void){
    let first:Touch|undefined,when=0
    btn.addEventListener('touchstart',e=>{
      first=e.touches.length===1?e.touches[0]:undefined
      when=e.timeStamp
    },{signal,passive:true})
    btn.addEventListener('touchcancel',()=>{first=undefined},{signal})
    btn.addEventListener('touchend',e=>{
      const a=first,b=e.changedTouches[0]
      first=undefined
      if(!e.cancelable||!a||!b||a.identifier!==b.identifier||e.touches.length||e.timeStamp-when>620||
         Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)>11||!btn.contains(document.elementFromPoint(b.clientX,b.clientY)))return
      e.preventDefault()
      if(!btn.matches(':disabled'))fn()
    },{signal,passive:false})
    btn.addEventListener('click',fn,{signal})
  }
  press(near,()=>step(-1))
  press(far,()=>step(1))
  press(settle,()=>{
    if(paused||s.rest||!s.touched||hold!==undefined)return
    s.leave();update();measure();compare.focus({preventScroll:true})
  })
  press(alternate,()=>{
    if(paused)return
    s.rethink();update();measure();slider.focus({preventScroll:true})
  })
  press(compare,()=>{if(!paused&&s.rest)actions.compare(s.u)})
  press(back,()=>{if(!paused)actions.back()})
  update()
  if(view){
    void import('./rice-table').then(({setOut})=>{
      if(signal.aborted)return
      surface=view.mealView(setOut);measure()
    }).catch(()=>{if(!signal.aborted){paper(true);measure()}})
  }else paper()
  const observer=new ResizeObserver(measure)
  for(const node of [el,head,foot])observer.observe(node)
  measure()
  return {
    pause(value:boolean){paused=value;hold=undefined;if(!value)measure()},
    dispose(){ctrl.abort();observer.disconnect();cancelAnimationFrame(raf);surface?.dispose()}
  }
}
