// Exercise the actual archive on loopback. The presenter timer alone uses
// a controlled clock to prove pause, rewind and resumed timing. These
// intervals are fixtures, never a record of a person or a timed game run.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {unzipSync} from 'fflate'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/review-clock')
await mkdir(out,{recursive:true})
const tool=fileURLToPath(new URL('../tools/kit.mjs',import.meta.url))
const info=JSON.parse(execFileSync(process.execPath,[tool],{env:{...process.env,OUT:out},encoding:'utf8'}))
const items=unzipSync(await readFile(info.dest))
const files=new Map(Object.entries(items).map(([file,data])=>['/'+file,data]))
const server=await local({files}),browser=await launch()
const sizes=(process.env.SIZES||'390x844 1280x800').split(' '),rows=[]
const scripts=JSON.parse(await readFile(new URL('../field/points.json',import.meta.url),'utf8')).tracks
const report={version:info.id,method:'Scripted clock for unit testing the rehearsal tool. No game times or participants.',rows}
try{
 for(const [index,size] of sizes.entries()){
  const [width,height]=size.split('x').map(Number),touch=width<900
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=diagnostics(page)
  page.setDefaultTimeout(10000)
  const time=new Date('2026-02-02T05:30:00Z')
  await page.clock.install({time})
  await page.clock.pauseAt(new Date(time.getTime()+4000))
  const advance=seconds=>page.clock.fastForward(seconds*1000)
  const tap=s=>touch?page.tap(s):page.click(s)
  const key=tag=>page.screenshot({path:out+'/'+size+'-'+tag+'.jpg',quality:93})
  await page.goto(server.origin+'/index.html'+(index%2?'#still':''))
  await page.selectOption('#programme','walk')
  await tap('#tick')
  await advance(14)
  await tap('#next')
  await advance(21)
  await tap('#tick')
  await advance(23)
  assert.equal(await page.innerText('#clock'),'00:35')
  await tap('#prev')
  await tap('#tick')
  await advance(2)
  await tap('#next')
  await advance(14)
  await tap('#next')
  await advance(7)
  await key('pace')
  for(const seconds of [29,24,17,27]){
   await tap('#next')
   await advance(seconds)
  }
  await tap('#next')
  await page.waitForSelector('#finished[open]')
  await key('report')
  const summary=await page.innerText('#result')
  console.log(size,summary)
  assert.match(summary,/02:35/)
  if(process.env.BASELINE){
   await page.close()
   continue
  }
  const data=await page.evaluate(()=>{
   const rows=Array.from(document.querySelectorAll('#splits tbody tr'))
   const content=document.querySelector('#finished')
   const bad=[]
   for(const item of [content,...content.querySelectorAll('table,td,th,button')]){
    if(item.scrollWidth>item.clientWidth+2)bad.push(item.tagName)
   }
   return {bad,rows:rows.map(r=>[...r.cells].map(c=>c.innerText)),late:rows.filter(r=>r.dataset.late!==undefined).length}
  })
  assert.deepEqual(data.bad,[])
  assert.equal(data.rows.length,7)
  assert.deepEqual(data.rows.map(r=>r[1]),['00:16','00:35','00:07','00:29','00:24','00:17','00:27'])
  assert.deepEqual(data.rows.map(r=>r[2]),['00:22','00:27','00:29','00:22','00:27','00:29','00:24'])
  assert.equal(data.late,3)
  assert.match(await page.innerText('#pinpoint'),/3 段超时，最长超出 8 秒/)
  assert.match(await page.innerText('#review'),/在半路接过橹/)
  await tap('#review')
  assert.equal(await page.innerText('#title'),'在半路接过橹')
  await advance(21)
  assert.equal(await page.innerText('#clock'),'02:35')
  assert.match(await page.innerText('#part'),/本段 00:35\s+超 00:08/)
  assert.equal(await page.innerText('#pace'),'全程剩余 00:25')
  await key('again')
  await tap('#zero')
  assert.equal(await page.innerText('#clock'),'00:00')
  assert.equal(await page.innerText('#title'),'在半路接过橹')
  if(!index){
   await tap('#tick');await advance(8);await tap('#tick')
   for(let j=0;j<6;j++)await tap('#next')
   assert.equal(await page.innerText('#splits tbody tr:first-child td:nth-child(2)'),'未计')
   assert.equal(await page.innerText('#splits tbody tr:nth-child(2) td:nth-child(2)'),'00:08')
   assert(!await page.isVisible('#review'))
   await tap('#again')
   await tap('#tick')
   for(const duration of [22,27,29,22,27,29,24]){
    await advance(duration+.5)
    await tap('#next')
   }
   assert.match(await page.innerText('#result'),/03:03/)
   assert.match(await page.innerText('#pinpoint'),/全程超过/)
   assert(!await page.isVisible('#review'))
   await tap('#again')
   for(const name of Object.keys(scripts)){
    await page.selectOption('#programme',name)
    for(const row of scripts[name])await tap('#next')
    assert.equal(await page.innerText('#result'),'本次未计时。')
    assert(!await page.isVisible('#splits'))
    await tap('#again')
   }
  }
  assert.deepEqual(errors,[])
  rows.push({size,summary,...data,errors})
  await page.close()
 }
 assert(!server.requests.some(r=>r.status>=400))
}finally{
 await writeFile(out+'/timing.json',JSON.stringify(report,null,2)+'\n')
 await browser.close();server.close()
}
