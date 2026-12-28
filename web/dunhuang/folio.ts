import { Stage, clamp, origin, type Pose, type View } from './stage'

declare const __FOLIO__: { scenes: View[], study: View, scope:string, hasMural:boolean }
const {scenes,study,scope,hasMural} = __FOLIO__
const el = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T
const slider = (id:string) => el<HTMLInputElement>(id)
const pressed = (button:Element, yes:boolean) => button.setAttribute('aria-pressed',String(yes))
const icon = (button:Element, name:string) => button.querySelector('use')!.setAttribute('href','#'+name)
const changeText = (button:Element, value:string) => { button.querySelector('span')!.textContent=value }
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const exhibit = el('exhibit'), stage = el('stage'), viewport = el('viewport'), guide = document.querySelector('dialog')!
const getPhase = () => exhibit.dataset.phase
const playback = el('playback'), restore = el('restore'), spread = el('spread')
const params = new URLSearchParams(location.search)
const poster = el<HTMLImageElement>('poster')
const controls = document.querySelectorAll<HTMLButtonElement | HTMLInputElement>('[data-control]')
const lifetime = new AbortController()
const events = {signal:lifetime.signal}

let current = scenes.find(view=>view.key===params.get('shot')) ?? scenes[0]
let view:View = current
let studio:Stage|undefined
let pose = origin()
let loading:AbortController|undefined, rendered = 0
let running = false, drift = 0, last = 0
let entryX = 0, entryY = 0
let opening: {start:number, from:number, to:number}|undefined
let closed = false
const pointers = new Map<number,{x:number,y:number}>()

function onFrame(now:number) {
  rendered = 0
  if (!studio || closed || getPhase()!=='ready' || document.hidden) return
  const dt = last ? Math.min(125,now-last) : 0
  last = now
  if (running) {
    drift += dt/1000
    if (view.layers) pose.x += dt*.00009
    else {
      const ease = Math.exp(-drift)
      pose.x = entryX*ease + (1-ease)*.72*Math.sin(drift*.29)
      pose.y = entryY*ease + (1-ease)*.58*Math.sin(drift*.23)
    }
  }
  if (opening) {
    const t = clamp((now-opening.start)/820,0,1)
    pose.split = opening.from + (opening.to-opening.from)*t*t*(3-2*t)
    if (t===1) opening=undefined
  }
  studio.draw(view,pose,running || !!opening || pointers.size>0)
  updateControls()
  if (running || opening) draw()
}

function draw() {
  if (!closed && !rendered && !document.hidden && getPhase()==='ready') rendered = requestAnimationFrame(onFrame)
}
function toggle(yes:boolean) {
  running = yes
  if (yes) {
    last = 0
    drift = 0
    entryX = pose.x
    entryY = pose.y
    draw()
  }
  pressed(playback,running)
  icon(playback,running?'pause':'play')
  changeText(playback,running?'暂停':view.layers?'自动环绕':'自动运镜')
}
function updateControls() {
  slider('zoom').value = String(Math.round(pose.zoom*100))
  if (!view.layers) return
  slider('distance').value = String(Math.round(pose.split*100))
  const note = view.notes?.[pose.layer] ?? view.essay
  if (el('essay').textContent!==note) el('essay').textContent=note
  changeText(spread,(opening?.to ?? pose.split)>.5 ? '合拢':'拆开')
  for (const button of el('layers').querySelectorAll('button')) pressed(button,Number(button.dataset.layer)===pose.layer)
}
function reset() {
  opening = undefined
  pose = origin()
  toggle(false)
  updateControls()
  draw()
}
function zoom(value:number) {
  toggle(false)
  pose.zoom = clamp(value)
  draw()
}
function drag(dx:number,dy:number) {
  if (view.layers) pose.x = (pose.x-dx*2+2)%2
  else pose.x = clamp(pose.x-dx*2.25)
  pose.y = clamp(pose.y+dy*(view.layers?1.6:2.25))
  draw()
}
function split(value:number, animate=false) {
  toggle(false)
  pose.layer = -1
  if (animate && !reduced.matches) opening = {start:performance.now(),from:pose.split,to:value}
  else { opening=undefined; pose.split=value }
  draw()
}
function layer(index:number) {
  toggle(false)
  opening = undefined
  pose.layer = index===pose.layer ? -1 : index
  draw()
}
function phase(mode:'loading'|'ready'|'failed'|'closed', message='') {
  exhibit.dataset.phase = mode
  exhibit.setAttribute('aria-busy',String(mode==='loading'))
  el('progress').textContent=message
  el('retry').hidden=mode!=='failed'
  if (mode==='failed') changeText(el('hint'),'选下方画面切换静帧')
  for (const control of controls) control.disabled=mode!=='ready'
  for (const button of el('layers').querySelectorAll('button')) button.disabled=mode!=='ready'
}
function label() {
  const number = scenes.indexOf(view)
  const isStudy = !!view.layers
  exhibit.dataset.kind = isStudy?'study':'scene'
  el('folio').textContent = isStudy?'木作研习':('镜　'+String(number+1).padStart(2,'0')+'　/　'+String(scenes.length).padStart(2,'0'))
  el('name').textContent = view.title
  el('caption').textContent = view.caption
  el('essay').textContent = view.essay
  poster.src = './assets/'+view.poster
  poster.alt = view.title+'静帧'
  changeText(el('hint'), isStudy?'拖动观察各面，选层名看细部':'拖动环顾，滚轮或双指推拉')
  pressed(el('visit'),!isStudy)
  pressed(el('study'),isStudy)
  const strip=el('shots')
  for (const button of strip.querySelectorAll('button')) {
    const active=button.dataset.key===view.key
    pressed(button,active)
    if (active && strip.scrollWidth>strip.clientWidth)
      strip.scrollLeft=button.offsetLeft-(strip.clientWidth-button.offsetWidth)/2
  }
  el('assembly').hidden = !isStudy
}

