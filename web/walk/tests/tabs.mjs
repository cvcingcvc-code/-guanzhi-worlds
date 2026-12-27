import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const out=resolve(process.env.OUT||'.artifacts/walk/tabs')
await mkdir(out,{recursive:true})
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
const a=await context.newPage(),b=await context.newPage()
const issues=[a,b].map(diagnostics)
const ready=p=>p.waitForSelector('#game[data-view=map]')
const start=async(p,scene)=>{await p.goto(server.origin+'/?mode=map&scene='+scene);await ready(p)}
const current=async p=>p.evaluate(()=>{
  const get=k=>JSON.parse(localStorage.getItem('guanzhi.walk.'+k+'v1')||'{}')
  return {save:get(''),book:get('snow-bell.')}
})
const stamp=async p=>{
  await p.tap('#act')
  await p.tap('[data-choice="1"]')
  await p.tap('#sheet .close')
}
const shot=(p,tag)=>p.screenshot({path:out+'/'+tag+'.jpg',quality:93})
const show=async p=>{await p.tap('#book');await p.tap('.journal-title .route-link')}
try{
  await start(a,'river');await start(b,'snow')
  await stamp(a)
  console.log('After visiting the pier',(await current(a)).save.found)
  await stamp(b)
  const after=(await current(b)).save
  console.log('After visiting the courtyard from tab B',after.found)
  await b.tap('#book')
  await shot(b,'book')
  assert.deepEqual(after.found,['boat','law'])
  assert(after.saved.river&&after.saved.snow)
  await b.tap('#sheet .close')
  await show(a)
  await a.tap('[data-do=follow]');await a.tap('[data-choice="0"]')
  await a.tap('#sheet [data-do=board]')
  await a.waitForSelector('#game.sailing')
  assert.equal((await current(a)).book.phase,'bell')
  await show(b)
  assert.equal(await b.getAttribute('.route-page','data-step'),'bell')
  await b.tap('[data-do=roam]')
  await show(a)
  await shot(a,'second')
  assert.match(await a.innerText('.route-page header'),/暂歇/)
  await a.tap('#sheet .close')
  await a.tap('#head [data-do=options]')
  await a.tap('[data-do=reset]');await a.tap('[data-do=confirm]')
  await ready(a)
  await b.waitForFunction(()=>document.querySelector('#counter').textContent==='0/5')
  await b.close()
  const cleared=await current(a)
  console.log('After clearing and closing the second tab',cleared.save.found,cleared.book.phase)
  assert.deepEqual(cleared.save.found,[])
  assert.deepEqual(cleared.save.studied,[])
  assert.equal(cleared.book.phase,undefined)
  await shot(a,'cleared')
  await a.reload();await ready(a)
  assert.equal(await a.textContent('#counter'),'0/5')
  assert.deepEqual(issues,[[],[]])
  console.log('OK · two real tabs / different lands / route pause / reset / no resurrection')
}catch(e){await shot(a,'fail').catch(()=>{});throw e}
finally{await browser.close();server.close()}
