// Numeric checks and actual render comparisons are separate.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const source="export * from './traces';export * from './resident';export * from './navigation';export * from './gait'"
const result=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {snowTraces,Resident,Walker,cycle}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const w=new Walker('snow'),p=new Resident('snow')
const s=snowTraces()
Object.assign(w,{x:5.76,z:3.9,face:0,speed:1})
p.working=0
const data=s.map.image.data
const sample=(x,z)=>{
  const i=Math.floor((x-s.centre.x+6)*64),j=Math.floor((z-s.centre.y+6)*64)
  return data[i+j*768]
}
s.update(w,p,.25,false)
assert(data.every(x=>x===128))
const print={x:w.x+.097,z:w.z-cycle*.25-.1}
w.paces=2;w.z-=2
s.update(w,p,.25,false)
assert.equal(s.marks(),3)
const v=sample(print.x,print.z)
assert(v<69)
const centre=s.centre.clone()
const width=s.map.image.width
assert.equal(width,768)
w.z-=2.19;w.paces+=2.19
s.update(w,p,.25,false)
assert(!s.centre.equals(centre),'crossed a recentering boundary')
assert.equal(sample(print.x,print.z),v,'stays pinned after origin change')
const count=s.marks()
w.x=1;w.z=2
s.update(w,p,.25,false)
assert.equal(s.marks(),count,'no jump between saved positions')
p.working=1
for(let i=0;i<37;i++){p.clock=i*.101;s.update(w,p,.101,false)}
assert(s.marks()>count+7)
p.working=0
for(let i=0;i<115;i++)s.update(w,p,.34,false)
assert.equal(s.marks(),0)
assert(data.every(x=>x===128))
const settled=s.map.version
for(let i=0;i<90;i++)s.update(w,p,.341,false)
assert.equal(s.map.version,settled,'no uploads after fade')
let top=0
for(let i=0;i<5000;i++){
  const d=i%34<17?1:-1
  w.face=d===1?0:Math.PI;w.z-=d*.52;w.paces+=.52
  s.update(w,p,.14,false)
  top=Math.max(s.marks(),top)
}
assert(top<=86)
const noSteps=snowTraces()
w.z=-11.1
noSteps.update(w,p,.25,true)
w.z--;w.paces++
noSteps.update(w,p,.25,true)
assert(!noSteps.marks(),'no prints in the air on stairs')
s.map.dispose();noSteps.map.dispose()
console.log('OK heel, toe, three crossed phases, origin change, interruption, sweeping, clearing, pause, steps, 5000 frames',{top,bytes:data.byteLength})
