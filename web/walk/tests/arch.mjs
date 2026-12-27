// Sample the finished render mesh from below and above with independent rays.
// The navigation equations are only a comparator, never the hit surface.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const code=await build({stdin:{contents:"export * from './kit';export * from './river';export * from './places'",resolveDir:root},bundle:true,format:'esm',write:false})
const {Kit,bridge,bridgeHeight}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const up=new Raycaster(new Vector3(),new Vector3(0,1,0)),down=new Raycaster(new Vector3(),new Vector3(0,-1,0))
function buildSpan(major){
  const k=new Kit(new MeshBasicMaterial({side:DoubleSide}))
  bridge(k,major);k.finish();k.group.updateMatrixWorld()
  function hit(ray,x,z){
    ray.ray.origin.set(x,ray===up?.014:5.5,z)
    const events=ray.intersectObjects(k.group.children,false)
    assert(events.length,'open seam at '+[major,x,z])
    return events[0].point.y
  }
  return {ceiling:(x,z)=>hit(up,x,z),deck:(x,z)=>hit(down,x,z)}
}
const river=buildSpan(true),minor=buildSpan(false)
let rays=0,overheadError=0,pathError=0
for(const span of [river,minor]){
  for(let i=-74;i<=74;i++){
    const x=i*.06
    for(const z of [-1.558,-1.241,-.554,-.007,.55,1.21,1.558]){
      const expected=-.21+2.91*Math.sqrt(1-(x/4.86)**2)
      const delta=expected-span.ceiling(x,z)
      overheadError=Math.max(overheadError,Math.abs(delta));rays++
      assert(Math.abs(delta)<.019,JSON.stringify({x,z,delta}))
    }
  }
  for(let i=-88;i<=88;i++)for(const z of [-1.215,-.44,.003,.731,1.215]){
    const x=i*.061,delta=span.deck(x,z)-bridgeHeight(x)
    pathError=Math.max(pathError,Math.abs(delta));rays++
    assert(Math.abs(delta)<.004,JSON.stringify({x,z,delta}))
  }
}
console.log('OK actual bridge mesh',{rays,overheadError,pathError})
export function samplePassage(cameras,hulls){
  function min(list){
    assert(list.length>60)
    return Math.min(...list.map(({x,y,z})=>river.ceiling(x,z)-y))
  }
  const eye=min(cameras),vessel=min(hulls)
  console.log('OK sampled arch mesh at critical points',{eyes:cameras.length,hulls:hulls.length,eye,vessel})
  assert(eye>.07&&vessel>.035)
}
