// Only the position, never the label or reflection, belongs to a save.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const code=await build({stdin:{contents:"export * from './progress';export * from './rice-note'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const {Progress,together}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const tea={order:[0,1,2,2,1,0],guest:0}
const legacy={land:'river',pier:'boat',studied:['tea'],found:['rice','tea'],tea,reach:undefined,saved:{},epoch:'before'}
let raw,deny=false
globalThis.localStorage={
  getItem(){if(deny)throw Error('No storage');return raw},
  setItem(key,s){if(deny)throw Error('Full');raw=s}
}
for(const meal of [undefined,'0',false,null,{},['0'],NaN,Infinity,-.01,1.1,{x:1,y:1,label:'secret'}]){
  raw=JSON.stringify({...legacy,meal})
  const p=new Progress()
  assert.equal(p.keepMeal(meal,undefined,'before'),'invalid')
  assert.equal(p.data.meal,undefined)
  assert.equal(raw.includes('"meal"'),false)
  assert.deepEqual(JSON.parse(raw).tea,tea)
}
raw=JSON.stringify({...legacy,found:['tea'],meal:.554})
const early=new Progress()
assert.equal(early.data.meal,undefined)
assert.equal(early.keepMeal(.3,undefined,'before'),'invalid')
early.award('rice')
const a=new Progress(),b=new Progress()
assert.equal(a.keepMeal(0,undefined,'before'),'saved')
assert.equal(b.keepMeal(.6,undefined,'before'),'changed')
assert.equal(JSON.parse(raw).meal,0)
assert.equal(b.keepMeal(.61234,0,'before'),'saved')
assert.equal(a.sync(),'collection')
assert.equal(a.data.meal,.61234)
assert.deepEqual(a.data.tea,tea)
assert.equal(a.keepMeal(1,.61234,'before'),'saved')
assert.equal(new Progress().data.meal,1)
a.clear()
assert.equal(b.keepMeal(0,1,'before'),'invalid')
assert(!('meal' in JSON.parse(raw)))
raw=JSON.stringify(legacy)
const q=new Progress()
deny=true
assert.equal(q.keepMeal(0,undefined,'before'),'session')
assert.equal(q.data.meal,0)
assert.equal(JSON.parse(raw).meal,undefined)
deny=false
assert.equal(q.keepMeal(0,0,'before'),'saved')
assert.equal(new Progress().data.meal,0)
raw='[broken'
for(const p of [new Progress(),new Progress(true)]){
  p.award('rice')
  assert.equal(p.keepMeal(.7,undefined,undefined),'session')
  assert.equal(raw,'[broken')
}
const pairs=[0,.5,1].flatMap(u=>[0,1,2].map(i=>together(u,i)))
for(const i of [0,1]){
  const set=pairs.map(x=>x[i])
  assert.equal(new Set(set).size,9)
  for(const q of set)assert.match(q,i?/^[^\u4e00-\u9fff]+\?$/:/[\u4e00-\u9fff].+？$/)
}
console.log('OK older records, unearned, zero, exact fraction, both ends, conflict, reset, retry, damaged, demo, 9 different prompts in both languages')
