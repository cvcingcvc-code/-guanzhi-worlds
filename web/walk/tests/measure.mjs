// Follow the real device instructions, turn, switch worlds, export twice,
// and confirm that ordinary visits and iframes never enable the probe.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/measure')
const root=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:root,files:new Map([['/frame.html','<meta charset="UTF-8"><link rel="icon" href="data:,"><iframe style="width:650px;height:450px" src="./index.html?measure=simulation&mode=map"></iframe>']])})
const browser=await launch()
await mkdir(out,{recursive:true})
try{
  const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number),touch=width<=900
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(60000)
  const errors=diagnostics(page)
  const tap=s=>touch?page.tap(s):page.click(s)
  const shot=id=>page.screenshot({path:out+'/'+id+'.jpg',quality:92})
  const check=async()=>{
    const bad=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1||[...document.querySelectorAll('dialog[open],main>section')].some(d=>d.scrollWidth>d.clientWidth+1))
    assert(!bad,'overflow')
  }
  await page.goto(server.origin+'/diagnostics.html')
  for(const [w,h] of [[1920,1080],[1440,900],[1280,800],[768,1024],[430,932],[393,852],[390,844],[375,812],[360,740],[844,390],[568,320]]){
    await page.setViewportSize({width:w,height:h})
    await check()
    assert(await page.locator('form button').evaluate(button=>button.getBoundingClientRect().bottom<=innerHeight),'start below first screen '+w)
    if(!process.env.SHORT)await shot('diagnostic-'+w)
  }
  await page.setViewportSize({width,height})
  await page.selectOption('select','simulation')
  const quality=process.env.QUALITY||'auto'
  await page.check('input[value="'+quality+'"]')
  const ready=land=>page.waitForSelector('#game[data-view="3d"][data-scene="'+land+'"]')
  const open=async()=>{await tap('#head [data-do=options]');await tap('[data-do=measurement]');await page.waitForSelector('.device-report');await check()}
  await tap('form button')
  await ready('river')
  for(const land of ['river','snow']){
    if(land==='snow'){
      await tap('.world-select')
      await tap('[data-land=snow]')
      await ready(land)
    }
    await page.keyboard.down('r')
    try{await page.waitForTimeout(4800)}finally{await page.keyboard.up('r')}
    await open()
    await shot(land)
    const saving=page.waitForEvent('download')
    await tap('[data-do=save-measure]')
    const item=await saving
    assert.equal(item.suggestedFilename(),'guanzhi-performance.json')
    await item.saveAs(out+'/'+land+'.json')
    const raw=await readFile(out+'/'+land+'.json','utf8')
    const data=JSON.parse(raw)
    assert.equal(data.schema,'guanzhi.device.1')
    assert(data.uiReadyMs>0&&data.initialNetwork.models>0)
    assert.equal(data.environmentSelfReported,'simulation')
    assert.equal(data.lastVisits.at(-1).mode,'3d')
    assert.equal(data.lastVisits.at(-1).scene,land)
    assert(data.rendererObjects.geometries>0)
    const sample=data.motion.find(g=>g.scene===land&&g.quality===quality)
    console.log(land,quality,sample?.frameMs?.n,'intervals',sample?.draws?.p50,'draws',sample?.gpuMs?.p50??'no GPU timer')
    assert(sample?.fps>0&&sample.draws.mean>1&&sample.triangles.mean>5000&&sample.cpuSubmitMs.mean>=0)
    assert(!/http|127\.0|location|agent|query|android|cookie|title|portrait|story|phrase|journal|card|photo|origin|referrer|\p{Script=Han}/iu.test(raw),'unexpected private field')
    if(land==='river')await tap('#sheet .close')
  }
  await tap('[data-do=end-measure]')
  assert.equal(await page.locator('[data-do=measurement]').count(),0)
  assert(!new URL(page.url()).searchParams.has('measure'))
  await tap('#sheet .close')
  await page.goto(server.origin+'/?mode=map&measure=untrusted')
  await page.waitForSelector('#game[data-view=map]')
  await tap('#head [data-do=options]')
  assert.equal(await page.locator('[data-do=measurement]').count(),0)
  await page.goto(server.origin+'/frame.html')
  const frame=page.frameLocator('iframe')
  await frame.locator('#game[data-view=map]').waitFor()
  await frame.locator('#head [data-do=options]').click()
  await frame.locator('.sheet-options[open]').waitFor()
  assert.equal(await frame.locator('[data-do=measurement]').count(),0)
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status>=400))
  console.log('OK measurements disabled on stop, invalid option or page embed')
}finally{
  await browser.close();server.close()
}
