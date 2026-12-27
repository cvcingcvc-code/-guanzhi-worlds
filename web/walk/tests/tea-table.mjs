import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const result=await build({stdin:{contents:"export * from './tea-table'",resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const {portion,foam,ready,even,addScoop,readDraw,isSeat}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const valid=new Set(),totals=new Set()
let balanced=0
function explore(draw){
  const snapshots=[0,1,2].map(i=>portion(draw,i))
  const list=snapshots.map(p=>p.flower)
  assert.equal(list.reduce((a,b)=>a+b,0),[0,3,4,6,8,9,12][draw.length])
  assert.equal(snapshots.reduce((n,p)=>n+p.water,0),draw.length)
  assert(snapshots.every(p=>p.water<=2))
  assert(ready(draw)===!!readDraw(draw))
  if(ready(draw)){
    assert.equal(draw.length,6)
    valid.add(draw.join(''));totals.add(list.join('.'))
    assert.deepEqual(readDraw(draw),draw);assert.notEqual(readDraw(draw),draw)
    assert.equal(even(draw),list.every(x=>x===4))
    if(even(draw))balanced++
  }else assert(!even(draw))
  for(const i of [0,1,2]){
    const before=[...draw]
    const next=addScoop(draw,i)
    assert.deepEqual(draw,before)
    if(snapshots[i].water===2)assert.equal(next,draw)
    else explore(next)
  }
}
explore([])
assert.equal(foam.length,6)
assert.equal(valid.size,90)
assert.equal(balanced,12)
for(let n=0;n<729;n++){
  const key=n.toString(3).padStart(6,'0')
  assert.equal(!!readDraw(Array.from(key,Number)),valid.has(key))
}
for(const bad of [null,0,false,'abc',{},new Array(6),[2,2,1,1,0],[2,1,0,2,1,0,1]])assert(!readDraw(bad))
for(const bad of [true,false,{},'2',null,-1,3,1.5,NaN,Infinity,undefined]){
  assert(!isSeat(bad))
  assert(!readDraw([0,2,1,1,0,bad]))
  assert.deepEqual(addScoop([1],bad),[1])
}
console.log('OK 729 complete attempts, valid',valid.size,'balanced',balanced,'distinct results',totals.size)
