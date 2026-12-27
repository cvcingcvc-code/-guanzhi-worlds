// After a canvas flick a browser may deliver touchend without its
// compatibility click. Use a short stationary release exactly once, and
// leave keyboard, switch control, mouse and pen on their native click path.
export function studyPress(root:HTMLElement,signal:AbortSignal){
  let first:{id:number;x:number;y:number;at:number;button:HTMLElement}|undefined
  let multiple=false
  const cancel=()=>{first=undefined}
  // Do not let a second finger on the range change a study or arm a
  // different button. Clear the guard on a new gesture, not the first up.
  window.addEventListener('pointerdown',e=>{
    multiple=!e.isPrimary
    if(multiple){
      cancel()
      if(e.target instanceof HTMLInputElement&&root.contains(e.target)&&e.cancelable)e.preventDefault()
    }
  },{capture:true,signal})
  root.addEventListener('keydown',()=>{multiple=false;cancel()},{capture:true,signal})
  root.addEventListener('touchstart',e=>{
    if(e.touches.length>1){
      multiple=true
      cancel()
      if(e.target instanceof HTMLInputElement&&root.contains(e.target)&&e.cancelable)e.preventDefault()
    }
  },{capture:true,signal,passive:false})
  window.addEventListener('touchcancel',cancel,{capture:true,signal})
  window.addEventListener('blur',cancel,{signal})
  document.addEventListener('visibilitychange',cancel,{signal})
  const press=(button:HTMLElement,fire:()=>void)=>{
    button.addEventListener('touchstart',e=>{
      const point=e.touches[0]
      if(!point||multiple||e.touches.length!==1||button.matches(':disabled'))return
      first={id:point.identifier,x:point.clientX,y:point.clientY,at:e.timeStamp,button}
    },{signal,passive:true})
    button.addEventListener('touchmove',e=>{
      const a=first,b=e.touches[0]
      if(a&&b&&Math.hypot(a.x-b.clientX,a.y-b.clientY)>11)cancel()
    },{signal,passive:true})
    button.addEventListener('touchend',e=>{
      const a=first,b=e.changedTouches[0]
      cancel()
      if(!e.cancelable||!a||!b||multiple||a.button!==button||a.id!==b.identifier||e.touches.length||
        e.timeStamp-a.at>620||Math.hypot(a.x-b.clientX,a.y-b.clientY)>11||
        !button.contains(document.elementFromPoint(b.clientX,b.clientY)))return
      e.preventDefault()
      if(!button.matches(':disabled'))fire()
    },{signal,passive:false})
    button.addEventListener('click',e=>{
      if(!multiple||!e.detail)fire()
    },{signal})
  }
  return {press,cancel,blocked:()=>multiple}
}
