import { Gallery, type Painting } from './painting'
import { bounded, ease, gate, start, subjectAt } from './trail'

declare const __MURAL__:{paintings:Painting[],entrance:string,scope:string}
const {paintings,entrance,scope} = __MURAL__
const element = <T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const book=element('mural'), world=element('world')
const poster=element<HTMLImageElement>('cover')
const chrome=book.querySelector<HTMLElement>('.chrome')!
const guide=document.querySelector('dialog')!
const chapters=element('chapters')
const range=element<HTMLInputElement>('route')
const wind=element<HTMLButtonElement>('wind')
const cruise=element<HTMLButtonElement>('cruise')
const full=element<HTMLButtonElement>('fullscreen')
const swipe=element('swipe')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const events=new AbortController(), listener={signal:events.signal}
const hands = new Map<number,{x:number,y:number}>()
const icon=(button:HTMLElement,name:string)=>button.querySelector('use')!.setAttribute('href','#'+name)
const label=(button:HTMLElement,text:string)=>{button.title=text;button.setAttribute('aria-label',text)}
const request=new URL(location.href)
let painting=paintings.find(item=>item.key===request.searchParams.get('shot')) ??
  paintings.find(item=>item.key===entrance)!
let gallery:Gallery|undefined, loading:AbortController|undefined
let position=start()
let walking=false, alive=!reduced.matches
let hidden=false, closed=false, tapped=false
let firstX=0,firstY=0,horizontal=false
let resume:{anchor:number,pan:number,t:number}|undefined
let frame=0, last=0, changed=true, settled=false
let releaseTimer=0
const ready=()=>!closed && book.dataset.phase==='ready'

