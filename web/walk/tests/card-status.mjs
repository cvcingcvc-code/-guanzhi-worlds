import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/card-status')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
const server=await local({directory}),browser=await launch(),report=[]
await mkdir(out,{recursive:true})
const sizes=(process.env.SIZES||'390x844 768x1024 1280x800 568x320').split(' ')
const mode=process.env.PLAY||'map'
try{
  for(const size of sizes){
    const [width,height]=size.split('x').map(Number),touch=width<=900
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page),tap=q=>touch?page.tap(q):page.click(q)
    const progress=[]
    page.setDefaultTimeout(64000)
    // Test fixture only. A separate clean journey earns these stamps in order.
    await page.addInitScript(()=>{
      const journal='guanzhi.walk.v1'
      if(!localStorage.getItem(journal))localStorage.setItem(journal,JSON.stringify({
        found:['boat','bell','canal','tea','rice','letter','drum','law','catkin','terrace'],saved:{},epoch:'test-v1'
      }))
      const real=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete')
      window.receipts=[]
      Object.defineProperty(IDBTransaction.prototype,'oncomplete',{
        ...real,set(fn){
          if(this.mode!=='readwrite'||typeof fn!=='function')return real.set.call(this,fn)
          real.set.call(this,event=>window.receipts.push(()=>fn.call(this,event)))
        }
      })
    })
    const ready=word=>page.waitForFunction(word=>document.querySelector('#print .caption')?.textContent.includes(word),word)
    const waitReceipt=()=>page.waitForFunction(()=>window.receipts.length===1)
    const finish=()=>page.evaluate(()=>window.receipts.shift()())
    async function see(name,expected){
      const value=await page.locator('#print img').evaluate(async p=>{
        await p.decode()
        return {caption:document.querySelector('#print .caption').textContent,w:p.naturalWidth,h:p.naturalHeight,
          bytes:p.src.length,over:p.closest('dialog').scrollWidth-p.closest('dialog').clientWidth}
      })
      assert.equal(value.w,1000);assert.equal(value.h,1280);assert(value.over<=1)
      assert(value.caption.includes(expected))
      const issues=await page.evaluate(()=>{
        const bad=[]
        for(const el of document.querySelectorAll('.sheet-print button,.sheet-print img,.sheet-print .caption')){
          const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2
          const at=document.elementFromPoint(x,y)
          if(!el.contains(at)||b.top<0||b.bottom>innerHeight+.5||el.matches('button')&&(b.width<44||b.height<44)||el.scrollWidth>el.clientWidth+1)bad.push([el.className,b.width,b.height,b.top,b.bottom,at?.className])
        }
        return bad
      })
      if(issues.length)console.log(size,issues)
      await page.screenshot({path:out+'/'+size+'-'+name+'.jpg',quality:93})
      assert.deepEqual(issues,[])
      progress.push({name,...value,issues})
    }
    try{
      await page.goto(server.origin+'/?scene=river&mode='+mode)
      await page.waitForSelector('#game[data-view="'+mode+'"]')
      await tap('#book')
      await tap('[data-card=river]')
      await waitReceipt()
      await ready('正在确认')
      await see('pending','正在确认')
      if(process.env.LONG){
        await ready('未能确认')
        await see('expired','未能确认')
      }
      await finish()
      await ready('。原图已存')
      await see('ready','。原图已存')
      await tap('[data-journal=river]')
      await tap('.tabs [data-journal=snow]')
      await tap('[data-card=snow]')
      await waitReceipt()
      await ready('正在确认')
      if(process.env.RESET){
        await page.evaluate(()=>{
          const key='guanzhi.walk.v1'
          const saved=JSON.parse(localStorage.getItem(key))
          localStorage.setItem(key,JSON.stringify({...saved,epoch:'next-edition',found:[]}))
        })
        await finish()
        await ready('未能确认')
        await see('changed','未能确认')
      }else{
        await tap('#sheet .close')
        await tap('#book')
        await page.waitForSelector('.journal-title')
        const original=await page.locator('#sheet').innerHTML
        await finish()
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        assert.equal(await page.locator('#sheet').innerHTML,original)
        await tap('.tabs [data-journal=snow]')
        await tap('[data-card=snow]')
        await ready('。原图已存')
        await see('returned','。原图已存')
      }
      assert.equal(await page.evaluate(()=>window.receipts.length),0)
      assert.deepEqual(errors,[])
      report.push({size,mode,progress})
      console.log('OK',size,mode,progress.map(r=>r.name).join('/'))
    }catch(err){await page.screenshot({path:out+'/'+size+'-failed.jpg'});console.log(errors);throw err}
    finally{await page.close()}
  }
}finally{
  await writeFile(out+'/confirmation.json',JSON.stringify(report))
  await browser.close();server.close()
}
