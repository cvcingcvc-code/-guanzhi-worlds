// Exercise real touch releases, including a browser withholding its
// compatibility click after a canvas gesture. No test-only app actions.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/study-taps')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
await mkdir(out,{recursive:true})
const browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const map=process.env.PLAY!=='3d'
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,
  deviceScaleFactor:Number(process.env.DPR||1.75),reducedMotion:'reduce'})
page.setDefaultTimeout(82000)
const errors=diagnostics(page),results=[]
const dev=await page.context().newCDPSession(page)
const tap=(type,...touchPoints)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints})
try{
  for(const [story,entry,open,btn,state,prop,old,next] of [
    ['canal','.canal-entry','.canal-work','[data-flow]','[data-job=cut] small','textContent','0%','34%'],
    ['law','.bridge-entry','.court','[data-lamp=below]','[data-lamp=below]','aria-pressed','false','true'],
    ['rice','[data-do=meal]','#supper','[data-shift="-1"]','#supper','data-setting','apart','between']
  ]){
    await page.goto(server.origin+'/?story='+story+(map?'&mode=map':''))
    await page.tap(entry)
    await page.waitForSelector(open+(story==='rice'?'[data-view='+(map?'paper':'river')+']':'[data-model="'+(map?'paper':'3d')+'"]'))
    const value=()=>page.locator(state).evaluate((n,k)=>k==='textContent'?n.textContent:n.getAttribute(k),prop)
    const log=async(kind,expect)=>{
      const actual=await value()
      const events=await page.evaluate(()=>window.log.splice(0))
      results.push({story,kind,expect,actual,events})
      console.log(story,kind,actual,events.join(' '))
    }
    await page.evaluate(s=>{
      window.log=[]
      for(const name of ['pointerdown','pointerup','touchstart','touchend','touchcancel','pointercancel','click']){
        addEventListener(name,e=>{if(e.target.closest(s))window.log.push(name)},true)
      }
    },btn)
    await page.locator(btn).scrollIntoViewIfNeeded()
    const b=await page.locator(btn).boundingBox()
    const a={id:1,x:b.x+b.width*.51,y:b.y+b.height*.5}
    assert.equal(await value(),old)
    await tap('touchStart',a)
    await tap('touchMove',{...a,y:a.y-49})
    await tap('touchEnd')
    await log('release outside',old)
    await page.locator(btn).scrollIntoViewIfNeeded()
    const r=await page.locator(btn).boundingBox()
    a.x=r.x+r.width*.5;a.y=r.y+r.height*.5
    await tap('touchStart',a)
    await tap('touchCancel')
    await log('cancel',old)
    await tap('touchStart',a,{id:2,x:a.x-38,y:a.y-52})
    await tap('touchEnd')
    await log('two touches',old)
    if(story==='canal'){
      const field=page.locator('[data-water] input')
      await field.focus()
      await page.keyboard.press('ArrowRight')
      await log('keyboard after two touches','1%')
      await page.keyboard.press('Home')
      await log('reset range','0%')
    }
    // Prevent only the compatibility click. All application input listeners
    // still receive the real, stationary, single-finger gesture.
    await page.evaluate(()=>{
      window.addEventListener('touchend',e=>{
        window.log.push(e.cancelable?'withheld':'not cancelable')
        e.preventDefault()
      },{capture:true,once:true,passive:false})
    })
    await page.tap(btn)
    await log('release without native click',next)
    await page.screenshot({path:out+'/'+story+'.jpg',quality:94})
    if(story==='canal'){
      await page.tap(btn)
      await log('next tap once','68%')
      await page.locator(btn).focus()
      await page.keyboard.press('Enter')
      await log('keyboard','100%')
      await page.click('[data-drain]')
      await log('mouse','0%')
    }
    await page.tap('#sheet .close')
  }
  assert.deepEqual(errors,[])
  const withheld=results.filter(r=>r.kind==='release without native click')
  assert(withheld.every(r=>r.events.includes('withheld')&&!r.events.includes('click')))
  assert.deepEqual(results.filter(r=>r.actual!==r.expect),[])
}finally{
  await writeFile(out+'/taps.json',JSON.stringify({width,height,map,results,errors},null,2)+'\n')
  await browser.close()
  server.close()
}
