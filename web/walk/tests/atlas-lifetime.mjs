// Differential retention check for Playwright itself. In a fresh profile,
// hold remote element handles deliberately, release just those handles,
// then repeat the same walk without handles. Observe the dismissed maps
// with WeakRef. No DOM strings, heap snapshots or user data are written.
import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/map-lifetime')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const mobile=width<900,mode=process.env.PLAY||'map',cycles=Number(process.env.LOOPS||8)
assert(Number.isInteger(cycles)&&cycles>=4&&cycles<=48)
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const log={engine:browser.version(),width,height,mode,cycles,rows:[],complete:false}
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(78000)
  const tap=id=>mobile?page.tap(id):page.click(id)
  const wait=sel=>page.locator(sel).waitFor({state:'visible'})
  const ready=land=>wait('#game[data-view="'+mode+'"][data-scene='+land+']')
  const capture=key=>page.screenshot({path:out+'/'+key+'.jpg',quality:93})
  const cdp=await page.context().newCDPSession(page)
  await page.goto(server.origin+'/?scene=river'+(mode==='map'?'&mode=map':''))
  await ready('river')
  await page.evaluate(()=>{window.charts=[]})
  const read=async (step,visit)=>{
    await cdp.send('HeapProfiler.collectGarbage')
    const counters=await cdp.send('Memory.getDOMCounters')
    const heap=await cdp.send('Runtime.getHeapUsage')
    const seen=await page.evaluate(()=>({
      total:window.charts.length,
      live:window.charts.filter(ref=>ref.deref()).length,
      attached:document.querySelectorAll('#sheet .atlas').length,
      connected:document.getElementsByTagName('*').length
    }))
    const row={step,visit,...seen,...counters,jsKiB:Math.round(heap.usedSize/1024),embedderKiB:Math.round(heap.embedderHeapUsedSize/1024)}
    log.rows.push(row)
    console.log(step,visit,row.total,row.live,row.nodes,row.jsEventListeners)
    assert.equal(row.attached,0)
    return row
  }
  const handles=[]
  for(const step of ['hold','free']){
    for(let n=1;n<=cycles;n++){
      const land=n%2?'river':'snow'
      if(n>1||step==='free'){
        await tap('.world-select')
        await tap('[data-land='+land+']')
        await ready(land)
      }
      await tap('#head [data-do=atlas]')
      const map='#sheet .atlas'
      if(step==='hold')handles.push(await page.waitForSelector(map))
      else await wait(map)
      await page.evaluate(sel=>window.charts.push(new WeakRef(document.querySelector(sel))),map)
      if(n===1||n===cycles)await capture(step+'-'+land)
      await tap('#sheet .close')
      await tap('#book')
      await wait('#sheet.sheet-journal[open]')
      const row=await read(step,n)
      assert.equal(row.total,(step==='hold'?0:cycles)+n)
      if(step==='hold')assert.equal(row.live,n)
      else assert.equal(row.live,0,'old maps still reachable after closing')
      await tap('#sheet .close')
      assert.deepEqual(errors,[])
    }
    if(handles.length){
      for(const h of handles)await h.dispose()
      handles.length=0
      const after=await read('release',cycles)
      assert.equal(after.live,0,'other references to old maps')
    }
  }
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status>=400))
  log.complete=true
}finally{
  await writeFile(out+'/retention.json',JSON.stringify(log,null,2)+'\n')
  await browser.close()
  server.close()
}
