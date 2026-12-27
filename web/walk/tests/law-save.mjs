// Compatibility, conflict and privacy checks for the optional bridge note.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const code=await build({stdin:{contents:"export * from './progress';export * from './bridge-note'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const {Progress,isHearing,bridgeEntry,bridgeNote}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const tea={order:[0,1,2,2,1,0],guest:0}
const old={land:'snow',pier:'boat',studied:['tea'],found:['rice','tea','law'],tea,meal:.17,saved:{},epoch:'first'}
let raw,deny=false
globalThis.localStorage={
  getItem(){if(deny)throw Error('No storage');return raw},
  setItem(key,s){if(deny)throw Error('Full');raw=s}
}
for(const hearing of [undefined,'','rule','road-fine','below-time\n','road-rule<script>','fear-road',false,0,null,{},['road-time']]){
  raw=JSON.stringify({...old,hearing})
  const p=new Progress()
  assert(!isHearing(hearing))
  assert.equal(p.keepHearing(hearing,undefined,'first'),'invalid')
  assert.equal(p.data.hearing,undefined)
  assert.deepEqual(JSON.parse(raw),old)
}
const names=new Set()
for(const view of ['below','road'])for(const ask of ['time','fear','rule']){
  raw=JSON.stringify(old)
  const p=new Progress(),code=view+'-'+ask
  assert(isHearing(code));names.add(bridgeEntry(code))
  assert.equal(p.keepHearing(code,undefined,'first'),'saved')
  assert.equal(new Progress().data.hearing,code)
  assert.deepEqual(JSON.parse(raw),{...old,hearing:code})
  assert.equal((bridgeNote(code).match(/<q /g)||[]).length,2)
}
assert.equal(names.size,6)
raw=JSON.stringify({...old,found:['tea','rice'],hearing:'road-rule'})
const open=new Progress()
assert.equal(open.data.hearing,undefined)
assert.equal(open.keepHearing('road-time',undefined,'first'),'invalid')
open.award('law')
const a=new Progress(),b=new Progress()
assert.equal(a.keepHearing('road-fear',undefined,'first'),'saved')
assert.equal(b.keepHearing('below-rule',undefined,'first'),'changed')
assert.equal(JSON.parse(raw).hearing,'road-fear')
assert.equal(b.keepHearing('below-rule','road-fear','first'),'saved')
assert.equal(a.sync(),'collection')
assert.equal(a.data.hearing,'below-rule')
a.clear()
assert.equal(b.keepHearing('below-time','below-rule','first'),'invalid')
assert(!('hearing' in JSON.parse(raw)))
raw=JSON.stringify(old)
const q=new Progress()
deny=true
assert.equal(q.keepHearing('below-time',undefined,'first'),'session')
assert.equal(q.data.hearing,'below-time')
assert.deepEqual(JSON.parse(raw),old)
deny=false
assert.equal(q.keepHearing('below-time','below-time','first'),'saved')
raw='[broken'
for(const p of [new Progress(),new Progress(true)]){
  p.award('law')
  assert.equal(p.keepHearing('road-rule',undefined,undefined),'session')
  assert.equal(raw,'[broken')
}
console.log('OK bridge journal · 6 choices, older records, invalid, unearned, merge, conflict, reset, denied, retry, damaged, temporary')
