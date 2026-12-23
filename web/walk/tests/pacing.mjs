import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const bundle=await build({entryPoints:[fileURLToPath(new URL('../src/pacing.ts',import.meta.url))],bundle:true,format:'esm',write:false})
const {Pace}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const p=new Pace()
let ms=0
for(let i=0;i<200;i++){
  p.sample(17,ms+=50,true)
  assert(p.ready(ms))
}
p.sample(123,ms+=123,true)
assert(!p.constrained)
p.sample(121,ms+=121,true)
assert(p.constrained&&!p.ready(ms+150))
assert(p.ready(ms+236))
p.sample(3000,ms+=3500,true)
assert(!p.ready(ms+1000)&&p.ready(ms+2110))
p.resume(ms+=6000)
assert(!p.ready(ms))
for(let i=0;i<21;i++)p.sample(19,ms+=30,false)
assert(!p.constrained&&p.rest===0)
p.reset()
assert(p.ready(0))
p.resume(ms)
assert(!p.ready(ms)&&p.ready(ms+180))
console.log('OK fast run, one-off stall, sustained pressure, ceiling, menu resumption and recovery')
