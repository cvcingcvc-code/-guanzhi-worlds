// Compatibility, conflict and privacy checks for the canal study's two tasks.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const code=await build({stdin:{contents:"export * from './progress';export * from './canal-note'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const {Progress,isLabour,labourEntry,labourNote}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const tea={order:[0,1,2,2,1,0],guest:0}
const old={land:'snow',pier:'boat',studied:['tea'],found:['rice','tea','law','canal'],hearing:'below-rule',tea,meal:.17,saved:{},epoch:'first'}
let raw,deny=false
globalThis.localStorage={
  getItem(){if(deny)throw Error('No storage');return raw},
  setItem(key,s){if(deny)throw Error('Full');raw=s}
}
for(const labour of [undefined,'','both','ship-fine','cut-hands\n','ship-both<script>','makers-ship',false,0,null,{},['ship-hands']]){
  raw=JSON.stringify({...old,labour})
  const p=new Progress()
  assert(!isLabour(labour))
  assert.equal(p.keepLabour(labour,undefined,'first'),'invalid')
  assert.equal(p.data.labour,undefined)
  assert.deepEqual(JSON.parse(raw),old)
}
const names=new Set()
for(const view of ['cut','ship'])for(const ask of ['hands','makers','both']){
  raw=JSON.stringify(old)
  const p=new Progress(),code=view+'-'+ask
  assert(isLabour(code));names.add(labourEntry(code))
  assert.equal(p.keepLabour(code,undefined,'first'),'saved')
  assert.equal(new Progress().data.labour,code)
  assert.deepEqual(JSON.parse(raw),{...old,labour:code})
  assert.equal((labourNote(code).match(/<q /g)||[]).length,2)
}
assert.equal(names.size,6)
raw=JSON.stringify({...old,found:['tea','rice','law'],labour:'ship-both'})
const open=new Progress()
assert.equal(open.data.labour,undefined)
assert.equal(open.keepLabour('ship-hands',undefined,'first'),'invalid')
open.award('canal')
const a=new Progress(),b=new Progress()
assert.equal(a.keepLabour('ship-makers',undefined,'first'),'saved')
assert.equal(b.keepLabour('cut-both',undefined,'first'),'changed')
assert.equal(JSON.parse(raw).labour,'ship-makers')
assert.equal(b.keepLabour('cut-both','ship-makers','first'),'saved')
assert.equal(a.sync(),'collection')
assert.equal(a.data.labour,'cut-both')
a.clear()
assert.equal(b.keepLabour('cut-hands','cut-both','first'),'invalid')
assert(!('labour' in JSON.parse(raw)))
raw=JSON.stringify(old)
const q=new Progress()
deny=true
assert.equal(q.keepLabour('cut-hands',undefined,'first'),'session')
assert.equal(q.data.labour,'cut-hands')
assert.deepEqual(JSON.parse(raw),old)
deny=false
assert.equal(q.keepLabour('cut-hands','cut-hands','first'),'saved')
raw='[broken'
for(const p of [new Progress(),new Progress(true)]){
  p.award('canal')
  assert.equal(p.keepLabour('ship-both',undefined,undefined),'session')
  assert.equal(raw,'[broken')
}
console.log('OK canal journal · 6 choices, older records, invalid, unearned, merge, conflict, reset, denied, retry, damaged, temporary')