function lose() {
  loading?.abort()
  toggle(false)
  opening = undefined
  studio?.destroy()
  studio = undefined
  if (!closed) phase('failed','三维画面中断，已切至静帧')
}
async function select(next:View) {
  if (closed) return
  loading?.abort()
  cancelAnimationFrame(rendered)
  rendered=0
  const signal = (loading = new AbortController()).signal
  view=next
  if (!next.layers) current=next
  pointers.clear()
  phase('loading','正在打开画卷')
  reset()
  label()
  try {
    studio ??= new Stage(viewport,lose)
    studio.resize()
    const ok = await studio.load(next,signal,n=>{
      if (!signal.aborted) el('progress').textContent=n===100?'正在铺开画面':'正在载入　'+n+'%'
    })
    if (!signal.aborted && ok) {
      phase('ready')
      updateControls()
      window.dispatchEvent(new CustomEvent('dh:ready',{detail:next.key}))
    }
  } catch (error) {
    if (!signal.aborted) {
      studio?.clear()
      phase('failed',studio?'模型未能打开，暂看静帧':'三维显示不可用，可切换静帧')
      window.dispatchEvent(new CustomEvent('dh:fallback',{detail:String(error)}))
    }
  }
}

function shotButton(shot:View, index:number) {
  const btn=document.createElement('button')
  btn.type='button'
  btn.dataset.key=shot.key
  const image = new Image()
  image.src='./assets/'+shot.poster
  image.alt=''
  const name = document.createElement('span')
  const count = document.createElement('small')
  count.textContent=String(index+1).padStart(2,'0')
  name.append(count,shot.title)
  const arrow = document.createElementNS('http://www.w3.org/2000/svg','svg')
  arrow.setAttribute('aria-hidden','true')
  const path = document.createElementNS(arrow.namespaceURI,'use')
  path.setAttribute('href','#arrow')
  arrow.append(path)
  btn.append(image,name,arrow)
  return btn
}
el('shots').append(...scenes.map(shotButton))
el('shots').dataset.many=String(scenes.length>3)
el('shots').dataset.compact=String(scenes.length>5)
el('layers').append(...['整体',...study.layers!].map((name,i)=>{
  const btn = document.createElement('button')
  btn.type='button'
  btn.dataset.layer=String(i-1)
  btn.textContent=name
  return btn
}))
el('scope').textContent = scope
if (hasMural) {
  const mark=document.querySelector('.wordmark')!
  const link=document.createElement('a')
  link.className='wordmark'
  link.href='./'
  link.setAttribute('aria-label','返回画中漫游')
  link.append(...mark.childNodes)
  link.querySelector('small')!.textContent='←　返回画中'
  mark.replaceWith(link)
  el('visit').textContent='画外观览'
}
el('shots').addEventListener('click',event=>{
  const id = (event.target as Element).closest('button')?.dataset.key
  const shot = scenes.find(s=>s.key===id)
  if (shot && (shot!==view || getPhase()==='failed')) void select(shot)
},events)
el('layers').addEventListener('click',event=>{
  const index = (event.target as Element).closest('button')?.dataset.layer
  if (index!=null) layer(Number(index))
},events)
el('visit').addEventListener('click',()=>{if (view!==current) void select(current)},events)
el('study').addEventListener('click',()=>{if (view!==study) void select(study)},events)
spread.addEventListener('click',()=>split((opening?.to ?? pose.split)>.5 ? 0:1,true),events)
slider('distance').addEventListener('input',()=>split(slider('distance').valueAsNumber/100),events)
slider('zoom').addEventListener('input',()=>zoom(slider('zoom').valueAsNumber/100),events)
el('near').addEventListener('click',()=>zoom(pose.zoom+.18),events)
el('away').addEventListener('click',()=>zoom(pose.zoom-.18),events)
restore.addEventListener('click',reset,events)
playback.addEventListener('click',()=>toggle(!running),events)
el('retry').addEventListener('click',()=>{viewport.focus(); void select(view)},events)
el('help').addEventListener('click',()=>{toggle(false); guide.showModal()},events)
if (!document.fullscreenEnabled) el('fullscreen').hidden=true
el('fullscreen').addEventListener('click',async()=>{
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await stage.requestFullscreen()
  } catch { el('fullscreen').hidden=true }
},events)
document.addEventListener('fullscreenchange',()=>{
  const full = !!document.fullscreenElement
  icon(el('fullscreen'),full?'close':'expand')
  el('fullscreen').title = full?'退出全屏':'全屏观览'
  el('fullscreen').setAttribute('aria-label',el('fullscreen').title)
},events)

