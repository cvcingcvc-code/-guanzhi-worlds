// Exercise the public route through the same taps, keys and controls as a visitor.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/snow-bell')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const mode=process.env.PLAY||'3d',touch=width<=900,blocked=!!process.env.BLOCK,returning=!!process.env.RETURNING
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:process.env.ANIMATE?'no-preference':'reduce'})
const errors=diagnostics(page),layouts=[]
const wait=s=>page.waitForSelector(s)
const tap=s=>touch?page.tap(s):page.click(s)
const shot=async tag=>{
  const metrics=await page.evaluate(()=>{
    const panel=document.querySelector('#sheet[open]')
    const b=panel||document.getElementById('game')
    const buttons=[...b.querySelectorAll('button:enabled')].filter(btn=>btn.getClientRects().length>0&&getComputedStyle(btn).visibility==='visible')
    const overlaps=[]
    for(const btn of buttons){
      const r=btn.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      const other=document.elementFromPoint(x,y)
      if(!other||btn.contains(other))continue
      const hit=other.closest('button')
      if(hit)overlaps.push([btn.id||btn.textContent.slice(0,10),hit.id||hit.textContent.slice(0,10)])
    }
    return {x:b.scrollWidth-b.clientWidth,y:b.scrollHeight-b.clientHeight,overlaps}
  })
  layouts.push({tag,...metrics})
  console.log('Reached',tag,metrics.x,metrics.y,JSON.stringify(metrics.overlaps))
  await page.screenshot({path:out+'/'+tag+'.jpg',quality:93})
  assert(metrics.x<=1,tag+' overflows')
}
const tag=async key=>blocked?undefined:page.evaluate(k=>JSON.parse(localStorage.getItem('guanzhi.walk.snow-bell.v1')||'{}')[k],key)
const phase=async value=>{if(!blocked)assert.equal(await tag('phase'),value)}
const ready=scene=>wait('#game[data-view="'+mode+'"][data-scene="'+scene+'"]')
const start=server.origin+'/?scene=river'+(mode==='map'?'&mode=map':'')+(process.env.DEEP?'&route=snow-bell':'')
const showLog=async()=>{await tap('#book');await tap('.journal-title .route-link');await wait('.route-page')}
try{
  if(blocked)await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Disabled','SecurityError')}}))
  if(returning&&!blocked)await page.addInitScript(()=>{
    if(!localStorage.getItem('guanzhi.walk.v1'))localStorage.setItem('guanzhi.walk.v1',JSON.stringify({
      found:['boat','bell','tea','canal','rice','law','letter','terrace','drum','catkin'],studied:['catkin'],verse:'line12',saved:{},pier:'canal'
    }))
  })
  await page.goto(start)
  await ready('river')
  if(!process.env.DEEP){
    await shot('01-home')
    if(returning)await showLog()
    else await tap('#lead[data-home]')
  }
  await wait('.route-page[data-step=intro]')
  await shot('02-intro')
  await tap('[data-do=follow]')
  await wait('.tale')
  await phase('boat')
  assert.equal(await page.locator('[data-choice="2"]').count(),0)
  await tap('[data-choice="1"]')
  await phase('board')
  await shot('03-visit')
  await tap('.boarding[data-do=board]')
  await wait('#game.sailing[data-boat=boat]')
  await phase('bell')
  await shot('04-aboard')
  if(process.env.RESUME&&!blocked){
    await showLog()
    await tap('[data-do=roam]')
    assert.equal(await tag('paused'),true)
    await page.goto(start.split('&route=')[0])
    await ready('river')
    await showLog()
    await phase('bell')
    await shot('04-resume')
    await tap('[data-do=follow]')
    await wait('#game.sailing[data-boat=boat]')
    assert.equal(await tag('paused'),false)
  }
  await tap('#act')
  if(process.env.INTERRUPT){
    await wait('#game[data-boat=auto]')
    await tap('#route')
    await wait('#lead')
    await tap('#lead')
  }
  await wait('#game[data-boat=bridge]')
  await shot('05-bridge')
  await tap('#act')
  await wait('.listen-quiet')
  assert(await page.isDisabled('[data-choice="1"]'))
  await shot('06-sound')
  if(process.env.ECHO){
    await tap('[data-do=audition]')
    await wait('#ear[data-view='+(mode==='map'?'paper':'river')+'] [data-hear=far]')
    if(process.env.AUDIO)await tap('[data-sound]')
    await tap('[data-hear=bow]')
    await tap('[data-hear=far]')
    await shot('06-far')
    await tap('[data-keep]')
    await wait('.echo-saved')
    if(!blocked)assert.equal(await tag('reach'),'far')
    else assert.match(await page.textContent('.echo-saved'),/仅本页/)
  }else{
    await tap(process.env.AUDIO?'.listen':'[data-do=resonance]')
    await wait('.rings')
  }
  assert(!await page.isDisabled('[data-choice="1"]'))
  if(!blocked)assert.equal(await tag('heard'),process.env.AUDIO?'sound':'silent')
  await tap('[data-choice="1"]')
  await phase('catkin')
  await shot('07-poem')
  await tap('.story-bottom [data-do=follow]')
  await ready('snow')
  await wait('#game[data-near=catkin]')
  await wait('#act:visible')
  await page.waitForSelector('#route',{state:'hidden'})
  await shot('08-plum')
  await tap('#act')
  await tap('[data-choice="0"]')
  await phase('verse')
  await tap('#sheet .study-entry[data-study=catkin]')
  await wait('.poetry:not([data-mode=loading])')
  await tap('[data-wind=salt]')
  assert(await page.isDisabled('[data-wind=write]'))
  await tap('[data-wind=tuft]')
  await shot('09-wind')
  await tap('[data-wind=write]')
  await tap('[data-piece="02"]')
  await tap('[data-piece="11"]')
  await tap('[data-wind=save]')
  await phase('finished')
  await wait('.finished')
  await shot('10-line')
  await tap('[data-wind=picture]')
  await wait('.route-page[data-step=finished]')
  assert.match(await page.innerText('.route-page'),/满天碎玉落满阶/)
  assert.equal(await page.locator('.route-page .passed').count(),3)
  if(process.env.ECHO)assert.match(await page.innerText('.echo-kept'),/桥外/)
  await shot('11-saved')
  if(!blocked){
    await page.goto(server.origin+'/?scene=snow'+(mode==='map'?'&mode=map':''))
    await ready('snow')
    await showLog()
    await wait('.route-page[data-step=finished]')
    assert.match(await page.innerText('.route-page'),/满天碎玉落满阶/)
    assert.deepEqual(await tag('lines'),['line21'])
    const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
    for(const id of ['boat','bell','catkin'])assert(data.found.includes(id))
    assert.equal(data.found.length,returning?10:3)
    if(process.env.ECHO)assert.equal((await tag('works'))[0].reach,'far')
    await shot('12-reopened')
  }else assert.match(await page.innerText('.route-page'),/无法保存/)
  if(process.env.PRINT){
    const {verifyEdition}=await import('./press.mjs')
    await verifyEdition(page,{mode,tap,out,shot})
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(layouts.filter(row=>row.overlaps.length),[])
  console.log('OK',width,mode,{returning,blocked},'three stops, bridge, poetry, route log')
}catch(e){
  await page.screenshot({path:out+'/fail.jpg',quality:95}).catch(()=>{})
  console.log('Failure at',await page.locator('body').innerText().then(v=>v.slice(-400)),errors)
  throw e
}finally{
  await writeFile(out+'/layout.json',JSON.stringify(layouts,null,2))
  await browser.close();server.close()
}
