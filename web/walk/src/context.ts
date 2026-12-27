/** Warm up native WebGL while the renderer and the world mesh are in
 * flight. Leave the first splash paint to the browser. The temporary
 * context belongs to this load until a Device takes ownership. */
export function graphics(canvas:HTMLCanvasElement){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
  if(!gl||gl.isContextLost())throw Error('WebGL 2 unavailable')
  return gl
}
export function prime(canvas:HTMLCanvasElement,signal:AbortSignal){
  let gl:WebGL2RenderingContext|null|undefined
  let timer=0
  const frame=requestAnimationFrame(()=>{
    timer=window.setTimeout(()=>{
      if(signal.aborted||document.hidden)return
      canvas.dataset.active='true'
      try{gl=graphics(canvas)}
      catch{gl=null}
    })
  })
  function cancel(){
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    signal.removeEventListener('abort',release)
  }
  function release(){
    cancel()
    if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()
    gl=undefined
  }
  signal.addEventListener('abort',release,{once:true})
  return {
    release,
    take(){
      cancel()
      if(signal.aborted||gl===null||gl?.isContextLost())throw Error('Surface unavailable')
      const ready=gl||graphics(canvas)
      gl=undefined
      return ready
    }
  }
}

// A model or a failed request can finish while a finger is still on the
// map button. Removing the splash now would hand the click to the scene
// underneath. Keep the same DOM target until native activation or cancel.
// The transfer signal is aborted on success, failure and supersession.
export function entryChoice(button:HTMLElement,signal:AbortSignal){
  let owner:number|'space'|undefined,delay=0
  let waiting:Promise<void>|undefined,release:(()=>void)|undefined
  function clear(){
    clearTimeout(delay)
    delay=0
    owner=waiting=undefined
    release?.();release=undefined
  }
  function begin(id:number|'space'){
    if(owner!==undefined&&!delay)return
    clearTimeout(delay);delay=0
    owner=id
    waiting??=new Promise<void>(done=>{release=done})
  }
  // Only the browser click chooses the map. A long press, drag away or
  // cancelled gesture must never be converted into a click by this guard.
  function afterUp(){
    // Keep the original target even if the compatibility click arrives
    // one task later. An actual click aborts this transfer immediately.
    delay=window.setTimeout(clear,350)
  }
  const opts={signal,capture:true,passive:true}
  button.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0)begin(e.pointerId)
  },opts)
  window.addEventListener('pointerup',e=>{
    if(e.pointerId===owner)afterUp()
  },opts)
  window.addEventListener('pointercancel',e=>{
    if(e.pointerId===owner)clear()
  },opts)
  window.addEventListener('pointermove',e=>{
    if(e.pointerId===owner&&!e.buttons&&!delay)clear()
  },opts)
  button.addEventListener('keydown',e=>{
    if(e.key===' '&&!e.repeat)begin('space')
  },opts)
  window.addEventListener('keyup',e=>{
    if(e.key===' '&&owner==='space')afterUp()
  },opts)
  button.addEventListener('blur',()=>{if(owner==='space')clear()},opts)
  window.addEventListener('blur',clear,{signal})
  document.addEventListener('visibilitychange',clear,opts)
  signal.addEventListener('abort',clear,{once:true})
  return ()=>waiting
}
