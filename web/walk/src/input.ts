import {clamp} from './places'

type Actions={
  allowed:()=>boolean;turn:(dx:number,dy:number)=>void;tap:(x:number,y:number)=>void;
  action:(name:string)=>void; manual:()=>void; step:()=>void
}
const shortcuts:Record<string,string>={
  KeyP:'camera',KeyB:'board',KeyV:'eyes',KeyE:'interact',Space:'interact',KeyM:'atlas',KeyJ:'journal',
  KeyH:'options',Escape:'cancel',KeyF:'fullscreen'
}
const moves=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
export function controls(game:HTMLElement,actions:Actions){
  const buttons=new Set<string>()
  const stick=game.querySelector<HTMLElement>('#stick')!,nub=game.querySelector<HTMLElement>('#nub')!,
    stage=game.querySelector<HTMLElement>('#stage')!
  let look:number|undefined,joystick:number|undefined
  let dx=0,dz=0,px=0,py=0,total=0
  let start=0,ax=0,ay=0
  const isButton=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('button,a,summary,dialog')
  function reset(){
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
  }
  stick.onpointerdown=e=>{
    if(!actions.allowed()||joystick!==undefined)return
    joystick=e.pointerId
    stick.setPointerCapture(e.pointerId);stick.classList.add('held')
    lever(e);e.preventDefault()
  }
  stick.onpointermove=e=>{if(e.pointerId===joystick)lever(e)}
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=(e:PointerEvent)=>{
    if(e.pointerId===joystick){actions.step();joystick=undefined;nub.style.transform='';dx=dz=0;stick.classList.remove('held')}
  }
  stage.onpointerdown=e=>{
    if(!actions.allowed()||look!==undefined||isButton(e.target)||e.button!==0)return
    look=e.pointerId;stage.setPointerCapture(look)
    ax=px=e.clientX;ay=py=e.clientY;total=0;start=performance.now()
    game.focus({preventScroll:true})
    e.preventDefault()
  }
  stage.onpointermove=e=>{
    if(!actions.allowed()||look!==e.pointerId)return
    total=Math.max(total,Math.hypot(e.clientX-ax,e.clientY-ay))
    if(total>5){
      const rate=clamp(3.6/stage.clientWidth,.0034,.0079)
      actions.turn((px-e.clientX)*rate,(py-e.clientY)*rate*.75)
      px=e.clientX;py=e.clientY
    }
  }
  stage.onpointerup=e=>{
    if(look!==e.pointerId)return
    look=undefined
    if(!actions.allowed()||total>5||performance.now()-start>640)return
    const r=game.getBoundingClientRect()
    actions.tap(e.clientX-r.left,e.clientY-r.top)
  }
  stage.onlostpointercapture=stage.onpointercancel=(e:PointerEvent)=>{if(e.pointerId===look)look=undefined}
  stage.oncontextmenu=e=>e.preventDefault()
  window.addEventListener('keydown',e=>{
    if(!actions.allowed()||e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.code
    if(key==='Space'&&isButton(e.target))return
    if(key in shortcuts){
      e.preventDefault();if(!e.repeat)actions.action(shortcuts[key]);return
    }
    if(moves.includes(key)||['ShiftLeft','ShiftRight','KeyQ','KeyR'].includes(key)){
      e.preventDefault();actions.step();buttons.add(key)
      if(moves.includes(key))actions.manual()
    }
  })
  window.addEventListener('keyup',e=>{
    if(buttons.has(e.code)){actions.step();buttons.delete(e.code)}
  })
  window.addEventListener('blur',reset)
  const held=(a:string,b:string)=>Number(buttons.has(a)||buttons.has(b))
  return {reset,read(dt:number){
    if(!actions.allowed())return {forward:0,lateral:0,sprint:false}
    const spin=Number(buttons.has('KeyR'))-Number(buttons.has('KeyQ'))
    if(spin)actions.turn(spin*dt*2.16,0)
    return {forward:dz+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),
      lateral:dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),sprint:!!held('ShiftLeft','ShiftRight')}
  }}
}
