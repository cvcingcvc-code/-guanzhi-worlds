// Conservative back-projection test, independent of the shader. A screen
// sample within UV reach of the river must never come from a rejected box.
import {build} from 'esbuild'
import {Box3,PerspectiveCamera,Vector3} from 'three'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const js=await build({stdin:{contents:"export * from './reflected-banks';export * from './kit';export * from './river';export {walkable} from './places'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {waterWidth,ReflectedBanks,Kit,riverStage,walkable,seeded}=await import('data:text/javascript;base64,'+Buffer.from(js.outputFiles[0].contents).toString('base64'))
const banks=new ReflectedBanks(),eye=new PerspectiveCamera(67,390/844,.065,158)
const direction=new Vector3(),uv=new Vector3(),sample=new Vector3(),wind=new Vector3(),box=new Box3(),p=new Vector3()
const random=seeded(560172),k=new Kit()
riverStage(k);k.finish()
const cases=[]
let safe=0,outside=0,boundary=0
assert(!banks.set(eye))
const fractions=[.003,.997]
for(const aspect of [390/844,768/1024,1280/800,844/390]){
 eye.aspect=aspect;eye.fov=aspect<.78?67:59
 for(const [x,z] of [[-8.6,17.77],[-5.95,7.65],[-8,1.58],[6.2,-11.55],[7.93,13.25],[9.01,-.57]]){
  if(!walkable('river',x,z))throw Error('Bad camera '+x+' '+z)
  eye.position.set(x,-2.276,z)
  eye.up.set(0,-1,0)
  for(const zoom of [.84,1,2]){
   eye.zoom=zoom
   if(zoom===.84)eye.setViewOffset(1200,800,80,-30,1200,800)
   else eye.clearViewOffset()
   eye.aspect=aspect
   eye.updateProjectionMatrix()
   const costs=[]
   for(let j=-24;j<24;j++){
    const yaw=j*Math.PI/24,pitch=zoom===1?.21:random()*1.24-.36
    direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
    eye.lookAt(direction.add(eye.position));eye.updateMatrixWorld()
    assert(banks.set(eye))
    for(let trial=0;trial<45;trial++){
      p.set(trial%3===1?waterWidth/2:trial%3===2?-waterWidth/2:(random()-.5)*waterWidth,0,72*random()-36)
      const front=p.clone().applyMatrix4(eye.matrixWorldInverse)
      if(front.z>=-.001)continue
      uv.copy(p).project(eye).multiplyScalar(.5).addScalar(.5)
      if(Math.max(Math.abs(uv.x-.5),Math.abs(uv.y-.5))>.613)continue
      for(let edge=0;edge<6;edge++){
        const reach=.248
        const project=(v,r)=>2*Math.min(fractions[1],Math.max(fractions[0],v+reach*r))-1
        const x=project(uv.x,edge<4?Math.sign(edge%2-.5):random()*2-1)
        const y=project(uv.y,edge<4?Math.sign(edge-1.5):random()*2-1)
        sample.set(x,y,.5).unproject(eye).sub(eye.position).normalize()
        sample.multiplyScalar(.4+random()*65).add(eye.position)
        wind.set(random()-.5,random()-.5,random()-.5).multiplyScalar(.68)
        sample.add(wind);box.min.copy(sample);box.max.copy(sample)
        assert(!banks.excludes(box),'visible or wind-expanded point excluded')
        safe++
        if(Math.abs(p.x)===waterWidth/2)boundary++
      }
    }
    if(zoom===1){
      const totals=[]
      for(const clip of [false,true]){
        const old=banks.excludes
        let count=0,sum=0
        // Compare exactly the same boxes and index ranges with and without
        // bank clipping. Do not lower either geometry budget in visibility.
        const prototype=ReflectedBanks.prototype
        if(!clip)prototype.excludes=()=>false
        try{k.focus(eye,1,true)}finally{prototype.excludes=old}
        for(const m of k.group.children)if(m.visible){sum+=m.geometry.drawRange.count/3;count++}
        totals.push({sum,count})
      }
      const [a,b]=totals
      assert(a.sum>=b.sum&&a.count>=b.count)
      if(a.sum>b.sum)outside++
      costs.push({j,before:a.sum,after:b.sum,skipped:a.sum-b.sum})
    }
   }
   if(zoom===1){
     const sum=key=>costs.reduce((s,c)=>s+c[key],0)
     const along=costs.filter(v=>Math.abs(v.j)<=6)
     cases.push({aspect,x,z,samples:costs.length,before:sum('before'),after:sum('after'),directions:costs.filter(v=>v.skipped>0).length,along:along.sort((a,b)=>b.skipped-a.skipped)[0]})
   }
  }
 }
}
const report={method:'Independent inverse projection, deterministic edge/ripple/offset/wind challenges. Geometry only, not frame times.',safe,boundary,outside,cases}
const out=resolve(process.env.OUT||'.artifacts/walk/bank-space')
await mkdir(out,{recursive:true})
await writeFile(resolve(out,'geometry.json'),JSON.stringify(report,null,2)+'\n')
console.log('safe',safe,'edge',boundary,'positions with lower draw cost',outside)
assert(safe>10000&&boundary>4000&&outside>10)
