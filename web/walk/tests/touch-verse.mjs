// Single swipe, immediate tap, no second chance. Keep the browser's real tap synthesis.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  const [width,height]=[390,844]
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=diagnostics(page),tap=async s=>{
    if(process.env.TRACE)console.log(s,(await page.getAttribute('#game','data-dialog')))
    await page.tap(s)
  }
  if(process.env.TRACE){
    page.on('console',m=>console.log(m.text()))
    await page.addInitScript(()=>{for(const e of ['click','pointerdown','pointerup','pointercancel'])document.addEventListener(e,v=>console.log(e,v.target.outerHTML.substring(0,72)),true)})
  }
  const c=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
  await page.goto(server.origin+'/?stop=catkin'+(process.env.PLAY==='3d'?'':'&mode=map'))
  await page.waitForSelector('#game[data-near=catkin]')
  await tap('#act');await tap('[data-choice="0"]');await tap('[data-study=catkin]')
  await page.waitForSelector('.poetry:not([data-mode=loading])')
  await page.evaluate(()=>{
    window.sequence=[]
    for(const type of ['pointerdown','pointercancel','pointerup','click','contextmenu','touchcancel'])
      document.addEventListener(type,e=>window.sequence.push([Math.round(performance.now()),type,e.target.id||e.target.dataset.wind||e.target.localName]),true)
  })
  console.log('Loaded',await page.getAttribute('.poetry','data-mode'))
  const tries=Number(process.env.TIMES||10)
  for(let i=0;i<tries;i++){
    if(i)await tap('[data-wind=reset]')
    await tap('[data-wind=salt]');await tap('[data-wind=tuft]')
    const r=await page.locator('#weather').boundingBox(),a={id:1,x:r.x+.8*r.width,y:r.y+.55*r.height}
    if(i===0){
      const b=await page.locator('[data-wind=write]').boundingBox()
      const key={id:2,x:b.x+b.width*.5,y:b.y+b.height*.5}
      await touch('touchStart',key);await touch('touchCancel')
      assert.equal(await page.getAttribute('.poetry','data-verse'),'observe')
      await touch('touchStart',key)
      await touch('touchMove',{...key,x:key.x+42})
      await touch('touchEnd')
      assert.equal(await page.getAttribute('.poetry','data-verse'),'observe')
    }
    await touch('touchStart',a)
    await touch('touchMove',{...a,x:a.x-r.width*.4})
    await touch('touchEnd')
    if(process.env.SHOT){
      await page.setViewportSize({width,height})
      await page.screenshot({type:'jpeg'})
      await page.setViewportSize({width,height})
    }
    await tap('[data-wind=write]')
    await page.waitForSelector('.poetry[data-verse=compose]',{timeout:3000}).catch(()=>{})
    const state=await page.getAttribute('.poetry','data-verse')
    if(state!=='compose')console.log('failed tap',i,await page.evaluate(()=>window.sequence.slice(-12)))
    assert.equal(state,'compose')
    await tap('[data-piece="01"]');await tap('[data-piece="10"]');await tap('[data-wind=save]')
    assert.equal(await page.textContent('.finished .line'),'一群白蝶绕灯飞')
    assert.equal(await page.textContent('#counter'),'1/5')
  }
  assert.deepEqual(errors,[])
  console.log('Swipe + immediate tap',tries,'OK')
}finally{await browser.close();server.close()}
