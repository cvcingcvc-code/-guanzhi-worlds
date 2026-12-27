import {headerTaps} from './head-touch'
import {clamp} from './places'

type Actions={
  allowed:()=>boolean;turn:(dx:number,dy:number)=>void;tap:(x:number,y:number)=>void;
  zoom:(amount:number)=>boolean; action:(name:string)=>void; manual:()=>void; step:(lateOnly?:boolean)=>void
}
const shortcuts:Record<string,string>={
  KeyP:'camera',KeyB:'board',KeyV:'eyes',KeyE:'interact',Space:'interact',KeyM:'atlas',KeyJ:'journal',
  KeyH:'options',KeyI:'quiet',Digit0:'zoom-reset',Escape:'cancel',KeyF:'fullscreen'
}
const moves=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
export function controls(game:HTMLElement,actions:Actions){
  const head=game.querySelector<HTMLElement>('#head')
  if(head)headerTaps(head,actions.allowed)
  const buttons=new Set<string>()
  const stick=game.querySelector<HTMLElement>('#stick')!,nub=game.querySelector<HTMLElement>('#nub')!,
    stage=game.querySelector<HTMLElement>('#stage')!
  // Only contacts that started on the scene belong to the camera. An independent
  // thumb can remain on the movement stick throughout a look or a pinch.
  const fingers=new Map<number,{x:number;y:number}>()
  let look:number|undefined,joystick:number|undefined
  let spread=0,ignoreTap=false
  const gap=()=>{
    const [u,v]=fingers.values()
    return Math.hypot(u.x-v.x,u.y-v.y)
  }
  let dx=0,dz=0,px=0,py=0,total=0
  let start=0,ax=0,ay=0
  const isButton=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('button,a,summary,dialog')
  // A held control can otherwise lose most of a gentle push when the
  // compositor withholds animation frames. This never requests a draw or
  // accumulates missed time. Keep a single watchdog for all input sources.
  let sample:number|undefined
  function releaseSample(){
    if(sample!==undefined)window.clearInterval(sample)
    sample=undefined
  }
  function watch(){
    if(!dx&&!dz&&!moves.some(key=>buttons.has(key))&&!buttons.has('KeyQ')&&!buttons.has('KeyR')){
      releaseSample();return
    }
    if(sample===undefined)sample=window.setInterval(()=>{
      if(actions.allowed())actions.step(true)
      else reset()
    },110)
  }
  function reset(){
    releaseSample()
    fingers.clear();spread=0;ignoreTap=true
    look=joystick=undefined;dx=dz=0
    buttons.clear()
    nub.style.transform=''
    stick.classList.remove('held')
  }
  function lever(e:PointerEvent){
    actions.step()
    const bounds=stick.getBoundingClientRect()
    const x=e.clientX-bounds.left-bounds.width/2,y=e.clientY-bounds.top-bounds.height/2
    const max=bounds.width*.286,mag=Math.hypot(x,y)
    const lim=Math.max(max,mag)
    dx=mag<4?0:x/lim;dz=mag<4?0:-y/lim
    nub.style.transform=`translate(${max*dx}px,${-max*dz}px)`
    if(dx||dz)actions.manual()
    watch()
  }
  stick.onpointerdown=e=>{
    if(!actions.allowed()||joystick!==undefined)return
    joystick=e.pointerId
    stick.setPointerCapture(e.pointerId);stick.classList.add('held')
    lever(e);e.preventDefault()
  }
  stick.onpointermove=e=>{if(e.pointerId===joystick)lever(e)}
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=(e:PointerEvent)=>{
    if(e.pointerId===joystick){
      actions.step();joystick=undefined;nub.style.transform='';dx=dz=0
      stick.classList.remove('held');watch()
    }
  }
  stage.onpointerdown=e=>{
    if(!actions.allowed()||fingers.size>=2||isButton(e.target)||e.button!==0)return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    stage.setPointerCapture(e.pointerId)
    if(fingers.size===2){
      ignoreTap=true;spread=gap();e.preventDefault();return
    }
    look=e.pointerId;ignoreTap=false
    ax=px=e.clientX;ay=py=e.clientY;total=0;start=performance.now()
    game.focus({preventScroll:true})
    e.preventDefault()
  }
  stage.onpointermove=e=>{
    const finger=fingers.get(e.pointerId)
    if(!actions.allowed()||!finger)return
    finger.x=e.clientX;finger.y=e.clientY
    if(fingers.size===2){
      const now=gap()
      if(Math.min(now,spread)>12)actions.zoom(now/spread)
      spread=now;return
    }
    if(look!==e.pointerId)return
    total=Math.max(total,Math.hypot(e.clientX-ax,e.clientY-ay))
    if(total>5){
      const rate=clamp(3.6/stage.clientWidth,.0034,.0079)
      actions.turn((px-e.clientX)*rate,(py-e.clientY)*rate*.75)
      px=e.clientX;py=e.clientY
    }
  }
  function release(e:PointerEvent){
    if(!fingers.delete(e.pointerId))return
    const first=fingers.entries().next().value
    if(first){
      look=first[0];ax=px=first[1].x;ay=py=first[1].y
      total=0;spread=0;ignoreTap=true;return
    }
    look=undefined
    if(!actions.allowed()||e.type!=='pointerup'||ignoreTap||joystick!==undefined||
      total>5||Math.hypot(e.clientX-ax,e.clientY-ay)>6||performance.now()-start>640)return
    const r=game.getBoundingClientRect()
    actions.tap(e.clientX-r.left,e.clientY-r.top)
  }
  stage.onpointerup=stage.onlostpointercapture=stage.onpointercancel=release
  stage.addEventListener('wheel',e=>{
    if(!actions.allowed()||e.altKey||e.metaKey||isButton(e.target))return
    const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1)
    if(actions.zoom(Math.exp(clamp(-dy*(e.ctrlKey?.005:.00155),-.33,.33))))e.preventDefault()
  },{passive:false})
  stage.oncontextmenu=e=>e.preventDefault()
  window.addEventListener('keydown',e=>{
    if(!actions.allowed()||e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.code
    if(key==='Space'&&isButton(e.target))return
    if(key==='Equal'||key==='Minus'){
      if(actions.zoom(key==='Equal'?1.12:1/1.12))e.preventDefault()
      return
    }
    if(key in shortcuts){
      e.preventDefault();if(!e.repeat)actions.action(shortcuts[key]);return
    }
    if(moves.includes(key)||['ShiftLeft','ShiftRight','KeyQ','KeyR'].includes(key)){
      e.preventDefault();actions.step();buttons.add(key)
      if(moves.includes(key))actions.manual()
      watch()
    }
  })
  window.addEventListener('keyup',e=>{
    if(buttons.has(e.code)){actions.step();buttons.delete(e.code);watch()}
  })
  window.addEventListener('blur',()=>{
    if(sample!==undefined&&actions.allowed())actions.step()
    reset()
  })
  const held=(a:string,b:string)=>Number(buttons.has(a)||buttons.has(b))
  return {reset,read(dt:number){
    if(!actions.allowed())return {forward:0,lateral:0,sprint:false}
    const spin=Number(buttons.has('KeyR'))-Number(buttons.has('KeyQ'))
    if(spin)actions.turn(spin*dt*2.16,0)
    return {forward:dz+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),
      lateral:dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),sprint:!!held('ShiftLeft','ShiftRight')}
  }}
}
