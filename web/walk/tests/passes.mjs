// Isolate work in the MAIN pass after a real setup draw. Replay the
// exact camera and mesh ranges. Suppression modes are diagnostic only,
// never game frames and never included in metrics:walk.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/passes')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const runs=Number(process.env.SAMPLES||6)
assert(runs>0&&Number.isInteger(runs))
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
import {ShaderMaterial} from 'three'
const canvas=document.querySelector('#vista'),device=createDevice(canvas),gl=device.context,renderer=device.renderer
const signal=new AbortController().signal
const pixel=new Uint8Array(4)
const render=renderer.render.bind(renderer)
const direct=renderer.renderBufferDirect.bind(renderer)
let stage,scene,eye,mode='',materials=new Map()
const cheap='varying vec3 wp,c;varying float surface; void main(){float d=distance(cameraPosition,wp);if(abs(surface-4.)<.5&&d<4.1&&fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y))>smoothstep(1.2,4.1,d))discard;gl_FragColor=vec4(c,1.);}'
renderer.render=(s,c)=>{
  if(!renderer.getRenderTarget()&&c.isPerspectiveCamera){scene=s;eye=c}
  render(s,c)
}
renderer.renderBufferDirect=(c,s,g,m,o,group)=>{
  if(mode==='colour'&&g.attributes.ink&&m.uniforms?.reflectionPass){
    if(!materials.has(m))materials.set(m,new ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:cheap,uniforms:m.uniforms,side:m.side}))
    m=materials.get(m)
  }else if(mode==='ink'&&!(g.attributes.ink&&m.uniforms?.reflectionPass))return
  else if(mode==='dry'&&m.uniforms?.river)return
  direct(c,s,g,m,o,group)
}
const read=()=>gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
window.make=async (name,moving)=>{
  materials.forEach(m=>m.dispose());materials.clear()
  stage?.dispose()
  const land=name==='hall'?'snow':'river'
  const source=await loadModel(land,signal)
  stage=await createView(canvas,land,source,signal,'auto','scene',device)
  const w=new Walker(land)
  const s=new Skiff('boat');s.sail('canal')
  for(let i=0;i<84;i++)s.update(.04,0,0)
  const boat=name==='bridge'?s:undefined
  stage.draw(w,0,true,boat)
  if(moving)for(let i=0;i<5;i++)stage.draw(w,.16,false,boat,'boat',true)
  read()
  return [...pixel]
}
window.frame=kind=>{
  mode=kind
  if(mode==='pixel'){
    renderer.setScissor((canvas.width>>1),(canvas.height>>1),1,1)
    renderer.setScissorTest(true)
  }
  const t=performance.now()
  render(scene,eye)
  const draw=performance.now()
  read()
  const end=performance.now()
  if(mode==='pixel')renderer.setScissorTest(false)
  const {calls,triangles}=renderer.info.render
  mode=''
  return {kind,calls,triangles,submit:draw-t,ms:end-t,pixel:[...pixel],err:gl.getError(),buffer:[canvas.width,canvas.height]}
}
window.done=()=>{materials.forEach(m=>m.dispose());stage.dispose();device.close()}`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/demo.js',script.outputFiles[0].contents],['/demo.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./demo.js"></script></html>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const report={width,height,runs,engine:browser.version(),samples:[]}
try{
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<900})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/demo.html')
  await page.waitForFunction(()=>!!window.make)
  for(const name of (process.env.SCENES||'dock bridge hall').split(' '))for(const moving of [true,false]){
    const base=await page.evaluate(([name,moving])=>window.make(name,moving),[name,moving])
    const frames=[],modes=['normal','colour','pixel','ink']
    if(name!=='hall')modes.push('dry')
    for(let i=-1;i<runs;i++){
      for(const key of i%2?modes.slice().reverse():modes){
        const row=await page.evaluate(k=>window.frame(k),key)
        assert.equal(row.err,0)
        if(key==='normal'){
          assert(row.pixel[3]&&row.pixel.slice(0,3).some(c=>c>8))
          assert.deepEqual(row.pixel,base)
          if(i===-1)await page.screenshot({path:out+'/'+name+(moving?'-move':'-full')+'.jpg',quality:94})
        }
        if(i>=0)frames.push(row)
      }
    }
    const ms={}
    for(const k of modes){
      const values=frames.filter(row=>row.kind===k).map(row=>row.ms).sort((a,b)=>a-b)
      ms[k]=Math.round(5*(values[Math.floor((runs-1)/2)]+values[Math.floor(runs/2)]))/10
    }
    const normal=frames.find(r=>r.kind==='normal')
    for(const row of frames){
      if(['normal','colour','pixel'].includes(row.kind))assert.equal(row.triangles,normal.triangles)
      assert.deepEqual(row.buffer,normal.buffer)
    }
    console.log(name,moving?'motion':'rest',normal.buffer,normal.triangles,ms)
    report.samples.push({name,moving,ms,frames})
  }
  assert.deepEqual(errors,[])
  await page.evaluate(()=>window.done())
}finally{
  await writeFile(out+'/passes.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
