// Match the original geometry at every LOD. Test from outside the solids.
// A back-facing wall must not vanish when the camera looks through a window.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {DoubleSide,FrontSide,MeshBasicMaterial,PerspectiveCamera,Vector3,Raycaster} from 'three'
import assert from 'node:assert/strict'
const source=await build({stdin:{contents:"export * from './kit';export * from './river';export * from './palace'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {Kit,riverStage,palaceStage,leaf,willow}=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'))
const both=new MeshBasicMaterial({side:DoubleSide}),single=new MeshBasicMaterial({side:FrontSide})
const kit=f=>new Kit(both,12,f)
const sorted=(batch,level)=>{
  const ix=batch.mesh.geometry.index.array
  const list=[]
  const from=batch.offsets[level],to=from+batch[['far','mid','all'][level]]
  for(let i=from;i<to;i+=3)list.push(ix[i]+'/'+ix[i+1]+'/'+ix[i+2])
  return list.sort()
}
const same=(g,h,key)=>{
  const a=g.attributes[key],b=h.attributes[key]
  assert.equal(a.count,b.count)
  assert.equal(Buffer.compare(Buffer.from(a.array.buffer),Buffer.from(b.array.buffer)),0,key)
}
for(const scene of [riverStage,palaceStage]){
  const base=kit(),test=kit(single)
  for(const w of [base,test]){scene(w);w.finish()}
  let grouped=0,outer=0,count=0,views=0
  assert.equal(base.batches.length,test.batches.length)
  for(const [index,batch] of test.batches.entries()){
    const old=base.batches[index],g=batch.mesh.geometry
    const m=batch.mesh.material
    for(const k of ['position','normal','ink'])same(g,old.mesh.geometry,k)
    for(let i=0;i<3;i++)assert.deepEqual(sorted(batch,i),sorted(old,i))
    count+=batch.all/3
    if(m===both)continue
    if(Array.isArray(m)){
      grouped++
      assert(m[0]===both&&m[1]===single)
      const [a,b]=g.groups
      assert(a.start===0&&a.count===b.start&&b.start+b.count===batch.all)
    }else assert.equal(m,single)
    const start=g.groups[1]?.start||0
    for(let i=start;i<g.index.count;i++){
      const kind=g.attributes.ink.array[4*g.index.array[i]+3]
      assert(kind<16&&kind!==leaf&&kind!==willow)
    }
    outer+=(g.index.count-start)/3
  }
  const camera=new PerspectiveCamera(67,390/844,.065,158)
  for(const x of [-6,0,8])for(const z of [-13,-2,10,17])for(let i=0;i<8;i++)for(const scale of [.39,1])for(const reflection of [false,true]){
    camera.position.set(x,reflection?-2:2,z)
    camera.rotation.set(reflection?.27:-.27,i*Math.PI/4,0,'YXZ')
    camera.updateMatrixWorld()
    for(const k of [base,test])k.focus(camera,scale,reflection)
    for(const [j,e] of test.batches.entries()){
      const prior=base.batches[j]
      assert.equal(e.mesh.visible,prior.mesh.visible)
      if(!e.mesh.visible)continue
      const {start,count}=e.mesh.geometry.drawRange
      assert.equal(count,prior.mesh.geometry.drawRange.count)
      assert(start+count<=e.all&&start>=0)
      let n=0
      for(const b of e.mesh.geometry.groups)n+=Math.max(0,Math.min(b.start+b.count,start+count)-Math.max(start,b.start))
      if(e.mesh.geometry.groups.length)assert.equal(n,count)
    }
    views++
  }
  test.shadows()
  for(const {mesh,offsets,mid} of test.batches)assert.deepEqual(mesh.geometry.drawRange,{start:offsets[1],count:mid})
  assert(outer>10000&&outer<count&&grouped>0)
  console.log(scene.name,{batches:base.batches.length,count,outer,grouped,views})
}
const sample=kit(single)
sample.box(0,0,0,1,1,1,0)
sample.pole(2,-.5,0,1,.5,0)
sample.finish()
const [mesh]=sample.group.children
assert.equal(mesh.material,single)
for(const x of [0,2])for(const [u,v,w] of [[1,.01,.04],[-1,.06,-.11],[.01,1,.06],[.11,-1,.04],[.021,.03,1],[-.01,.01,-1]]){
  const dir=new Vector3(u,v,w).normalize()
  const ray=new Raycaster(new Vector3(x,0,0).addScaledVector(dir,.9),dir.negate())
  const hits=ray.intersectObject(mesh)
  assert(hits.length>0&&hits[0].distance<.6)
}
const open=kit(single)
open.relief(0,0,0,1,1,1,0)
open.hanging(1,()=>open.box(0,0,0,.4,.5,.1,0))
open.box(0,0,0,1,1,1,0,leaf)
open.lathe(0,0,0,[[0,.25],[1,.25]],0)
open.finish()
assert.equal(open.group.children[0].material,both)
console.log('OK all LOD triangles, attributes, views, shadow ranges and open surfaces')