function phase(state:'loading'|'ready'|'failed'|'closed',note='') {
  if (state!=='ready') settled=false
  book.dataset.phase=state
  world.setAttribute('aria-busy',String(state==='loading'))
  element('status').textContent=note
  element('retry').hidden=state!=='failed'
  for(const button of book.querySelectorAll<HTMLInputElement|HTMLButtonElement>('[data-live]'))
    button.disabled=state!=='ready'
  if (state!=='ready') showText(true)
}
function sync() {
  cruise.setAttribute('aria-pressed',String(walking))
  cruise.querySelector('span')!.textContent=walking?'停步':'自动行进'
  label(cruise,walking?'停步':'自动行进')
  icon(cruise,walking?'pause':'play')
  wind.hidden=!gallery?.motion
  wind.setAttribute('aria-pressed',String(alive))
  icon(wind,alive?'breeze':'quiet')
  label(wind,alive?'暂停驻足时的动作':'恢复驻足时的动作')
}
function cancel() {
  cancelAnimationFrame(frame)
  frame=last=0
  clearTimeout(releaseTimer)
  releaseTimer=0
}
function queue() {
  if (!frame && ready() && !document.hidden && !guide.open) frame=requestAnimationFrame(nextFrame)
}
function revise(manual=false) {
  changed=true
  if (manual) {
    swipe.hidden=true
    if (walking) {walking=false;sync()}
    if (releaseTimer) clearTimeout(releaseTimer)
    releaseTimer=window.setTimeout(()=>{releaseTimer=0;revise()},174)
  }
  queue()
}
function nextFrame(now:number) {
  frame=0
  if(!ready() || !gallery || document.hidden || guide.open) return
  const moving = alive && gallery.motion
  const difference=last?now-last:0
  // Avoid sending redundant commands to software WebGL when only the water and
  // flowers are moving. A manual change is always scheduled on the next frame.
  if (moving && !changed && !walking && difference<(gallery.software?125:1000/30)) {
    queue()
    return
  }
  const elapsed=bounded(difference/1000,0,.18)
  last=now
  if(walking) {
    position.at=bounded(position.at+elapsed/(painting.travelSeconds??gallery.seconds*1.8))
    if (resume) {
      resume.t=bounded(resume.t+elapsed/1.2)
      const t=ease(resume.t)
      const aim=gallery.subject(painting,{...position,anchor:undefined})
      position.pan=resume.pan*(1-t)
      position.anchor=resume.anchor*(1-t)+aim*t
      if (t===1) {delete position.anchor; resume=undefined}
    }
    if(position.at>=1) {
      const following=paintings[paintings.indexOf(painting)+1]
      if(following) {void select(following,true);return}
      walking=false
      sync()
    }
  }
  gallery.draw(painting,position,moving?elapsed:0,walking || hands.size>0 || !!releaseTimer,walking)
  // A synchronous listener can sample the current drawing buffer before the browser swaps it.
  window.dispatchEvent(new CustomEvent('dh:draw',{detail:{shot:painting.key,walking,moving,at:position.at}}))
  range.value=String(Math.round(position.at*1000))
  range.setAttribute('aria-valuetext',painting.title+'，'+Math.round(position.at*100)+'%')
  changed=false
  if(walking || moving) queue()
  else last=0
}
function showText(visible:boolean) {
  hidden=!visible
  chrome.inert=hidden
  chrome.setAttribute('aria-hidden',String(hidden))
  if(hidden) gallery?.canvas.focus({preventScroll:true})
}
function lost() {
  cancel()
  loading?.abort()
  gallery?.destroy()
  gallery=undefined
  if(!closed) phase('failed','三维画面中断，已切至静帧')
}
async function select(item:Painting,continueWalk=false) {
  if(closed) return
  loading?.abort()
  cancel()
  const signal=(loading=new AbortController()).signal
  const clean=hidden
  hands.clear()
  settled=false
  painting=item
  walking=continueWalk
  resume=undefined
  position={...start(),at:continueWalk?0:item.at}
  poster.alt=painting.title+'静帧'
  // While the next model is loading keep the matching first frame visible.
  // The pond is entered on the lotus during a walk and on the cranes from the menu.
  const arrival=continueWalk && item.arrival
  const anchor=subjectAt(painting.subjects,arrival?1:item.opening)
  poster.style.objectPosition=gate(anchor,world.clientWidth/world.clientHeight*9/16)*100+'% 50%'
  poster.src='./assets/'+(arrival||item.poster)
  element('guide').textContent=painting.title+'　'+painting.caption
  element('essay').textContent=painting.essay
  for(const button of chapters.querySelectorAll('button'))
    button.setAttribute('aria-current',String(button.dataset.key===painting.key))
  phase('loading','正在展开'+item.title)
  try {
    gallery??=new Gallery(world,lost)
    const ok=await gallery.load(painting,signal,n=>{
      if(!signal.aborted) element('status').textContent=n===100?'正在铺陈矿彩':'正在载入　'+n+'%'
    })
    if (ok && !signal.aborted) {
      gallery.draw(painting,position,0,false)
      range.value=String(Math.round(position.at*1000))
      range.setAttribute('aria-valuetext',painting.title+'，'+Math.round(position.at*100)+'%')
      phase('ready')
      if(clean) showText(false)
      sync()
      settled=true
      window.dispatchEvent(new CustomEvent('dh:ready',{detail:painting.key}))
      if(walking || (alive && gallery.motion)) revise()
    }
  } catch(error) {
    if (!signal.aborted) {
      gallery?.clear()
      phase('failed',gallery?'模型未能打开，暂看静帧':'三维显示不可用，可切换静帧')
      window.dispatchEvent(new CustomEvent('dh:fallback',{detail:String(error)}))
    }
  }
}
function travel(distance:number) {
  position.at=bounded(position.at+distance)
  revise(true)
}
function lean(distance:number) {
  if (gallery) position.anchor??=gallery.subject(painting,position)
  position.pan=bounded(position.pan+distance,-1,1)
  revise(true)
}
function zoom(distance:number) {
  position.zoom=bounded(position.zoom+distance,1,1.8)
  revise(true)
}
function reset() {
  walking=false
  resume=undefined
  position=start()
  sync()
  revise()
}
function toggle() {
  if(!ready()) return
  swipe.hidden=true
  if(position.at>=1) position.at=0
  walking=!walking
  resume=walking && position.anchor!==undefined?{anchor:position.anchor,pan:position.pan,t:0}:undefined
  last=0
  sync()
  revise()
}

for (const item of paintings) {
  const button=document.createElement('button')
  button.type='button'
  button.dataset.key=item.key
  button.textContent=item.title
  label(button,item.title+' · '+item.caption)
  button.addEventListener('click',()=>{
    if (item===painting && ready()) reset()
    else void select(item)
  },listener)
  if(chapters.childElementCount) chapters.append(document.createElement('i'))
  chapters.append(button)
}
element('scope').textContent=scope
range.addEventListener('input',()=>{position.at=range.valueAsNumber/1000;revise(true)},listener)
cruise.addEventListener('click',toggle,listener)
wind.addEventListener('click',()=>{alive=!alive;last=0;sync();revise()},listener)
element('back').addEventListener('click',reset,listener)
element('retry').addEventListener('click',()=>void select(painting),listener)
element('clean').addEventListener('click',()=>showText(false),listener)
element('help').addEventListener('click',()=>{cancel();guide.showModal()},listener)
element('fromFirst').addEventListener('click',()=>{
  guide.close()
  void select(paintings[0],true)
},listener)
guide.addEventListener('close',()=>revise(),listener)
if(!document.fullscreenEnabled) full.hidden=true
full.addEventListener('click',async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {full.hidden=true}
},listener)
document.addEventListener('fullscreenchange',()=>{
  const open=!!document.fullscreenElement
  label(full,open?'退出全屏':'全屏观览')
  icon(full,open?'exit':'full')
  revise()
},listener)

