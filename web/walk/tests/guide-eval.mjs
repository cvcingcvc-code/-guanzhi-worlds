import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const prompts=join(root,'tests','prompts')
const source=await build({stdin:{contents:['guide/intent','guide/retrieve','archive/knowledge','archive/graph'].map(f=>'export * from "./'+f+'"').join(';'),resolveDir:join(root,'src')},write:false,format:'esm',bundle:true})
const {advance,initial,recommend,recommendationEngine,knowledge,graph,interpret}=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'))
const development=process.env.DEV_ONLY==='1'
const sha=body=>createHash('sha256').update(body).digest('hex')
const checks=await readFile(join(prompts,'locked.sha256'),'utf8')
const sources=new Set(knowledge.map(e=>e.id))
const groups=new Set(),rows=new Set(),samples=new Set()
const report={method:'offline-zh-en-v1',model:'not run',sets:{}}
const count=(a,fn)=>({hits:a.filter(fn).length,total:a.length})
const ok=c=>c.topic===c.expected
const strict=c=>!c.errors.length
const ref=c=>!['outside','clarify'].includes(c.expected)
for(const tag of development?['dev']:['dev','holdout']){
  const body=await readFile(join(prompts,tag+'.json'))
  const digest=sha(body)
  assert(checks.split('\n').includes(digest+'  '+tag+'.json'))
  const cases=JSON.parse(body)
  const results=[]
  for(const row of cases){
    assert(!rows.has(row.id))
    rows.add(row.id);groups.add(row.group)
    const raw=JSON.stringify(row.turns)
    assert(!samples.has(raw));samples.add(raw)
    const states=[initial()]
    for(const utterance of row.turns){
      const last=states.at(-1),backup=JSON.stringify(last),state=advance(last,utterance)
      assert.equal(JSON.stringify(last),backup)
      states.push(state)
      const refs=recommend(state)
      if(['outside','clarify'].includes(state.topic))assert.deepEqual(refs,[])
      else assert(refs.length>0)
      for(const r of refs){
        assert(sources.has(r.item.id)&&knowledge.includes(r.item))
        assert(r.item.source.quote&&r.item.source.title&&r.item.source.links[0].startsWith('https://'))
        if(r.kind==='related')assert(r.via.length&&graph.neighbours(refs[0].item).some(e=>e.item===r.item))
      }
    }
    const got=states.at(-1),recommendations=recommend(got)
    const ids=recommendations.map(r=>r.item.id)
    const goals=got.goals.map(g=>g.subject)
    const errors=[]
    for(const prop of ['topic','audience','lang'])if(row[prop]&&row[prop]!==got[prop])errors.push(prop)
    if(row.anchor&&ids[0]!==row.anchor)errors.push('anchor')
    if(row.also?.some(also=>!goals.includes(also)||!recommendations.some(r=>r.goal===also)))errors.push('also')
    if(row.avoid?.some(a=>goals.includes(a)))errors.push('avoid')
    if(row.topic==='outside'&&(!got.boundary||recommendations.length))errors.push('boundary')
    if(row.topic==='clarify'&&got.phase!=='ask')errors.push('prompt')
    const result={id:row.id,group:row.group,expected:row.topic,turns:row.turns.length,topic:got.topic,phase:got.phase,goals,ids,lang:got.lang,audience:got.audience,errors}
    if(errors.length)console.log(tag,row.id,errors.join(','),row.topic,'got',got.topic,got.audience,got.lang,ids.join(','),goals.join(','))
    results.push(result)
  }
  assert.equal(cases.length,tag==='dev'?112:56)
  assert.equal(groups.size,14)
  const metrics={
    known:count(results.filter(ref),ok),
    all:count(results,ok),complete:count(results,strict),
    outside:count(results.filter(r=>r.expected==='outside'),strict),
    ask:count(results.filter(r=>r.expected==='clarify'),strict),
    multi:count(results.filter(r=>r.turns>=2),strict),
    negative:count(results.filter(r=>['否定','关键词反例'].includes(r.group)),strict)
  }
  const coverage=[...groups].map(group=>({group,...count(results.filter(r=>r.group===group),ok),strict:count(results.filter(r=>r.group===group),strict).hits}))
  assert(coverage.every(r=>r.total===(tag==='dev'?8:4)))
  report.sets[tag]={digest,metrics,coverage,results}
  console.log(tag,JSON.stringify(metrics))
}
// Changing reality must change the result. Never substitute another quote for
// an absent anchor. Never send personal questions through a query parameter.
const visit=interpret(['我喜欢古建筑的结构'])
const lead=recommend(visit)[0].item
const missing=recommendationEngine(knowledge.filter(k=>k!==lead))
assert.deepEqual(missing(visit),[])
const limited=advance(visit,'哪个酒店可以预订？')
assert.equal(limited.topic,'outside')
assert.deepEqual(recommend(limited),[])
assert.equal(advance(limited,'继续').topic,visit.topic)
if(process.env.OUT){
  await mkdir(process.env.OUT,{recursive:true})
  await writeFile(join(process.env.OUT,'results.json'),JSON.stringify(report,null,2)+'\n')
}
for(const {metrics:m} of Object.values(report.sets)){
  assert(m.known.hits>=m.known.total*.9,'Known topics below 90%')
  assert(m.all.hits>=m.all.total*.9,'Overall topics below 90%')
  assert.equal(m.outside.hits,m.outside.total)
  assert.equal(m.multi.hits,m.multi.total)
}
console.log('OK evaluated with pinned cases, trusted and ablated knowledge, separate scope and turn checks')
