// The box is deliberately reinstated only in the control. Clear the
// previously rendered reflection to magenta before trying the candidate.
// A missed draw or a stale sample must fail full-frame equivalence.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const out=resolve(process.env.OUT||'.artifacts/walk/water-edge')
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {WaterFootprint} from './reflected-banks'
import {Color} from 'three'
const canvas=document.querySelector('#vista')
const device=createDevice(canvas),{renderer:r,context:gl}=device
const render=r.render.bind(r),enters=WaterFootprint.prototype.enters
const signal=new AbortController().signal
let old=false,cost,ref
WaterFootprint.prototype.enters=function(f,box){
  return old?f.intersectsBox(box):enters.call(this,f,box)
}
r.render=(s,c)=>{
  render(s,c)
  if(!c.isPerspectiveCamera)return
  const target=r.getRenderTarget()
  if(target)ref=target
  const {calls,triangles}=r.info.render
  cost.push({mirror:!!target,calls,triangles})
}
const stage=await createView(canvas,'river',await loadModel('river',signal),signal,'auto','scene',device)
const w=new Walker('river')
window.draw=(test,before)=>{
  const [key,x,z,yaw,pitch,zoom=1,hour='scene']=test
  if(before){stage.setHour(hour);stage.dolly(0);stage.dolly(zoom)}
  else{
    // Force a fresh decision, with the previous render target poisoned.
    if(ref){
      const colour=r.getClearColor(new Color()),alpha=r.getClearAlpha()
      r.setRenderTarget(ref)
      r.setClearColor(0xff00ff,1)
      r.clear(true,true,true)
      r.setRenderTarget(null)
      r.setClearColor(colour,alpha)
    }
    stage.setHour(hour)
  }
  Object.assign(w,{x,z,yaw,pitch,eyes:true,face:yaw})
  old=before
  cost=[]
  stage.draw(w,0,true)
  return {cost,err:gl.getError(),png:canvas.toDataURL('image/png').split(',')[1]}
}
window.end=()=>{stage.dispose();const n=r.info.programs.length;device.close();return n}`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([['/sample.js',script.outputFiles[0].contents],['/sample.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./sample.js"></script>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const report={engine:browser.version(),rows:[]}
const poses=[
 ['water',-8.8,4.128,1.19,.23],
 ['door',-8.8,4.128,-1.37,-.059],
 ['tilt',-8.8,4.128,-1.562,-.348,1.4,'dusk'],
 ['lintel',-7.89,2.83,-.89,-.27,.87,'night'],
 ['rain',-7.89,2.83,.017,.16,.74,'dawn'],
 ['east',8.02,5.86,1.21,.08,1.78],
 ['west',8.02,5.86,-1.16,.29,1.27],
 ['sky',-.56,-4.5,-.93,-.61,2.24],
 ['arc',-.56,-4.5,.606,.55,1.75,'night'],
 ['high',-6.98,17.7,-1.38,-.53,.78],
 ['back',-6.98,17.7,.21,.24,1.03,'dusk']
]
try{
 for(const size of (process.env.SIZES||'390x844 1280x800').split(' ')){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/sample.html')
  await page.waitForFunction(()=>!!window.draw)
  let cuts=0,fresh=0
  for(const pose of poses){
    const key=pose[0],row={size,key}
    report.rows.push(row)
    // Both measured renders must inherit this pose's main-pass LOD.
    // In the first draw the reflection still uses the last camera's tier.
    const warm=await page.evaluate(p=>window.draw(p,true),pose)
    assert.equal(warm.err,0)
    row.settle=warm.cost
    for(const side of ['prior','actual']){
      const {cost,err,png}=await page.evaluate(([p,b])=>window.draw(p,b),[pose,side==='prior'])
      const bytes=Buffer.from(png,'base64')
      const sha=createHash('sha256').update(bytes).digest('hex')
      row[side]={cost,sha}
      assert.equal(err,0)
      assert.equal(cost.at(-1).mirror,false)
      assert(cost.at(-1).triangles>1000&&cost.at(-1).calls>1)
      if(bytes.length<10000)throw Error('blank frame '+key)
      await writeFile(out+'/'+size+'-'+key+'-'+side+'.png',bytes)
    }
    const {prior,actual}=row
    assert.equal(prior.sha,actual.sha,'visible pixels at '+key)
    assert.deepEqual(prior.cost.at(-1),actual.cost.at(-1))
    assert(prior.cost.length>=actual.cost.length&&actual.cost.length<=2)
    if(actual.cost.length===2){assert.deepEqual(actual.cost,prior.cost);fresh++}
    if(prior.cost.length>actual.cost.length){assert(prior.cost[0].mirror);cuts++}
    if(key==='door'&&size==='390x844')assert(prior.cost.length===2&&actual.cost.length===1)
    if(key==='water'||key==='back')assert.equal(actual.cost.length,2)
  }
  console.log(size,'shared',fresh,'omitted',cuts)
  assert(fresh&&cuts)
  assert.equal(await page.evaluate(()=>window.end()),0)
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{
 await writeFile(out+'/edge.json',JSON.stringify(report,null,2)+'\n')
 await browser.close();server.close()
}
