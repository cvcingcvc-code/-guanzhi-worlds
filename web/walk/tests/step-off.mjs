// The trailing foot must leave a mark in its own orientation, including
// when the first movement is backwards. Use the live stance as reference.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const source="export * from './traces';export * from './resident';export * from './navigation';export * from './gait'"
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {stride,cycle,snowTraces,Walker,Resident}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
let cases=0
for(const phase of [0,.19,.5,.702])for(const forward of [-1,1])for(const yaw of [0,Math.PI*.5,Math.PI,-Math.PI*.5]){
  const w=new Walker('snow'),r=new Resident('snow'),ground=snowTraces()
  r.working=0
  Object.assign(w,{x:5.76,z:3.9,yaw,face:yaw,paces:phase*cycle,speed:0,steps:phase*cycle})
  const foot=stride(w)[phase<.5?'left':'right']
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const at=lead=>[w.x+foot.x*c+(lead-foot.z)*s,w.z+foot.x*s-(lead-foot.z)*c]
  const toe=at(.108),heel=at(-.048)
  const colour=([x,z])=>{
    const u=Math.floor((6+x-ground.centre.x)*64),v=Math.floor((6+z-ground.centre.y)*64)
    return ground.map.image.data[u+768*v]
  }
  ground.update(w,r,0,true)
  const old=ground.map.version
  w.yaw+=.04
  w.update(.032,0,0)
  ground.update(w,r,.032,true)
  assert.equal(ground.map.version,old,'no contact by looking')
  w.update(.038,0,forward)
  assert(w.speed>.025)
  ground.contact?.(w,r)
  assert.equal(ground.map.version,old)
  ground.update(w,r,.038,true)
  assert.equal(ground.marks(),1,'only the departing stance foot')
  assert(colour(toe)<72&&colour(heel)<72,'both ends of the sole')
  for(let i=0;i<5;i++)ground.update(w,r,.05,true)
  assert.equal(ground.map.version,old+1,'no extra stationary writes')
  ground.map.dispose();cases++
}
console.log('OK',cases,'fore/aft stance alignments, looking in place, one contact per departure')
