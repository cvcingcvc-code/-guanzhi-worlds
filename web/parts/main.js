import {book} from './notes.js'
const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const canvas=$('canvas'),view=$('#viewer'),poster=$('#poster'),loading=$('#load')
const slider=$('#timeline'),play=$('#playback'),root=document.body
const params=new URL(location.href).searchParams
function preferred(){
  const mode=params.get('quality')
  if(['cpu','webgl'].includes(mode))return mode
  const probe=document.createElement('canvas')
  const gl=probe.getContext('webgl2')
  if(!gl)return 'cpu'
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const renderer=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):''
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return /SwiftShader|llvmpipe|software|lavapipe/i.test(renderer)?'cpu':'webgl'
}
const route=preferred()
const panels=all('.sheet button,#timeline,#together')
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const live=new Map()
const label=(el,v)=>el.setAttribute('aria-pressed',String(v))
const normal=s=>s.replace(/^\d+\s*·?\s*/,'')
let key,rig,stage,library,selected=null,moving=0,direction=1,frame=7,mode='color'
let generation=0,drawRequest=0,settle=0,last=0,active=false,firstTouch=null
$('#return').hidden=params.get('from')!=='folio'
$('#folio').hidden=!$('#return').hidden
const help=matchMedia('(pointer: coarse)').matches?'单指旋转 · 双指缩放':'拖动旋转 · 滚轮缩放'
const message=txt=>$('#hint span').textContent=txt
const face=$('#face')
const frontYaw=()=>key==='bay'?0:Math.PI/2
const headOn=()=>stage?.pitch===0&&stage.yaw===frontYaw()
const notify=()=>{
  const action=headOn()?'转到背面':'转到正面'
  if(face.title!==action){
    face.title=action
    face.setAttribute('aria-label',action)
  }
  root.dataset.view=JSON.stringify({
  key,frame,selected,mode,moving,yaw:stage?.yaw,pitch:stage?.pitch,zoom:stage?.zoom,
  panX:stage?.panX,panY:stage?.panY,width:canvas.width,height:canvas.height
})}
function toggle(enabled){
  for(const el of [...panels,...all('#families button')])el.disabled=!enabled
  canvas.tabIndex=enabled?0:-1
}
function list(){
  const data=book[key]
  document.title=data.name+' · 构件拆装 | 观止·山河'
  $('#world').textContent=data.world
  $('#page').textContent=data.chapter
  $('#scene').textContent=data.label
  $('#families').replaceChildren(...data.layers.map(([name],index)=>{
    const li=document.createElement('li')
    const b=document.createElement('button')
    b.type='button'
    b.innerHTML='<i aria-hidden="true"></i><span></span><svg aria-hidden="true"><use href="#arr"/></svg>'
    b.querySelector('i').textContent=String(index+1).padStart(2,'0')
    b.querySelector('span').textContent=name
    b.onclick=()=>focusLayer(selected===index?null:index)
    li.append(b)
    return li
  }))
  for(const el of all('nav button'))label(el,el.dataset.id===key)
}
function text(){
  const data=book[key],pair=data.layers[selected]??[data.name,data.summary]
  $('#title').textContent=pair[0]
  $('#title').classList.toggle('long',pair[0].length>5)
  $('#story').textContent=pair[1]
  label($('#together'),selected===null)
  all('#families button').forEach((el,i)=>label(el,selected===i))
  for(const el of all('.motion > *'))el.hidden=el.id==='assembled'?selected===null:selected!==null
}
function handle(){
  const v=clamp(frame,7,42)
  const value=(v-7)/35*100
  slider.value=String(v)
  slider.setAttribute('aria-valuetext',v===7?'合拢':v===42?'展开':'分开 '+Math.round(value)+'%')
  slider.style.setProperty('--pct',value+'%')
  play.querySelector('span').textContent=moving?'暂停':direction>0?'拆开':'合拢'
  play.querySelector('use').setAttribute('href',moving?'#pause':'#play')
}
function surface(finish){
  mode=finish
  for(const el of all('[data-finish]'))label(el,el.dataset.finish===mode)
  if(active){stage.show(mode);paint()}
}
function stop(){
  last=0
  moving=0
  handle()
}
function focusLayer(index){
  if(!active)return
  selected=index
  stop()
  stage.reset()
  text()
  paint()
  if(view.getBoundingClientRect().top<0)$('.sheet').scrollIntoView({block:'start',behavior:'instant'})
}
function paint(travel=false){
  if(!active)return
  if(travel){
    clearTimeout(settle)
    settle=setTimeout(()=>{settle=0;paint()},185)
  }
  if(!drawRequest)drawRequest=requestAnimationFrame(draw)
}
function draw(now){
  drawRequest=0
  if(!active)return
  if(moving){
    // Bound each step on weak renderers so playback cannot jump straight to the end.
    if(last)frame=clamp(frame+moving*Math.min(2,(now-last)*.024),7,42)
    last=now
    if((moving>0&&frame===42)||(moving<0&&frame===7)){
      direction=-moving
      stop()
    }
    handle()
  }
  const w=view.clientWidth,h=view.clientHeight
  if(!w||!h)return
  size=w+'×'+h
  const travel=moving||settle
  const soft=!!stage.software
  const density=soft ? (Math.min(w,h)<420?3:2) : Math.max(1.5,Math.min(devicePixelRatio,2))
  const budget=travel ? 385000 : soft ? 2210000 : 1280000
  const ratio=Math.min(travel?1:density,Math.sqrt(budget/(w*h)))
  stage.travel=!!travel
  stage.resize(w*ratio,h*ratio)
  stage.draw(frame,selected)
  notify()
  if(moving)paint()
}
function animate(){
  if(!active||selected!==null)return
  if(moving){stop();paint();return}
  if(direction===1&&frame>=42)direction=-1
  if(direction===-1&&frame<=7)direction=1
  last=0
  moving=direction
  handle()
  paint()
}
function detach(){
  active=false
  clearTimeout(settle)
  cancelAnimationFrame(drawRequest)
  settle=drawRequest=0
  live.clear()
  firstTouch=null
  if(rig){library.releaseStudy(rig);rig=null}
}
function fallback(why){
  generation++
  detach()
  stop()
  selected=null
  text()
  toggle(false)
  poster.alt=book[key].name+'的拆解静帧'
  poster.src=book[key].poster
  poster.hidden=false
  canvas.hidden=loading.hidden=true
  message(why+'，展示拆解静帧')
  root.dataset.state='poster'
  notify()
}
async function install(id,force=false){
  if(id===key&&!force)return
  const ticket=++generation
  detach()
  key=id
  stop()
  // On tall screens the short side-on hull leaves most of the page empty.
  frame=id==='boat'&&view.clientHeight>=view.clientWidth*.84?42:7
  selected=null
  direction=frame===42?-1:1
  list()
  text()
  handle()
  surface('color')
  toggle(false)
  poster.hidden=true
  loading.hidden=canvas.hidden=false
  canvas.style.visibility='hidden'
  message(help)
  root.dataset.state='loading'
  const url=new URL(location.href)
  url.searchParams.set('study',id)
  history.replaceState(null,'',url)
  if(route==='webgl'&&!canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})){
    fallback('无 WebGL 2')
    return
  }
  try{
    library??=await import('./stage.js')
    if(ticket!==generation)return
    const [result,cache]=await Promise.all([
      library.fetchStudy('./assets/'+id+'.glb'),
      stage?null:library.studioCache('./assets/studio.bin')
    ])
    if(ticket!==generation){library.releaseStudy(result);cache?.dispose();return}
    if(!stage){
      let cpu
      if(route==='cpu'&&cache)cpu=await library.software(canvas,cache)
      if(ticket!==generation){library.releaseStudy(result);cache?.dispose();cpu?.dispose();return}
      stage=new library.Stage(canvas,cache,cpu)
      root.dataset.engine=cpu?'cpu':'webgl'
    }
    rig=result
    const names=book[id].layers
    if(rig.layers.length!==names.length||rig.layers.some((n,i)=>normal(n.userData.label)!==names[i][0])){
      throw Error('Layer labels disagree')
    }
    stage.install(rig)
    // Let the layout settle and coalesce a duplicate first ResizeObserver draw.
    active=true
    draw(performance.now())
    loading.hidden=true
    canvas.style.visibility='visible'
    toggle(true)
    root.dataset.state='ready'
  }catch(error){
    if(ticket===generation){console.warn(error);fallback('模型未能打开')}
  }
}

