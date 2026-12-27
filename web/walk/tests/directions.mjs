import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {Group,Vector3,MeshBasicMaterial,PerspectiveCamera} from 'three'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const src=fileURLToPath(new URL('../src/',import.meta.url))
const source=['navigation','places','directions','sweeper','indicate','resident','encounter','neighbour'].map(s=>"export * from './"+s+"'").join(';')
const bundle=await build({stdin:{contents:source,resolveDir:src},format:'esm',bundle:true,write:false})
const {Resident,Walker,neighbour,heading,meet,directions,indication,direct,walkingMetres,findPin,stance,showWay,sweepPose,wrap,TAU}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const rows=[]
for(const land of ['river','snow']){
  const ids=land==='river'?['tea','bell']:['catkin','drum']
  const actor=new Resident(land),w=new Walker(land)
  for(const id of ['boat','pollution',land==='river'?'drum':'tea','__proto__',''])assert.equal(directions(w,id),undefined)
  for(const stop of actor.stops){
    Object.assign(actor,{x:stop.x,z:stop.z,face:stop.face})
    Object.assign(w,new Walker(land))
    const meeting=meet(w,actor)
    assert(meeting)
    Object.assign(w,meeting.pos)
    const original=JSON.stringify(w)
    for(const id of ids){
      const way=directions(w,id),pin=findPin(id)
      assert(way)
      assert.equal(JSON.stringify(w),original)
      assert.equal(way.metres,walkingMetres(w,way.route))
      for(const [i,p] of way.route.entries())assert(direct(land,way.route[i-1]||w,p))
      const walker=new Walker(land)
      Object.assign(walker,meeting.pos)
      assert(walker.go(pin.pos,pin))
      assert.deepEqual(walker.route,way.route)
      rows.push({land,id,stop:[stop.x,stop.z],from:[w.x,w.z],first:way.first,legs:way.route.length,metres:way.metres})
    }
  }
}
const summary={routes:rows.length,poses:0,smallestSeparation:1,biggestSlip:0,handError:0,broomError:0,largestTurn:0}
const rig=new Group(),torso=new Group(),body=new Group(),shaft=new Group(),brush=new Group()
rig.add(torso,shaft,brush)
torso.add(body);body.position.y=-.863
function arm(s){
  const upper=new Group(),lower=new Group(),hand=new Group()
  body.add(upper);upper.add(lower);lower.add(hand)
  upper.position.set(.21*s,1.356,0);lower.position.y=-.307;hand.position.y=-.284
  return {upper,lower,hand}
}
const l=arm(-1),r=arm(1),sweep=sweepPose(l,r,shaft,brush)
const p=new Vector3(),q=new Vector3()
for(const land of ['river','snow']){
  const winter=land==='snow'
  const show=showWay(l,r,winter)
  const actor=new Resident(land)
  const snapshot=JSON.stringify(actor)
  for(let i=-32;i<=32;i++){
    let previous
    const way={bearing:actor.face+TAU*i/64}
    for(let j=0;j<=80;j++){
      const sign=indication(actor.face,{way,amount:j/80})
      const s=stance(actor,sign)
      assert(s.left.lift>=0&&s.right.lift>=0&&Math.min(s.left.lift,s.right.lift)<1e-6)
      const feet=[s.left,s.right].map(f=>({
        x:Math.cos(sign.turn)*f.x-Math.sin(sign.turn)*f.z,z:Math.sin(sign.turn)*f.x+Math.cos(sign.turn)*f.z,lift:f.lift
      }))
      summary.smallestSeparation=Math.min(summary.smallestSeparation,Math.hypot(feet[0].x-feet[1].x,feet[0].z-feet[1].z))
      if(previous)for(const [idx,f] of feet.entries()){
        const b=previous[idx]
        if(f.lift<1e-6&&b.lift<1e-6)summary.biggestSlip=Math.max(summary.biggestSlip,Math.hypot(f.x-b.x,f.z-b.z))
      }
      previous=feet
      summary.largestTurn=Math.max(summary.largestTurn,Math.abs(sign.turn))
      torso.position.set(.018*s.weight,.922,0)
      torso.rotation.set(winter?-.017:.021,-sign.torso,(winter?.018:.014)*s.weight)
      if(winter){
        const step=Math.min(1,(sign.upFront+sign.upBack)*8)
        const {lift}=sweep(0,0,0,1-step)
        assert(lift>=0)
        if(j===0||j===80)assert(lift<1e-6)
      }
      else{
        l.upper.rotation.set(.039,0,-.229);l.lower.rotation.set(.194,0,0)
        r.upper.rotation.set(.137,0,.21);r.lower.rotation.set(1.68,0,0)
      }
      show(sign)
      const pointing=sign.side<0?l:r,held=sign.side<0?r:l
      if(winter){
        held.hand.getWorldPosition(p);shaft.worldToLocal(p)
        summary.broomError=Math.max(summary.broomError,Math.hypot(p.x,p.z))
        assert(p.y>0&&p.y<1.51)
      }
      if(sign.arm===1){
        pointing.hand.getWorldPosition(p);pointing.upper.getWorldPosition(q)
        const radians=Math.atan2(p.x-q.x,q.z-p.z)
        summary.handError=Math.max(summary.handError,Math.abs(wrap(radians+sign.turn-TAU*i/64)))
      }
      summary.poses++
    }
  }
  assert.equal(JSON.stringify(actor),snapshot)
}
// Inspect the same batched costume, hand props and foot shadows used in
// the game, including a second answer and an exact return to rest.
const meshChecks=[]
for(const land of ['river','snow']){
  const actor=neighbour(new MeshBasicMaterial(),land),w=new Walker(land)
  const mark=meet(w,actor.actor)
  assert(mark)
  actor.actor.settle(w)
  Object.assign(w,mark.pos)
  Object.assign(actor.actor,{face:heading(actor.actor,w),working:0,activity:'talk'})
  const ids=land==='river'?['bell','tea']:['drum','catkin']
  const fixed=JSON.stringify(actor.actor)
  const eye=new PerspectiveCamera(55,1,.05,120)
  const mesh=(sign,near)=>{
    actor.show(eye,w,true,sign)
    assert.equal(actor.level(),near?2:1)
    assert(actor.group.visible)
    const visible=actor.group.children.filter(child=>child.visible)
    assert.equal(visible.length,2)
    return visible.find(child=>child.geometry.attributes.ink).geometry
  }
  for(const near of [true,false]){
    eye.position.set(w.x,w.y+1.55,w.z+(near?.5:12))
    const g=mesh(undefined,near)
    const samples=g.attributes.position,points=samples.array.slice(),index=g.index
    let count=0,changed=0
    for(const id of ids){
      const way=directions(w,id)
      for(let j=0;j<25;j++){
        const output=mesh({way,amount:j/24},near)
        assert.equal(output,g)
        assert.equal(output.index,index)
        assert.equal(output.attributes.position,samples)
        assert(samples.array.every(Number.isFinite))
        if(j===24&&samples.array.some((v,i)=>Math.abs(v-points[i])>.06))changed++
        count++
      }
      mesh(undefined,near)
      assert.deepEqual(samples.array,points)
    }
    // Include held tools, exclude the existing foot shadow.
    const [pointBudget,faceBudget]=land==='snow'?
      near?[12202,7968]:[2860,1424]:
      near?[15942,9600]:[2884,1414]
    assert(samples.count<=pointBudget&&index.count/3<=faceBudget)
    assert.equal(changed,2)
    assert.equal(JSON.stringify(actor.actor),fixed)
    meshChecks.push({land,near,count,changed,vertices:samples.count,triangles:index.count/3})
  }
}
console.log(meshChecks)
console.log(summary)
const out=resolve(process.env.OUT||'.artifacts/walk/directions')
await mkdir(out,{recursive:true})
await writeFile(out+'/directions.json',JSON.stringify({summary,rows,meshChecks}))
assert(summary.routes===26&&rows.some(r=>r.legs>1))
assert(summary.smallestSeparation>.14&&summary.biggestSlip<1e-6)
assert(summary.smallestSeparation>.175&&summary.largestTurn<=1.36)
assert(summary.broomError<.002&&summary.handError<=.121)
console.log('OK route equivalence, heading, pivot, arm direction, remaining grip')
