// Renderer audit at accessible standing positions. Freeze the bird clock in
// this fixture only, keeping the normal walker, focal length and stage.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/wings')
await mkdir(out,{recursive:true})
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {walkable} from './places'
import {Walker} from './navigation'
import {Egret,birdPath} from './egret-path'
const signal=new AbortController().signal
let bird
Egret.prototype.update=()=>bird
const view=await createView(document.querySelector('canvas'),'river',await loadModel('river',signal),signal,'auto',${JSON.stringify(process.env.LIGHT||'scene')})
window.show=([x,z,t,age=2.7,magnify=2,face=0,post=0])=>{
  const walker=new Walker('river')
  bird=birdPath(post,t,age,face,Math.abs(face))
  view.dolly(0)
  if(x!==null){
    if(!walkable('river',x,z))throw Error('Off path')
    const dx=bird.x-x,dz=bird.z-z,distance=Math.hypot(dx,dz)
    const yaw=Math.atan2(dx,-dz)
    Object.assign(walker,{x,z,eyes:true,face:yaw,yaw,pitch:Math.atan2(walker.y+1.596-bird.y-.35,distance)})
    view.dolly(magnify)
  }
  view.draw(walker,0,true)
  return {t,position:[bird.x,bird.y,bird.z],eyes:walker.eyes,yaw:walker.yaw,pitch:walker.pitch}
}
window.stopView=()=>view.dispose()`
const built=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const files=new Map([['/rig.js',built.outputFiles[0].contents],['/rig.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100dvh}</style><canvas id="vista"></canvas><script type=module src="./rig.js"></script></html>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
const poses={
  afternoon:[-5.68,11.989,-1,3.05,1.85,-1],profile:[-5.94,11.315,-1,1.52,1.12,-.32],
  watch:[-5.54,12.377,-1,2.912,1.89,-.54],north:[-5.54,9.785,-1,2.4,1.86,-.24],
  pier:[null,null,-1],attract:[-5.59,11.475,-1,1.7,1.2,1],
  side:[-5.56,9.775,-1,2.7,2.08,-.9],other:[-5.58,12.055,-1,2.7,2.05,0],
  beak:[-5.78,11.765,-1,2,1.58,1],rest:[-6.08,10.155,-1,0,2.23],
  alert:[-5.53,12.201,.11,3,2,1],crouch:[-5.53,12.201,.254],
  push:[-5.69,12.655,.409],flap:[-5.69,12.655,.526],up:[-5.69,11.23,.714],
  pass:[-5.64,3.71,1.094],skim:[-5.7,1.041,1.55],high:[-5.71,-1.36,2.102],
  slow:[5.73,6.12,2.923],feet:[5.65,9.62,3.306],land:[5.72,9.17,3.55],
  settle:[5.72,9.17,3.83],east:[5.72,9.17,-1,2.123,2,-1,1]
}
const seen=[]
try{
  const [width,height]=(process.env.SIZE||'590x690').split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  page.setDefaultTimeout(90000)
  const errors=diagnostics(page)
  await page.goto(server.origin+'/rig.html')
  await page.waitForFunction(()=>!!window.show)
  for(const name of process.env.POSES?.split(',')||Object.keys(poses)){
    const p=await page.evaluate(args=>window.show(args),poses[name])
    assert(p.position.every(Number.isFinite)&&p.pitch>=-.95&&p.pitch<=1.04,'view '+name)
    seen.push({name,...p})
    await page.screenshot({path:out+'/'+name+'.jpg',quality:97})
    console.log('bird',name)
  }
  await page.evaluate(()=>window.stopView())
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/views.json',JSON.stringify(seen))
  await browser.close();server.close()
}
