// Bound the articulated person against the real back shelf, floor,
// table and reachable player space. Exercise all movement and LOD states.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {MeshBasicMaterial,PerspectiveCamera} from 'three'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/keeper')
await mkdir(out,{recursive:true})
const built=await build({stdin:{contents:"export * from './tea-keeper';export * from './places'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const {counter,teaKeeper,bank,walkable}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const camera=new PerspectiveCamera(66,390/844,.06,79)
const model=teaKeeper(new MeshBasicMaterial())
const stats={frames:0,span:0,floor:5,back:5,table:5,minGuest:6,detail:{},max:0}
const aim=(x,z=3.39)=>{
  camera.position.set(x,bank+1.596,z)
  camera.lookAt(counter.x,bank+1.24,counter.z)
  camera.updateMatrixWorld()
}
const guest={x:-11.08,z:3.31}
function pose(reduced=false,enabled=true){
  const r=model.show(camera,guest,enabled,1/24,reduced)
  if(!model.group.visible)return r
  const visible=model.group.children.filter(m=>m.visible)
  assert.equal(visible.length,1)
  const mesh=visible[0]
  stats.detail[r.tier]=r.triangles
  stats.span=Math.max(stats.span,r.span)
  model.group.updateMatrixWorld()
  const p=mesh.geometry.attributes.position.array
  const m=mesh.matrixWorld.elements
  for(let i=0;i<p.length;i+=3){
    const x=m[12]+m[0]*p[i]+m[8]*p[i+2]
    const z=m[14]+m[2]*p[i]+m[10]*p[i+2]
    const y=m[13]+p[i+1]-bank
    if(!Number.isFinite(x+y+z))throw Error('Broken vertex')
    stats.floor=Math.min(stats.floor,y-.008)
    stats.max=Math.max(stats.max,y)
    if(y<.775)stats.back=Math.min(stats.back,x+13.964)
    if(y<.79&&Math.abs(z-3.12)<.83)stats.table=Math.min(stats.table,-13.48-x)
  }
  stats.frames++
  return r
}
aim(-1)
assert.equal(pose().tier,1)
aim(-11.08)
assert.equal(pose().pose,'welcome')
assert.equal(pose().tier,2)
for(let i=0;i<204;i++){
  guest.z=3.36+1.63*Math.sin(i*.038)
  guest.x=-11.07-.45*Math.cos(i*.071)
  assert(walkable('river',guest.x,guest.z))
  if(i===78)model.offer()
  assert.equal(pose().pose,i<78?'welcome':'offer')
}
assert(!model.serving)
model.offer();pose(true)
assert(!model.serving)
const current=()=>model.group.children.find(m=>m.visible).geometry.attributes.position.array
const still=Array.from(current())
for(let i=0;i<5;i++)pose(true)
assert(still.every((n,i)=>n===current()[i]))
guest.x=-6
aim(-5)
assert.equal(pose().pose,'work')
assert(!model.offering)
for(let i=0;i<18;i++){
  aim(i%2?-10:-1)
  assert.equal(pose().tier,i%2?2:1)
}
assert.equal(model.group.children.length,2)
assert.equal(pose(false,false).tier,0)
aim(15)
assert.equal(pose().tier,0)
aim(-7,16)
assert.equal(pose().tier,0)
for(let x=-13.7;x< -11.8;x+=.015)for(let z=1.55;z<=5.24;z+=.015)
  if(walkable('river',x,z))stats.minGuest=Math.min(stats.minGuest,Math.hypot(x-counter.x,z-counter.z))
// Verify that switching guest changes the actual pottery vertices.
for(const [x,tier] of [[-11.08,2],[-1,1],[-11.08,2]]){
  guest.x=-11.08;guest.z=3.31
  aim(x)
  let expected=0
  for(const guestId of [0,2,1,0]){
    model.offer({guest:guestId,order:[0,1,2,0,1,2]})
    const r=model.show(camera,guest,true,1/24,true)
    assert.equal(r.tier,tier)
    const a=model.group.children.find(m=>m.visible).geometry.attributes.ink.array
    const counts=[0,0,0]
    for(let i=0;i<a.length;i+=4){
      const slot=[0x72b3a5,0xe9dfbe,0x326681].indexOf((a[i]<<16)|(a[i+1]<<8)|a[i+2])
      if(a[i+3]===13&&slot!==-1)counts[slot]++
    }
    if(!expected)expected=counts[guestId]
    assert(expected>64)
    assert.equal(counts[guestId],expected)
    assert.equal(counts.reduce((a,b)=>a+b,0),expected)
  }
}
console.log(stats)
await writeFile(out+'/keeper.json',JSON.stringify(stats,null,2)+'\n')
assert(stats.span<=.5721&&stats.span>.42)
assert(stats.floor>=0&&stats.floor<.01&&stats.back>0&&stats.table>0)
assert(stats.minGuest>.71)
assert(stats.detail[1]<stats.detail[2]*.5)
