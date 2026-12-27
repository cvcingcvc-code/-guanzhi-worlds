// Rendering the title plate and three small illustrations for the print
// edition. The actor and the boat use the game's own cameras, positions and
// handling. There is no UI, custom lens, colour grade or performance timing.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/poster-art')
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'1080x720').split('x').map(Number)
const script=`import {Walker} from './navigation'
import {findPin,heading,walkable} from './places'
import {threshold} from './night'
import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Skiff} from './boat'
const signal=new AbortController().signal
const canvas=document.querySelector('#vista')
const device=createDevice(canvas),renderer=device.renderer
let scene,stage
window.render=async name=>{
  const [label,pose]=name.split('-')
  const land=['catkin','drum','terrace','letter'].includes(label)?'snow':'river'
  if(land!==scene){
    if(stage)stage.dispose()
    stage=await createView(canvas,land,await loadModel(land,signal),signal,'fine','scene',device)
    scene=land
  }
  const w=new Walker(land)
  let boat,night
  if(label==='row'){
    boat=new Skiff('boat')
    for(let i=0;i<Number(pose);i++)boat.update(1/60,0,1,false,false)
    night={stage:'sailing',paper:false}
  }else{
    const pin=label==='door'?threshold:findPin(label)
    if(land!==pin.land||!walkable(land,pin.pos.x,pin.pos.z))throw Error('Invalid artwork pose '+name)
    w.x=pin.pos.x;w.z=pin.pos.z
    w.face=heading(w,pin.marker)
    w.arrived=pin;w.framed=true
    w.eyes=pose!=='eyes'
    w.toggleEyes()
    if(label==='door'){
      night=pose==='wait'?{stage:'chosen',turn:'wait',paper:false}:{stage:'ashore',paper:false}
    }
  }
  stage.resident.actor.settle(w)
  stage.draw(w,0,true,boat,'boat',false,night)
  const r=renderer.info.render
  return {name,land,person:w.pose(),boat:boat?{x:boat.x,z:boat.z,yaw:boat.yaw}:null,
    width:canvas.width,height:canvas.height,calls:r.calls,triangles:r.triangles,
    data:canvas.toDataURL('image/png').split(',')[1]}
}
window.done=()=>{stage.dispose();device.close()}`
const js=await build({stdin:{contents:script,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([['/print.js',js.outputFiles[0].contents],['/print.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./print.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
const report={engine:browser.version(),quality:'fine',width,height,shots:[]}
try{
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  const errors=diagnostics(p)
  await p.goto(server.origin+'/print.html')
  await p.waitForFunction(()=>!!window.render)
  for(const name of (process.env.SHOTS||'door-arrive door-wait door-eyes row-90 row-158 row-230 catkin-eyes catkin-turn').split(' ')){
    assert(/^([a-z]+)-([a-z0-9]+)$/.test(name))
    const {data,...row}=await p.evaluate(k=>window.render(k),name)
    const buffer=Buffer.from(data,'base64')
    row.sha256=createHash('sha256').update(buffer).digest('hex')
    assert(row.calls>0&&row.triangles>400)
    report.shots.push(row)
    await writeFile(out+'/'+name+'.png',buffer)
    console.log(name,row.width,row.height,row.calls,row.triangles)
  }
  assert.deepEqual([...errors,...server.missing],[])
  await p.evaluate(()=>window.done())
}finally{
  await writeFile(out+'/plates.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
  server.close()
}
