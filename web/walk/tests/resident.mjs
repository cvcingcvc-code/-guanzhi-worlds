// Deterministic pedestrians and a real Walker. No game query can edit the actor.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const source="export * from './resident';export * from './navigation';export * from './places';export * from './gait'"
const result=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {Resident,Walker,distance,direct,walkable,wrap,floor,stride}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const far={x:-6.8,z:12.9,face:0,speed:0}
function test(w,t=142,dt=1/30){
  const c=new Resident()
  c.settle(w)
  const passed=new Set(),acts=new Set()
  let gap=Infinity,hop=0,landing=0,twist=0
  for(let n=0;n<t/dt;n++){
    const p={x:c.x,z:c.z},f=c.face
    c.update(dt,w)
    assert(direct(c.land,p,c),'cuts a corner at '+c.x+' '+c.z)
    assert(walkable(c.land,c.x,c.z))
    assert(Number.isFinite(c.y+c.face+c.speed+c.working+c.glance))
    assert.equal(c.y,floor(c.land,c.x,c.z))
    for(const [i,m] of c.stops.entries())if(distance(m,c)<.1)passed.add(i)
    acts.add(c.activity)
    gap=Math.min(gap,distance(c,w))
    hop=Math.max(hop,distance(p,c)/dt)
    twist=Math.max(twist,Math.abs(wrap(f-c.face))/dt)
    const {left,right}=stride(c)
    landing=Math.max(landing,Math.abs(left.y-left.lift-right.y+right.lift))
  }
  console.log(w.x,w.z,[...passed].join(),[...acts].join(),{gap,hop,twist,landing,metres:c.steps})
  assert(hop<5&&twist<3.41&&landing<.58)
  assert(gap>=.82)
  assert(passed.has(0)&&passed.has(5)&&c.steps>48,'did not return from opposite bank')
  return acts
}
for(const dt of [1/60,.064,.16,.32]){
  const a=test(far,146,dt)
  for(const v of ['walk','rest','watch','work'])assert(a.has(v))
}
for(const [x,z] of [[-7.33,0],[0,-4.5],[2.14,-3.61],[-7.04,3.26],[-4.83,-4.57],[7.5,-4.72],[-6.7,-4.48]]){
  test({x,z,face:0,speed:0})
}
let collisions=0
for(let x=-7.66;x<7.6;x+=.51)for(let z=-5.31;z<=-3.36;z+=.46){
  const r=new Resident(),w={...far,x,z}
  let max=-9,min=40
  for(let n=0;n<950;n++){
    r.update(.087,w)
    max=Math.max(max,r.x);min=Math.min(min,distance(r,w))
  }
  assert(max>=5&&r.steps>=41&&min>=.78,JSON.stringify({x,z,max,metres:r.steps,min}))
  collisions++
}
console.log('OK bridge clearance',collisions)
const c=new Resident()
c.settle(c.stops[0])
assert(distance(c,c.stops[0])>2.6)
const p={x:c.x,z:c.z}
c.update(.38,far,true)
assert.deepEqual(p,{x:c.x,z:c.z})
c.invited=true
for(let i=0;i<200;i++)c.update(.04,far)
assert(c.activity==='talk'&&c.steps===0)
c.invited=false
for(let i=0;i<520;i++)c.update(.04,far)
assert(c.steps>7)
const r=new Resident(),w=new Walker('river')
let gap=Infinity
for(let i=0;i<18;i++){
  assert(w.go(r.stops[i%2?0:5]))
  for(let n=0;n<400&&w.route.length;n++){
    const dt=1/30
    w.update(dt,0,0,false)
    r.update(dt,w)
    gap=Math.min(gap,distance(w,r))
    assert(walkable('river',r.x,r.z))
  }
  assert(!w.route.length,'blocked player')
}
console.log('Crossing with auto walker',gap,r.steps)
assert(gap>.73&&r.steps>32)
console.log('OK pedestrian')
