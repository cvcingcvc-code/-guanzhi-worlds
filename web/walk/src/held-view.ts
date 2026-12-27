import {Vector4} from 'three'
import type {WebGLRenderer,Scene,PerspectiveCamera} from 'three'
import type {Quality} from './quality'
import {motionPixels} from './quality'

// A delayed animation tick must not resize a busy GL canvas. Use the
// automatic moving resolution in the middle of the current buffer for
// that single view. The same centred projection still fills the screen.
export const stepScale=(quality:Quality)=>quality==='smooth'?.5:.575
export function heldView(canvas:HTMLCanvasElement,renderer:WebGLRenderer,region:{width:number;height:number}){
  const viewport=new Vector4(),scissor=new Vector4()
  let inset=false
  function normal(){
    if(!inset)return
    inset=false
    region.width=region.height=0
    canvas.style.transform=''
    delete canvas.dataset.motionWindow
  }
  function submit(scene:Scene,camera:PerspectiveCamera,q:Quality,small:boolean,w:number,h:number,active:boolean,flake:{value:number}){
    const sw=canvas.width,sh=canvas.height
    const pitch=renderer.getPixelRatio()
    const pixel=active&&q!=='fine'?motionPixels(q,small,w,h,devicePixelRatio,q==='smooth'?stepScale(q):.65,false):pitch
    // Don't shrink a low-density display below a legible short edge.
    if(pixel>=pitch||Math.min(w,h)*pixel<248){
      normal()
      renderer.render(scene,camera)
      return
    }
    const x=Math.max(0,Math.floor((sw-w*pixel)/2)),y=Math.max(0,Math.floor((sh-h*pixel)/2))
    const a=sw-2*x,b=sh-2*y
    const size=flake.value
    renderer.getCurrentViewport(viewport)
    renderer.getScissor(scissor)
    try{
      flake.value=b/680
      renderer.setViewport(x/pitch,y/pitch,a/pitch,b/pitch)
      renderer.setScissor(x/pitch,y/pitch,a/pitch,b/pitch)
      renderer.setScissorTest(true)
      renderer.render(scene,camera)
      // Extra half pixel on either side protects against sampling the
      // undefined area around a fractional viewport edge.
      canvas.style.transform=`scale(${sw/(a-1)},${sh/(b-1)})`
      region.width=a;region.height=b
      canvas.dataset.motionWindow=a+'x'+b
      inset=true
    }finally{
      flake.value=size
      renderer.setScissorTest(false)
      renderer.setScissor(scissor)
      renderer.setViewport(0,0,w,h)
      // Three rounds setViewport but floors on return from an offscreen
      // pass. Restore that same state, even at fractional display scales.
      if(viewport.z!==Math.round(w*pitch)||viewport.w!==Math.round(h*pitch))renderer.setRenderTarget(null)
    }
  }
  return {normal,submit}
}
