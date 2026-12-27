import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'
const base=fileURLToPath(new URL('../src/',import.meta.url))
const out=await build({stdin:{contents:"export * from './kit';export * from './craft'",resolveDir:base},bundle:true,write:false,format:'esm'})
const {Kit,tiles,snow,wood}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const fixture=new MeshBasicMaterial({side:DoubleSide})
const up=new Raycaster(new Vector3(),new Vector3(0,1,0))
let rays=0,exposed=0,holes=0,first
for(const [w,d,h] of [[22.46,7.15,1.765],[17.52,7.15,2.83],[34.91,11.271,3.58],[30.87,9.66,3.11]]){
  const kit=new Kit(fixture)
  tiles(kit,4,w,d,h,true)
  kit.finish()
  const [{mesh,far,mid,all}]=kit.batches
  const g=mesh.geometry
  for(const end of [far,mid,all]){
    g.setDrawRange(0,end)
    for(let i=-11;i<=11;i++)for(const sign of [-1,1]){
      for(const t of [.113,.271,.436,.52,.626,.71,.82,.965,.998]){
        const u=i/11.03
        const x=(w/2-.53*d*(1-t)/2)*u
        const z=sign*d*t/2
        up.ray.origin.set(x,2.6,z)
        const hits=up.intersectObject(mesh)
        rays++
        if(!hits.length){holes++;continue}
        const kind=g.attributes.ink.array[hits[0].face.a*4+3]&15
        if(kind===snow){
          exposed++;first??={w,x,z,t}
        }
        if(Math.abs(u)<.85&&t<.46&&kind!==snow)assert.equal(kind,wood)
      }
    }
  }
}
console.log('Soffit from below',{rays,holes,exposed,first})
assert.equal(holes,0)
assert.equal(exposed,0)