function rotate(dx,dy){
  stage.yaw-=dx
  stage.pitch=clamp(stage.pitch+dy,-1.53,1.53)
}
function pan(dx,dy){
  stage.panX=clamp(stage.panX-2*dx/view.clientWidth,-1.1*stage.zoom,1.1*stage.zoom)
  stage.panY=clamp(stage.panY+2*dy/view.clientHeight,-1.1*stage.zoom,1.1*stage.zoom)
}
function zoom(factor){
  const before=stage.zoom
  stage.zoom=clamp(stage.zoom*factor,.52,5)
  stage.panX*=stage.zoom/before
  stage.panY*=stage.zoom/before
  pan(0,0)
}
function fingers(){
  const [a,b]=live.values()
  if(!a)return null
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.max(3,Math.hypot(a.x-b.x,a.y-b.y))}:a
}
canvas.onpointerdown=e=>{
  if(!active||live.size>=2)return
  canvas.setPointerCapture(e.pointerId)
  live.set(e.pointerId,{x:e.clientX,y:e.clientY})
  firstTouch=fingers()
}
canvas.onpointermove=e=>{
  if(!active||!live.has(e.pointerId)||!firstTouch)return
  live.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const next=fingers(),dx=next.x-firstTouch.x,dy=next.y-firstTouch.y
  if(next.gap||e.shiftKey||e.buttons===2)pan(dx,dy)
  else rotate(dx*.009,dy*.008)
  if(next.gap&&firstTouch.gap)zoom(next.gap/firstTouch.gap)
  firstTouch=next
  paint(true)
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  live.delete(e.pointerId)
  firstTouch=fingers()
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.addEventListener('wheel',e=>{
  if(!active)return
  e.preventDefault()
  zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?18:1),-180,180)*.0022))
  paint(true)
},{passive:false})
canvas.onkeydown=e=>{
  if(!active||e.ctrlKey||e.metaKey||e.altKey)return
  const ar={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(ar)e.shiftKey?pan(ar[0]*24,ar[1]*24):rotate(ar[0]*.14,-ar[1]*.12)
  else if(e.key==='+'||e.key==='=')zoom(1.16)
  else if(e.key==='-')zoom(1/1.16)
  else if(e.key.toLowerCase()==='r')stage.reset()
  else if(e.key===' ')animate()
  else if(e.key==='Escape')focusLayer(null)
  else return
  e.preventDefault()
  paint(e.repeat)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('图形上下文中断')})
canvas.addEventListener('webglcontextrestored',()=>{stage?.dispose();stage=null;install(key,true)})
$('#reset').onclick=()=>{stage.reset();paint()}
face.onclick=()=>{
  const yaw=frontYaw()+(headOn()?Math.PI:0)
  stage.reset()
  stage.yaw=yaw
  stage.pitch=0
  paint()
}
$('#plus').onclick=()=>{zoom(1.25);paint()}
$('#minus').onclick=()=>{zoom(.8);paint()}
$('#assembled').onclick=$('#together').onclick=()=>focusLayer(null)
for(const el of all('nav button'))el.onclick=()=>install(el.dataset.id)
for(const el of all('[data-finish]'))el.onclick=()=>surface(el.dataset.finish)
slider.oninput=()=>{
  frame=Number(slider.value)
  direction=frame===42?-1:1
  stop()
  paint(true)
}
play.onclick=animate
document.addEventListener('visibilitychange',()=>{last=0})
let size=''
const observer=new ResizeObserver(()=>{
  const actual=view.clientWidth+'×'+view.clientHeight
  if(size!==actual){size=actual;paint()}
})
observer.observe(view)
install(params.get('study')==='boat'?'boat':'bay')
