/** Verify both article links, lazy loading of mesh data and return to the process section. */
import {local,launch,diagnostics} from './serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [source,out]=process.argv.slice(2)
await mkdir(out,{recursive:true})
const site=await local({directory:resolve(source),csp:"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'"})
const browser=await launch()
const report={browser:browser.version(),routes:[]}
try{
 for(const [study,w,h,touch] of [['bay',1440,900,false],['boat',390,844,true]]){
   const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
   const errors=diagnostics(p),start=site.requests.length
   const click=s=>p.locator(s)[touch?'tap':'click']()
   await p.goto(site.origin+'/#making')
   const link=p.locator('[data-assembly='+study+']')
   await link.scrollIntoViewIfNeeded()
   await p.locator('.exploded img').evaluateAll(ims=>Promise.all(ims.map(i=>i.decode())))
   await p.evaluate(()=>document.fonts.ready)
   const buf=await p.locator('.exploded').screenshot({path:join(out,study+'.png')})
   assert(!site.requests.slice(start).some(r=>r.path.startsWith('/parts/')))
   assert.equal(await p.locator('[data-assembly]').count(),2)
   await click('[data-assembly='+study+']')
   await p.waitForURL(site.origin+'/parts/?study='+study+'&from=folio')
   await p.waitForFunction(()=>document.body.dataset.state==='ready')
   assert.equal(await p.evaluate(()=>JSON.parse(document.body.dataset.view).key),study)
   const loaded=site.requests.slice(start).filter(e=>e.path.endsWith('.glb')).map(e=>e.path)
   assert.deepEqual(loaded,['/parts/assets/'+study+'.glb'])
   await click('#return')
   await p.waitForURL(site.origin+'/#making')
   await p.waitForFunction(()=>Math.abs(document.querySelector('#making').getBoundingClientRect().top)<100)
   assert.deepEqual(errors,[])
   report.routes.push({study,w,h,touch,loaded,errors,article:createHash('sha256').update(buf).digest('hex')})
   await p.close()
 }
 assert(!site.requests.some(r=>r.status===404))
 await writeFile(join(out,'routes.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report.routes)
}finally{await browser.close();site.close()}
