// Deterministic storage orders, including stale writers, invalid snapshots
// and an older save with no tea entry. Only an in-memory stand-in is used.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const code=await build({stdin:{contents:"export * from './progress';export * from './tea-table'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const {Progress,teaKey,readNote}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const blank={found:['boat','tea'],land:'river',pier:'boat',studied:['tea'],saved:{},epoch:'old'}
const a={order:[1,2,0,0,1,2],guest:1},b={order:[0,1,2,0,1,2],guest:2}
let raw,deny=false
globalThis.localStorage={
  getItem(){if(deny)throw Error('Storage disabled');return raw},
  setItem(key,s){if(deny)throw Error('Quota exceeded');raw=s}
}
for(const entry of [null,false,{},[],{guest:1},'test',{...a,order:[0,0,0,1,2,2]},{...a,guest:'0'},{...a,guest:4}]){
  assert(!readNote(entry))
  raw=JSON.stringify({...blank,tea:entry})
  const p=new Progress()
  assert.deepEqual(p.data,blank)
  assert.equal(p.keepTea(entry,'','old'),'invalid')
}
raw=JSON.stringify({...blank,tea:{...a,name:'untrusted',content:1}})
const old=new Progress()
assert.deepEqual(old.data.tea,a)
assert.equal(JSON.parse(raw).tea.name,undefined)
raw=JSON.stringify({...blank,studied:[],tea:a})
const missing=new Progress()
assert(!missing.data.tea)
assert.equal(missing.keepTea(a,'','old'),'invalid')
raw=JSON.stringify(blank)
const first=new Progress(),second=new Progress()
assert(!first.data.tea)
assert.equal(first.keepTea(a,'','old'),'saved')
assert.equal(second.keepTea(b,'','old'),'changed')
assert.deepEqual(JSON.parse(raw).tea,a)
assert.equal(second.keepTea(b,teaKey(a),'old'),'saved')
assert.equal(first.sync(),'collection')
assert.deepEqual(first.data.tea,b)
first.award('rice')
assert.equal(second.sync(),'collection')
assert.deepEqual(second.data.tea,b)
first.clear()
assert.equal(second.keepTea(a,teaKey(b),'old'),'invalid')
assert(!JSON.parse(raw).tea)
assert(!second.data.found.length)
raw=JSON.stringify(blank)
const failed=new Progress()
deny=true
assert.equal(failed.keepTea(b,'','old'),'session')
assert.deepEqual(failed.data.tea,b)
assert(!JSON.parse(raw).tea)
deny=false
assert.equal(failed.keepTea(b,teaKey(b),'old'),'saved')
assert.deepEqual(JSON.parse(raw).tea,b)
raw='[broken'
const damaged=new Progress()
damaged.award('tea');damaged.completeStudy('tea')
assert.equal(damaged.keepTea(a,'',undefined),'session')
assert.equal(raw,'[broken')
const demo=new Progress(true)
demo.award('tea');demo.completeStudy('tea')
assert.equal(demo.keepTea(a,'',undefined),'session')
assert.equal(raw,'[broken')
console.log('OK legacy, hostile input, unearned entry, concurrent update, reset, quota, retry, damaged and temporary journal')
