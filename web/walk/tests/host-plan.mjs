import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'

const out=resolve(process.env.OUT||'.artifacts/walk/host-plan')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory})
const browser=await launch()
const gl=process.env.PLAY==='3d',mode=gl?'3d':'map',errors=[],rows=[],bad=[]
const sizes=(process.env.SIZES||(gl?'390x844 1280x800':'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320')).split(' ')
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:Number(process.env.DPR||1)})
  page.setDefaultTimeout(54000)
  const issues=diagnostics(page)
  const f=page.frameLocator('iframe')
  const wait=s=>f.locator(s).first().waitFor()
  const tap=s=>page.tap(s)
  const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:93})
  const modal=()=>page.evaluate(()=>matchMedia('(max-width:1039px),(max-height:680px)').matches)
  const menu=async()=>{if(await modal()&&!await page.locator('#chooser').isVisible())await tap('#choose')}
  const plan=async()=>{
    await menu();await tap('#tailor');await wait('#game[inert]')
    await page.waitForSelector('#present:enabled')
    await page.locator('#tailoring').evaluate(e=>e.scrollTop=0)
  }
  const tick=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const choose=(s,v)=>page.selectOption(s,v)
  const frameLang=lang=>wait('#sheet:not([inert]) .host-brief[lang='+lang+']')
  await page.addInitScript(()=>{
    if(window!==top)return
    window.received=[]
    window.addEventListener('message',event=>{if(event.data?.ns==='guanzhi.walk.v1')window.received.push(event.data)})
  })
  let name='start'
  try{
    await page.goto(server.origin+'/embed.html'+(gl?'':'?mode=map'))
    await wait('#game[data-view="'+mode+'"]')
    assert(!await page.isChecked('#report')&&!await page.isChecked('#complete-only'))
    await plan()
    assert.equal(await page.locator('#target option').count(),30)
    assert.equal(await page.locator('#lens option').count(),5)
    await choose('#language','en');await choose('#lens','freedom')
    const expected=await page.innerText('#plan-title')
    assert.match(expected,/family pass on/)
    assert.equal(await page.innerText('#plan-path'),'Teahouse → Main hall → West gallery')
    const preview=await page.innerText('#plan-sample')
    await tap('#handoff summary')
    const code=await page.innerText('#offer')
    assert.match(code,/player.present/)
    assert.match(code,/freedom/);assert.match(code,/school/)
    assert.match(await page.innerText('#versions'),/1\.1/)
    await page.locator('#offer').scrollIntoViewIfNeeded()
    await shot('contract')
    await tap('#handoff summary')
    for(const value of sizes){
      const [width,height]=value.split('x').map(Number)
      name=String(width)
      await page.setViewportSize({width,height})
      const modal=page.locator('#tailoring')
      await tick();await modal.evaluate(e=>e.scrollTop=0)
      await shot(name+'-plan')
      const measure=async location=>{
        const stats=await modal.evaluate(e=>{
          const controls=[...e.querySelectorAll('button,select,summary')].filter(n=>n.offsetHeight)
          const bar=e.querySelector('.bar').getBoundingClientRect()
          const small=controls.filter(n=>n.offsetHeight<44||n.offsetWidth<44).map(n=>n.id||n.tagName)
          const overlap=controls.filter(n=>{
            const r=n.getBoundingClientRect()
            return !n.closest('.bar')&&r.top<bar.bottom-1&&r.bottom>bar.top
          }).map(n=>n.id||n.tagName)
          const w=document.documentElement
          return {over:Math.max(e.scrollWidth-e.clientWidth,w.scrollWidth-innerWidth,w.scrollHeight-innerHeight),
            scroll:e.scrollHeight-e.clientHeight,small,overlap}
        })
        const row={width,height,location,...stats}
        rows.push(row)
        if(stats.small.length||stats.over>1||stats.overlap.length)bad.push(row)
        console.log(name,location,JSON.stringify(stats))
      }
      await measure('start')
      await modal.evaluate(e=>{e.scrollTop=e.scrollHeight})
      await tick();await shot(name+'-end')
      assert(await page.locator('#present').evaluate(n=>{
        const r=n.getBoundingClientRect()
        return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }))
    }
    await page.setViewportSize({width:390,height:844})
    await tap('#present')
    await frameLang('en')
    assert.equal(await f.locator('#heading').innerText(),expected)
    assert.equal(await f.locator('.brief-head p:last-child').innerText(),preview)
    assert.deepEqual(await f.locator('.host-brief li span').allTextContents(),['Teahouse','Main hall','West gallery'])
    assert.match(await f.locator('.brief-task').innerText(),/pairs/)
    await shot('english')
    await f.locator('[data-enter]').tap();await wait('.f-route[data-viewpoint=freedom]')
    assert.deepEqual(await f.locator('[data-place]').evaluateAll(rs=>rs.map(n=>n.dataset.place)),['tea','terrace','letter'])
    await shot('arrived')
    await menu()
    await page.check('#complete-only')
    assert.equal(await page.isChecked('#report'),false)
    await page.locator('#status').filter({hasText:/仅提示/}).waitFor()
    assert((await page.evaluate(()=>received)).every(e=>['available','capabilities'].includes(e.type)))
    await tap('#history');await wait('[data-path=start]')
    await plan()
    await choose('#target','theme.care')
    assert(!await page.locator('#lens-box').isVisible())
    assert(!/freedom|family/.test(await page.locator('#offer').textContent()))
    await choose('#language','zh');await choose('#audience','parent')
    await shot('plan-zh');await tap('#present')
    await frameLang('zh')
    await wait('.host-brief[data-audience=parent]');await shot('chinese')
    await f.locator('[data-enter]').tap();await wait('.theme-pair')
    await menu();await page.check('#report')
    assert(!await page.isChecked('#complete-only'))
    await page.locator('#status').filter({hasText:/已集/}).waitFor()
    await page.check('#complete-only')
    assert(!await page.isChecked('#report'))
    await page.uncheck('#complete-only')
    await page.locator('#status').filter({hasText:/已关闭/}).waitFor()
    await tap('#family');await wait('#f-lens')
    await plan();await tap('#leave-plan')
    await wait('#game:not([inert])')
    await tap('#pause');await wait('#game[inert]')
    await plan();await tap('#leave-plan')
    await wait('#game[inert]')
    await tap('#continue');await wait('#game:not([inert])')
    await page.reload();await wait('#game[data-view="'+mode+'"]')
    assert(!await page.isChecked('#report')&&!await page.isChecked('#complete-only'))
    assert((await page.evaluate(()=>received)).every(e=>e.type==='available'))
    errors.push(...issues)
    await writeFile(out+'/host-plan.json',JSON.stringify({mode,rows,bad,errors}))
    assert.deepEqual(errors,[]);assert.deepEqual(bad,[])
    console.log('OK',mode,'configure, inspect, focus, enter, switch, revoke, pause, reload',rows.length)
  }catch(error){await shot(name+'-fail');console.log(issues);throw error}
}finally{await browser.close();server.close()}
