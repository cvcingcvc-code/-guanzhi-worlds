// Walk-up optics, two free fingers, a third on the stick and a quiet view.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/explore')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
try{
  for(const [width,height] of [[390,844],[1280,800]]){
    const touch=width<900
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page),press=s=>touch?page.tap(s):page.click(s)
    const shot=async name=>{
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      await page.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:94})
    }
    const read=async()=>{
      await press('#book')
      const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.river)
      await press('#sheet .close')
      return p
    }
    await page.goto(server.origin+'/?scene=river')
    await page.waitForSelector('#game[data-view="3d"][data-near=boat]')
    await shot('start')
    const before=await read()
    const c=await page.context().newCDPSession(page)
    const points=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
    async function pinch(extra=[]){
      const a={id:3,x:108,y:478},b={id:4,x:234,y:478}
      await points('touchStart',...extra,a)
      await points('touchStart',...extra,a,b)
      await points('touchMove',...extra,{...a,x:53},{...b,x:305})
      await points('touchEnd')
    }
    if(touch)await pinch()
    else{await page.mouse.move(500,470);await page.mouse.wheel(0,-300)}
    await page.waitForFunction(()=>Number(document.querySelector('#vista').dataset.zoom)>1.3)
    assert(!await page.isVisible('#route'))
    await shot('inspect')
    const after=await read()
    assert.deepEqual([after.x,after.z,after.yaw],[before.x,before.z,before.yaw])
    if(touch){
      await press('#head [data-do=options]');await shot('settings')
      await press('[data-do=quiet]:not(#restore)')
    }else await page.keyboard.press('i')
    await page.waitForSelector('#restore')
    assert(!await page.isVisible('#camera'))
    assert(!await page.isVisible('.beacon.near'))
    await shot('quiet')
    if(touch){
      const r=await page.locator('#stick').boundingBox()
      const thumb={id:1,x:r.x+r.width*.5,y:r.y+r.height*.5}
      await points('touchStart',thumb)
      thumb.y-=27
      await points('touchMove',thumb)
      await page.waitForTimeout(396)
      await pinch([thumb])
      await page.setViewportSize({width:844,height:390})
      await shot('side')
      await press('#restore')
      await page.setViewportSize({width,height})
      assert((await read()).z<after.z-.06)
      await press('#head [data-do=options]')
      await press('[data-do=zoom-reset]')
    }else{
      await page.keyboard.press('Escape')
      await page.keyboard.press('0')
    }
    await page.waitForSelector('#camera')
    await page.waitForFunction(()=>Number(document.querySelector('#vista').dataset.zoom)===1)
    assert(!await page.isVisible('#route'))
    await press('[data-do=eyes]')
    await page.waitForSelector('[data-do=eyes][aria-pressed=true]')
    if(touch)await pinch()
    else await page.keyboard.press('=')
    await page.waitForFunction(()=>Number(document.querySelector('#vista').dataset.zoom)>1)
    await shot('eyes')
    assert.deepEqual(errors,[])
    console.log('OK optics',width,height,touch?'pinch, stick, three fingers, rotation':'wheel, 0, I, Esc')
    await page.close()
  }
  // A delayed model can be bypassed without losing a deep-linked destination.
  const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  let unblock
  const blocked=new Promise(resolve=>{unblock=resolve})
  await page.route('**/art/bay.bin',async r=>{await blocked;await r.continue()},{times:1})
  try{
    await page.goto(server.origin+'/?stop=catkin',{waitUntil:'domcontentloaded'})
    await page.tap('#skip',{timeout:30000})
    await page.waitForSelector('#game[data-view=map][data-near=catkin]')
    await page.tap('#act')
    assert.match(await page.textContent('#heading'),/白雪/)
    assert.deepEqual(errors,[])
    console.log('OK slow network opt-out keeps the destination')
  }finally{unblock()}
}finally{await browser.close();server.close()}
