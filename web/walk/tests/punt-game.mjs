// No fixture save or camera override. Enter via the map, walk and look
// using the on-screen controls. Inspect only rendered UI and saved pose.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/punt-game')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const records=[]
try{
 for(const size of (process.env.SIZES||'390x844 1280x800').split(' ')){
  const [width,height]=size.split('x').map(Number),touch=width<900
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page),ready=sel=>page.waitForSelector(sel)
  const click=sel=>touch?page.tap(sel):page.click(sel)
  const session=await page.context().newCDPSession(page)
  const point=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const shot=tag=>page.screenshot({path:out+'/'+width+'-'+tag+'.jpg',quality:95})
  const stop=async()=>{
    await click('#head [data-do=atlas]')
    const pose=await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.river)
    await click('#sheet .close')
    return pose
  }
  const pan=async()=>{
    const position=await stop()
    const {x,z,pitch,yaw}=position
    const a=Math.atan2(3.516-x,z-12.98)
    const b=Math.atan2(1.001,Math.hypot(x-3.516,z-12.98))
    const rate=Math.max(.0034,Math.min(.0079,3.6/width))
    const dx=-Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))/rate,dy=(pitch-b)/(.75*rate)
    const n=Math.ceil(Math.max(1,Math.abs(dx)/(width*.51),Math.abs(dy)/(height*.41)))
    for(let i=0;i<n;i++){
      const from={x:width*.5-dx/(2*n),y:height*.43-dy/(2*n),id:1}
      const to={x:from.x+dx/n,y:from.y+dy/n,id:1}
      const node=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('#stage')?.id,from)
      assert.equal(node,'stage','room to look on the canvas')
      if(touch){await point('touchStart',from);await point('touchMove',to);await point('touchEnd')}
      else{await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y);await page.mouse.up()}
    }
    return position
  }
  const move=async()=>{
    if(touch){
      const r=await page.locator('#stick').boundingBox()
      await point('touchStart',{x:r.x+r.width/2,y:r.y+r.height*.353,id:1})
      await page.waitForTimeout(1680)
      await point('touchEnd')
    }else{
      await page.keyboard.down('w')
      try{await page.waitForTimeout(911)}finally{await page.keyboard.up('w')}
    }
  }
  try{
    await page.goto(server.origin+(process.env.DIRECT?'/?stop=rice':'/?scene=river'))
    if(!process.env.DIRECT){
      await ready('#game[data-view="3d"][data-near=boat]')
      await click('#head [data-do=atlas]');await click('.map-row[data-go=rice]')
    }
    await ready('#game[data-view="3d"][data-near=rice]')
    await page.waitForSelector('#route',{state:'hidden'})
    await click('#footer [data-do=eyes]')
    await ready('#footer [data-do=eyes][aria-pressed=true]')
    await ready('#vista[data-punt=still]')
    const at=await pan()
    console.log('basket',width,at)
    await shot('basket')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await ready('#vista:is([data-punt=push],[data-punt=recover])')
    await move()
    let close=await stop()
    console.log('approach',close)
    const distance=q=>Math.hypot(q.x-3.516,q.z-12.98)
    if(distance(close)>=3.7&&distance(close)<distance(at)){await pan();await move();close=await stop()}
    assert(distance(close)<3.7)
    await pan()
    const turnStart=Date.now()
    await ready('#vista[data-punt=watch]')
    const waitMs=Date.now()-turnStart
    console.log('wait after facing',waitMs)
    await ready('#punt-call')
    await shot('watch')
    await click('#punt-call')
    await ready('.boat-talk[data-reply=none]')
    await shot('first')
    assert.equal(await page.textContent('#counter'),'0/5')
    assert.equal(await page.locator('.punt-source').count(),0,'do not disclose the passage before visiting')
    await click('.boat-talk [data-do=close]')
    const seen=await stop()
    assert(Math.abs(Math.sin(seen.yaw-Math.atan2(3.516-seen.x,seen.z-12.98)))<.13)
    assert.equal(await page.textContent('#counter'),'0/5','working character gives no unearned stamp')
    await page.emulateMedia({reducedMotion:'reduce'})
    await ready('#vista[data-punt=still]')
    await shot('quiet')
    await click('#punt-call')
    await click('.boat-talk [data-do=punt-next]')
    await ready('.tale [data-do=meal]')
    assert.equal(await page.textContent('#counter'),'0/5')
    await click('#sheet .close')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await click('#head [data-do=atlas]');await click('.map-row[data-go=rice]')
    await ready('#game[data-view="3d"][data-near=rice]')
    await page.waitForSelector('#route',{state:'hidden'})
    await ready('#vista:is([data-punt=push],[data-punt=recover])')
    await click('#act');await ready('[data-do=meal]')
    await shot('story')
    records.push({width,at,close,seen,waitMs,errors})
    assert.deepEqual(errors,[])
    console.log('OK',size)
  }catch(error){
    await shot('error')
    console.log(errors,await page.getAttribute('#vista','data-punt'))
    throw error
  }finally{await page.close()}
 }
 assert.deepEqual([...server.missing],[])
}finally{
 await writeFile(out+'/walk.json',JSON.stringify(records,null,2)+'\n')
 await browser.close();server.close()
}