world.addEventListener('pointerdown',event=>{
  if(event.button!==0 || !ready()) return
  gallery?.canvas.focus({preventScroll:true})
  world.setPointerCapture(event.pointerId)
  const x=firstX=event.clientX,y=firstY=event.clientY
  hands.set(event.pointerId,{x,y})
  horizontal=false
  tapped=hands.size===1
  walking=false
  sync()
},listener)
world.addEventListener('pointermove',event=>{
  const base=hands.get(event.pointerId)
  if(!base || !ready()) return
  const x=event.clientX,y=event.clientY
  if(Math.hypot(x-firstX,y-firstY)>5) tapped=false
  if(hands.size===1) {
    const dx=Math.abs(x-firstX)
    if(dx>6 && dx>.48*Math.abs(y-firstY)) horizontal=true
    if (horizontal) lean((base.x-x)*2/world.clientWidth)
    travel((base.y-y)*.87/world.clientHeight)
  } else {
    const other=[...hands].find(([id])=>id!==event.pointerId)![1]
    const span=(a:number,b:number)=>Math.hypot(a-other.x,b-other.y)
    zoom((span(x,y)-span(base.x,base.y))*2/world.clientWidth)
  }
  base.x=x
  base.y=y
},listener)
for (const name of ['pointerup','pointercancel','lostpointercapture']) {
  world.addEventListener(name,event=>{
    if (!hands.delete((event as PointerEvent).pointerId)) return
    if (!hands.size && tapped && name==='pointerup' && hidden) showText(true)
    if (!hands.size) revise()
    tapped=false
  },listener)
}
world.addEventListener('touchstart',event=>{
  if(ready() && event.cancelable) event.preventDefault()
},{...listener,passive:false})
world.addEventListener('wheel',event=>{
  if(!ready() || event.ctrlKey) return
  event.preventDefault()
  travel(bounded(event.deltaY*(event.deltaMode===0 ? .00053:.032),-.19,.19))
},{...listener,passive:false})
world.addEventListener('dblclick',reset,listener)
window.addEventListener('keydown',event=>{
  if (!ready() || guide.open || event.metaKey || event.ctrlKey || event.altKey) return
  if (event.key.toLowerCase()==='h' || (hidden && event.key==='Escape')) {
    event.preventDefault()
    if (!event.repeat) showText(hidden)
    return
  }
  if ((event.target as Element).closest('button,input,a')) return
  const go:Record<string,()=>void>={
    ArrowUp:()=>travel(.045),ArrowDown:()=>travel(-.045),ArrowRight:()=>lean(.105),ArrowLeft:()=>lean(-.105),
    '=':()=>zoom(.1),'+':()=>zoom(.1),'-':()=>zoom(-.1),Home:reset,' ':()=>{if(!event.repeat) toggle()}
  }
  if (Object.hasOwn(go,event.key)) {
    event.preventDefault()
    go[event.key]()
  }
},listener)

const resize=new ResizeObserver(()=>revise())
resize.observe(world)
reduced.addEventListener('change',()=>{
  if(reduced.matches) {alive=walking=false;sync();revise()}
},listener)
document.addEventListener('visibilitychange',()=>document.hidden?cancel():revise(),listener)
export function inspect() {
  return {phase:book.dataset.phase,shot:painting.key,settled,hidden,alive,walking,position:{...position},
    ...(gallery?.stats()??{bytes:0,triangles:0,geometries:0,textures:0})}
}
export function destroy() {
  if(closed) return
  closed=true
  events.abort()
  loading?.abort()
  cancel()
  resize.disconnect()
  hands.clear()
  walking=alive=false
  gallery?.destroy()
  phase('closed')
}
window.addEventListener('pagehide',event=>{if(!event.persisted) destroy()},listener)
void select(painting)
