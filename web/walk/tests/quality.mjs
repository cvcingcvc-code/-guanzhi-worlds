import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/quality')
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,deviceScaleFactor:3,reducedMotion:'reduce'})
  const errors=diagnostics(page),press=s=>page.tap(s)
  const wait=s=>page.waitForSelector(s)
  const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:94})
  await page.goto(server.origin+'/?scene=river')
  await wait('#game[data-view="3d"]')
  const size=()=>page.locator('#vista').evaluate(c=>[c.width,c.height])
  const automatic=await size()
  await press('#act');await press('[data-choice="0"]');await press('#sheet .close')
  const choose=async q=>{
    await press('nav [data-do=options]')
    await press('[data-quality='+q+']')
    await wait('#vista[data-quality='+q+']')
    assert.equal(await page.locator('#sheet [data-quality][aria-pressed=true]').count(),1)
    await shot('panel-'+q)
    await press('#sheet .close')
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    assert.equal(await page.textContent('#counter'),'1/5')
    await shot(q)
    return size()
  }
  const fast=await choose('smooth'),fine=await choose('fine')
  assert(fine[0]>automatic[0]&&automatic[0]>fast[0])
  await page.reload();await wait('#game[data-view="3d"]')
  assert.deepEqual(await size(),fine)
  const back=await choose('auto')
  assert.deepEqual(back,automatic)
  await press('.world-select');await press('[data-land=snow]');await wait('#game[data-scene=snow][data-view="3d"]')
  await press('.world-select');await press('[data-land=river]');await wait('#game[data-scene=river][data-view="3d"]')
  assert.equal(await page.textContent('#counter'),'1/5')
  assert.equal(server.requests.filter(r=>r.path==='/art/boat.bin').length,2) // initial navigation and reload only
  assert.deepEqual(errors,[])
  console.log('OK 393x852 DPR 3 graphics settings, pose, reload, cache', {fast,automatic,fine})
}finally{await browser.close();server.close()}
