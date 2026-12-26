import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {MeshBasicMaterial} from 'three'
import assert from 'node:assert/strict'
const code=await build({stdin:{contents:"export * from './plum-view';export * from './kit';export * from './palace';export * from './places';export * from './sight'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const {Kit,palaceStage,plumView,flowersInWindow,lastView,walkable,cameraClear}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const k=new Kit(new MeshBasicMaterial())
palaceStage(k)
const counts=[]
for(let i=0;i<=lastView;i++)counts.push(flowersInWindow(i,k.blossoms))
console.log('Moon track',k.blossoms.length,counts.join('/'))
assert(k.blossoms.length>25)
assert(counts.filter(n=>n>=2).length>=3)
assert(counts.filter(n=>n===0).length>=3)
// The rim view is meaningful in its own right and should be photographable.
assert(counts.some((n,i)=>n===1&&counts[i+1]===0))
for(let i=0;i<=lastView*20;i++){
  const f=plumView(i/20),[x,y,z]=f.from
  assert(walkable('snow',x,z)&&cameraClear('snow',x,y,z))
  assert(f.fov>12&&f.fov<52)
  const [a,b,c]=f.aim
  const center=[x+.32*(a-x),y+.32*(b-y),z+.32*(c-z)]
  assert.equal(flowersInWindow(i/20,[center]),1)
  assert.equal(flowersInWindow(i/20,[[x+.1,y,z],[x,y,z],[a,b,c],[x-.23,y,z+1.6]]),0)
}
console.log('OK lateral track',20*lastView+1,'positions, angles and moving blossom centres')
