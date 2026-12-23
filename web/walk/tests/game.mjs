import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'

const here=fileURLToPath(new URL('../../walk-dist',import.meta.url))
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'"
const site=await local({directory:here,csp}),browser=await launch()
const only=process.env.GROUP
const wait3='#game[data-view="3d"]',waitMap='#game[data-view="map"]'
const settings='[data-do="options"]',book='#book',close='#sheet .close'
const locationSave=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
const read=async page=>{
  await page.click(book)
  const save=await locationSave(page)
  await page.click(close)
  return save.saved[save.land]
}
async function check(group,w,h,exercise){
  if(only&&!only.split(',').includes(group))return
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<=900,isMobile:w<=900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(60000)
  const offsite=[]
  page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(site.origin+'/'))offsite.push(req.url())})
  try{
    await exercise(page)
    assert.deepEqual(offsite,[])
    assert.deepEqual(errors,[])
    console.log('OK',group,w,h)
  }catch(err){
    console.error('Missing resources',site.requests.filter(r=>r.status===404))
    console.error(group,await page.locator('#game').evaluate(e=>e.dataset).catch(()=>null),errors)
    throw err
  }finally{await page.close()}
}
try{
  await check('keyboard',1080,710,async page=>{
    await page.goto(site.origin+'/')
    await page.waitForSelector(wait3)
    const old=await read(page)
    await page.keyboard.down('w');await page.waitForTimeout(1340);await page.keyboard.up('w')
    const moved=await read(page)
    assert(moved.z<old.z-.15)
    assert.equal(await page.evaluate(()=>document.elementFromPoint(803,476)?.id),'vista')
    await page.mouse.move(803,476);await page.mouse.down()
    await page.mouse.move(596,496,{steps:5});await page.mouse.up()
    const turned=await read(page)
    assert(Math.abs(turned.yaw-moved.yaw)>.34)
    await page.keyboard.press('v')
    await page.waitForSelector('[data-do=eyes][aria-pressed=true]')
    await page.keyboard.press('v')
    await page.keyboard.press('m')
    await page.click('.map-row[data-go="canal"]')
    await page.waitForSelector('#route')
    await page.keyboard.press('Escape')
    await page.waitForSelector('#route',{state:'hidden'})
    await page.keyboard.press('j');await page.waitForSelector('#sheet[open]')
    await page.keyboard.press('Escape');await page.waitForSelector('#sheet',{state:'hidden'})
    await page.click(settings);await page.click('[data-do=home]')
    await page.waitForSelector(wait3)
    await page.keyboard.press('e')
    await page.click('[data-choice="1"]')
    assert.equal(await page.textContent('#counter'),'1/5')
    await page.click('summary')
    assert.match(await page.textContent('details'),/山阴/)
    await page.click(close)
    await page.click('[data-do=sound]')
    await page.waitForSelector('[data-do=sound][aria-pressed=true]')
    await page.click('[data-do=sound]')
    await page.waitForSelector('[data-do=sound][aria-pressed=false]')
    await page.click(settings);await page.click('[data-do=reset]')
    await page.click('#sheet [data-do=options]')
    assert.equal(await page.textContent('#counter'),'1/5')
    await page.click('[data-do=reset]');await page.click('[data-do=confirm]')
    await page.waitForSelector(wait3)
    assert.equal(await page.textContent('#counter'),'0/5')
    assert.deepEqual((await locationSave(page)).found,[])
  })
  await check('touch',390,844,async page=>{
    await page.goto(site.origin+'/?scene=snow');await page.waitForSelector(wait3)
    const old=await read(page)
    const client=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
    const {x,y,width,height}=await page.locator('#stick').boundingBox()
    const p={id:1,x:x+width/2,y:y+height/2},q={id:2,x:305,y:457}
    await touch('touchStart',p)
    await touch('touchMove',{...p,y:p.y-32})
    await touch('touchStart',{...p,y:p.y-32},q)
    await touch('touchMove',{...p,y:p.y-32},{...q,x:q.x-74,y:q.y+18})
    await page.waitForTimeout(730);await touch('touchEnd')
    const now=await read(page)
    assert(now.z<old.z-.15)
    assert(Math.abs(now.yaw-old.yaw)>.24)
    await page.tap(settings);await page.tap('[data-do=home]');await page.waitForSelector(wait3)
    await page.touchscreen.tap(121,453)
    await page.waitForSelector('#route')
    await page.tap('#route')
    await page.waitForSelector('#route',{state:'hidden'})
    await page.tap('[data-do=eyes]')
    await page.setViewportSize({width:844,height:390})
    await page.tap('[data-do=atlas]');await page.tap('.map-row[data-go=letter]')
    await page.waitForSelector('#game[data-near=letter]')
    await page.tap('#act')
    await page.tap('[data-choice="2"]')
    assert.equal(await page.textContent('#heading'),'缇萦的上书')
    await page.tap(close)
    await page.setViewportSize({width:360,height:780})
    await page.reload();await page.waitForSelector(wait3)
    assert.equal(await page.textContent('#counter'),'1/5')
    assert.equal(await page.locator('#game').getAttribute('data-near'),'letter')
  })
  await check('fallback',360,740,async page=>{
    await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(context,...args){
        if(context==='webgl2')return null
        return original.call(this,context,...args)
      }
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('storage disabled','SecurityError')}})
    })
    await page.goto(site.origin+'/?scene=river');await page.waitForSelector(waitMap)
    await page.tap('#act');await page.tap('[data-choice="0"]')
    assert.equal(await page.textContent('#counter'),'1/5')
    await page.tap(close);await page.tap(book)
    assert.match(await page.textContent('#sheet'),/关闭此页将失去/)
    await page.tap('[data-journal=snow]');await page.tap('[data-go=catkin]')
    await page.waitForSelector('#game[data-view=map][data-near=catkin]')
    await page.tap('#act');await page.tap('[data-choice="2"]')
    assert.equal(await page.textContent('#heading'),'白雪像什么')
  })
  await check('progress',768,1024,async page=>{
    await page.addInitScript(()=>localStorage.setItem('guanzhi.walk.v1',JSON.stringify({
      land:'bad',found:['boat','boat','fake',1],saved:{river:{x:0,z:0,yaw:null}}
    })))
    await page.goto(site.origin+'/?mode=map&stop=tea');await page.waitForSelector(waitMap)
    await page.waitForSelector('#game[data-near=tea]')
    assert.equal(await page.textContent('#counter'),'1/5')
    await page.click('#act');await page.click('[data-choice="2"]')
    assert.equal(await page.textContent('#counter'),'2/5')
    await page.click(close)
    await page.click('#flat [data-go=boat]')
    await page.waitForSelector('#game[data-near=boat]')
    await page.click('#act');await page.click('[data-choice="1"]')
    assert.equal(await page.textContent('#counter'),'2/5')
    await page.click(close)
    await page.click(settings);await page.click('[data-do=three]')
    await page.waitForSelector(wait3)
    assert.equal(await page.textContent('#counter'),'2/5')
    await page.click(settings);await page.click('#sheet [data-do=flat]');await page.waitForSelector(waitMap)
  })
  await check('embed',1220,870,async page=>{
    await page.goto(site.origin+'/embed.html')
    const frame=page.frameLocator('iframe')
    await frame.locator(wait3).waitFor()
    await page.locator('#status').filter({hasText:'烟雨江南'}).waitFor()
    await page.click('#pause')
    await frame.locator('#game.paused[inert]').waitFor()
    await page.click('#pause')
    await frame.locator('#game:not(.paused)').waitFor()
    await page.click('#snow')
    await frame.locator('#game[data-scene=snow][data-view="3d"]').waitFor()
    await frame.locator('#act').click()
    await frame.locator('[data-choice="1"]').click()
    await page.locator('#status').filter({hasText:'已集 1 印'}).waitFor()
    await frame.locator(close).click()
    await page.click('#tea')
    await frame.locator('#game[data-view="3d"][data-near=tea]').waitFor()
    await frame.locator('[data-pin=tea]').click()
    assert.equal(await frame.locator('#heading').textContent(),'一盏茶的三沸')
    await page.evaluate(async()=>{
      const {mountWalk}=await import('./embed.js')
      const controller=mountWalk(document.getElementById('host'))
      controller.destroy()
    })
    assert.equal(await page.locator('iframe').count(),1)
  })
  assert(!site.requests.some(r=>r.status===404))
}finally{await browser.close();site.close()}
