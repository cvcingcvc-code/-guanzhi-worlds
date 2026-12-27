// Deterministic gameplay views. The three close-ups below use the real
// first person camera on the bank. No isolated model or telephoto camera.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/punt-view')
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'960x640').split('x').map(Number)
const script=`import {Walker} from './navigation'
import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {walkable} from './places'
import {Vector3} from 'three'
const signal=new AbortController().signal,canvas=document.querySelector('#vista')
const device=createDevice(canvas)
const stage=await createView(canvas,'river',await loadModel('river',signal),signal,'auto','scene',device)
const {renderer}=device,original=renderer.render.bind(renderer)
let main,items=[]
renderer.render=(scene,camera)=>{
  original(scene,camera)
  const screen=!renderer.getRenderTarget()
  if(screen)main=camera
  const {calls,triangles}=renderer.info.render
  items.push({screen,draws:calls,faces:triangles,programs:renderer.info.programs.length,textures:renderer.info.memory.textures})
}
const poses={
  close:[5.64,12.51,1.54],level:[5.78,11.66,1.21],
  walk:[5.98,8.7,1.22],bend:[5.62,9.39,1.31],
  basket:[6.78,8.3,1.06],broad:[8.26,11.62,1.07],light:[6.28,14.67,1.3],
  evening:[5.78,11.66,1.21],dawn:[5.78,11.66,1.21],
  shoulder:[6.32,10.49,1.25],bridge:[.25,19.11,1],flat:[-5.81,8.65,1.12],far:[1.3,-4.52,1.15],
  start:[-6.86,12.9,1.25],away:[-11.08,3.31,1.65]
}
window.run=label=>{
  items=[]
  const [x,z,y]=poses[label],actor=new Walker('river')
  if(!walkable('river',x,z))throw Error('invalid spot '+label)
  actor.x=x;actor.z=z;actor.eyes=label!=='shoulder'&&label!=='start'
  const tx=label==='away'?-13.6:3.36,tz=label==='away'?3.32:12.72
  if(label!=='start'){
    actor.yaw=actor.face=Math.atan2(tx-x,z-tz)
    actor.pitch=Math.atan2(actor.y+1.596-y,Math.hypot(tx-x,tz-z))
  }
  stage.setHour(label==='evening'?'night':label==='dawn'?'dawn':'scene')
  stage.draw(actor,0,true)
  const p=new Vector3(tx,1.8,tz).project(main)
  return {label,items,eye:main.position.toArray(),center:[p.x,p.y],yaw:actor.yaw,pitch:actor.pitch,
    pose:canvas.dataset.punt||null,frame:canvas.toDataURL()}
}
window.done=()=>{stage.dispose();device.close()}`
const js=await build({stdin:{contents:script,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([['/detail.js',js.outputFiles[0].contents],['/detail.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./detail.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
const report={engine:browser.version(),width,height,shots:[]}
try{
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<900})
 const errors=diagnostics(page)
 await page.goto(server.origin+'/detail.html')
 await page.waitForFunction(()=>!!window.run,null,{timeout:90000})
 for(const label of (process.env.SHOTS||'start basket bend walk close level broad light evening dawn shoulder bridge flat far away').split(' ')){
   const {frame,...row}=await page.evaluate(k=>window.run(k),label)
   await writeFile(out+'/'+label+'.png',Buffer.from(frame.split(',')[1],'base64'))
   report.shots.push(row)
   const screen=row.items.at(-1)
   assert(screen.screen&&screen.faces>1000)
   console.log(label,row.pose,screen.draws,screen.faces)
 }
 assert.deepEqual(errors,[])
 await page.evaluate(()=>window.done())
}finally{
 await writeFile(out+'/punt.json',JSON.stringify(report,null,2)+'\n')
 await browser.close();server.close()
}
