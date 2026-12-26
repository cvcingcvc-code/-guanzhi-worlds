import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const pkg=await build({stdin:{contents:['curation/schema','curation/sample','curation/archive','places','navigation','archive/knowledge'].map(f=>'export * from "./'+f+'"').join(';'),resolveDir},write:false,bundle:true,format:'esm'})
const {water,one,sheet,pack,unpack,anchor,parseRef,reference,position,target,maxSize,knowledge,allPins,lands,walkable,path,distance,direct}=await import('data:text/javascript;base64,'+Buffer.from(pkg.outputFiles[0].contents).toString('base64'))
const sample=water()
assert.equal(sample.stops.length,3)
assert.deepEqual(unpack(pack(sample)),sample)
assert.deepEqual(unpack(pack({...sample,state:'check',note:'编辑自查'})),{...sample,note:'编辑自查'})
assert.throws(()=>pack({...sample,state:'check'}))
const a='e09a4a7681cb145a81cdfb63'
assert.deepEqual(parseRef(reference(a,37)),{id:a,rev:37})
for(const key of [a+'.1.2',a+'.0',a+'.2e2','x.1',a+'.002',a+'.1e4',a+'.-1',a+'.1000000'])assert.throws(()=>parseRef(key))
for(const k of knowledge){
  const p=one(k)
  assert.deepEqual(unpack(pack(p)),p)
  assert.equal(p.stops[0].source.quote,k.source.quote)
  for(const key of ['quote','edition','links','kind','title','code','rights','limit']){
    const d=structuredClone(p)
    d.stops[0].source[key]=key==='links'?['https://example.com/']:d.stops[0].source[key]+'改'
    assert.throws(()=>sheet(d))
  }
}
const changed=[
  d=>d.title='  ',d=>d.title=null,d=>d.stops=[],d=>d.stops=Array(11).fill(d.stops[0]),
  d=>d.stops[1].zh.a=d.stops[1].zh.b,d=>d.state='approved',d=>d.state='return',d=>d.group='constructor',
  d=>d.title='a\u202e',d=>d.title='a\ud800',d=>d.goal='a\u0000',d=>d.note='a'.repeat(481),
  d=>d.stops[2].zh.question='</p><script>alert(1)</script>',d=>d.stops[0].index.people='',
  d=>d.stops[2].task='__proto__',d=>d.stops[0].en.title='',d=>d.stops[0].en.voice={},
  d=>d.stops[1].spot.pos.x=3.22,d=>d.stops[1].spot.marker.x=4.9,
  d=>d.stops[2].spot.pos.x=NaN,d=>d.stops[0].spot.reach=Infinity,d=>d.stops[0].spot.pos.z=.001,
  d=>d.stops[0].spot.pin='missing',d=>d.stops[2].spot.height=6,
  d=>d.stops[0].spot.reach=0,d=>d.stops[1].spot.pos.x='0',d=>d.extra='x',d=>d.stops[1].en.onClick='x',
  d=>d.stops[1].spot.pos.onclick='x',d=>d.stops[1].source.links=['#']
]
for(const fn of changed){const x=water();fn(x);assert.throws(()=>sheet(x),String(fn))}
const manual=water()
manual.stops[0].source.code='local'
manual.stops[0].source.links=['https://example.com/archive?id=1#L1']
assert.deepEqual(unpack(pack(manual)),manual)
const links=['data:text/html,hi','javascript:alert(1)','http://example.com','https://a:pass@example.com/a','//example.com','file:///A','https://','https://example.com/</a>','https://example.com/ok\nnext','https://example.com\\x']
for(const l of links){
  manual.stops[0].source.links=[l];assert.throws(()=>pack(manual))
}
for(const text of ['','{}','[]','not json','a'.repeat(maxSize+1),pack(sample).replace('local-curation/1','local-curation/2'),
  pack(sample).replace('"sheet":','"__proto__":{"unsafe":true},"sheet":')])assert.throws(()=>unpack(text))
assert.equal({}.unsafe,undefined)
let tried=0,ok=0
for(const p of allPins){
  const base=anchor(p.id)
  assert.deepEqual(target(base),{...p,reach:1.2})
  assert(path(p.land,lands[p.land].spawn,base.pos).length>0)
  for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++){
    const s=structuredClone(base)
    s.pos.x+=x*.22;s.pos.z+=z*.22
    tried++
    let m
    try{m=position(s)}catch{continue}
    ok++
    const q=m.pos
    assert(distance(q,p.pos)<2.101&&walkable(p.land,q.x,q.z)&&direct(p.land,p.pos,q))
    const journey=path(p.land,lands[p.land].spawn,q)
    assert(journey.length&&distance(journey.at(-1),q)<1e-6,JSON.stringify(m))
  }
}
assert(ok>1000)
console.log('OK',knowledge.length,'templates;',knowledge.length*8,'tampered references;',changed.length,'invalid drafts;',links.length,'invalid links;',ok,'reachable positions of',tried)
