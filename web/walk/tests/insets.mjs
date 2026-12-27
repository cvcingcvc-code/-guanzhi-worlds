// Browser-emulated display cutouts, including a side notch and a bottom system gesture region.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/insets')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const map=process.env.PLAY==='map'
const server=await local({directory})
const browser=map?await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']}):await launch()
const checks=[[393,852,59,0,34],[852,393,0,59,21],[812,375,0,44,21],[375,812,44,0,34]]
const failures=[]
try{
  const page=await browser.newPage({viewport:{width:393,height:852},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=diagnostics(page),cdp=await page.context().newCDPSession(page)
  const resize=async([width,height,top,side,bottom])=>{
    await page.setViewportSize({width,height})
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom,left:side,right:side}})
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  }
  const tap=selector=>page.tap(selector)
  const inspect=async(state,selector)=>{
    for(const size of checks){
      const [w,h,top,side,bottom]=size
      await resize(size)
      const report=await page.evaluate(({selector,top,side,bottom})=>{
        const errors=[]
        const test=document.createElement('div')
        test.style.cssText='position:absolute;inset:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
        document.body.append(test)
        const style=getComputedStyle(test)
        const pads=[style.paddingTop,style.paddingLeft,style.paddingBottom,style.paddingRight].map(parseFloat)
        test.remove()
        for(const node of document.querySelectorAll(selector)){
          const b=node.getBoundingClientRect()
          if(!b.width||!b.height||getComputedStyle(node).visibility!=='visible')continue
          const label=node.getAttribute('aria-label')||node.title||node.textContent.trim().slice(0,6)||node.id
          if(b.left<side-.5||b.right>innerWidth-side+.5)errors.push('side '+label)
          if(b.top<top-.5||b.bottom>innerHeight-bottom+.5)errors.push('edge '+label)
          if(!node.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))errors.push('hit '+label)
        }
        return {errors,pads}
      },{selector,top,side,bottom})
      assert.deepEqual(report.pads,[top,side,bottom,side])
      if(report.errors.length)failures.push({w,state,errors:report.errors})
      console.log(w,h,state,report.errors.join(', ')||'OK')
      if(!process.env.NOSHOTS&&(w===852||w===393))await page.screenshot({path:out+'/'+state+'-'+w+'.jpg',quality:90})
    }
    await resize(checks[0])
  }
  await page.goto(server.origin+'/?stop=catkin'+(map?'&mode=map':''))
  await page.waitForSelector('#game[data-near=catkin][data-view='+(map?'map':'"3d"')+']')
  await inspect('home','#head button,#stick,.quick button,.beacon.near,#flat .atlas-pin')
  await tap('.world-select')
  await inspect('options','dialog button')
  await tap('dialog .close')
  await tap('#act')
  await tap('[data-choice="2"]')
  await inspect('story','dialog button')
  await tap('#sheet [data-study=catkin]')
  await page.waitForSelector('.poetry[data-mode='+(map?'paper':'"3d"')+']')
  await inspect('pavilion','dialog button:not([disabled])')
  await tap('dialog .close')
  await tap('#book')
  await inspect('journal','dialog button')
  await tap('dialog .close')
  if(!map){
    await tap('#camera')
    await inspect('lens','#finder button')
    await tap('[data-lens=snap]')
    await page.locator('#picture').evaluate(img=>img.decode())
    await inspect('proof','dialog button,dialog select,dialog a')
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
  console.log('OK safe-area-inset top, sides, home indicator and tap targets',map?'map':'3D')
}finally{await browser.close();server.close()}
