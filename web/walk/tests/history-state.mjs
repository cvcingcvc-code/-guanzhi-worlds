import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const sections=['progress','path-memory','histories']
const source=await build({stdin:{contents:sections.map(name=>'export * from "./'+name+'"').join(';'),resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},write:false,bundle:true,format:'esm'})
const {recording,PathMemory,unpackPath,Progress,recordAt,heard,records,finalNote}=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'))

const disk=new Map()
let unavailable=false
globalThis.localStorage={
  getItem(k){return disk.get(k)??null},
  removeItem(k){disk.delete(k)},
  setItem(k,v){if(unavailable)throw Error('Disk full');disk.set(k,v)}
}
const open=()=>new PathMemory(recording,new Progress())
const echoes=new Set()
assert.equal(records.length,3)
for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
  const picks=[a,b,c]
  let path=open()
  assert.equal(path.active,false)
  assert(path.resume(false))
  for(const [i,key] of picks.entries()){
    assert.equal(path.pin,recording.stops[i])
    assert(!path.seal(i,3,false))
    assert(!path.seal(i,1.2,false))
    assert(!path.seal((i+1)%3,key,false))
    assert(!path.accept(i))
    assert(!path.finish('提前'))
    assert(path.seal(i,(key+1)%3,false))
    assert(!path.seal(i,key,false))
    assert(path.reconsider(i))
    assert(path.seal(i,key,i===1))
    path.pause()
    assert(!path.accept(i))
    path=open()
    assert.equal(path.pending,key)
    assert(path.resume(false))
    assert(path.accept(i))
    assert(!path.accept(i))
  }
  assert(path.complete)
  assert(!path.finish('<tag>'))
  assert(!path.finish(''))
  assert(path.finish('同一句题跋'))
  assert(!path.finish('重写'))
  path=open()
  assert(!path.active&&!path.draft)
  assert.deepEqual(path.works[0],{picks,paper:true,line:'同一句题跋'})
  echoes.add(finalNote(path.works[0]))
}
assert.equal(echoes.size,27)
const primary=open(),secondary=open()
assert.equal(primary.works.length,27)
assert(primary.resume(true))
assert(!secondary.resume(false),'stale draft')
assert(secondary.resume(false))
assert(primary.seal(0,1,false))
assert(!secondary.seal(0,2,false))
assert.equal(secondary.pending,1)
const met=new Progress()
met.clear()
assert(!primary.accept(0))
assert.equal(secondary.sync(),true)
assert.equal(secondary.works.length,0)
assert(!secondary.draft)
for(const draft of [{picks:[3],paper:true},{picks:[2],pending:-1,paper:true},{picks:[0,0,1,2],paper:true},{picks:[1,2,1],paper:true,pending:0}]){
  assert.throws(()=>unpackPath(JSON.stringify({version:1,draft,works:[]}),undefined,recording))
}
const broken=JSON.stringify({version:1,draft:{picks:['x'],paper:true},works:[],epoch:met.data.epoch})
disk.set(primary.key,broken)
const damaged=open()
assert(!damaged.local&&damaged.damaged)
assert(damaged.resume(false)&&damaged.seal(0,0,true))
assert.equal(disk.get(primary.key),broken)
damaged.clear()
const overflow=open()
unavailable=true
assert(overflow.resume(false)&&overflow.seal(0,1,true)&&!overflow.local)
assert(overflow.accept(0))
unavailable=false
assert(overflow.seal(1,2,true)&&overflow.local)
assert.equal(open().pending,2)

let n=0
const normal=s=>s.normalize('NFKC').replace(/<pb:[^>]+>/g,'').replace(/[^\p{Script=Han}]/gu,'')
  .replace(/[臺]/g,'台')
const simplify=new Map(Array.from('會趙王與飲為擊缻雖復過無當齊稱傷屬願沒贖嘗計產宮恥').map((ch,i)=>[ch,[...'会赵王与饮为击缶虽复过无当齐称伤属愿没赎尝计产宫耻'][i]]))
for(const i of [0,1,2]){
  const story=recordAt(i)
  const [,git,book,start,end]=story.links[0].match(/KR2a0001\/blob\/([0-9a-f]{40})\/(KR2a0001_\d+.txt)#L(\d+)-L(\d+)$/)
  if(!process.env.KANRIPO)continue
  const body=execFileSync('git',['-C',join(process.env.KANRIPO,'KR2a0001'),'show',git+':'+book],{maxBuffer:20000000,encoding:'utf8'})
  const text=[...normal(body.split('\n').slice(+start-1,+end).join(''))].map(ch=>simplify.get(ch)||ch).join('')
  const seen=new Set()
  for(let p=0;p<3;p++)for(const {words} of heard(i,p)){
    if(seen.has(words))continue
    seen.add(words)
    assert(text.includes(normal(words)),words)
    n++
  }
}
if(process.env.KANRIPO)assert.equal(n,8)
console.log('OK 27 distinct records, every pause, double tap, stale writer, reset, denied write, damaged record, pinned excerpts',n)
