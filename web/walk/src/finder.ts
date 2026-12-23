import {clamp} from './places'
import {icon} from './icons'
import type {Frame,View} from './renderer'

type Hooks={available:()=>boolean;exit:()=>void;take:(canvas:HTMLCanvasElement)=>void;fail:()=>void}
type Touch={x:number;y:number}
const key='data-lens'
const tool=(id:string,name:string,sign=id,attrs='')=>
  `<button ${key}="${id}" title="${name}" aria-label="${name}" ${attrs}>${icon(sign)}</button>`

/** All handlers live for a single sitting, including the two-finger gesture. */
export function finder(el:HTMLElement,view:View,title:string,hooks:Hooks){
  const controller=new AbortController(),{signal}=controller
  const points=new Map<number,Touch>()
  const f:Frame={x:0,y:0,width:0,height:0,yaw:0,pitch:0,zoom:1,figure:view.figureVisible()}
  const coarse=matchMedia('(pointer:coarse)').matches
  el.innerHTML=`<div class="lens-top">
    ${tool('exit','退出取景','close')}
    <div><strong>${title}</strong><span>取景留影</span></div>
    ${tool('grid','构图线','grid','aria-pressed="false"')}
  </div>
  <div class="frame-area"><div class="opening"><span></span><small class="exposing" role="status"></small></div></div>
  <div class="camera-tools">
    <p>${coarse?'拖动取景 · 双指变焦':'拖动取景 · 滚轮变焦 · 空格拍下'}</p>
    <div class="zoom">${tool('minus','缩小')}<output aria-label="倍率">1.0×</output>${tool('plus','放大')}</div>
    <div class="shutter-row">
      <button data-lens="reset" aria-label="重置构图">${icon('replay')}<span>复位</span></button>
      <button data-lens="snap" aria-label="拍下此景" title="拍下此景"><i></i></button>
      <button data-lens="figure" aria-label="旅人入镜" aria-pressed="${f.figure}" ${f.figure?'':'disabled title="跟随视角可拍下旅人"'}>${icon('person')}<span>旅人</span></button>
    </div>
  </div>`
  el.hidden=false
  const area=el.querySelector<HTMLElement>('.frame-area')!,opening=el.querySelector<HTMLElement>('.opening')!
  const value=el.querySelector('output')!
  const get=(name:string)=>el.querySelector<HTMLButtonElement>(`[data-lens="${name}"]`)!
  const notice=el.querySelector<HTMLElement>('.exposing')!
  let raf=0,paused=false,printing=false,sitting=0
  function setBusy(busy:boolean){
    printing=busy
    el.setAttribute('aria-busy',String(busy))
    notice.textContent=busy?'正在留影…':''
    for(const item of el.querySelectorAll<HTMLButtonElement>('button:not([data-lens=exit])')){
      if(busy&&item.disabled)item.dataset.keepDisabled=''
      item.disabled=busy||item.hasAttribute('data-keep-disabled')
      if(!busy)delete item.dataset.keepDisabled
    }
  }
  function paint(){
    raf=0
    if(signal.aborted||!hooks.available()||paused||printing)return
    try{view.photograph(f)}catch{hooks.fail()}
  }
  function schedule(){
    if(!raf)raf=requestAnimationFrame(paint)
  }
  function layout(){
    const r=area.getBoundingClientRect(),parent=el.getBoundingClientRect()
    // Keep the crop and its projection together if a rotation lands
    // between the shutter press and the next animation frame.
    f.viewport={width:parent.width,height:parent.height}
    const ratio=r.width>r.height?1.5:.75
    const w=Math.min(r.width,r.height*ratio),h=w/ratio
    f.width=w;f.height=h;f.x=r.x-parent.x+(r.width-w)/2;f.y=r.y-parent.y+(r.height-h)/2
    opening.style.width=w+'px';opening.style.height=h+'px'
    schedule()
  }
  function magnify(zoom:number){
    f.zoom=clamp(zoom,.8,2.6)
    value.textContent=f.zoom.toFixed(1)+'×'
    get('plus').disabled=f.zoom>=2.599
    get('minus').disabled=f.zoom<=.801
    schedule()
  }
  function pose(x:number,y:number){
    f.yaw+=x;f.pitch=clamp(f.pitch+y,-1.42,1.42)
    schedule()
  }
  async function shoot(){
    if(!f.width||!f.height||printing)return
    points.clear()
    const id=++sitting,frame={...f}
    setBusy(true)
    try{
      // Present the shutter feedback before submitting the high-resolution
      // pass. Otherwise the GPU may block the acknowledgement behind it.
      await new Promise<void>(ready=>requestAnimationFrame(()=>requestAnimationFrame(()=>ready())))
      if(signal.aborted||id!==sitting)return
      if(!hooks.available()||paused){setBusy(false);return}
      const picture=await view.photograph(frame,true)
      if(signal.aborted||id!==sitting)return
      setBusy(false)
      if(hooks.available()&&!paused)hooks.take(picture)
    }catch{
      if(signal.aborted||id!==sitting)return
      setBusy(false)
      if(hooks.available()&&!paused)hooks.fail()
    }
  }
  function perform(id:string){
    if(!hooks.available()||paused||printing&&id!=='exit')return
    switch(id){
      case 'exit':hooks.exit();return
      case 'grid':get('grid').setAttribute('aria-pressed',String(opening.classList.toggle('lined')));return
      case 'figure':if(!view.figureVisible())return
        f.figure=!f.figure;get('figure').setAttribute('aria-pressed',String(f.figure));schedule();return
      case 'reset':f.yaw=f.pitch=0;magnify(1);return
      case 'minus':magnify(f.zoom-.2);return
      case 'plus':magnify(f.zoom+.2);return
      case 'snap':void shoot();return
    }
  }
  el.addEventListener('click',e=>{
    if(e.target instanceof Element){
      const id=e.target.closest('button')?.dataset.lens
      if(id)perform(id)
    }
  },{signal})
  el.addEventListener('wheel',e=>{if(!printing&&hooks.available()){e.preventDefault();magnify(f.zoom*Math.exp(-e.deltaY*.0016))}},{passive:false,signal})
  const separation=()=>{
    const [a,b]=points.values()
    return Math.max(6,Math.hypot(a.x-b.x,a.y-b.y))
  }
  el.addEventListener('pointerdown',e=>{
    if(printing||!hooks.available()||e.button!==0||points.size>=2||(e.target instanceof Element&&e.target.closest('button')))return
    e.preventDefault()
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    el.setPointerCapture(e.pointerId)
  },{signal})
  el.addEventListener('pointermove',e=>{
    const p=points.get(e.pointerId)
    if(!p||!hooks.available())return
    const old=points.size===2?separation():0
    const dx=p.x-e.clientX,dy=p.y-e.clientY
    p.x=e.clientX;p.y=e.clientY
    if(old)magnify(f.zoom*separation()/old)
    else{
      const rate=1.16/(f.zoom*f.height)
      pose(dx*rate,dy*rate)
    }
  },{signal})
  const release=(e:PointerEvent)=>{points.delete(e.pointerId)}
  el.addEventListener('pointerup',release,{signal})
  el.addEventListener('pointercancel',release,{signal})
  el.addEventListener('lostpointercapture',release,{signal})
  window.addEventListener('keydown',e=>{
    if(!hooks.available()||e.ctrlKey||e.metaKey||e.altKey)return
    if(printing&&!['Escape','KeyP'].includes(e.code))return
    const speed=.045/f.zoom
    if(e.code==='ArrowRight')pose(speed,0)
    else if(e.code==='ArrowLeft')pose(-speed,0)
    else if(e.code==='ArrowUp')pose(0,-speed)
    else if(e.code==='ArrowDown')pose(0,speed)
    else if(['Equal','NumpadAdd'].includes(e.code))perform('plus')
    else if(['Minus','NumpadSubtract'].includes(e.code))perform('minus')
    else if(['Escape','KeyP'].includes(e.code)){if(!e.repeat)perform('exit')}
    else if(e.code==='Space'||e.code==='Enter'){
      if(e.target instanceof Element&&e.target.closest('button'))return
      if(!e.repeat)perform('snap')
    }else return
    e.preventDefault()
  },{signal})
  const observer=new ResizeObserver(layout)
  observer.observe(area)
  layout();el.focus({preventScroll:true})
  return {
    refresh(){layout();el.focus({preventScroll:true})},
    pause(state:boolean){
      paused=state;points.clear()
      if(paused&&printing){sitting++;setBusy(false)}
      if(!paused)layout()
    },
    dispose(){
      controller.abort();observer.disconnect();cancelAnimationFrame(raf)
      el.removeAttribute('aria-busy');el.replaceChildren();el.hidden=true
    }
  }
}
