import { WebGLRenderer } from 'three'
import { scenes,shots,assetStem,validQuality,validScene,validShot,
  type ShotId,type SceneId,type Quality,type Level,type UiState,type Pose } from './scenes.js'
import { controls } from './chrome'
import { limit,dolly } from './path'
import { loadWorld,type World } from './world'

export {scenes,shots}
export type {ShotId,SceneId,Quality,Level,Pose,UiState}

export type Engine='auto'|'webgl'|'cpu'
export interface Options {
  assets?:string|URL
  scene?:SceneId
  shot?:ShotId
  quality?:Quality
  weather?:number
  auto?:boolean
  paused?:boolean
  controls?:boolean
  engine?:Engine
}
// A 1x1 temporary canvas keeps the actual presentation canvas unbound until we choose its mode.
// Probe once per document. Neither the GPU identification string nor probe data leave the browser.
let preferred:Exclude<Engine,'auto'>|undefined
function selectEngine(request:Engine='auto'){
  if(request==='cpu'||request==='webgl')return request
  if(request!=='auto')throw new RangeError('Unknown engine')
  if(preferred)return preferred
  const probe=document.createElement('canvas')
  probe.width=probe.height=1
  const gl=probe.getContext('webgl2',{failIfMajorPerformanceCaveat:true,antialias:false})
  if(!gl)return preferred='cpu'
  try{
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    const device=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):''
    return preferred=/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(device)?'cpu':'webgl'
  }finally{gl.getExtension('WEBGL_lose_context')?.loseContext()}
}
const active=new WeakSet<HTMLElement>()
const origin=()=>({x:0,y:0,z:0})
const amount=(x:number)=>Math.max(0,limit(x))

