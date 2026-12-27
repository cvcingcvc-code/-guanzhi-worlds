// A browser may consume the next compatibility click as a gesture after
// panning. Keep the native click path, including keyboard and assistive input.
// Recover only an unambiguous primary touch on the same stationary HUD button.
export function headerTaps(head:HTMLElement,allowed:()=>boolean){
  type Start={button:HTMLButtonElement;id:number;x:number;y:number;time:number}
  let down:Start|undefined,rejected:HTMLButtonElement|undefined,timer=0
  function clear(){
    down=undefined;rejected=undefined
    clearTimeout(timer);timer=0
  }
  function cancel(){
    if(down)rejected=down.button
    down=undefined
    clearTimeout(timer);timer=0
  }
  function inside(button:HTMLButtonElement,x:number,y:number){
    return button.isConnected&&!button.disabled&&button.contains(document.elementFromPoint(x,y))
  }
  // A new finger, new pointer sequence, background tab or reflow invalidates
  // a delayed press. Never replay a camera swipe that ends over the toolbar.
  window.addEventListener('pointerdown',e=>{
    if(!e.isPrimary){cancel();return}
    clear()
    if(e.pointerType!=='touch'||!e.isTrusted||!allowed()||!(e.target instanceof Element))return
    const button=e.target.closest('button')
    if(button&&head.contains(button)&&!button.disabled)down={button,id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp}
  },{capture:true,passive:true})
  function moved(e:PointerEvent,start:Start){
    return Math.hypot(e.clientX-start.x,e.clientY-start.y)>9
  }
  window.addEventListener('pointermove',e=>{
    if(down?.id===e.pointerId&&moved(e,down))cancel()
  },{capture:true,passive:true})
  window.addEventListener('pointerup',e=>{
    if(!down||e.pointerId!==down.id)return
    const {button,time}=down,x=e.clientX,y=e.clientY
    if(!e.isTrusted||moved(e,down)||e.timeStamp-time>640||!allowed()||!inside(button,x,y)){
      cancel();return
    }
    down=undefined
    timer=window.setTimeout(()=>{
      timer=0
      if(!allowed()||!inside(button,x,y))return
      rejected=button
      button.click()
    },80)
  },{capture:true,passive:true})
  window.addEventListener('click',e=>{
    if(!e.isTrusted)return
    clearTimeout(timer);timer=0
    // Ignore a late duplicate or an OS click at the end of a drag.
    // A fresh pointerdown has already cleared this guard for the next tap.
    if(rejected&&e.detail>0&&e.target instanceof Node&&rejected.contains(e.target)){
      e.preventDefault();e.stopPropagation()
    }
    clear()
  },true)
  window.addEventListener('pointercancel',cancel,true)
  window.addEventListener('contextmenu',cancel,true)
  window.addEventListener('blur',clear)
  window.addEventListener('resize',clear)
  document.addEventListener('visibilitychange',clear)
}
