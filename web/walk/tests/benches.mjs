// Rotate/resize the viewport without leaving the running game or recreating its save.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/benches')
const sizes=(process.env.SIZES||'1920x1080 1440x900 1200x800 1024x768 768x1024 844x390 640x360 390x844 375x667 360x740').split(' ')
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
await mkdir(out,{recursive:true})
const browser=await launch()
const failures=[]
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  const snap=async(id,stage)=>{
    for(const size of sizes){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      const key=id+'-'+stage+'-'+size
      await page.screenshot({path:out+'/'+key+'.jpg',quality:91})
      const layout=await page.locator('#sheet').evaluate(s=>{
        const rect=s.getBoundingClientRect()
        const buttons=[...s.querySelectorAll('button')].filter(el=>el.offsetWidth&&el.offsetHeight)
        const overlap=[],outside=[]
        for(const [i,b] of buttons.entries()){
          const a=b.getBoundingClientRect()
          if(a.left<rect.left-.8||a.right>rect.right+.8)outside.push(b.textContent)
          for(const other of buttons.slice(i+1)){
            if(other.matches('.close,.artifact')||b.matches('.close,.artifact'))continue
            const c=other.getBoundingClientRect()
            if(a.left<c.right-.8&&a.right>c.left+.8&&a.top<c.bottom-.8&&c.top<a.bottom-.8)overlap.push([b.textContent,other.textContent])
          }
        }
        const action=s.querySelector('.study-entry')
        if(action&&innerWidth>=610&&innerHeight<=550){
          const r=action.getBoundingClientRect()
          if(!action.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)))outside.push('hidden entry')
        }
        return {extra:s.scrollHeight-s.clientHeight,wide:s.scrollWidth-s.clientWidth,outside,overlap}
      })
      console.log(key,layout)
      const fit=width>=360&&height>=667||width>=640&&height>=360&&height<=540
      if(layout.outside.length||layout.overlap.length||layout.wide>1||fit&&layout.extra>1)failures.push([key,layout])
    }
  }
  for(const id of ['tea','drum']){
    await page.setViewportSize({width:390,height:844})
    await page.goto(server.origin+'/?stop='+id)
    await page.locator('#game[data-near='+id+'][data-view="3d"]').waitFor()
    await page.tap('[data-pin='+id+'].near')
    await page.tap('[data-choice="1"]')
    await snap(id,'story')
    await page.tap('#sheet .study-entry')
    await page.locator('.studio[data-mode="3d"]').waitFor()
    await page.tap(id==='tea'?'[data-tool=heat]':'[data-tool=hit]')
    await snap(id,'tool')
    if(id==='tea'){
      await page.tap('[data-tool=scoop]');await page.tap('[data-tool=scoop]');await page.tap('[data-tool=scoop]')
    }else{
      await page.tap('[data-tool=qin]');await page.tap('[data-tool=zhao]')
    }
    await page.locator('.studio[data-result=solved]').waitFor()
    await snap(id,'solved')
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
  console.log('OK',sizes.length*6,'screens, responsive story and hands-on controls')
}finally{await browser.close();server.close()}
