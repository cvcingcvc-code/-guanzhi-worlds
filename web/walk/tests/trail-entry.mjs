// Enter by public URL or by an original question. No saved-state fixtures.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/trail-entry')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900,extra='&mode=map'
const rows=[]
const browser=await launch()
const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce',deviceScaleFactor:+(process.env.DPR||1)})
const page=await context.newPage()
await mkdir(out,{recursive:true})
const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
const wait=s=>page.waitForSelector(s)
const shot=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:96})
const url=server.origin+'/?route=snow-bell'+extra
const first='.route-page[data-step=intro]'
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.snow-bell.v1')))
const select='#poem-trail'
const begin='.route-page [data-do=follow]'
page.setDefaultTimeout(12000)
try{
  for(const value of ['unknown','__proto__','step&trail=distance','%3Csvg%3E']){
    await page.goto(url+'#trail='+value)
    await wait(first)
    await page.waitForFunction(()=>location.hash==='')
    assert.equal(new URL(page.url()).hash,'')
    assert.equal(await page.locator(select).count(),0)
    assert(!(await read())?.phase)
  }
  await page.goto(url+'#trail=step')
  await wait(select)
  for(const key of ['step','distance']){
    if(key==='step')assert.equal(await page.inputValue(select),'step')
    await page.selectOption(select,key)
    for(const size of (process.env.SIZES||'390x844 568x320 844x390').split(' ')){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.evaluate(async()=>{
        await document.fonts.ready
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
      })
      const row=await page.evaluate(()=>{
        const box=document.querySelector('#sheet'),bad=[]
        for(const b of box.querySelectorAll('button,select')){
          const r=b.getBoundingClientRect()
          if(r.height<44||r.width<44||!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))bad.push(b.id||b.dataset.do)
        }
        return {bad,overflow:box.scrollWidth-box.clientWidth}
      })
      rows.push({key,size,...row})
      await shot(key+'-'+size)
      assert.deepEqual(row.bad,[])
      assert.equal(row.overflow,0)
    }
  }
  await page.setViewportSize({width,height})
  assert(!(await read())?.phase)
  await tap(begin)
  await wait('.read-instead')
  assert.equal((await read()).trail,'distance')
  assert.equal(await page.locator('.choices:visible').count(),0)
  await shot('unspoiled')
  // An incoming second reading cannot change an unfinished trip.
  const other=await context.newPage()
  const notices=diagnostics(other)
  await other.goto(url+'#trail=step')
  await other.waitForSelector('.route-page[data-step=boat]')
  assert.match(await other.innerText('.route-body'),/保留原进度/)
  assert.equal(await other.locator(select).count(),0)
  await other.click('[data-do=roam]')
  await page.bringToFront()
  assert((await read()).paused)
  assert.equal((await read()).trail,'distance')
  await other.close()
  assert.deepEqual(notices,[])
  await page.goto(url)
  await wait(begin)
  await tap(begin);await wait('.read-instead')
  await tap('.read-instead summary')
  await shot('alternative')
  await tap('.choices [data-choice="0"]')
  await wait('.verdict')
  assert.equal((await read()).phase,'board')
  assert.equal((await read()).trail,'distance')
  await shot('reading')
  const denied=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const blocked=diagnostics(denied)
  await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('No storage','SecurityError')}}))
  await denied.goto(url+'#trail=distance')
  await denied.waitForSelector(select)
  assert.match(await denied.innerText('.caption'),/仅本页/)
  await denied.selectOption(select,'step')
  await denied.click(begin)
  await denied.waitForSelector('.trail-hint')
  assert.match(await denied.innerText('.trail-hint'),/再出发/)
  await denied.reload();await denied.waitForSelector('.overture')
  assert.equal(await denied.locator(select).count(),0)
  await denied.close()
  assert.deepEqual(blocked,[])
  assert.deepEqual(errors,[])
  console.log('OK',rows.length,'trail layouts, invalid fragments, pause in peer, preserve plan, optional reading, denied persistence')
}catch(e){
  await shot('failure')
  throw e
}finally{
  await writeFile(out+'/trails.json',JSON.stringify(rows,null,2))
  await browser.close();server.close()
}