function mount(host:HTMLElement,o:Options) {
  if(!(host instanceof HTMLElement)||active.has(host))throw new TypeError('Expected an unused host element')
  const assets=o.assets===undefined?new URL('./assets/',import.meta.url):new URL(o.assets,document.baseURI)
  if(!assets.pathname.endsWith('/'))assets.pathname+='/'
  if(o.scene!==undefined&&!validScene(o.scene))throw new RangeError('Unknown scene')
  const first=o.shot??scenes[o.scene??'snow'].shots[0]
  if(!validShot(first)||o.scene&&shots[first].scene!==o.scene)throw new RangeError('Mismatched shot and scene')
  const quality=o.quality??'auto'
  if(!validQuality(quality))throw new RangeError('Unknown quality')
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const state:UiState={phase:'loading',shot:first,scene:shots[first].scene,quality,level:'light',
    auto:o.auto??!reduced.matches,paused:o.paused??reduced.matches,weather:amount(o.weather??shots[first].weather)}
  const engine=selectEngine(o.engine)
  const ui=controls(host,o.controls!==false)
  active.add(host)
  const {canvas,poster,stage,container}=ui
  const events=new AbortController(), subscription={signal:events.signal}
  let controller:AbortController|undefined
  let gpu:WebGLRenderer|undefined
  let cpu:CanvasRenderingContext2D|null=null
  let world:World|undefined
  let pose=origin(),base=origin()
  let time=0,track=0,last=0,token=0,frames=0
  let visible=true,lost=false
  let failedPoster=''
  const points=new Map<number,{x:number;y:number}>()
  let drag:{x:number;y:number;gap:number;start:Pose}|undefined
  let notice=0

  const current=()=>{if(state.phase==='destroyed')throw new Error('Viewer already disposed')}
  function stats(){
    const info=gpu?.info
    return { ...state,engine,time,pose:{...pose},milestones:{...world?.milestones},frames,visible:document.visibilityState!=='hidden'&&visible,
      width:canvas.width,height:canvas.height,bytes:world?.bytes??0,
      calls:world?world.software?.calls??info?.render.calls??0:0,triangles:world?world.software?.triangles??info?.render.triangles??0:0,
      raster:world?.software?{...world.software}:undefined,
      geometries:info?.memory.geometries??0,textures:info?.memory.textures??0,programs:info?.programs?.length??0 }
  }
  const broadcast=()=>host.dispatchEvent(new CustomEvent('gz:state',{detail:stats()}))
  function update(){
    ui.update(state)
    if(state.phase==='fallback'&&failedPoster===poster.src)ui.message.textContent='场景暂不可用'
    broadcast()
  }
  function choose():Level {
    if(state.quality!=='auto')return state.quality
    const connection=(navigator as Navigator&{connection?:{saveData:boolean}}).connection
    return engine==='cpu'||connection?.saveData||stage.clientWidth<=690||(navigator.hardwareConcurrency||8)<=4?'light':'standard'
  }
  function fit(){
    if(!gpu&&!cpu)return
    const light=state.level==='light'
    const width=Math.max(16,Math.round(Math.min(light?896:1792,stage.clientWidth*Math.min(devicePixelRatio,light?1.45:1.8))/16)*16)
    if(canvas.width!==width||canvas.height!==width*9/16){
      if(gpu)gpu.setSize(width,width*9/16,false)
      else {canvas.width=width;canvas.height=width*9/16}
    }
  }
  function stop(){
    if(token)cancelAnimationFrame(token)
    token=0
    last=0
  }
  function clear(){
    stop()
    for(const id of points.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    points.clear()
    drag=undefined
    world?.dispose()
    world=undefined
    gpu?.renderLists.dispose()
  }
  function fail(error:unknown){
    controller?.abort()
    clear()
    state.phase='fallback'
    update()
    host.dispatchEvent(new CustomEvent('gz:error',{detail:{error,shot:state.shot}}))
  }
  function draw(){
    if(!world||lost)return
    try{
      world.frame(time,state.weather,pose,!state.auto)
      ++frames
    }catch(e){fail(e)}
  }
  function schedule(){
    if(!token&&world&&!lost&&state.phase==='ready'&&!state.paused&&visible&&!document.hidden)
      token=requestAnimationFrame(tick)
  }
  function tick(now:number) {
    token=0
    const dt=last?Math.max(0,(now-last)/1000):0
    last=now
    time+=dt
    if(state.auto)pose=dolly(state.shot,track+=dt,base)
    draw()
    schedule()
  }
  function watch(){
    if(document.hidden||!visible)stop()
    else schedule()
  }
  const size=new ResizeObserver(()=>{fit();draw()})
  size.observe(stage)
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;watch()})
  observer.observe(stage)
  document.addEventListener('visibilitychange',watch,subscription)
  document.addEventListener('fullscreenchange',ui.fullState,subscription)
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    lost=true
    fail(new Error('WebGL context lost'))
  },subscription)
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false
    // Three resets its own capabilities in its listener on the same event.
    queueMicrotask(()=>{if(state.phase==='fallback')void load(state.shot)})
  },subscription)
  poster.addEventListener('error',()=>{
    failedPoster=poster.src
    if(state.phase==='fallback')ui.message.textContent='场景暂不可用'
  },subscription)
  poster.addEventListener('load',()=>{failedPoster=''},subscription)

  async function load(id:ShotId):Promise<boolean> {
    current()
    if(!validShot(id))throw new RangeError('Unknown shot')
    controller?.abort()
    const task=controller=new AbortController()
    clear()
    if(state.shot!==id){
      state.shot=id
      state.scene=shots[id].scene
      state.weather=shots[id].weather
      pose=origin()
      time=0
    }
    frames=0
    state.level=choose()
    state.phase='loading'
    ui.progress.value=0
    base={...pose}
    track=0
    const src=new URL(assetStem(id)+'.webp',assets).href
    if(poster.src!==src||failedPoster===src){failedPoster='';poster.src=src}
    update()
    if(task.signal.aborted)return false
    try{
      if(lost)throw new Error('WebGL unavailable')
      if(engine==='cpu'){
        cpu??=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
        if(!cpu)throw new Error('Image buffer unavailable')
      }else if(!gpu){
        const antialias=state.level==='standard'
        const context=canvas.getContext('webgl2',{alpha:false,antialias,stencil:false,powerPreference:'high-performance'})
        if(!context)throw new Error('WebGL 2 unavailable')
        gpu=new WebGLRenderer({canvas,context,alpha:false,antialias})
      }
      fit()
      const made=await loadWorld((gpu??cpu)!,assets,id,state.level,task.signal,v=>{ui.progress.value=v})
      if(task.signal.aborted){made.dispose();return false}
      world=made
      draw()
      if(task.signal.aborted)return false
      state.phase='ready'
      ui.progress.value=1
      schedule()
      update()
      return !task.signal.aborted
    }catch(e){
      if(!task.signal.aborted)fail(e)
      return false
    }
  }
  function setScene(id:SceneId){
    current()
    if(!validScene(id))throw new RangeError('Unknown scene')
    return setShot(state.scene===id?state.shot:scenes[id].shots[0])
  }
  function setShot(id:ShotId):Promise<boolean>{
    current()
    if(!validShot(id))throw new RangeError('Unknown shot')
    return state.shot===id&&state.phase==='ready'?Promise.resolve(true):load(id)
  }
  function setQuality(q:Quality){
    current()
    if(!validQuality(q))throw new RangeError('Unknown quality')
    state.quality=q
    if(state.level!==choose()||state.phase!=='ready')return load(state.shot)
    update()
    return Promise.resolve(true)
  }
  function setWeather(value:number){current();state.weather=amount(value);draw();update()}
  function pause(){current();state.paused=true;stop();update()}
  function resume(){current();state.paused=false;schedule();update()}
  function setAuto(on:boolean){
    current()
    state.auto=!!on
    track=0
    base={...pose}
    update()
  }
  function setPose(p:Pose){
    current()
    pose={x:limit(p.x),y:limit(p.y),z:limit(p.z)}
    state.auto=false
    draw()
    update()
  }
  /** Sample live effects at the supplied time. If auto is enabled, its path also starts at zero. */
  function seek(seconds:number){
    current()
    if(!Number.isFinite(seconds)||seconds<0)throw new RangeError('Time must be finite and non-negative')
    time=seconds
    last=0
    if(state.auto)pose=dolly(state.shot,track=seconds,base)
    draw()
    update()
  }
  function reset(){setPose(origin())}
  function destroy(){
    if(state.phase==='destroyed')return
    events.abort()
    controller?.abort()
    size.disconnect()
    observer.disconnect()
    clear()
    clearTimeout(notice)
    gpu?.dispose()
    gpu?.forceContextLoss()
    gpu=undefined
    cpu=null
    poster.removeAttribute('src')
    container.remove()
    active.delete(host)
    state.phase='destroyed'
    broadcast()
  }

  function toggle(){if(state.paused)resume();else pause()}
  function fullscreen(){
    current()
    return document.fullscreenElement===container?document.exitFullscreen():container.requestFullscreen()
  }
  ui.full.addEventListener('click',()=>{
    fullscreen().catch(()=>{
      ui.notice.textContent='浏览器未允许全屏'
      clearTimeout(notice)
      notice=window.setTimeout(()=>ui.notice.textContent='',3200)
    })
  },subscription)
  for(const {id,tab} of ui.tabs)tab.addEventListener('click',()=>void setScene(id),subscription)
  for(const {id,tab} of ui.lenses)tab.addEventListener('click',()=>void setShot(id),subscription)
  ui.play.addEventListener('click',toggle,subscription)
  ui.auto.addEventListener('click',()=>{setAuto(!state.auto);if(state.auto&&state.paused)resume()},subscription)
  ui.home.addEventListener('click',reset,subscription)
  ui.retry.addEventListener('click',()=>void load(state.shot),subscription)
  ui.quality.addEventListener('change',()=>void setQuality(ui.quality.value as Quality),subscription)
  ui.weather.addEventListener('input',()=>setWeather(ui.weather.valueAsNumber/100),subscription)
  canvas.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const p={...pose},speed=e.shiftKey?.32:.12
    switch(e.key) {
      case 'ArrowRight':p.x+=speed;break
      case 'ArrowLeft':p.x-=speed;break
      case 'ArrowUp':p.y+=speed;break
      case 'ArrowDown':p.y-=speed;break
      case '=':case '+':p.z-=speed;break
      case '-':p.z+=speed;break
      case ' ':e.preventDefault();toggle();return
      case 'Home':e.preventDefault();reset();return
      default:return
    }
    e.preventDefault()
    setPose(p)
  },subscription)
  function fingers(){
    const [a,b]=points.values()
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,gap:0}
  }
  function lift(e:PointerEvent){
    if(!points.delete(e.pointerId))return
    drag=points.size?{...fingers(),start:{...pose}}:undefined
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||state.phase!=='ready'||points.size>=2)return
    if(points.size&&e.pointerType!=='touch')return
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    drag={...fingers(),start:{...pose}}
  },subscription)
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!points.has(e.pointerId))return
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const pos=fingers()
    const dx=(pos.x-drag.x)/canvas.clientWidth
    const dy=(pos.y-drag.y)/canvas.clientHeight
    const zoom=(pos.gap-drag.gap)/canvas.clientWidth
    if([dx,dy,zoom].every(Number.isFinite))
      setPose({x:drag.start.x-dx*3.4,y:drag.start.y+dy*2.8,z:drag.start.z-zoom*2.48})
  },subscription)
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
    canvas.addEventListener(event,lift,subscription)
  canvas.addEventListener('dblclick',reset,subscription)
  reduced.addEventListener('change',e=>{if(e.matches){setAuto(false);pause()}},subscription)
  const ready=load(first)
  return {ready,setScene,setShot,setQuality,setWeather,pause,resume,setAuto,setPose,seek,reset,fullscreen,
          retry:()=>load(state.shot),getState:stats,destroy}
}
type Mounted=ReturnType<typeof mount>
export type Viewer=Mounted
// A host application may retain the public handle long after unmounting. Keep no reference
// from that handle to the old DOM subtree, Three renderer or per-world Wasm heap.
function handle(instance:Mounted|undefined):Viewer{
  const ready=instance!.ready
  let last:ReturnType<Mounted['getState']>|undefined
  function live(){
    if(!instance)throw new Error('Viewer already disposed')
    return instance
  }
  function destroy(){
    if(!instance)return
    const previous=instance
    previous.destroy()
    last=previous.getState()
    instance=undefined
  }
  return {
    ready,destroy,
    getState:()=>instance?instance.getState():structuredClone(last!),
    setShot:shot=>live().setShot(shot),setScene:scene=>live().setScene(scene),setQuality:q=>live().setQuality(q),
    setWeather:value=>live().setWeather(value),setAuto:on=>live().setAuto(on),setPose:p=>live().setPose(p),
    seek:t=>live().seek(t),reset:()=>live().reset(),pause:()=>live().pause(),resume:()=>live().resume(),retry:()=>live().retry(),
    fullscreen:()=>live().fullscreen()
  }
}

/** Mount immediately. Await .ready or any async switch to observe its first drawn frame. */
export function initialize(host:HTMLElement,o:Options={}):Viewer{
  return handle(mount(host,o))
}
