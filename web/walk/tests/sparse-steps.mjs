// A rendered frame is not a simulation tick. Replay the same manual
// movement through 60-ms ticks while only submitting every nth frame.
// Compare texels in world space so recentering is not a false failure.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/sparse-steps')
await mkdir(out,{recursive:true})
const source="export * from './traces';export * from './resident';export * from './navigation';export * from './gait'"
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {snowTraces,Resident,Walker}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const forward=[0,1],right=[1,0],back=[0,-1]
function route(n,k=forward){return Array.from({length:n},()=>k)}
const paths=[
  ['walk',route(23),false],
  ['dash',route(16),true],
  ['turn',[...route(10),...route(8,right),...route(6,back)],false],
  ['return',[...route(12),...route(12,back)],false]
]
function run(ticks,sprint,every){
  const w=new Walker('snow'),p=new Resident('snow'),s=snowTraces()
  Object.assign(w,{x:5.76,z:3.9,face:0,yaw:0})
  p.working=0
  s.update(w,p,0,true)
  let sends=0
  for(const [k,[x,z]] of ticks.entries()){
    const v=s.map.version
    w.update(.06,x,z,sprint)
    s.contact?.(w,p)
    assert.equal(s.map.version,v,'simulation does not upload textures')
    if((k+1)%every===0||k===ticks.length-1){
      s.update(w,p,.06,true)
      if(s.map.version!==v)sends++
    }
  }
  const ink=new Map(),array=s.map.image.data
  for(let i=0;i<array.length;i++)if(array[i]!==128){
    const x=i%768+64*s.centre.x,z=Math.floor(i/768)+64*s.centre.y
    ink.set(4096*z+x,array[i])
  }
  const moved=w.steps,count=s.marks()
  w.z=14;w.x=-3
  s.contact?.(w,p)
  s.update(w,p,.06,true)
  assert.equal(s.marks(),count,'no teleport marks')
  s.map.dispose()
  return {moved,count,ink,sends}
}
const observations=[]
for(const [name,ticks,sprint] of paths){
  const base=run(ticks,sprint,1)
  assert(base.count>=4&&base.moved>3.6)
  for(const stride of [2,4,6,9,12,18,24]){
    const q=run(ticks,sprint,stride)
    assert.equal(base.moved,q.moved)
    const union=new Set([...base.ink.keys(),...q.ink.keys()])
    let changed=0
    for(const key of union)if(q.ink.get(key)!==base.ink.get(key))changed++
    const row={name,ticks:ticks.length,stride,metres:+base.moved.toFixed(4),fine:base.count,sparse:q.count,changed,all:union.size,sends:q.sends}
    observations.push(row)
    if(stride===12||stride===24)console.log(name,stride,base.count,q.count,changed)
  }
}
await writeFile(out+'/contact.json',JSON.stringify({tickMs:60,observations},null,2)+'\n')
assert.equal(observations.filter(r=>r.changed||r.fine!==r.sparse).length,0,'snow contact must match the simulated path')
console.log('OK 28 sparse paths, no missing or displaced prints')
