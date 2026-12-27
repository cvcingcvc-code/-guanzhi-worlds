// Additional facet and contrast probes, never counted in the locked holdout.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
const group=JSON.parse(await readFile(new URL('./prompts/facets.json',import.meta.url),'utf8'))
const resolveDir=fileURLToPath(new URL('../src/',import.meta.url))
const app=await build({stdin:{contents:'export * from "./guide/intent";export * from "./guide/retrieve"',resolveDir},bundle:true,write:false,format:'esm'})
const {interpret,recommend}=await import('data:text/javascript;base64,'+Buffer.from(app.outputFiles[0].contents).toString('base64'))
const ids=['succession','effort','gift','practice','freedom']
const results=[]
for(const key of [...ids,'turns','contrast']){
  assert.equal(group[key].length,10)
  for(const [index,value] of group[key].entries()){
    const [want,...turns]=key==='turns'?value:[key,value]
    const intent=interpret(turns)
    const code=recommend(intent)[0]?.item.id
    const pass=key==='contrast'?intent.topic!=='legacy'&&!intent.lens:
      intent.topic==='legacy'&&intent.lens===want&&code==='fan.gossip'
    results.push({key,index,want,turns,topic:intent.topic,lens:intent.lens,lead:code,pass})
  }
}
const failed=results.filter(r=>!r.pass)
const scores=Object.fromEntries(Object.keys(group).map(k=>[k,results.filter(r=>r.pass&&r.key===k).length]))
const report={mode:'targeted local regression probes, separate from holdout',scores,count:results.length,correct:results.length-failed.length,results}
if(process.env.OUT){
  await mkdir(process.env.OUT,{recursive:true})
  await writeFile(join(process.env.OUT,'facets.json'),JSON.stringify(report,null,2)+'\n')
}
console.log('Facets',scores,report.correct,'/',report.count)
for(const r of failed)console.log(r.key,r.index,r.topic,r.lens||'-',r.lead||'-')
assert.equal(report.correct,report.count)
