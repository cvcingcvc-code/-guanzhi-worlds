// These prompts were fixed before the transfer pass, separate from guide-eval.
// DEV_ONLY is for development. Default always includes the withheld split.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const dir=join(root,'tests','prompts')
const source=await build({stdin:{contents:['guide/intent','guide/retrieve','archive/knowledge'].map(f=>'export * from "./'+f+'"').join(';'),resolveDir:join(root,'src')},write:false,format:'esm',bundle:true})
const {advance,initial,recommend,knowledge}=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'))
const checks=await readFile(join(dir,'transfer.sha256'),'utf8')
const fixtures=new Set()
const code=row=>row.turns.join(' | ').normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu,'')
for(const tag of ['dev','holdout']){
  const old=JSON.parse(await readFile(join(dir,tag+'.json'),'utf8'))
  for(const row of old)fixtures.add(code(row))
}
const report={version:'transfer-1',generated:'synthetic',scope:'local rules only',model:'not run',sets:{}}
const count=(a,fn)=>({hits:a.filter(fn).length,total:a.length})
const ok=r=>r.expected===r.topic
const strict=r=>!r.errors.length
const known=r=>!['outside','clarify'].includes(r.expected)
for(const tag of process.env.DEV_ONLY==='1'?['dev']:['dev','holdout']){
  const filename='transfer-'+tag+'.json'
  const body=await readFile(join(dir,filename))
  const digest=createHash('sha256').update(body).digest('hex')
  assert(checks.split('\n').includes(digest+'  '+filename))
  const rows=JSON.parse(body)
  assert.equal(rows.length,tag==='dev'?82:68)
  const results=[]
  for(const row of rows){
    assert(!fixtures.has(code(row)),tag+' '+row.id+' duplicate')
    fixtures.add(code(row))
    let state=initial()
    const turns=[]
    for(const phrase of row.turns){
      const before=JSON.stringify(state),next=advance(state,phrase)
      assert.equal(JSON.stringify(state),before)
      state=next
      const hits=recommend(state)
      if(['outside','clarify'].includes(state.topic))assert.deepEqual(hits,[])
      else assert(hits.length>0&&hits[0].kind==='lead')
      for(const {item} of hits){
        assert(knowledge.includes(item))
        assert(item.source.quote&&item.source.edition&&item.source.links[0].startsWith('https://'))
      }
      turns.push(state.topic)
    }
    const hits=recommend(state),errors=[]
    const ids=hits.map(r=>r.item.id),goals=state.goals.map(g=>g.subject)
    for(const k of ['lang','audience','topic'])if(row[k]&&state[k]!==row[k])errors.push(k)
    if(row.anchor&&ids[0]!==row.anchor)errors.push('anchor')
    if(row.also&&(!goals.includes(row.also)||!hits.some(r=>r.goal===row.also)))errors.push('also')
    if(row.avoid&&(goals.includes(row.avoid)||hits.some(r=>r.goal===row.avoid)))errors.push('avoid')
    if(row.topic==='outside'&&(!state.boundary||ids.length))errors.push('scope')
    if(row.topic==='clarify'&&state.phase!=='ask')errors.push('ask')
    const result={id:row.id,expected:row.topic,topic:state.topic,turns,lang:state.lang,audience:state.audience,goals,ids,errors}
    if(errors.length)console.log(tag,row.id,errors.join(','),row.topic,'=>',state.topic,state.audience,state.lang,goals.join(','),ids[0]||'')
    results.push(result)
  }
  const subset=fn=>count(results.filter((r,i)=>fn(rows[i],r)),strict)
  const metrics={
    known:count(results.filter(known),ok),all:count(results,ok),complete:count(results,strict),
    outside:subset(r=>r.topic==='outside'),clarify:subset(r=>r.topic==='clarify'),
    combined:subset(r=>r.also),negative:subset(r=>r.avoid),multi:subset(r=>r.turns.length>=2),
    english:subset(r=>r.lang==='en'),audience:subset(r=>r.audience)
  }
  report.sets[tag]={digest,metrics,results}
  console.log(tag,JSON.stringify(metrics))
}
if(process.env.OUT){
  await mkdir(process.env.OUT,{recursive:true})
  await writeFile(join(process.env.OUT,'transfer.json'),JSON.stringify(report,null,2)+'\n')
}
for(const {metrics:m} of Object.values(report.sets)){
  for(const key of ['known','all','complete'])assert(m[key].hits>=m[key].total*.9,key+' below 90%')
  for(const key of ['outside','multi','negative'])assert.equal(m[key].hits,m[key].total,key)
}
console.log('OK transfer checks, local rules and catalogue')
