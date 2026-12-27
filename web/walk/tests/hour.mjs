import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/hour')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const samples=[]
await mkdir(out,{recursive:true})
try{
  for(const size of (process.env.SIZES||'390x844 1280x800').split(' ')){
    const [width,height]=size.split('x').map(Number),touch=width<=900
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    page.setDefaultTimeout(85000)
    const press=sel=>touch?page.tap(sel):page.click(sel)
    const shot=tag=>page.screenshot({path:out+'/'+tag+'-'+size+'.jpg',quality:94})
    const ready=sel=>page.waitForSelector(sel)
    const light=async (scene,phase)=>{
      await ready('#game[data-scene='+scene+'][data-view="3d"] #vista[data-light='+phase+']')
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await shot(scene+'-'+phase+(await page.locator('#game.sailing').count()?'-boat':''))
    }
    const settings='nav [data-do=options]'
    const select=async (scene,phase)=>{
      await press(settings)
      await press('[data-light='+phase+']')
      assert.equal(await page.locator('[data-light][aria-pressed=true]').count(),1)
      assert.equal(await page.getAttribute('[data-light='+phase+']','aria-pressed'),'true')
      if(scene==='river'&&phase==='dusk')await shot('setting')
      await press('#sheet .close')
      await light(scene,phase)
      samples.push({scene,phase,width,anchor:await page.locator('.beacon.near').getAttribute('style')})
    }
    await page.goto(server.origin+'/?scene=river&light=__proto__')
    await light('river','scene')
    for(const h of ['dawn','night','dusk'])await select('river',h)
    await page.reload()
    await light('river','dusk')
    await press('#board')
    await ready('.sailing[data-boat=boat]')
    await light('river','night')
    await press(settings)
    assert.equal(await page.locator('button[data-light]').count(),0)
    await press('#sheet .close');await press('#board')
    await ready('#game:not(.sailing) #vista[data-light=dusk]')
    await press('.world-select');await press('[data-land=snow]')
    await light('snow','dusk')
    for(const h of ['dawn','night','scene'])await select('snow',h)
    for(const world of ['snow','river']){
      assert.equal(new Set(samples.filter(x=>x.width===width&&x.scene===world).map(x=>x.anchor)).size,1)
    }
    assert.deepEqual(errors,[])
    console.log('OK lighting, unchanged story anchors, saved mood, night boat override, land restoration',size)
    await page.close()
  }
}finally{
  await writeFile(out+'/report.json',JSON.stringify(samples,null,2))
  await browser.close();server.close()
}
