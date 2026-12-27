// Compare the actual seeded paper kernel without GL, layout, or rendering.
// An optional REFERENCE points to a local, trusted prior src/light.ts. Each
// sample runs in a fresh Chromium context. The digest is computed afterwards.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/grain')
await mkdir(out,{recursive:true})
const expected='d2dcc124f9ba4fa116fe9ed9f1255946fd12af9ed33b05ceb392ab5e05776e40'
const src=file=>new URL('../src/'+file+'.ts',import.meta.url)
const kit=await readFile(src('kit'),'utf8')
const begin=kit.indexOf('export function seeded')
assert(begin>=0)
const seed=kit.slice(begin,kit.indexOf('\n}',begin)+2)
async function kernel(path){
  const source=await readFile(path,'utf8')
  const start=source.indexOf('let cachedPaper:'),stop=source.indexOf('function paper()')
  assert(start>=0&&stop>start)
  const contents=seed+'\n'+source.slice(start,stop)+'\nwindow.grain=grainData'
  const js=await build({stdin:{contents,loader:'ts'},format:'esm',minify:true,target:'es2022',write:false})
  return js.outputFiles[0].text
}
const iterations=Number(process.env.TRIALS||4)
assert(Number.isInteger(iterations)&&iterations>0&&iterations<=40)
const files=new Map([['/current.js',await kernel(src('light'))]])
if(process.env.REFERENCE)files.set('/prior.js',await kernel(process.env.REFERENCE))
for(const key of [...files.keys()]){
  const html='<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><script type=module src="'+key+'"></script>'
  files.set(key+'.html',html)
}
const server=await local({files}),browser=await launch()
const rows=[]
const report={engine:browser.version(),expected,bytes:256*256*4,method:'Fresh page. JS kernel duration and delta of CDP renderer ThreadTime. SHA after timing. All durations in ms. Shared host. No GPU.',rows}
async function test(name){
  const page=await browser.newPage()
  const errors=diagnostics(page)
  try{
    const session=await page.context().newCDPSession(page)
    await session.send('Performance.enable',{timeDomain:'threadTicks'})
    await page.goto(server.origin+'/'+name+'.js.html')
    await page.waitForFunction(()=>typeof window.grain==='function')
    const cpu=async()=>{
      const {metrics}=await session.send('Performance.getMetrics')
      const m=metrics.find(row=>row.name==='ThreadTime')
      assert(m,'ThreadTime required')
      return m.value*1000
    }
    const before=await cpu()
    const wall=await page.evaluate(()=>{
      const t=performance.now()
      window.image=window.grain()
      return performance.now()-t
    })
    const elapsed=await cpu()-before
    const hash=await page.evaluate(async()=>{
      if(window.image!==window.grain())throw Error('Texture was reallocated')
      const h=await crypto.subtle.digest('SHA-256',window.image)
      return {length:window.image.length,sha:Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('')}
    })
    const row={name,wall:+wall.toFixed(3),thread:+elapsed.toFixed(3),...hash}
    rows.push(row)
    assert(row.thread>0&&row.wall>0)
    assert.equal(row.sha,expected)
    assert.equal(row.length,report.bytes)
    assert.deepEqual(errors,[])
  }finally{await page.close()}
}
const median=ns=>{
  ns.sort((a,b)=>a-b)
  return +((ns[(ns.length-1)>>1]+ns[ns.length>>1])/2).toFixed(3)
}
try{
  for(let i=0;i<iterations;i++){
    const order=process.env.REFERENCE?['prior','current']:['current']
    if(i%2)order.reverse()
    for(const name of order)await test(name)
  }
  report.medians={}
  for(const name of new Set(rows.map(r=>r.name))){
    const runs=rows.filter(r=>r.name===name)
    report.medians[name]={count:runs.length,thread:median(runs.map(r=>r.thread)),wall:median(runs.map(r=>r.wall))}
  }
  console.log('OK data, identity and byte digest',report.medians)
}finally{
  await writeFile(out+'/grain.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
