// Compare projected fragment coverage, independently of frame timing.
// Instrumented draws omit sky, water, decals, sprites and weather. The same
// vertices, gestures, LOD, draw ranges and depth order are used for both runs.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/coverage')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
import {ShaderMaterial,WebGLRenderTarget,AdditiveBlending} from 'three'
const canvas=document.querySelector('#vista'),device=createDevice(canvas),gl=device.context,renderer=device.renderer
const render=renderer.render.bind(renderer),direct=renderer.renderBufferDirect.bind(renderer)
let step,stage,probes=[]
const materials=new Map()
const frag='varying vec3 wp; varying float surface; void main(){float k=floor(surface+.5); float d=distance(cameraPosition,wp); if(k==4.&&d<4.1&&fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y))>smoothstep(1.2,4.1,d))discard; gl_FragColor=vec4(vec3(1.,float(gl_FrontFacing),float(k==4.))/255.,1.);}'
renderer.renderBufferDirect=(c,s,g,m,o,group)=>{
  if(!step)return direct(c,s,g,m,o,group)
  if(!g.attributes.ink||!m.uniforms?.reflectionPass)return
  let material=materials.get(m)
  if(!material){
    material=new ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:frag,uniforms:m.uniforms,side:m.side,transparent:true,blending:AdditiveBlending})
    materials.set(m,material)
  }
  material.depthTest=material.depthWrite=step===2
  direct(c,s,g,material,o,group)
}
renderer.render=(scene,camera)=>{
  render(scene,camera)
  if(camera.isOrthographicCamera)return
  const saved=renderer.getRenderTarget()
  const w=saved?.width||gl.drawingBufferWidth,h=saved?.height||gl.drawingBufferHeight
  const scratch=new WebGLRenderTarget(w,h)
  const pass={name:saved?'mirror':'screen',w,h}
  for(step=1;step<=2;step++){
    renderer.setRenderTarget(scratch)
    render(scene,camera)
    const bytes=new Uint8Array(w*h*4)
    renderer.readRenderTargetPixels(scratch,0,0,w,h,bytes)
    let total=0,front=0,leaves=0,covered=0,peak=0
    for(let i=0;i<bytes.length;i+=4){
      total+=bytes[i];front+=bytes[i+1];leaves+=bytes[i+2]
      if(bytes[i])covered++
      peak=Math.max(peak,bytes[i])
    }
    pass[step===1?'all':'z']={covered,total,front,leaves,peak,perPixel:+(total/(w*h)).toFixed(3)}
    pass.triangles=renderer.info.render.triangles
    pass.calls=renderer.info.render.calls
  }
  probes.push(pass)
  step=0
  scratch.dispose()
  renderer.setRenderTarget(saved)
}
window.loadWorld=async land=>{
  stage?.dispose()
  const signal=new AbortController().signal
  stage=await createView(canvas,land,await loadModel(land,signal),signal,'auto','scene',device)
  window.pose=(name,values)=>{
    probes=[]
    const walker=new Walker(land)
    let s
    if(values){
      const [x,z,yaw,pitch,eyes=true,zoom=1]=values
      Object.assign(walker,{x,z,yaw,pitch,eyes,face:yaw})
      stage.dolly(0);stage.dolly(zoom)
    }
    if(name==='boat'){
      s=new Skiff('boat');s.sail('canal')
      for(let i=0;i<84;i++)s.update(.04,0,0)
    }
    stage.draw(walker,0,true,s)
    return {name,land,passes:probes,error:gl.getError()}
  }
}
window.closeTest=()=>{stage.dispose();for(const m of materials.values())m.dispose();device.close()}`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([['/sample.js',script.outputFiles[0].contents],['/sample.html','<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./sample.js"></script>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const result={width,height,engine:browser.version(),poses:[]}
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/sample.html')
  await page.waitForFunction(()=>!!window.loadWorld)
  const scenes={
    river:{open:null,boat:null,riverbend:[6.092,-.527,-1.29,-.015],tea:[-11.08,3.31,-1.431,.19],walk:[-2.913,-4.56,1.533,.175],mooring:[-6.63,16.864,.882,.086],door:[-8.8,4.128,-1.37,-.059]},
    snow:{court:null,wall:[6.3,-5.37,.115,.17],stool:[-2.58,-16.799,.014,.39,true,1.74],spring:[-10.246,9.622,-1.811,-.058,true,1.39],roof:[-.73,-13.99,.132,-.67]}
  }
  for(const [land,poses] of Object.entries(scenes)){
    await page.evaluate(world=>window.loadWorld(world),land)
    for(const [name,values] of Object.entries(poses)){
      const item=await page.evaluate(([tag,data])=>window.pose(tag,data),[name,values])
      assert.equal(item.error,0)
      assert(item.passes.at(-1)?.name==='screen')
      for(const p of item.passes){
        const {all,z}=p
        assert(all.total>0&&all.total>=z.total&&all.covered===z.covered&&all.total>=all.front)
        console.log(land,name,p.name,p.triangles,all.perPixel,'z',z.perPixel,'visible',Math.round(z.covered*100/(p.w*p.h))+'%','back',Math.round((1-all.front/all.total)*100)+'%','peak',all.peak)
      }
      result.poses.push(item)
      await page.screenshot({path:out+'/'+name+'.jpg',quality:96})
    }
  }
  await page.evaluate(()=>window.closeTest())
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/coverage.json',JSON.stringify(result,null,2)+'\n')
  await browser.close();server.close()
}
