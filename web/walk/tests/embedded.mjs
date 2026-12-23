import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/embedded')
await mkdir(out,{recursive:true})
const directory=fileURLToPath(new URL('../../walk-dist',import.meta.url))
const files=new Map([['/controller.html',`<!doctype html><html lang="zh"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
<style>body{margin:0}main{height:100dvh}</style><main></main><script type="module">
import {mountWalk} from './embed.js'
window.events=[]
window.wire=[]
window.addEventListener('message',e=>{
  if(e.data?.ns==='guanzhi.walk.v1')window.wire.push(e.data)
})
const trip=window.trip=mountWalk(document.querySelector('main'),{url:'./index.html?mode=map',scene:'river',onEvent:e=>events.push(e)})
trip.walk('tea')
trip.walk('catkin')
trip.pause()
</script></html>`]])
const site=await local({directory,files})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  const frame=page.frameLocator('iframe')
  const shot=id=>page.screenshot({path:out+'/'+id+'.jpg',quality:94,fullPage:true})
  await page.goto(site.origin+'/embed.html')
  await frame.locator('#game[data-view="3d"],#game[data-view=map]').waitFor()
  const measurements=[]
  for(const [width,height] of [[360,740],[390,844],[320,568],[568,320],[640,360],[844,390],[1280,800]]){
    await page.setViewportSize({width,height})
    await shot('embed-'+width)
    measurements.push(await page.evaluate(()=>{
      const host=document.querySelector('#host').getBoundingClientRect()
      return [innerWidth,Math.round(host.height),Math.round(host.bottom-innerHeight),document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]
    }))
  }
  console.log('Width, frame height, bottom vs viewport, overflow X Y',measurements)
  await page.setViewportSize({width:360,height:740})
  await page.goto(site.origin+'/controller.html')
  const game=frame.locator('#game')
  // Starting paused in a different world must work with progress off.
  await frame.locator('#game[data-view=map][data-scene=snow][inert]').waitFor({timeout:12000})
  await page.waitForFunction(()=>window.wire?.some(e=>e.type==='available'))
  assert.deepEqual(await page.evaluate(()=>window.events),[])
  for(const event of await page.evaluate(()=>window.wire)){
    assert.deepEqual(event,{ns:'guanzhi.walk.v1',type:'available'})
  }
  assert.equal(await page.evaluate(()=>window.trip.setReporting(true)),true)
  await page.waitForFunction(()=>window.events?.some(e=>e.type==='ready'))
  await shot('ready')
  await frame.locator('#game[data-view=map][data-scene=snow][inert]').waitFor({timeout:12000})
  await page.evaluate(()=>window.trip.resume())
  await frame.locator('#game[data-near=catkin]').waitFor()
  await frame.locator('#act').tap()
  await frame.locator('[data-choice="2"]').tap()
  await frame.locator('#sheet [data-study=catkin]').tap()
  await frame.locator('[data-wind=salt]').tap()
  await page.evaluate(()=>window.trip.pause())
  await frame.locator('#sheet[inert]').waitFor()
  const r=await frame.locator('[data-wind=tuft]').boundingBox()
  await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
  assert(await frame.locator('[data-wind=write]').isDisabled())
  await page.evaluate(()=>window.trip.resume())
  await frame.locator('#sheet:not([inert])').waitFor()
  for(const id of ['tuft','write'])await frame.locator('[data-wind='+id+']').tap()
  for(const id of ['02','10'])await frame.locator('[data-piece="'+id+'"]').tap()
  await frame.locator('[data-wind=save]').tap()
  await page.waitForFunction(()=>events.some(e=>e.type==='practice'))
  const event=await page.evaluate(()=>events.filter(e=>e.type==='practice'))
  assert.deepEqual(event,[{ns:'guanzhi.walk.v1',type:'practice',scene:'snow',mode:'map',id:'catkin',count:1}])
  await shot('finished')
  await page.evaluate(()=>window.trip.walk('tea'))
  await frame.locator('#game[data-near=tea]').waitFor()
  assert.equal(await game.getAttribute('data-scene'),'river')
  await page.evaluate(()=>window.trip.destroy())
  assert.equal(await page.locator('iframe').count(),0)
  assert.deepEqual(errors,[])
  assert(measurements.every(([,h,dy,x])=>h>=300&&x===0&&dy<=1))
  console.log('OK early walk, pause, restart, poem notification, return, unmount')
}finally{await browser.close();site.close()}
