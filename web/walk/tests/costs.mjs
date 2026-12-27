// Instrument an isolated copy of the real renderer. The world, shaders,
// geometry, draw ranges and GL commands are unchanged. Never ship the probe.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/costs')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const quality=process.env.QUALITY||'auto'
assert(['auto','smooth','fine'].includes(quality))
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
import {Kit} from './kit'
const canvas=document.querySelector('#vista')
const time=()=>performance.now(),round=x=>Math.round(x*10)/10
const t0=time()
const device=createDevice(canvas),gl=device.context,renderer=device.renderer
const setup=round(time()-t0)
const pixel=new Uint8Array(4)
const waits=()=>gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
let view,walker,skiff,probe,start,phase
const groups=new WeakMap()
const previous=Kit.prototype.finish
Kit.prototype.finish=function(){
  const last=this.group.children.length
  const t=time()
  previous.call(this)
  probe.mesh+=time()-t
  if(this.group.children.length!==last){
    probe.batches++
    const g=this.group.children.at(-1)
    const trace=new Error().stack?.split('\\n').slice(2).map(s=>s.trim().split(' ')[1]).filter(x=>x&&!x.includes('/')&&!x.includes('<'))||[]
    groups.set(g,trace.slice(0,2).join(' / ')||'other')
  }
}
for(const method of ['texImage2D','texSubImage2D','texStorage2D','bufferData','bufferSubData','linkProgram','compileShader','getProgramParameter','getShaderParameter']){
  const fn=gl[method]
  gl[method]=function(...args){
    const t=time(),result=fn.apply(this,args),dt=time()-t
    const m=probe.methods[method]??={n:0,ms:0}
    m.n++;m.ms+=dt
    return result
  }
}
const render=renderer.render.bind(renderer)
renderer.render=(scene,camera)=>{
  const t=time()
  const record={name:camera.isOrthographicCamera?'shadow':renderer.getRenderTarget()?'reflection':'screen',
    phase,start:round(t-start),byBatch:{},materials:new Set()}
  probe.passes.push(record)
  render(scene,camera)
  record.ms=round(time()-t)
  const info=renderer.info
  for(const [key,value] of Object.entries(info.render))if(['calls','triangles','points'].includes(key))record[key]=value
  record.materials=record.materials.size
  record.programs=info.programs.length
  record.textures=info.memory.textures
  record.geometries=info.memory.geometries
}
const direct=renderer.renderBufferDirect.bind(renderer)
renderer.renderBufferDirect=(camera,scene,g,material,object,group)=>{
  const pass=probe.passes.at(-1),before=renderer.info.render.triangles
  direct(camera,scene,g,material,object,group)
  if(!pass)return
  pass.materials.add(material.id)
  const tag=groups.get(object)||material.type
  const all=pass.byBatch[tag]??={calls:0,triangles:0}
  all.calls++;all.triangles+=renderer.info.render.triangles-before
}
window.loadWorld=async (land,quality)=>{
  const release=time()
  view?.dispose()
  const ac=new AbortController()
  phase='build';start=time()
  probe={setup,release:round(start-release),land,mesh:0,batches:0,methods:{},passes:[]}
  const source=await loadModel(land,ac.signal)
  const models=time()
  probe.model=round(models-start)
  view=await createView(canvas,land,source,ac.signal,quality,'scene',device)
  probe.construct=round(time()-models)
  probe.mesh=round(probe.mesh)
  walker=new Walker(land)
  skiff=new Skiff('boat')
  skiff.sail('canal')
  for(let i=0;i<84;i++)skiff.update(.04,0,0)
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  probe.ext=!!ext
}
window.frame=(name,active)=>{
  phase=name
  const t=time()
  if(active){walker.turn(.08,0);walker.update(.125,0,0)}
  view.draw(walker,active?.125:0,!active,name==='bridge'?skiff:undefined,undefined,active)
  const submitted=time()
  waits()
  return {submit:round(submitted-t),end:round(time()-t),screen:[gl.drawingBufferWidth,gl.drawingBufferHeight],
    pixel:[...pixel],error:gl.getError()}
}
window.report=()=>probe
window.end=()=>{view.dispose();device.close()}`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([['/sample.js',script.outputFiles[0].contents],['/sample.html','<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./sample.js"></script>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const result={width,height,quality,engine:browser.version(),probes:[]}
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/sample.html')
  await page.waitForFunction(()=>!!window.loadWorld)
  for(const land of ['river','snow','river']){
    await page.evaluate(([land,q])=>window.loadWorld(land,q),[land,quality])
    const steps=[['first',false],['motion1',true],['motion2',true],['motion3',true],['motion4',true],['motion5',true],['rest',false]]
    if(land==='river')steps.push(['bridge',false])
    const frames={}
    for(const [name,active] of steps){
      const f=await page.evaluate(([n,a])=>window.frame(n,a),[name,active])
      assert.equal(f.error,0);assert(f.pixel[3]>0&&f.pixel.slice(0,3).some(x=>x>9))
      if(['first','motion5','rest','bridge'].includes(name))await page.screenshot({path:out+'/'+result.probes.length+'-'+name+'.jpg',quality:94})
      frames[name]=f
    }
    const report=await page.evaluate(()=>window.report())
    report.frames=frames
    for(const m of Object.values(report.methods))m.ms=+m.ms.toFixed(1)
    result.probes.push(report)
    console.log(land,report.construct,'construct',report.mesh,'finish',frames.first.end,'first through readback',frames.motion5.end,'motion',report.ext?'EXT available':'timer unavailable')
  }
  await page.evaluate(()=>window.end())
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/costs.json',JSON.stringify(result,null,2)+'\n')
  await browser.close();server.close()
}
