import {fileURLToPath} from 'node:url'
import {launch,local} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  const widths=process.env.SIZES||'390x844 1440x900'
  for(const scene of (process.env.SCENE||'river snow').split(' ')){
    for(const size of widths.split(' ')){
      const [width,height]=size.split('x').map(Number)
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
      const start=Date.now()
      page.on('pageerror',e=>console.log('ERROR',e.message.slice(-800)))
      page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.type(),m.text().slice(0,1050))})
      page.setDefaultTimeout(90000)
      await page.goto(server.origin+'/?scene='+scene+(process.env.QUERY||''))
      await page.waitForSelector('[data-view="3d"],[data-view="map"]')
      const mode=await page.locator('#game').getAttribute('data-view')
      async function snap(id){
        await page.screenshot({path:out+'/'+scene+'-'+width+'-'+id+'.jpg',quality:93})
        console.log(scene,width,mode,id,Date.now()-start)
      }
      const btn=async sel=>page.locator(sel).first().click()
      await snap('start')
      if(!process.env.SMALL){
        await btn('#act');await snap('tale')
        await btn('[data-choice="0"]');await snap('stamp')
        await btn('#sheet .close')
        await btn('#book');await snap('book')
        await btn('#sheet .close')
        await btn('[data-do=atlas]');await snap('atlas')
        await btn('#sheet .close')
        await btn('[data-do=worlds]');await snap('select')
      }
      await page.close()
    }
  }
}finally{await browser.close();server.close()}
