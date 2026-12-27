import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {Vector3,MeshBasicMaterial} from 'three'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const src=fileURLToPath(new URL('../src/',import.meta.url))
const code="export * from './rice-place';export * from './rice-table'"
const bundle=await build({stdin:{contents:code,resolveDir:src},format:'esm',bundle:true,write:false})
const {setOut,at,places,SettingTable,setting,centres,slideTo}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const runs=[]
for(const v of [1,0,1/6,.5,.89,1/3,2/3,-1,9]){
  const user=new SettingTable()
  user.leave();user.move(NaN);user.leave()
  assert.equal(user.rest,undefined)
  user.move(v);user.leave()
  assert.equal(user.rest,v<1/3?'beside':v>2/3?'apart':'between')
  const where=user.u
  user.move(.61)
  assert.equal(user.u,where)
  user.rethink()
  user.move(.61);assert.equal(user.which,'between')
}
for(const [i,key] of places.entries()){
  assert.equal(setting(centres[key]),key)
  assert.equal(slideTo(centres[key],1),places[Math.min(i+1,2)])
  assert.equal(slideTo(centres[key],-1),places[Math.max(i-1,0)])
}
const mat=new MeshBasicMaterial(),cost=[],lens=setOut(mat)
const {table,camera}=lens
let old=0,released=0,material=0,shared=0
mat.addEventListener('dispose',()=>shared++)
const materials=new Set()
table.traverse(o=>{
  if(!o.isMesh)return
  old++
  o.geometry.addEventListener('dispose',()=>released++)
  if(!materials.has(o.material)&&o.material!==mat){
    materials.add(o.material)
    o.material.addEventListener('dispose',()=>material++)
  }
})
for(const key of [undefined,...places]){
  lens.place({u:key?centres[key]:.9,rest:key})
  let triangles=0,meshes=0
  table.traverseVisible(o=>{
    if(o.isMesh){meshes++;triangles+=o.geometry.index.count/3}
  })
  cost.push({setting:key||'open',meshes,triangles})
}
const sizes=['1920x1080','1440x900','1280x800','768x1024','430x932','393x852','390x844','375x812','360x740','844x390','568x320','453x320','320x568']
for(const size of sizes){
  const [w,h]=size.split('x').map(Number)
  const top=h<500?62:100,bottom=h<500?105:191
  const r=lens.aim(w,h,top,bottom)
  assert(r.right-r.left>=95,size)
  let closest=Infinity,pixels=Infinity,drift=0
  for(let k=0;k<=20;k++){
    const u=k/20
    lens.place({u,rest:setting(u)})
    table.updateMatrixWorld()
    const c=table.localToWorld(new Vector3(at(u),.107,0)).project(camera)
    const x=(c.x+1)*w*.5,y=(1-c.y)*h*.5
    drift=Math.max(drift,Math.abs(x-(r.left+u*(r.right-r.left))),Math.abs(y-r.top))
    // Measure the actual near bowl and both gesture extremes, not the UI.
    let lo=Infinity,hi=-Infinity
    const v=new Vector3()
    const bowl=table.children.find(o=>o.name==='hot-rice')
    assert(bowl)
    bowl.traverseVisible(m=>{
      if(!m.isMesh)return
      const p=m.geometry.attributes.position
      for(let n=0;n<p.count;n++){
        v.fromBufferAttribute(p,n).applyMatrix4(m.matrixWorld).project(camera)
        const x=(v.x+1)*w*.5,y=(1-v.y)*h*.5
        closest=Math.min(closest,x,w-x,y-top,h-bottom-y)
        lo=Math.min(lo,x);hi=Math.max(hi,x)
      }
    })
    pixels=Math.min(pixels,hi-lo)
  }
  runs.push({size,drift,pixels,closest})
}
lens.dispose()
assert.equal(table.children.length,0)
assert(old===released&&material===materials.size&&shared===0)
console.table(cost)
console.table(runs)
assert(runs.every(r=>r.drift<=.001&&r.pixels>=44&&r.closest>=4))
const out=resolve(process.env.OUT||'.artifacts/walk/setting')
await mkdir(out,{recursive:true})
await writeFile(out+'/table.json',JSON.stringify({cost,runs,released,material,shared}))
console.log('OK projected bowl size, action positions, geometry and disposal')
