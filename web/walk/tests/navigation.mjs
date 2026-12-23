import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './places'; export * from './navigation'",resolveDir:root},bundle:true,format:'esm',write:false})
const {walkable,lands,landmarks,Walker,nearPin,path,distance}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
let count=0,samples=0
for(const k in lands){
  const points=[lands[k].spawn,...landmarks[k].map(s=>s.pos)]
  assert.equal(nearPin(k,points[0]).id,landmarks[k][0].id)
  let free=new Walker(k)
  for(let t=0;t<12000;t++){
    free.turn(.061*Math.sin(t*.023),0)
    free.update(.04,Math.sin(t*.008),1,true)
    assert(walkable(k,free.x,free.z))
    if(t%240===0)points.push({x:free.x,z:free.z})
  }
  for(const p of points){
    assert(walkable(k,p.x,p.z),JSON.stringify([k,p]))
    for(const pin of landmarks[k]){
      let w=new Walker(k)
      w.x=p.x;w.z=p.z
      assert(w.go(pin.pos,pin),JSON.stringify([k,p,pin.id]))
      for(let i=0;i<800&&w.route.length;i++){
        w.update(.042,0,0)
        samples++
        assert(walkable(k,w.x,w.z))
      }
      assert(distance(w,pin.pos)<.001,JSON.stringify([k,p,pin.id,w.x,w.z]))
      assert.equal(nearPin(k,w)?.id,pin.id)
      const again=new Walker(k,w.pose())
      assert(again.framed&&again.arrived===pin,'restore the composition at '+pin.id)
      again.turn(.1,0)
      const manual=new Walker(k,again.pose())
      assert(!manual.framed&&!manual.arrived)
      count++
    }
  }
  assert.deepEqual(path(k,points[0],{x:1e5,z:222}),[])
  free.go(landmarks[k][0].pos)
  free.update(.05,1,0)
  assert.equal(free.route.length,0)
}
console.log('Walk routing OK', {paths:count,samples, manualSteps:24000})