viewport.addEventListener('pointerdown',event=>{
  if (event.button!==0 || getPhase()!=='ready') return
  toggle(false)
  studio?.canvas.focus({preventScroll:true})
  viewport.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY})
},events)
// A swipe belongs to the orbit control. Tell the browser it must not begin a
// page fling, which otherwise consumes the very next tap on a navigation button.
viewport.addEventListener('touchstart',event=>{
  if (getPhase()==='ready' && event.cancelable) event.preventDefault()
},{...events,passive:false})
viewport.addEventListener('pointermove',event=>{
  const prev = pointers.get(event.pointerId)
  if (!prev) return
  const a = event.clientX, b = event.clientY
  if (pointers.size>1) {
    const other = [...pointers].find(([id])=>id!==event.pointerId)![1]
    const baseline = Math.hypot(prev.x-other.x,prev.y-other.y)
    const moved = Math.hypot(a-other.x,b-other.y)
    zoom(pose.zoom + (moved-baseline)*3/viewport.clientWidth)
  } else drag((a-prev.x)/viewport.clientWidth,(b-prev.y)/viewport.clientHeight)
  prev.x=a; prev.y=b
},events)
for (const name of ['pointerup','pointercancel','lostpointercapture'])
  viewport.addEventListener(name,event=>{
    if (pointers.delete((event as PointerEvent).pointerId) && !pointers.size) draw()
  },events)
viewport.addEventListener('wheel',event=>{
  if (getPhase()!=='ready' || event.ctrlKey) return
  event.preventDefault()
  zoom(pose.zoom-clamp(event.deltaY*(event.deltaMode===0 ? .0015:.048),-.28,.28))
},{...events,passive:false})
viewport.addEventListener('dblclick',reset,events)
viewport.addEventListener('keydown',event=>{
  if (getPhase()!=='ready' || event.ctrlKey || event.metaKey || event.altKey) return
  const controls:Record<string,()=>void> = {
    ArrowLeft:()=>drag(.08,0), ArrowRight:()=>drag(-.08,0), ArrowUp:()=>drag(0,.08), ArrowDown:()=>drag(0,-.08),
    Home:reset, '+':()=>zoom(pose.zoom+.15), '=':()=>zoom(pose.zoom+.15), '-':()=>zoom(pose.zoom-.15),
    ' ':()=>toggle(!running)
  }
  if (Object.hasOwn(controls,event.key)) {
    event.preventDefault()
    if (event.key!==' ') toggle(false)
    controls[event.key]()
  }
},events)

const resize = new ResizeObserver(()=>{studio?.resize(); draw()})
resize.observe(viewport)
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) {cancelAnimationFrame(rendered); rendered=0}
  else {last=0; draw()}
},events)

function destroy() {
  if (closed) return
  lifetime.abort()
  loading?.abort()
  cancelAnimationFrame(rendered)
  resize.disconnect()
  pointers.clear()
  running=false
  opening=undefined
  closed=true
  studio?.destroy()
  phase('closed')
}
window.addEventListener('pagehide',e=>{if (!e.persisted) destroy()},events)
export function inspect() {
  return {phase:getPhase(), shot:view.key, pose:{...pose}, running, moving:!!opening,
    ...(studio?.stats()??{bytes:0,triangles:0,geometries:0,textures:0})}
}
export {destroy}
void select(params.get('shot')===study.key?study:current)
