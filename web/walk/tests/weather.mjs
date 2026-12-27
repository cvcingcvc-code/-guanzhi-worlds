import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/weather')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
try{
  for(const size of (process.env.SIZES||'390x844 1280x800').split(' ')){
    const [width,height]=size.split('x').map(Number),touch=width<=900
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'})
    const errors=diagnostics(page)
    await page.addInitScript(()=>{
      window.rain=[]
      window.colors=[]
      new MutationObserver(rows=>{
        for(const {target} of rows){
          if(target.id!=='act')continue
          const style=getComputedStyle(target)
          const live=target.classList.contains('live')
          if(style.display!=='none')window.colors.push({live,rgb:style.color})
        }
      }).observe(document,{subtree:true,attributes:true,attributeFilter:['class']})
      const proto=WebGL2RenderingContext.prototype
      const source=proto.drawArrays
      proto.drawArrays=function(...args){
        if(this.canvas.id==='vista'&&args[0]===this.POINTS)window.rain.push(args[2])
        return source.apply(this,args)
      }
    })
    const press=s=>touch?page.tap(s):page.click(s)
    const wait=s=>page.waitForSelector(s)
    const shot=name=>page.screenshot({path:out+'/'+name+'-'+size+'.jpg',quality:95})
    await page.goto(server.origin+'/?scene=river')
    await wait('#game[data-view="3d"][data-near=boat]')
    await page.waitForFunction(()=>window.rain.filter(n=>n===1126).length>=3)
    await page.keyboard.press('i');await wait('#restore')
    await shot('drizzle')
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    const record=await page.evaluate(()=>window.rain.length)
    const still=await shot('quiet')
    await page.waitForTimeout(460)
    const later=await shot('later')
    assert.equal(await page.evaluate(()=>window.rain.length),record)
    assert(still.equals(later),'quiet composition does not drift')
    await press('#restore')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.waitForFunction(n=>window.rain.length>=n+2,record)
    await press('#board');await wait('#game.sailing #vista[data-light=night]')
    await page.waitForFunction(()=>window.rain.includes(2270))
    await press('#act')
    await wait('[data-boat=auto]')
    await page.waitForTimeout(1250)
    await shot('aft')
    await wait('#game[data-boat=bridge]')
    await shot('listen')
    await press('#act');await wait('#sheet .choices');await press('#sheet .close')
    await page.emulateMedia({reducedMotion:'reduce'})
    await press('.world-select');await press('[data-land=snow]')
    await wait('#game[data-scene=snow][data-view="3d"]')
    await shot('snow')
    const colors=await page.evaluate(()=>window.colors)
    assert(colors.some(e=>e.live)&&colors.some(e=>!e.live))
    for(const e of colors){
      const rgb=e.rgb.match(/\d+/g).map(Number)
      assert(e.live?Math.max(...rgb)<110:Math.min(...rgb)>149,JSON.stringify(e))
    }
    assert.deepEqual(errors,[])
    console.log('OK drizzle, reduced motion, wake, snow, bell, scene',size)
    await page.close()
  }
}finally{await browser.close();server.close()}
