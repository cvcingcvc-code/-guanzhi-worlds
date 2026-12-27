import type {View} from './renderer'
import {type Tap,taps} from './night'
import {fall,rotate,touch,lightLift} from './ring-grip'
import {studyPress} from './study-press'

type Actions={
  choose:(tap:Tap)=>boolean
  impact:(force:number)=>void
  read:()=>void
  back:()=>void
  failed:()=>void
}
export function handleRing(sheet:HTMLDialogElement,el:HTMLElement,view:View,a:Actions){
  const lens=view.ringView(),ctrl=new AbortController(),{signal}=ctrl
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const press=studyPress(el,signal)
  el.innerHTML=`<header><small>东岸水驿　·　游戏借景</small>
    <h2 id="heading">这一声，要多响？</h2></header>
    <div id="lift-ring" role="slider" tabindex="0" aria-label="门环提起高度"
      aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"
      aria-describedby="ring-help"><i aria-hidden="true">↑</i></div>
    <footer>
      <p id="ring-help" role="status" aria-live="polite"></p>
      <div><button id="lower-ring">放下不叩</button><button id="tap-ring">轻叩一下</button></div>
    </footer>`
  const find=(id:string)=>el.querySelector<HTMLElement>(id)!
  const area=find('#lift-ring'),head=find('header'),foot=find('footer')
  const status=find('#ring-help'),back=find('#lower-ring'),tap=find('#tap-ring')
  let angle=0,span=230,raf=0,paused=false,closed=false
  let hold:{id:number;y:number;x:number}|undefined
  let stroke:ReturnType<typeof fall>|undefined,at=0,heard=false
  let chosen:Tap|undefined
  let canReadAt=0
  const hint=()=>matchMedia('(pointer:coarse)').matches?'向上提环，松手叩门。移回原处可收手。':'向上拖环再松手，也可用 ↑ ↓ 调节，回车叩门。'
  const say=(value:string)=>{if(status.textContent!==value)status.textContent=value}
  const redraw=()=>{
    if(!raf&&!closed&&!paused)raf=requestAnimationFrame(paint)
  }
  function paint(t:number){
    raf=0
    if(closed||paused)return
    const waiting=chosen&&t<canReadAt
    if(chosen&&!waiting&&tap.hasAttribute('aria-disabled'))tap.removeAttribute('aria-disabled')
    if(stroke){
      const dt=(t-at)*.001
      angle=reduced.matches?0:stroke.at(dt)
      if(!heard&&(dt>=stroke.strike||reduced.matches)){
        heard=true
        a.impact(stroke.force)
      }
      if(dt>=stroke.end||reduced.matches)stroke=undefined
    }
    try{
      const sent=lens.show(angle)
      if(sent)el.dataset.lift=angle.toFixed(3)
      if(!sent||stroke||waiting)redraw()
    }catch{a.failed()}
  }
  function align(){
    if(closed||paused||!el.isConnected)return
    const h=sheet.clientHeight
    try{
      const pos=lens.aim(head.getBoundingClientRect().bottom,h-foot.getBoundingClientRect().top)
      const size=Math.min(pos.span*.79,el.clientWidth*.78)
      span=pos.span
      area.style.width=Math.max(52,size)+'px'
      area.style.height=Math.max(52,pos.span*.73)+'px'
      area.style.left=pos.x+'px'
      area.style.top=pos.y+'px'
      redraw()
    }catch{a.failed()}
  }
  function lift(value:number){
    if(chosen||closed||paused)return
    angle=value
    area.setAttribute('aria-valuenow',String(Math.round(value/1.17*100)))
    const tap=touch(angle)
    area.setAttribute('aria-valuetext',tap?taps[tap].label:'放下')
    el.dataset.grip=tap??'rest'
    say(tap?(tap==='light'?'轻轻松手，会叩一声。':'已提得很高，松手会响得更远。')+' 向下可放回。':hold?'再往上提一点，或松手放下。':hint())
    redraw()
  }
  function lower(){
    if(chosen)return
    hold=undefined
    press.cancel()
    lift(0)
  }
  function commit(value:number){
    const sound=touch(value)
    if(!sound||press.blocked()){lower();return}
    if(closed||paused||chosen)return
    if(!a.choose(sound)){a.back();return}
    chosen=sound
    canReadAt=performance.now()+340
    tap.setAttribute('aria-disabled','true')
    hold=undefined
    angle=value
    at=performance.now()
    stroke=fall(value)
    el.dataset.grip='struck'
    el.dataset.tap=sound
    head.querySelector('h2')!.textContent=taps[sound].label
    say(taps[sound].after)
    back.textContent='回到门前'
    tap.textContent='对读原典'
    if(document.activeElement===area)tap.focus({preventScroll:true})
    area.hidden=true
    redraw()
  }
  area.addEventListener('pointerdown',e=>{
    if(paused||closed||chosen||e.button!==0||!e.isPrimary||press.blocked())return
    hold={id:e.pointerId,y:e.clientY,x:e.clientX}
    area.setPointerCapture(e.pointerId)
    lift(0)
  },{signal})
  function value(e:PointerEvent){
    return !hold||Math.abs(e.clientX-hold.x)>Math.max(62,span*.47)?0:rotate(hold.y-e.clientY,span)
  }
  area.addEventListener('pointermove',e=>{
    if(hold?.id===e.pointerId)lift(value(e))
  },{signal})
  area.addEventListener('pointerup',e=>{
    if(hold?.id!==e.pointerId)return
    const amount=value(e)
    hold=undefined
    commit(amount)
  },{signal})
  for(const event of ['pointercancel','lostpointercapture'] as const){
    area.addEventListener(event,e=>{if(hold?.id===e.pointerId)lower()},{signal})
  }
  window.addEventListener('pointerdown',e=>{if(!e.isPrimary)lower()},{capture:true,signal})
  window.addEventListener('blur',lower,{signal})
  document.addEventListener('visibilitychange',lower,{signal})
  window.addEventListener('resize',()=>{lower();align()},{signal})
  area.addEventListener('keydown',e=>{
    if(hold||paused||chosen||e.isComposing)return
    if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Home','End','Enter',' '].includes(e.key)){
      e.stopPropagation();e.preventDefault()
      if(e.key==='Enter'||e.key===' '){if(!e.repeat)commit(touch(angle)?angle:lightLift)}
      else lift(e.key==='Home'?0:e.key==='End'?1.17:Math.min(1.17,Math.max(0,angle+(/Up|Right/.test(e.key)?.25:-.25))))
    }
  },{signal})
  // A held Return key or a fast second tap must not accept a new role
  // for the same button and read ahead of the player's decision.
  tap.addEventListener('keydown',e=>{
    if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()
  },{signal})
  press.press(tap,()=>{
    if(paused||closed||hold)return
    if(chosen){
      if(!tap.hasAttribute('aria-disabled'))a.read()
    }
    else commit(lightLift)
  })
  press.press(back,()=>{if(!paused&&!closed)a.back()})
  const observer=new ResizeObserver(align)
  for(const node of [head,foot,el])observer.observe(node)
  lift(0)
  align()
  return {
    pause(value:boolean){
      if(value){
        lower();cancelAnimationFrame(raf);raf=0
        if(chosen){stroke=undefined;angle=0}
      }
      paused=value
      if(!value)align()
    },
    dispose(){closed=true;ctrl.abort();observer.disconnect();cancelAnimationFrame(raf);lens.dispose()}
  }
}
