import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const sources=['places','stories','archive/graph','archive/knowledge','archive/vocabulary','archive/stops','archive/fan','archive/close-reading']
const built=await build({
  stdin:{contents:sources.map(k=>'export * from "./'+k+'"').join(';'),resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},
  format:'esm',write:false,bundle:true
})
const {knowledge,graph,createGraph,englishStops,glossary,englishIndex,indexHeading,facets,byCode,findPin,walkable,stories,fanSources,study}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
assert.equal(knowledge.length,25)
assert.equal(facets.length,6)
assert.equal(new Set(knowledge.map(row=>row.id)).size,25)
assert.equal(byCode('constructor'),undefined)
let edges=0,reasons=0
for(const f of facets){
  assert(indexHeading[f])
  const labels=graph.entities.filter(edge=>edge.type===f).map(edge=>edge.label)
  assert.deepEqual(Object.keys(glossary[f]).sort(),labels.sort(),f+' orphan or missing index')
  const english=Object.values(glossary[f])
  assert.equal(english.length,new Set(english).size)
  assert.equal(englishIndex(f,'__proto__'),undefined)
  assert.equal(englishIndex(f,'constructor'),undefined)
}
assert.deepEqual(Object.keys(englishStops).sort(),knowledge.filter(row=>!row.leaf).map(row=>row.id).sort())
for(const r of knowledge){
  assert.equal(byCode(r.id),r)
  for(const k of ['id','name','kind','placeInText','summary','interpretation','limit','look','action','reflect','review','rights'])assert(r[k].trim(),r.id+' '+k)
  for(const k of ['name','point','watch','today','kind'])assert(/[a-z]/i.test(r.en[k]),r.id+' '+k)
  assert.equal(r.review,'机核待审')
  assert(r.audience.length&&r.revisions[0].note&&r.revisions[0].date)
  const {stage,source}=r
  assert(stage.fiction)
  assert(graph.match(englishStops[stage.pin]).includes(r))
  const pin=findPin(stage.pin)
  assert.equal(pin.land,stage.world)
  assert.deepEqual(pin.pos,stage.location)
  assert(walkable(pin.land,pin.pos.x,pin.pos.z))
  assert(source.edition&&source.format&&source.title)
  const original=r.leaf?fanSources.find(s=>s.id===r.leaf):stories[r.id]
  assert.equal(source.quote,original.quote)
  assert.deepEqual(source.links,r.leaf?[original.url]:original.links)
  if(r.leaf)assert.equal(study(r.leaf).prompt,r.action)
  for(const f of facets){
    const words=r.nodes[f]
    assert(words.length&&words.every(Boolean)&&new Set(words).size===words.length)
    for(const label of words){
      const edge={label,type:f},node=graph.nodeOf(edge)
      assert(node.members.includes(r))
      const en=englishIndex(f,label)
      assert(en&&/[a-z]/i.test(en)&&!/[<>&]/.test(en),label)
      assert(node.aliases.includes(en))
      assert(graph.match(en,f).includes(r))
      assert(graph.match(en).includes(r))
      assert(graph.match(label,f).includes(r))
      assert.equal(graph.neighbours(r,edge).length,node.members.length-1)
      edges++
    }
  }
  const related=graph.neighbours(r)
  assert(related.length>0)
  for(const {item,common,score} of related){
    assert(item!==r&&score>0&&common.length)
    for(const e of common){
      assert(item.nodes[e.type].includes(e.label)&&r.nodes[e.type].includes(e.label))
      reasons++
    }
  }
}
const ids=items=>items.map(x=>x.id).sort()
assert.deepEqual(ids(graph.match('汉文帝','person')),['law','letter','terrace'])
assert.deepEqual(ids(graph.match('Wang Ziyou','person')),['boat'])
assert.deepEqual(ids(graph.match('枫桥夜泊','event')),['bell'])
assert.deepEqual(ids(graph.match('东晋','period')),['boat','catkin'])
assert.deepEqual(ids(graph.match('回信','object')),['fan.letter','fan.link'])
assert.deepEqual(ids(graph.match('渑池','place')),['drum'])
assert.deepEqual(ids(graph.match('取舍','theme')),['canal','fan.gossip','terrace'])
assert.deepEqual(ids(graph.match('承霁殿','place')),[])
assert.deepEqual(ids(graph.match('范钦','object')),[])
assert.deepEqual(ids(graph.match('火星旅游')),[])
assert.deepEqual(ids(graph.match('__proto__')),[])
assert.equal(graph.neighbours(byCode('fan.letter'))[0].item.id,'fan.link')
assert.deepEqual(ids(graph.match('Wenyuan Ge','place')),['fan.imitation','fan.wenyuan'])
assert.deepEqual(ids(graph.match('Wenyuan Ge (渊)','place')),['fan.wenyuan'])
assert.deepEqual(ids(graph.match('文源閣','place')),['fan.imitation','fan.wenyuan'])
assert.deepEqual(ids(graph.match('Wenyuan Ge (淵)','place')),['fan.wenyuan'])
assert.deepEqual(ids(graph.match('Kettle','object')),['tea'])
assert.deepEqual(ids(graph.match('Qianlong Emperor','person')),['fan.imitation','fan.wenyuan'])
assert.deepEqual(ids(graph.match('Teahouse','place')),[])
assert.deepEqual(ids(graph.match("Chang'an",'place')),['letter'])
const reduced=createGraph(knowledge.filter(r=>r.id!=='fan.link'))
assert.deepEqual(ids(reduced.match('回信','object')),['fan.letter'])
assert(!reduced.neighbours(byCode('fan.letter')).some(s=>s.item.id==='fan.link'))
console.log('OK bilingual, fictional pins, canonical references, six facets, actual recommendations and removal',{total:knowledge.length,nodes:graph.entities.length,edges,reasons})
