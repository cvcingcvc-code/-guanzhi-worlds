import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const src=fileURLToPath(new URL('../src/motion-sizes.ts',import.meta.url))
const code=await build({entryPoints:[src],format:'esm',bundle:true,write:false})
const {MotionSizes,capacity}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const sizes=new MotionSizes()
for(const bad of [0,-1,10.5,Infinity,NaN,2**32]){sizes.push(20,bad);sizes.push(bad,8)}
assert.equal(sizes.result(),null)
assert.equal(capacity,600)
sizes.push(300,600)
sizes.push(600,300)
assert.deepEqual(sizes.result(),{n:2,distinct:2,common:{width:600,height:300,frames:1},minPixels:180000,maxPixels:180000})
for(let i=0;i<capacity;i++)sizes.push(390,844)
assert.equal(sizes.result().distinct,1)
for(let i=0;i<capacity/2;i++)sizes.push(224,485)
assert.deepEqual(sizes.result(),{n:600,distinct:2,common:{width:224,height:485,frames:300},minPixels:224*485,maxPixels:390*844})
sizes.push(202,438)
assert.equal(sizes.result().common.frames,300)
for(let i=0;i<3800;i++)sizes.push(180,400)
assert.deepEqual(sizes.result(),{n:600,distinct:1,common:{width:180,height:400,frames:600},minPixels:72000,maxPixels:72000})
console.log('OK invalid sizes, orientation, ties, rolling window, expired samples')
