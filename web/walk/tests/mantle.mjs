// Intersect the traveller's real torso. Inspect the entire front wrap,
// including the diagonal crossing that used to show through the scarf.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import assert from 'node:assert/strict'
const {outputFiles}=await build({stdin:{contents:"export * from './wanderer';export * from './navigation'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const {traveller,Walker}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const character=traveller(new MeshBasicMaterial({side:DoubleSide})),w=new Walker('snow')
w.x=w.z=w.face=0
character.animate(w,0,false)
character.root.updateMatrixWorld(true)
const meshes=[]
character.root.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
const ray=new Raycaster(),seen=new Set()
let cloth=0,red=0,empty=0,total=0
for(const offset of [-.226,0,.226]){
  for(let x=-.138;x<=.1381;x+=.003)for(let y=1.357;y<1.423;y+=.003){
    total++
    ray.set(new Vector3(x-.144*offset,w.y+y,-.344),new Vector3(offset,0,1).normalize())
    const h=ray.intersectObjects(meshes,false)[0]
    if(!h){empty++;continue}
    const ink=h.object.geometry.attributes.ink
    const i=h.face.a*4,r=ink.array[i],g=ink.array[i+1],b=ink.array[i+2]
    if(r>191&&g>166&&b>121)cloth++
    if(r>110&&g<102&&b<95&&r>g*1.71){red++;seen.add(r<<16|g<<8|b)}
  }
}
console.log({total,empty,exposedLinen:cloth,wrap:red,shades:seen.size})
assert.equal(empty,0)
assert.equal(cloth,0)
assert(red/total>.72)
assert(seen.size>6)
