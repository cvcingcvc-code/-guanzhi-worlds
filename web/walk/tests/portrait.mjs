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
const canvas=document.querySelector('canvas')
const w=new Walker('snow'),live=new AbortController()
const view=await createView(canvas,w.land,await loadModel(w.land,live.signal),live.signal)
window.pose=(face,steps,speed,z,zoom,yaw,pitch,lens=0,tilt=0)=>{
  Object.assign(w,{x:0,z,yaw,pitch,face,steps,speed})
  view.dolly?.(0);view.dolly?.(zoom)
  view.draw(w,0,true)
  if(lens){
    if(!view.figureVisible())throw Error('Could not see traveller')
    view.photograph({figure:true,x:0,y:0,width:innerWidth,height:innerHeight,yaw:0,pitch:tilt,zoom:lens})
  }
}
window.pose(0,0,0,9.5,1.56,.28,.19)
window.loaded=true`
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([
  ['/pose.html','<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><body><canvas id="vista"></canvas><script type=module src="./rig.js"></script></body>'],
  ['/rig.js',bundle.outputFiles[0].contents]
])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
try{
  const [width,height]=(process.env.SIZE||'620x790').split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce',deviceScaleFactor:Number(process.env.DPR)||1})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/pose.html')
  await page.waitForFunction(()=>window.loaded)
  for(const [name,...args] of [
    ['back',0,0,0,9.5,1.69,.28,.193],['front',2.9,0,0,9.5,1.85,-.12,.227],
    ['left',1.48,.342,3.15,9.5,1.78,0,.223],['cross',1.48,.61,3.15,9.5,1.78,0,.223],
    ['stair',0,.41,3.15,-10.28,1.64,1.24,.187],['rise',0,.77,3.15,-10.96,1.64,1.24,.187],
    ['descent',Math.PI,1.04,3.15,-10.96,1.64,1.24,.187],
    ['face',Math.PI,0,0,9.5,2.3,0,-.057,2.6],
    ['chin',2.59,.22,0,9.5,2.3,.1,-.105,2.6],
    ['jaw',1.627,0,0,9.5,2.3,0,-.096,2.6],
    ['satchel',.297,0,0,9.5,2.3,0,.172,2.6,.126],
    ['tie',-.378,.613,2.17,9.5,2.3,.283,.167,2.6,.126],
    ['below',-.334,0,0,9.5,2.3,-.14,-.017,2.6,.193],
    ['gourd',.697,0,0,9.5,2.3,.03,.2,2.6,.264],
    ['hip',1.046,.211,3.14,9.5,2.3,-.13,.144,2.6,.318],
    ['belt',.079,.588,2.4,9.5,2.3,-.102,.13,2.6,.28],
    ['weave',.118,0,0,9.5,2.3,.13,.776,2.6,.027],
    ['cuffs',2.658,.62,0,9.5,2.3,0,.037,2.6,.189]]){
    if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))continue
    await page.evaluate(t=>window.pose(...t),args)
    await page.screenshot({path:out+'/'+name+'.jpg',quality:95})
    console.log('posed',name)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
