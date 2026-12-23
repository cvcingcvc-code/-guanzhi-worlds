// Controlled render times for equivalent cameras. The one-pixel readback
// serialises GPU work and includes driver latency. Not a game FPS measure.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/render-time')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const repeat=Number(process.env.SAMPLES||6)
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
const canvas=document.querySelector('#vista'),device=createDevice(canvas),gl=device.context
const signal=new AbortController().signal
const pixel=new Uint8Array(4)
let stage
window.make=async land=>{
  stage?.dispose()
  const model=await loadModel(land,signal)
  stage=await createView(canvas,land,model,signal,'auto','scene',device)
  const w=new Walker(land)
  const s=new Skiff('boat')
  s.sail('canal')
  for(let i=0;i<84;i++)s.update(.04,0,0)
  window.capture=(name,i)=>{
    const yaw=[.03,.551,-.44,.822,-.108,.415][i%6]
    if(name==='dock')w.yaw=yaw+.176
    else w.yaw=yaw
    s.yaw=yaw
    const t=performance.now()
    stage.draw(w,0,true,name==='bridge'?s:undefined)
    const draw=performance.now()
    gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    const end=performance.now()
    return {submit:draw-t,ms:end-t,pixel:[...pixel],err:gl.getError()}
  }
}
window.done=()=>{stage.dispose();device.close()}`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/demo.js',script.outputFiles[0].contents],['/demo.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./demo.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const report={width,height,repeat,engine:browser.version(),samples:[]}
try{
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<900})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/demo.html')
  await page.waitForFunction(()=>!!window.make)
  for(const land of (process.env.SCENES||'river snow').split(' ')){
    await page.evaluate(world=>window.make(world),land)
    for(const name of land==='river'?['dock','bridge']:['hall']){
      const frames=[]
      for(let i=-2;i<repeat;i++){
        const log=await page.evaluate(([n,j])=>window.capture(n,j),[name,Math.max(0,i)])
        assert.equal(log.err,0)
        assert.ok(log.pixel[3]&&log.pixel.slice(0,3).some(c=>c>8))
        if(i===-1)await page.screenshot({path:out+'/'+name+'.jpg',quality:96})
        if(i>=0)frames.push(log)
      }
      const mean=key=>Math.round(frames.reduce((s,f)=>s+f[key],0)/frames.length*10)/10
      console.log(width,name,'submit',mean('submit'),'finish',mean('ms'),frames.map(f=>Math.round(f.ms)).join(' '))
      report.samples.push({name,frames})
    }
  }
  await page.evaluate(()=>window.done())
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/render.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
