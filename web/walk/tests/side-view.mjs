// Reproduce the bridge crossing in the normal camera. Advance the real actor on its path.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/side-view')
await mkdir(out,{recursive:true})
const scene='river'
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {walkable} from './places'
import {Walker} from './navigation'
import {Resident} from './resident'
const land=${JSON.stringify(scene)},signal=new AbortController().signal
const stage=await createView(document.querySelector('canvas'),land,await loadModel(land,signal),signal,'auto',${JSON.stringify(process.env.LIGHT||'scene')})
const resident=stage.resident
window.pose=([step,x,z,yaw,pitch,reach])=>{
 const w=new Walker(land)
 const a=new Resident(land)
 a.settle(w)
 for(let i=0;i<step*34;i++)a.update(1/30,w)
 Object.assign(resident.actor,a)
 if(!walkable(land,x,z))throw Error('Unreachable '+x+' '+z)
 Object.assign(w,{x,z,yaw,face:yaw,pitch,eyes:!reach})
 stage.dolly(0)
 if(reach)stage.dolly(((innerWidth/innerHeight<.83?5.12:5.71)/reach)**(1/.63))
 stage.draw(w,0,true)
 return {clock:a.clock,actor:[a.x,a.z],visible:resident.group.visible,level:resident.level()}
}
window.stopView=()=>stage.dispose()
window.booted=true`
const built=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const files=new Map([['/rig.js',built.outputFiles[0].contents],['/rig.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100dvh}</style><canvas id="vista"></canvas><script type=module src="./rig.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
const pass=[17,-4.590779214848597,-5.657089514495827,Math.PI/6,-.04]
const near=[19,-3.4032735152264477,-5.004252718249588,4*Math.PI/3,.13]
const poses={bend:[...pass,5.12],zoom:[...pass,3.94],low:[...pass.slice(0,4),.09,5.12],
 glance:near,move:[...near.slice(0,3),near[3]+.44,.13],shore:[0,-5.95,7.65,-.13,.21],
 watch:[0,-6.86,12.9,.02,.139],far:[0,-6.86,12.9,.02,.139,5.12]}
try{
  const [width,height]=(process.env.SIZE||'960x674').split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<900})
  page.setDefaultTimeout(65000)
  const errors=diagnostics(page)
  await page.goto(server.origin+'/rig.html')
  await page.waitForFunction(()=>window.booted)
  const report={}
  for(const key of process.env.POSES?.split(',')||Object.keys(poses)){
    const active=await page.evaluate(args=>window.pose(args),poses[key])
    await page.screenshot({path:out+'/'+key+'.jpg',quality:94})
    console.log(key,active)
    report[key]=active
  }
  await writeFile(out+'/scene.json',JSON.stringify(report,null,2)+'\n')
  for(const key of ['bend','zoom','glance','shore','watch','far']){
    if(report[key])assert(report[key].visible,'lost the passer-by in '+key)
  }
  await page.evaluate(()=>window.stopView())
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
