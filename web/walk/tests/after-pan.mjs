// Stress real touch hand-off between a camera drag and the world menu.
// Each attempt must open the correct sheet with one tap, no repeats.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/after-pan')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))}),browser=await launch()
await mkdir(out,{recursive:true})
const frames=[],log=[],failures=[]
const sizes=(process.env.SIZES||'390x844 375x812 360x740 320x568 393x852 430x932 568x320 844x390 768x1024 1280x800').split(' ')
const tries=Number(process.env.REPEAT||4)
const [width,height]=sizes[0].split('x').map(Number)
const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:process.env.ACTIVE?'no-preference':'reduce'})
const errors=diagnostics(page)
const client=await page.context().newCDPSession(page)
const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
const tap=sel=>page.tap(sel)
const photo=key=>page.screenshot({path:out+'/'+key+'.jpg',quality:94})
await page.addInitScript(()=>{
  const events=window.changes=[]
  for(const name of ['pointerdown','pointerup','pointercancel','click','touchend','touchcancel']){
    window.addEventListener(name,e=>{
      const target=e.target.closest('button')??e.target
      events.push([name,target.dataset.do||target.id||target.tagName,Math.round(performance.now()),e.isTrusted])
    },{capture:true,passive:true})
  }
})
try{
  await page.goto(server.origin+'/?scene=snow')
  await page.waitForSelector('#game[data-view="3d"][data-scene=snow]')
  await tap('#footer [data-do=eyes]')
  await page.waitForSelector('[data-do=eyes][aria-pressed=true]')
  for(const size of sizes){
    const [w,h]=size.split('x').map(Number)
    await page.setViewportSize({width:w,height:h})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const controls=await page.locator('#head').evaluate(head=>[...head.querySelectorAll('button')].map(b=>{
      const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
      const id=b.dataset.do,w=r.width,h=r.height
      const inside=r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
      const hit=[[-.28,0],[.28,0],[0,0],[0,-.28],[0,.28]].every(([dx,dy])=>b.contains(document.elementFromPoint(x+dx*w,y+dy*h)))
      return {id,x,y,w,h,inside,hit}
    }))
    frames.push({size,controls})
    for(const b of controls){
      if(b.w<43.9||b.h<43.9||!b.hit||!b.inside)failures.push([size,b.id,b.w,b.h])
    }
    for(let i=0;i<tries;i++){
      const x=Math.round(w*.617),y=Math.round(h*.47),dy=Math.round(h*.144)
      await touch('touchStart',{id:1,x,y})
      await touch('touchMove',{id:1,x,y:y+(i%2?dy:-dy)})
      await touch('touchEnd')
      if(i===0)await photo('before-'+size)
      const b=controls[0]
      const start=await page.evaluate(()=>{window.changes.length=0;return performance.now()})
      if(!i)await tap('.world-select')
      else await page.touchscreen.tap(b.x+(i%3-1)*b.w*.31,b.y+(i%2?-.17:.17)*b.h)
      await page.waitForSelector('.sheet-worlds[open] [data-land=river]',{timeout:4500}).catch(()=>{})
      const state=await page.evaluate(start=>({
        time:Math.round(performance.now()-start),events:window.changes.slice(),menu:!!document.querySelector('.sheet-worlds[open] [data-land=river]')
      }),start)
      log.push({size,i,...state})
      if(!state.menu||state.events.filter(e=>e[0]==='click'&&e[1]==='worlds').length!==1){
        console.log('missing',size,i,JSON.stringify(state))
        failures.push([size,'menu',i])
        await photo('miss-'+size+'-'+i)
      }
      if(state.menu&&i===0)await photo('menu-'+size)
      if(await page.isVisible('dialog[open]'))await tap('#sheet .close')
    }
    console.log(size,log.length,failures.length)
  }
  assert.equal(log.length,sizes.length*tries)
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
  console.log('OK drag, release, single tap, active menu, bounds and five hit points')
}finally{
  await writeFile(out+'/after-pan.json',JSON.stringify({tries,frames,log,failures,errors},null,2)+'\n')
  await browser.close();server.close()
}
