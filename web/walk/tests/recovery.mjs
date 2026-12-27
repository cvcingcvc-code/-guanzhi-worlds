// Drop each file before the first static import. The recovery action
// must remain usable when none of our JavaScript can run.
import {launch,local} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/recovery')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  for(const [i,file] of ['main.js','walk.css','chunk-*.js','all'].entries()){
    const [width,height]=[[390,844],[1280,800],[568,320],[360,740]][i]
    const touch=width<=900
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:i?'no-preference':'reduce'})
    page.setDefaultTimeout(16000)
    const url=server.origin+'/?scene=snow&mode=map'
    const pattern=file==='all'?/\/(main\.js|walk\.css)$/:('**/'+file)
    let blocks=0
    const failures=[]
    page.on('pageerror',error=>failures.push(error.message))
    await page.route(pattern,r=>{
      ++blocks
      return r.fulfill({status:404,body:'Unavailable'})
    })
    await page.goto(url)
    assert(blocks>0)
    const link=page.locator('#entry-retry a')
    if(process.env.BEFORE){
      await page.waitForTimeout(5500)
      assert.equal(await link.count(),0)
    }else{
      await link.waitFor()
      if(i===3)assert(blocks>=2)
      const bounds=await link.boundingBox()
      assert(bounds.height>=44&&bounds.width>=44&&bounds.y>=0&&bounds.y+bounds.height<=height)
      assert.equal(await page.locator('#game[data-view=map]').count(),0)
      if(i===1)assert.match(await page.innerText('#entry-retry'),/排版文件/)
    }
    const shot=label=>page.screenshot({path:out+'/'+i+'-'+label+'.jpg',quality:95})
    await shot('missing')
    if(!process.env.BEFORE){
      await page.unroute(pattern)
      if(touch)await link.tap()
      else{await link.focus();await page.keyboard.press('Enter')}
      await page.waitForSelector('#game[data-scene=snow][data-view=map]')
      assert.equal(page.url(),url)
      assert(!await link.isVisible())
      assert.deepEqual(failures,[])
      await page.click('#book')
      await page.waitForSelector('#sheet.sheet-journal')
      await shot('reopened')
    }
    console.log('OK',file,width,height,process.env.BEFORE?'reproduced missing fallback':'native retry kept the query and journal usable')
    await page.close()
  }
}finally{await browser.close();server.close()}
