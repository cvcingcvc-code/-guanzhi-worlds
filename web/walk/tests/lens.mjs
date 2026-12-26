import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/lens')
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  await mkdir(out,{recursive:true})
  const sizes=(process.env.SIZES||'390x844 1440x900').split(' ')
  for(const size of sizes){
    const [width,height]=size.split('x').map(Number)
    const touch=width<900,scene=process.env.SCENE||'river'
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    const press=sel=>touch?page.tap(sel):page.click(sel)
    const capture=async id=>{
      await page.screenshot({path:out+'/'+size+'-'+id+'.jpg',quality:94})
      const issues=await page.evaluate(()=>{
        const sheet=document.querySelector('#sheet')
        const controls=document.querySelectorAll(sheet.open?'#sheet button,#sheet a,#sheet select':'#head button,#finder button,.quick button')
        const problems=[]
        for(const b of controls){
          const r=b.getBoundingClientRect(),label=b.title||b.id||b.textContent
          if(!r.width||!r.height||getComputedStyle(b).visibility!=='visible')continue
          const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
          if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5||!b.contains(hit))problems.push(label)
        }
        if(sheet.open&&sheet.scrollWidth>sheet.clientWidth+1)problems.push('x-scroll')
        return problems
      })
      console.log(size,id,issues)
      assert.deepEqual(issues,[])
    }
    await page.goto(server.origin+'/?scene='+scene)
    await page.waitForSelector('#game[data-view="3d"]')
    await capture('start')
    await press('#act')
    await press('[data-choice="2"]')
    await press('#sheet .close')
    await press('#camera')
    await page.waitForSelector('#finder:not([hidden])')
    await press('[data-lens=grid]')
    await capture('view')
    await press('[data-lens=snap]')
    await page.waitForSelector('#picture')
    await page.locator('#picture').evaluate(el=>el.decode())
    await capture('card')
    const info=await page.locator('#picture').evaluate(el=>{
      const c=document.createElement('canvas'),ctx=c.getContext('2d')
      c.width=c.height=50
      ctx.drawImage(el,0,0,50,50)
      const d=ctx.getImageData(7,7,36,28).data
      let high=0,low=255
      for(let i=0;i<d.length;i+=4){high=Math.max(d[i],high);low=Math.min(d[i],low)}
      return {w:el.naturalWidth,h:el.naturalHeight,range:high-low,alt:el.alt}
    })
    assert(info.range>48,'empty picture')
    assert(info.w>=800&&info.h>=650)
    assert(info.alt.includes('《'))
    const jpeg=await page.getAttribute('#picture','src')
    assert.match(jpeg,/^data:image\/jpeg;base64,/)
    await writeFile(out+'/'+size+'-photo.jpg',Buffer.from(jpeg.split(',')[1],'base64'))
    console.log(size,info.w,info.h,info.range)
    await press('#sheet .close')
    await page.waitForSelector('#camera')
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close();server.close()}
