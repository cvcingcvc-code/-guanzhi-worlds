import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/entry')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
try{
  for(const [land,model] of [['river','boat'],['snow','bay']]){
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    let release
    const paused=new Promise(resolve=>{release=resolve})
    await page.route('**/art/'+model+'.bin',async r=>{await paused;await r.continue().catch(()=>{})})
    try{
      await page.goto(server.origin+'/?scene='+land,{waitUntil:'domcontentloaded'})
      await page.waitForSelector('#game[data-scene='+land+'][data-view=loading] #skip')
      for(const size of '1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390'.split(' ')){
        const [width,height]=size.split('x').map(Number)
        await page.setViewportSize({width,height})
        await page.screenshot({path:out+'/'+land+'-'+size+'.jpg',quality:94})
        const ok=await page.evaluate(()=>{
          const skip=document.querySelector('#skip'),s=skip.getBoundingClientRect()
          const t=document.querySelector('.splash-text').getBoundingClientRect()
          return [s.bottom<=innerHeight,s.left>=0&&s.right<=innerWidth,t.bottom<=s.top,t.top>=0,skip.contains(document.elementFromPoint(s.x+s.width/2,s.y+s.height/2))]
        })
        assert(ok.every(Boolean),land+' '+size+' '+ok)
      }
      await page.tap('#skip')
      await page.waitForSelector('#game[data-view=map]')
      await page.tap('#act')
      await page.waitForSelector('#heading')
      console.log('OK',land,'10 screens, slow model, enter map and read')
      assert.deepEqual(errors,[])
    }finally{release();await page.close()}
  }
}finally{await browser.close();server.close()}
