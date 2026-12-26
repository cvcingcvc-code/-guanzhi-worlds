// Freeze only the pedestrian clock. Render the actual scene including water,
// directional light, occlusion, camera constraints and the normal player.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/people')
await mkdir(out,{recursive:true})
const scene=process.env.LAND||'river'
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {walkable} from './places'
import {Walker} from './navigation'
const land=${JSON.stringify(scene)},signal=new AbortController().signal
const stage=await createView(document.querySelector('canvas'),land,await loadModel(land,signal),signal,'auto',${JSON.stringify(process.env.LIGHT||'scene')})
const resident=stage.resident
const w=new Walker(land)
resident?.actor.settle(w)
window.pose=([x,z,yaw,pitch,eyes=true,mag=1,at])=>{
 if(!walkable(land,x,z))throw Error('Unreachable '+x+' '+z)
 Object.assign(w,{x,z,yaw,face:yaw,pitch,eyes})
 if(resident){
   const [x,z,face,phase=0,work=0]=at
   if(!walkable(land,x,z))throw Error('Unreachable resident '+x+' '+z)
   Object.assign(resident.actor,{x,z,face,paces:phase,clock:phase+2,speed:phase?1.34:0,working:work})
 }
 stage.dolly(0);stage.dolly(mag)
 stage.draw(w,0,true)
 if(!resident)return {}
 const level=resident.level()
 let triangles=0,batches=0
 if(resident.group.visible)for(const obj of resident.group.children){
   if(!obj.visible)continue
   triangles+=obj.geometry.index.count/3
   if(!obj.geometry.attributes.position.array.every(Number.isFinite))throw Error('invalid pose')
   batches++
 }
 return {level,triangles,batches}
}
window.stopView=()=>stage.dispose()
window.booted=true`
const built=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const files=new Map([['/rig.js',built.outputFiles[0].contents],['/rig.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100dvh}</style><canvas id="vista"></canvas><script type=module src="./rig.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
const mark=[-6.63,6.98,2.64]
const poses=scene==='snow'?{
  arrival:[-1.28,11.85,.041,.042,false,1,[.82,5.67,-2.235,0,1]],
  whole:[-4.16,8.81,.161,.126,true,1.3,[-3.58,5.29,2.68,0,1]],
  portrait:[-3.02,6.824,-.36,.121,true,1.93,[-3.58,5.29,2.68,0,1]],
  profile:[-5.75,6.02,1.22,.175,true,1.06,[-3.58,5.29,2.91,0,1]],
  hands:[-3.348,6.912,-.181,.32,true,1.84,[-3.58,5.29,2.91,0,1]],
  ground:[-3.315,7.309,.207,.772,true,1.18,[-3.58,5.29,2.91,0,1]],
  reverse:[-3.315,7.309,.207,.772,true,1.18,[-3.58,5.29,2.91,.75,1]],
  behind:[-1.28,11.85,0,.15,false,1,[-1.28,13.28,0]],
  far:[-1.28,11.85,.05,.038,true,1,[-1.48,-3.55,.14]],
  distant:[-13.333,16.584,.76,.051,true,1,[6.84,-5.05,.35]],
  working:[-1.59,5.94,-1.18,.32,true,1,[-3.58,5.29,1.876,0,1]],
  walking:[-4.13,1.56,-.459,.169,true,1.6,[-5.64,-2.94,2.68,.603]],
  resting:[-.52,.137,-.245,.161,true,1.29,[-1.48,-3.55,2.925]],
  back:[-4.13,1.56,-.459,.169,true,1.6,[-5.64,-2.94,-.566,.916]]
}:{
  arrival:[-6.86,12.9,.444,.139,false,1,mark],
  road:[-6.74,11.58,-.04,.11,false,1,mark],
  parcel:[-6.98,9.6,.15,.147,true,1,[-6.63,6.98,.14,.368]],
  portrait:[-6.47,8.58,-.08,.044,true,1.92,mark],
  work:[-6.47,8.94,-.08,-.035,true,1.06,[...mark,0,1]],
  whole:[-6.68,10.71,.04,.128,true,1.05,mark],
  profile:[-8.55,8.11,1.057,.053,true,1.04,mark],
  canopy:[-6.98,9.64,.119,-.31,true,1.62,mark],
  climb:[-5.374,-4.55,1.63,-.188,true,1,[-2.04,-4.67,1.57,1.054]],
  lookout:[-2.104,-4.42,1.58,-.032,true,1,[.77,-4.62,3.01]],
  toes:[-1.32,-4.42,1.58,.43,true,1.47,[.94,-4.62,1.573,1.434]],
  bank:[-6.52,.285,.932,-.27,true,1.3,[.77,-4.62,3.01]],
  across:[7.06,2.6,-.714,-.243,true,1.17,[.77,-4.62,3.01]],
  fromWest:[-8.4,-4.9,1.62,-.24,true,1.08,[.77,-4.62,3.01]],
  behind:[-6.86,5.32,0,.139,false,1,[-6.86,7,0]],
  far:[-6.86,9.4,.45,.039,true,1,[.77,-4.62,3.01]],
  distant:[-6.77,19.54,.47,.079,true,1,[7.2,-4.62,3.01]]
}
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
    if(!process.env.BASELINE){
      assert(active.batches<=2)
      if(['whole','portrait','climb'].includes(key))assert.equal(active.level,2)
      if(key==='far')assert(active.level===1&&active.triangles<2500)
      if(key==='behind'||key==='distant')assert.equal(active.level,0)
    }
  }
  await writeFile(out+'/people.json',JSON.stringify(report))
  await page.evaluate(()=>window.stopView())
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
