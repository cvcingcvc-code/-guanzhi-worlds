// A repeatable inspection of the real river scene. First keep the exact
// gameplay camera, then use a separate detail lens with a known transform.
// Lens frames are model inspections, not navigation or performance tests.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/door-detail')
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'960x640').split('x').map(Number)
const script=`import {Walker} from './navigation'
import {threshold,doorstep} from './night'
import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {PerspectiveCamera,Vector3} from 'three'
const signal=new AbortController().signal
const canvas=document.querySelector('#vista')
const device=createDevice(canvas)
const stage=await createView(canvas,'river',await loadModel('river',signal),signal,'auto','scene',device)
const actor=new Walker('river')
Object.assign(actor,{...threshold.pos,face:Math.atan2(threshold.marker.x-threshold.pos.x,threshold.pos.z-threshold.marker.z)})
actor.arrived=threshold;actor.framed=true
const {renderer}=device,original=renderer.render.bind(renderer)
let target,main,items=[]
const frameMetrics=()=>({screen:!renderer.getRenderTarget(),draws:renderer.info.render.calls,faces:renderer.info.render.triangles,programs:renderer.info.programs.length,textures:renderer.info.memory.textures})
renderer.render=(scene,camera)=>{
  original(scene,camera)
  if(!renderer.getRenderTarget()){
    target=scene
    main=camera
  }
  items.push(frameMetrics())
}
const close=(x,y,z,ty,tz,angle)=>{
  const lens=new PerspectiveCamera(angle,innerWidth/innerHeight,.045,66)
  lens.position.set(x,y,doorstep+z)
  lens.lookAt(new Vector3(9.655,ty,doorstep+tz))
  lens.updateMatrixWorld()
  return lens
}
window.run=label=>{
  items=[]
  const choice=label==='warm'?'wait':label==='raise'?'knock':undefined
  const view=label==='visitor'||label==='warm'||label==='eyes'
  // Resolve the play camera using the same arrival composition as the
  // eye/shoulder button. Do not inject a bearing or a pitch.
  actor.eyes=label!=='eyes'
  actor.toggleEyes()
  stage.draw(actor,0,true,undefined,'boat',false,{stage:choice?'chosen':'ashore',turn:choice,paper:false})
  let camera=main,lensStats
  if(!view){
    camera=label==='lock'?close(8.89,1.79,-.52,1.671,-.32,44):
      label==='pair'?close(8.33,1.87,-.35,1.655,0,45):
      label==='side'?close(9.186,1.68,-.87,1.576,-.32,43):
      close(9.038,1.671,-.472,1.575,-.32,40)
    original(target,camera)
    lensStats=frameMetrics()
  }
  const project=(x,y,z)=>{
    const p=new Vector3(x,y,doorstep+z).project(camera)
    return [Math.round(innerWidth*.5*(1+p.x)),Math.round(innerHeight*.5*(1-p.y))]
  }
  return {frame:canvas.toDataURL(),label,view,items,lensStats,eye:camera.position.toArray(),yaw:actor.yaw,pitch:actor.pitch,
    lamp:project(9.02,2.88,-.998),crown:project(9.061,3.18,-.998),edge:project(9.061,3,-1.237),pivot:project(9.627,1.628,-.32),base:project(9.627,1.464,-.32),
    rim:[project(9.627,1.629,-.432),project(9.627,1.629,-.208),project(9.627,1.424,-.32)]}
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
 await page.waitForFunction(()=>!!window.run)
 for(const label of (process.env.SHOTS||'visitor eyes warm pair lock face side raise').split(' ')){
   assert(['visitor','eyes','warm','pair','lock','face','side','raise'].includes(label))
   const {frame,...row}=await page.evaluate(k=>window.run(k),label)
   await writeFile(out+'/'+label+'.png',Buffer.from(frame.split(',')[1],'base64'))
   report.shots.push(row)
   const {items,pivot,base,lensStats}=row
   assert(items.at(-1)?.screen)
   const cost=lensStats??items.at(-1)
   if(label==='eyes'&&!process.env.REFERENCE){
     for(const [x,y] of [row.lamp,pivot,base,...row.rim,row.crown,row.edge]){
       assert(x>width*.05&&x<width*.95&&y>height*.055&&y<height*.945,'both the light and left ring are in frame')
     }
   }
   assert(cost.screen&&cost.draws>0&&cost.faces>1000)
   assert.equal(!!lensStats,!row.view)
   console.log(label,pivot,base,cost.draws,cost.faces,cost.programs)

 }
 assert.deepEqual(errors,[])
 await page.evaluate(()=>window.done())
}finally{
 await writeFile(out+'/door.json',JSON.stringify(report,null,2)+'\n')
 await browser.close();server.close()
}
