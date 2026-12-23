import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/walk/host')
const server=await local({directory})
const browser=await launch()
const mode=process.env.PLAY||'map'
const sizes=(process.env.SIZES||'390x844 844x390 360x740 768x1024 1280x800').split(' ')
const issues=[]
await mkdir(out,{recursive:true})
try{
  for(const size of sizes){
    const [width,height]=size.split('x').map(Number)
    const mobile=width<1040||height<=680,touch=width<=900
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    page.setDefaultTimeout(60000)
    const errors=diagnostics(page)
    console.log('checking',mode,size)
    const frame=page.frameLocator('iframe')
    const wait=selector=>frame.locator(selector).first().waitFor()
    const click=s=>touch?page.tap(s):page.click(s)
    const open=async()=>{if(mobile){await click('#choose');await wait('#game.paused[inert]')}}
    const shot=async tag=>{
      await page.screenshot({path:out+'/'+tag+'-'+size+'.jpg',quality:91})
      const failures=await page.evaluate(()=>{
        const host=document.querySelector('#host').getBoundingClientRect(),dialog=document.querySelector('dialog[open]')
        const body=document.documentElement
        const hits=dialog?[]:[...document.querySelectorAll('header a,header button,footer button')].filter(el=>{
          const r=el.getBoundingClientRect()
          return r.width&&r.height&&(r.height<39||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        }).map(b=>b.id||b.textContent)
        if(host.height<300||host.bottom>innerHeight+.5)hits.push('bad frame '+host.height)
        if(body.scrollWidth>innerWidth||body.scrollHeight>innerHeight)hits.push('overflow '+[body.scrollWidth,body.scrollHeight])
        if(dialog&&dialog.scrollWidth>dialog.clientWidth)hits.push('dialog horizontal')
        return hits
      })
      if(failures.length)issues.push([size,tag,...failures])
    }
    await page.addInitScript(()=>{
      if(window!==top)return
      window.receipts=[]
      window.addEventListener('message',e=>{
        if(e.data?.ns==='guanzhi.walk.v1')window.receipts.push(e.data)
      })
    })
    const silent=async()=>{
      await page.waitForFunction(()=>window.receipts.length>0)
      assert.equal(await page.locator('#report').isChecked(),false)
      assert.match(await page.innerText('#status'),/已关闭/)
      for(const receipt of await page.evaluate(()=>window.receipts)){
        assert.deepEqual(receipt,{ns:'guanzhi.walk.v1',type:'available'})
      }
    }
    await page.goto(server.origin+'/embed.html'+(mode==='map'?'?mode=map':''))
    await wait('#game[data-view="'+mode+'"]')
    await silent()
    await shot('host')
    await click('#pause')
    await wait('#game.paused[inert]')
    await open()
    if(mobile){
      await shot('guide')
      await click('#back')
      await wait('#game.paused[inert]')
    }
    await click('#continue')
    await wait('#game:not(.paused)')
    await open()
    await page.locator('#report').check()
    await page.locator('#status').filter({hasText:'烟雨江南'}).waitFor()
    assert.match(await page.innerText('#status'),/已集 0 印/)
    assert.equal(await page.locator('#topic option').count(),5)
    assert.equal(await page.locator('#story option').count(),10)
    await page.selectOption('#topic','listening')
    assert.match(await page.innerText('#question'),/声音/)
    await click('#open-theme')
    await wait('#sheet:not([inert]) [data-story=bell]')
    await shot('pair')
    await open()
    await page.evaluate(()=>{window.receipts=[]})
    await page.locator('#report').uncheck()
    await silent()
    await page.selectOption('#story','letter')
    await click('#open-story')
    await wait('#game[data-scene=snow][data-near=letter]')
    await wait('#sheet .choices')
    assert.match(await frame.locator('#heading').innerText(),/缇萦/)
    await frame.locator('[data-choice="0"]').click()
    await shot('letter')
    assert.match(await page.innerText('#status'),/已关闭/)
    await silent()
    await open()
    await page.locator('#report').check()
    await page.locator('#status').filter({hasText:/雪落京华.*已集 0 印/}).waitFor()
    if(mobile)await page.keyboard.press('Escape')
    await wait('#sheet:not([inert])')
    await click(mobile?'#quick-route':'#snow-bell')
    await wait('.route-page')
    await shot('route')
    if(width>=844&&height<=430){
      const available=await frame.locator('.route-actions .primary').evaluate(b=>{
        const r=b.getBoundingClientRect()
        return r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      })
      if(!available)issues.push([size,'route action not reachable without scrolling'])
    }
    if(width>=680&&height<=430){
      assert(await frame.locator('.route-note').evaluate(n=>{
        const b=n.getBoundingClientRect()
        return b.right-parseFloat(getComputedStyle(n).paddingRight)<document.querySelector('#sheet .close').getBoundingClientRect().left
      }),'keep the route description clear of the close control')
    }
    await frame.locator('.route-actions [data-do=follow]').click()
    await wait('#game[data-scene=river][data-near=boat]')
    await wait('#lead')
    await shot('first')
    await frame.locator('#lead').click()
    await wait('#sheet .choices')
    assert.match(await frame.locator('#heading').innerText(),/雪夜访戴/)
    console.log(size,'at first story')
    if(size===sizes[0]&&mobile){
      await open()
      await page.setViewportSize({width:1280,height:800})
      await page.locator('#side #guide').waitFor()
      await wait('#sheet:not([inert])')
      await page.setViewportSize({width,height})
      await open()
      await click('#back')
      await wait('#sheet:not([inert])')
    }
    if(size===sizes[0]){
      assert(await page.locator('#report').isChecked())
      await page.reload()
      await wait('#game[data-view="'+mode+'"]')
      await silent()
    }
    assert.deepEqual(errors,[])
    console.log(mode,size,'embedded, pause, paired theme, story, report off/on, three stops',issues.length)
    await page.close()
  }
  assert.deepEqual(issues,[])
  assert.deepEqual(server.requests.filter(r=>r.status>=400),[])
}finally{await browser.close();server.close()}
