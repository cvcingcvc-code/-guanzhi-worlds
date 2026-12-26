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
