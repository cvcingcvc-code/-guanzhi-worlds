// Controlled visual samples of the same rig and rendering code as the walk.
// Only this isolated local fixture poses a walker. It is never in the distribution.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/portrait')
await mkdir(out,{recursive:true})
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
const canvas=document.querySelector('canvas')
const w=new Walker('snow'),live=new AbortController()
const view=await createView(canvas,w.land,await loadModel(w.land,live.signal),live.signal)
window.pose=(face,steps,speed,z,zoom,yaw,pitch)=>{
  Object.assign(w,{x:0,z,yaw,pitch,face,steps,speed})
  view.dolly?.(0);view.dolly?.(zoom)
  view.draw(w,0,true)
}
window.pose(0,0,0,9.5,1.56,.28,.19)
window.loaded=true`
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([
  ['/pose.html','<!doctype html><html lang="zh"><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><body><canvas id="vista"></canvas><script type=module src="./rig.js"></script></body>'],
  ['/rig.js',bundle.outputFiles[0].contents]
])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:620,height:790},reducedMotion:'reduce'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/pose.html')
  await page.waitForFunction(()=>window.loaded)
  for(const [name,...args] of [
    ['back',0,0,0,9.5,1.69,.28,.193],['front',2.9,0,0,9.5,1.85,-.12,.227],
    ['left',1.48,.342,3.15,9.5,1.78,0,.223],['cross',1.48,.61,3.15,9.5,1.78,0,.223],
    ['stair',0,.41,3.15,-10.28,1.64,1.24,.187],['rise',0,.77,3.15,-10.96,1.64,1.24,.187],
    ['descent',Math.PI,1.04,3.15,-10.96,1.64,1.24,.187]]){
    await page.evaluate(t=>window.pose(...t),args)
    await page.screenshot({path:out+'/'+name+'.jpg',quality:95})
    console.log('posed',name)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
