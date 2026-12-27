// Check the motion envelope, intent threshold and per-edition memory
// independently of a browser, including data a visitor did not create.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../src/',import.meta.url))
const bundle=await build({stdin:{contents:"export * from './night';export * from './route';export * from './progress';export * from './ring-grip'",resolveDir:root},bundle:true,format:'esm',write:false})
const {SnowBell,Progress,journeyKey:key,parseNote,memory,fall,rotate,touch,rest,lightLift}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
assert.equal(touch(rest-.0001),undefined)
assert.equal(touch(rest),'light')
assert.equal(touch(lightLift),'light')
assert.equal(touch(.74),'full')
for(const v of [NaN,Infinity,-Infinity,0,-2,1.18,'1',null])assert.equal(touch(v),undefined)
for(const span of [0,58,120,225,478,781]){
  assert.equal(touch(rotate(0,span)),undefined)
  assert.equal(touch(rotate(12,span)),undefined)
  assert.equal(rotate(-400,span),0)
  assert.equal(rotate(900,span),1.17)
}
let previous=0
for(let i=21;i<=117;i++){
  const angle=i/100
  const {at,strike,end,force}=fall(angle)
  assert(strike>.18&&strike<.205)
  assert(force>previous&&force<=1)
  previous=force
  assert(Math.abs(at(0)-angle)<1e-7&&at(strike)<1e-7&&at(end)===0&&at(end+3)===0)
  for(let t=1;t<=300;t++){
    const a=at(t/100*strike)
    assert(a>=0&&a<=(t>100?.2100001:1)*angle)
    if(t<100)assert(a<at((t-1)/100*strike))
  }
}
const book=new Map()
globalThis.localStorage={getItem:k=>book.get(k)??null,setItem:(k,v)=>book.set(k,v),removeItem:k=>book.delete(k)}
let p,b
function reload(){p=new Progress();b=new SnowBell(p)}
const note={stage:'chosen',turn:'knock',paper:false,thought:'已到门前',tap:'light'}
for(const tap of [true,1,null,{},[],undefined,'','quiet','<img>','constructor','__proto__']){
  const n={...note,tap}
  assert.equal(parseNote(n).tap,undefined)
  assert.equal(memory(n).tap,undefined)
}
for(const patch of [{turn:'wait'},{turn:'roam'},{turn:'return'},{paper:true},{paper:undefined},{paper:0},{paper:'false'}]){
  const n={...note,...patch}
  assert.equal(parseNote(n).tap,undefined)
  assert.equal(memory(n).tap,undefined)
}
for(const stage of ['casting','sailing','ashore'])assert.equal(parseNote({...note,stage}).tap,undefined)
for(const stage of ['chosen','read'])assert.equal(parseNote({...note,stage}).tap,'light')
reload()
const visit=paper=>{
  assert(b.embark(paper));assert(b.launch())
  assert(!b.choose('knock','full'))
  assert(b.alight());reload()
}
visit(false)
assert(!b.choose('wait','light'));assert(!b.choose('knock','bad'))
assert(!p.has('boat'));assert(b.choose('knock','full'));assert(!b.compare());reload()
assert.equal(b.night.tap,'full')
assert(b.reconsider());assert.equal(b.night.tap,undefined)
assert(!b.echo);assert(!p.has('boat'))
for(const [i,tap] of ['light','full',undefined].entries()){
  if(i)visit(false)
  assert(b.choose('knock',tap));assert(!b.choose('knock','full'));reload()
  if(!i)p.award('boat')
  assert(b.compare());reload();assert.equal(b.night.tap,tap)
  assert(b.reflect('已到门前'));reload()
  assert.equal(b.echo.tap,tap)
  if(!i){p.award('bell');p.award('catkin')}
  assert(b.listen('silent',true));assert(b.read('bell',1,true));assert(b.read('catkin',0,false))
  p.completeStudy('catkin','line12')
  assert(b.finish('line12'));reload()
  assert.equal(b.editions.length,i+1)
  assert.equal(b.editions[0].memory.tap,tap)
}
assert.deepEqual(b.lines,['line12'])
assert.deepEqual(b.editions.map(e=>e.memory.tap),[undefined,'full','light'])
visit(true)
assert(!b.choose('knock','light'))
assert(b.choose('knock'))
assert(b.compare());assert(b.reflect('书上读来'));reload()
assert(b.echo.paper);assert.equal(b.echo.tap,undefined)
const data=JSON.parse(book.get(key));data.works[1].memory.tap='unknown';book.set(key,JSON.stringify(data));reload()
assert(!b.editions.some(e=>e.memory?.tap==='unknown'))
p.clear();b.sync()
assert(!b.night&&!b.echo&&!b.editions.length)
console.log('PASS 97 swings × 300 phases, guarded choices, paper, recall, 3 editions, previous saves, tamper and reset')
