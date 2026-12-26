// User-level route: no mutating the game from test code, no privileged testing URL.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/journey')
const map=process.env.PLAY==='map'
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  await mkdir(out,{recursive:true})
  const mobile=process.env.MOBILE!=='0'
  const width=Number(process.env.WIDTH)||(mobile?390:1200),height=Number(process.env.HEIGHT)||(mobile?844:800)
  const scenes=(process.env.SCENE||'river snow').split(' ')
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(60000)
  const start=Date.now()
  const log=(...a)=>console.log(Math.round((Date.now()-start)/100)/10,...a)
  const screenshot=async id=>{if(!process.env.NOSHOTS)await page.screenshot({path:out+'/'+id+'.jpg',quality:92})}
  const ready=(scene)=>page.waitForSelector(`#game[data-scene="${scene}"][data-view="${map?'map':'3d'}"]`)
  const tap=async sel=>{
    const btn=page.locator(sel).first()
    if(mobile)await btn.tap()
    else await btn.click()
  }
  const cards=new Map()
  const readCard=async()=>{
    await page.waitForSelector('#print img')
    const img=await page.locator('#print img').evaluate(async el=>{
      await el.decode()
      return {w:el.naturalWidth,h:el.naturalHeight,src:el.src}
    })
    assert.equal(img.w,1000)
    assert.equal(img.h,1280)
    assert(img.src.startsWith('data:image/png;base64,'))
    return img.src
  }
  const first=scenes[0]
  await page.goto(server.origin+'/?scene='+first+(map?'&mode=map':''))
  await ready(first)
  for(const land of scenes){
    if(land!==first){
      await tap('[data-do=worlds]');await tap('[data-land='+land+']')
    }
    await ready(land)
    log('ready',land)
    const order=land==='river'?['boat','tea','bell','canal','rice']:['law','drum','terrace','letter','catkin']
    for(let i=0;i<order.length;i++){
      const id=order[i]
      await page.waitForSelector(`#game[data-near="${id}"]`)
      await page.waitForSelector('#route',{state:'hidden'})
      if(!map)await page.waitForSelector(`[data-pin="${id}"].near`)
      log(id,'reached')
      if(!map)await page.waitForTimeout(490)
      await screenshot(land+'-'+id)
      if(map)await tap('#act')
      else await tap(`[data-pin="${id}"].near`)
      await page.waitForSelector('#sheet .choices')
      await tap(`[data-choice="${i%3}"]`)
      await page.waitForSelector('#sheet blockquote')
      const link=await page.getAttribute('#sheet details a','href')
      assert.match(link,/^https:\/\/github\.com\/kanripo\/KR\w{6}\/blob\/[0-9a-f]{40}\/\w+\.txt#L[0-9]+-L[0-9]+$/)
      assert.equal(await page.textContent('#counter'),(i+1)+'/5')
      log(id,'stamp',await page.textContent('#heading'))
      if(i<4)await tap('#sheet [data-do=next]')
      else{
        await tap('#sheet [data-card]')
        cards.set(land,await readCard())
        await screenshot(land+'-card')
        await tap('#sheet .close')
      }
    }
    await tap('#book')
    assert.equal(await page.locator('[data-review]').count(),5)
    await tap('[data-review='+order[0]+']')
    assert.equal(await page.locator('blockquote').count(),1)
    await tap('#sheet .close')
    assert.equal(await page.textContent('#counter'),'5/5')
  }
  await page.reload();await ready(first);assert.equal(await page.textContent('#counter'),'5/5')
  await tap('#book')
  assert.match(await page.textContent('#sheet .eyebrow'),new RegExp('共集 '+scenes.length*5+' 印'))
  // Reload destroys canvases. The five stamps in each scene must reproduce the same picture.
  for(const land of scenes){
    await tap('#sheet [data-journal="'+land+'"]')
    assert.equal(await page.locator('#sheet [data-review]').count(),5)
    await screenshot(land+'-completed')
    await tap('#sheet [data-card="'+land+'"]')
    const copy=await readCard()
    if(copy!==cards.get(land)||process.env.CARD_FILES){
      for(const [key,src] of [['first',cards.get(land)],['repeat',copy]]){
        await writeFile(out+'/'+land+'-'+key+'.png',Buffer.from(src.split(',')[1],'base64'))
      }
    }
    assert(copy===cards.get(land),land+' stamp order or contents changed on reload')
    await screenshot(land+'-reopened')
    await tap('#sheet [data-journal="'+land+'"]')
    log(land,'reopened identical 1000 × 1280 PNG')
  }
  assert.deepEqual(errors,[])
  log('OK',map?'map':'3d',width,height,'saved, full journeys, book, cards',scenes)
}finally{await browser.close();server.close()}
