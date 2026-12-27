import {fileURLToPath} from 'node:url'
import {launch,local} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const errors=[]
try{
  const widths=process.env.SIZES||'390x844 1440x900'
  for(const scene of (process.env.SCENE||'river snow').split(' ')){
    for(const size of widths.split(' ')){
      const [width,height]=size.split('x').map(Number)
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
      const start=Date.now()
      page.on('pageerror',e=>errors.push(e.message.slice(-800)))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1050))})
      page.setDefaultTimeout(90000)
      await page.goto(server.origin+'/?scene='+scene+(process.env.QUERY||''))
      await page.waitForSelector('[data-view="3d"],[data-view="map"]')
      const mode=await page.locator('#game').getAttribute('data-view')
      async function snap(id){
        await page.screenshot({path:out+'/'+scene+'-'+width+'-'+id+'.jpg',quality:93})
        const layout=await page.evaluate(()=>{
          const main=document.querySelector('#game'),dialog=document.querySelector('#sheet')
          const root=dialog.open?dialog:main
          const buttons=[...root.querySelectorAll(dialog.open?'button':'#head button,.quick button,#stick,.beacon')]
          const out=buttons.filter(el=>{
            if(!el.getClientRects().length)return false
            const r=el.getBoundingClientRect()
            return r.left<-.5||r.right>innerWidth+.5
          }).map(el=>el.textContent||el.title)
          return {horizontal:root.scrollWidth-root.clientWidth,scroll:root.scrollHeight-root.clientHeight,out}
        })
        console.log(scene,width,mode,id,Date.now()-start,layout.scroll)
        assert.deepEqual(layout.out,[],id+' buttons offscreen '+layout.out)
        if(id!=='start')assert(layout.horizontal<2,id+' content wider than dialog')
        if(width>=360&&height>=740&&['tale','stamp','atlas'].includes(id))assert(layout.scroll<2,id+' first foreground actions require scrolling '+layout.scroll)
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
      if(errors.length)throw Error(errors.join('\n'))
    }
  }
}finally{await browser.close();server.close()}
