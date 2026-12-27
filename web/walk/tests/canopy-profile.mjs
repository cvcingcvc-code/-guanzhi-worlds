// Compare the guard profile against both real parasol meshes, in grip
// coordinates, without the runtime tracking or hysteresis allowance.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const source="export {Kit} from './kit';export {parasol,canopyProfile} from './parasol'"
const result=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {Kit,parasol,canopyProfile}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
for(const near of [false,true]){
 const rig=new Kit()
 parasol(rig,near);rig.finish()
 let samples=0,faces=0
 for(const mesh of rig.group.children){
  const g=mesh.geometry,idx=g.index.array,pos=g.attributes.position.array
  for(let k=0;k<idx.length;k+=3){
   const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2]
   // Check the vertices, midpoints, and samples along the long ribs
   // and across each face. The shaft below the hub isn't a canopy.
   faces++
   for(let i=0;i<=12;i++)for(let j=0;j<=12-i;j++){
    const at=d=>(i*pos[a+d]+j*pos[b+d]+(12-i-j)*pos[c+d])/12
    const y=at(1)
    if(y<.8739)continue
    const r=Math.hypot(at(0),at(2))
    assert(canopyProfile.some(([lo,hi,radius])=>lo<=y&&hi>=y&&r<=radius),'outside profile '+[near,k/3,r,y])
    samples++
   }
  }
 }
 console.log(near?'close':'far',faces,samples)
 assert(samples>4000&&faces>100)
}
