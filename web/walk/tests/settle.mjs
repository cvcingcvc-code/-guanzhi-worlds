// A turn or zoom with no footstep must also end with a full-resolution redraw.
// Use actual event paths. Never override frame timing or user movement in page code.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/settle')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
try{
  for(const [width,height] of [[390,844],[1280,800]]){
    const touch=width<900
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    await page.addInitScript(()=>{
      window.sizes=[]
      new MutationObserver(rows=>{
        for(const r of rows)if(r.target.id==='vista')window.sizes.push([r.oldValue,r.target.width])
      }).observe(document,{subtree:true,attributes:true,attributeFilter:['width'],attributeOldValue:true})
    })
    const shot=label=>page.screenshot({path:out+'/'+width+'-'+label+'.jpg',quality:95})
    const pixels=()=>page.locator('#vista').evaluate(c=>[c.width,c.height])
    await page.goto(server.origin+'/?scene=river&quality=smooth')
    await page.waitForSelector('#game[data-view="3d"][data-near=boat]')
    const full=await pixels()
    const criterion=async label=>{
      await page.waitForFunction(w=>window.sizes.some(([prev,next])=>prev==w&&next<w),full[0],{timeout:18000})
      await page.waitForFunction(w=>document.querySelector('#vista').width===w,full[0],{timeout:18000})
      assert.deepEqual(await pixels(),full)
      const transitions=await page.evaluate(()=>window.sizes.splice(0))
      console.log('OK resting pixels',width,label,JSON.stringify(transitions))
      await shot(label)
    }
    await shot('start')
    await page.evaluate(()=>window.sizes.length=0)
    await page.keyboard.down('r')
    try{
      await page.waitForFunction(w=>document.querySelector('#vista').width<w,full[0],{timeout:18000})
      await shot('turning')
    }finally{await page.keyboard.up('r')}
    await criterion('after-turn')
    if(touch){
      const sess=await page.context().newCDPSession(page)
      const fingers=(type,...touchPoints)=>sess.send('Input.dispatchTouchEvent',{type,touchPoints})
      const a={id:1,x:147,y:370},b={id:2,x:248,y:370}
      await fingers('touchStart',a)
      await fingers('touchStart',a,b)
      await fingers('touchMove',{...a,x:106},{...b,x:286})
      await fingers('touchEnd')
    }else{
      await page.mouse.move(638,448)
      await page.mouse.wheel(0,-292)
    }
    await page.waitForFunction(()=>Number(document.querySelector('#vista').dataset.zoom)>1.2)
    await criterion('after-zoom')
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();server.close()}
