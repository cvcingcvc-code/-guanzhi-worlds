import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/volumes')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const rows=[],failed=[]
const map=process.env.GAME!=='1',start=server.origin+(map?'/?mode=map':'/')
await mkdir(out,{recursive:true})
try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:Number(process.env.DPR||1)})
  const page=await context.newPage()
  const errors=diagnostics(page)
  const tap=s=>page.tap(s)
  const wait=s=>page.waitForSelector(s)
  const paths='.route-page.volumes'
  await page.goto(start);await wait('#lead[data-home]')
  await page.screenshot({path:out+'/first.jpg'})
  await tap('#lead[data-home]');await wait(paths)
  const set=process.env.SIZES||(map?'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320':'390x844 844x390 1280x800 360x740')
  const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  async function check(size,big=false){
    const [width,height]=size.split('x').map(Number)
    await page.setViewportSize({width,height})
    await page.evaluate(big=>{
      document.documentElement.style.fontSize=big?'125%':''
      document.querySelector('#sheet').scrollTop=0
    },big)
    await frame()
    const name=width+(big?'-large':'')
    const data=await page.evaluate(()=>{
      const sheet=document.querySelector('#sheet'),close=sheet.querySelector('.close').getBoundingClientRect()
      const box=sheet.getBoundingClientRect(),issues=[]
      for(const n of sheet.querySelectorAll('.volumes button,.volumes a')){
        const r=n.getBoundingClientRect(),tag=n.dataset.do||'question'
        if(r.width<44||r.height<44)issues.push('undersize '+tag)
        if(r.width<n.scrollWidth-2||r.height<n.scrollHeight-2)issues.push('clipped '+tag)
        if(r.left<box.left||r.right>box.right)issues.push('x '+tag)
        if(r.top<close.bottom&&r.right>close.left)issues.push('covered '+tag)
        const mid=document.elementFromPoint((r.left+r.right)*.5,(r.top+r.bottom)*.5)
        if(!n.contains(mid))issues.push('not reachable on first screen '+tag)
      }
      return {scroll:sheet.scrollHeight-sheet.clientHeight,issues}
    })
    const row={width,height,big,...data}
    rows.push(row);console.log(name,row.scroll,row.issues)
    if(!big&&(row.scroll>1||row.issues.length)||big&&row.issues.filter(s=>!s.startsWith('not reachable')).length)failed.push(row)
    await page.screenshot({path:out+'/'+name+'-open.jpg',quality:93})
    for(const item of await page.locator('.volumes button,.volumes a').all()){
      await item.scrollIntoViewIfNeeded()
      assert(await item.evaluate(n=>{
        const b=n.getBoundingClientRect()
        return n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
      }),'control must be reachable by scrolling')
    }
  }
  for(const size of set.split(' '))await check(size)
  for(const size of ['360x740','844x390','390x844'])await check(size,true)
  await page.evaluate(()=>{document.documentElement.style.fontSize='';document.querySelector('#sheet').scrollTop=0})
  await frame()
  assert.doesNotMatch(await page.innerText(paths),/不叩|而返|兴尽|何必见戴/)
  await tap('[data-do=history]');await wait('[data-path=start]')
  await tap('[data-path=routes]');await wait(paths)
  await page.focus('.volume[data-do=family]');await page.keyboard.press('Enter')
  await wait('#f-lens');await tap('[data-family=routes]');await wait(paths)
  await tap('.volumes [data-do=close]');await wait('#game:not([data-dialog=journey])')
  await tap('#book');await tap('.journal-title .route-link');await wait(paths)
  if(map&&!process.env.FAST){
    // Create real family progress in a second tab. The open selector must
    // track that new draft without disclosing any personal thought.
    const other=await page.context().newPage()
    const issues=diagnostics(other)
    await other.goto(start+'&route=family')
    await other.tap('[data-family=begin]')
    await page.locator('.volume[data-do=family]').filter({hasText:'续 · 第一站'}).waitFor()
    await other.waitForSelector('#game[data-near=tea]')
    await other.tap('#act');await other.tap('[data-open]')
    await other.tap('[data-gift="1"]');await other.tap('[data-seal]')
    await page.locator('.volume[data-do=family]').filter({hasText:'第一站待对读'}).waitFor()
    await page.screenshot({path:out+'/resume.jpg'})
    assert(!/各自守一册|我愿让三册/.test(await page.innerText('.volume[data-do=family]')))
    await other.close();assert.deepEqual(issues,[])
  }
  await tap('[data-do=follow]');await wait('#sheet .choices')
  assert.match(await page.innerText('#heading'),/雪夜访戴/)
  await writeFile(out+'/volumes.json',JSON.stringify({rows,failed,errors}))
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[])
  console.log('OK route selector, switching, free walk, journal and night entry',map?'map':'3d')
}finally{await browser.close();server.close()}
