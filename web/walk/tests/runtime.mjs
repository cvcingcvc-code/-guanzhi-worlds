// Browser-level recovery and motion. Run against the local build, never a hosted account.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/runtime')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    deviceScaleFactor:1.5,reducedMotion:'no-preference'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(65000)
  const wait=s=>page.waitForSelector(s)
  const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:92})
  const three='#game[data-view="3d"]',flat='#game[data-view=map]'
  const retry=async()=>{
    await page.tap('#head [data-do=options]')
    await page.tap('#sheet [data-do=three]')
    await wait(three)
  }
  await page.addInitScript(()=>{
    // Observe real Web Audio output before it reaches the browser's device.
    const create=AudioContext.prototype.createDynamicsCompressor
    AudioContext.prototype.createDynamicsCompressor=function(){
      const n=create.call(this),analyser=this.createAnalyser()
      const buffer=new Float32Array(2048)
      n.connect(analyser)
      window.peak=0
      const check=()=>{
        analyser.getFloatTimeDomainData(buffer)
        for(const x of buffer)window.peak=Math.max(window.peak,Math.abs(x))
        if(!document.hidden&&this.state!=='closed')requestAnimationFrame(check)
      }
      check()
      return n
    }
  })
  const url=server.origin+'/?scene=river'
  // A 200 response containing an incomplete mesh should not strand the user.
  await page.route('**/art/boat.bin',route=>route.fulfill({status:200,contentType:'application/octet-stream',body:'short'}),{times:1})
  await page.goto(url)
  await wait(flat)
  assert.match(await page.textContent('#toast'),/暂不可用/)
  await page.tap('#act');await page.tap('[data-choice="0"]');await page.tap('#sheet .close')
  await retry()
  assert.equal(await page.textContent('#counter'),'1/5')
  const size=()=>page.locator('#vista').evaluate(c=>[c.width,c.height])
  assert.equal(await page.locator('.beacon.near.done .target svg').evaluate(el=>getComputedStyle(el).fill),'none')
  const before=await size()
  await shot('day')
  // Do not count an intentionally throttled idle interval as an overloaded frame.
  await page.waitForTimeout(2300)
  assert.deepEqual(await size(),before)
  await page.tap('#board');await wait('.sailing[data-boat=boat]')
  await page.tap('#act');await wait('.sailing[data-boat=bridge]')
  await shot('bridge')
  await page.tap('#act')
  await page.tap('#sheet .listen')
  await page.waitForFunction(()=>window.peak>.004)
  const peak=await page.evaluate(()=>window.peak)
  assert(peak<=1.001)
  console.log('Bell analyser absolute peak',peak.toFixed(4))
  await page.tap('[data-choice="1"]');await page.tap('#sheet .close')
  assert.equal(await page.textContent('#counter'),'2/5')
  const lost=await page.locator('#vista').evaluate(c=>{
    const ext=c.getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if(!ext)return false
    ext.loseContext()
    return true
  })
  assert(lost,'Extension required for the device loss case')
  await wait('.sailing[data-view=map][data-boat=bridge]')
  await shot('fallback')
  await retry()
  await wait('.sailing[data-boat=bridge]')
  assert.equal(await page.textContent('#counter'),'2/5')
  await page.tap('#act')
  await wait('.sailing[data-boat=canal]')
  await page.tap('#act');await wait('#game:not(.sailing)[data-near=canal]')
  await page.reload()
  await wait('#game[data-view="3d"][data-near=canal]')
  assert.equal(await page.textContent('#counter'),'2/5')
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status===404))
  console.log('OK animated 390 × 844 at 1.5 DPR, damaged mesh, real GL context loss, retry afloat, bell and dock persistence',before)
}finally{await browser.close();server.close()}
