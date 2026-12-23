// Reproduce turning away from a nearby story, moving across a bridge and taking control.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/wayfinding')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const W=Number(process.env.WIDTH||390),H=Number(process.env.HEIGHT||844),phone=W<=900
const map=process.env.PLAY==='map'
try{
  await mkdir(out,{recursive:true})
  const page=await browser.newPage({viewport:{width:W,height:H},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  const press=sel=>phone?page.tap(sel):page.click(sel)
  const wait=sel=>page.waitForSelector(sel,{timeout:60000})
  const shot=async id=>{
    await page.screenshot({path:out+'/'+id+'.jpg',quality:94})
    const visible=await page.locator('.beacon:visible').evaluateAll(nodes=>nodes.map(b=>{
      const r=b.getBoundingClientRect(),p=b.querySelector('.target').getBoundingClientRect()
      const hit=(x,y)=>document.elementFromPoint(x,y)?.closest('button')===b
      return [b.dataset.pin,b.dataset.edge||'',r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>=44&&r.height>=44&&hit(p.x+p.width/2,p.y+p.height/2)&&hit(r.x+r.width/2,r.y+r.height/2)]
    }))
    console.log(id,JSON.stringify(visible))
    if(id==='map'){
      // A modal must block the underlying scene even if a marker is outside the dialog.
      assert(visible.every(v=>!v[2]),'the atlas should own pointer input')
      assert.equal(await page.locator('#sheet .map-row:visible').count(),5)
    }else if(!process.env.BUILD)assert(visible.every(v=>v[2]),id+' beacons must fit and accept input')
  }
  await page.goto(server.origin+'/?scene=river'+(map?'&mode=map':''))
  await wait('#game[data-near=boat]')
  await shot('opening')
  if(!map){
    await press('[data-do=eyes]')
    await page.mouse.move(W*.58,H*.59)
    await page.mouse.down()
    await page.mouse.move(W*.06,H*.58,{steps:4})
    await page.mouse.up()
    await page.waitForTimeout(700)
    await shot('away')
    if(!process.env.BUILD)await wait('.beacon.near[data-edge]')
    await press('[data-pin=boat]')
    await wait('#sheet .choices')
    await press('#sheet .close')
    await press('[data-do=eyes]')
  }
  await press('[data-do=atlas]')
  await shot('map')
  if(!process.env.BUILD){
    const shown=await page.locator('.map-row[data-go=rice]>small').textContent()
    assert(parseInt(shown)>22,'east bank requires a bridge, '+shown)
  }
  await press('#sheet .map-row[data-go=canal]')
  await wait('#route')
  await page.waitForTimeout(1250)
  await shot('walking')
  if(!process.env.BUILD){
    if(phone){
      const c=await page.context().newCDPSession(page)
      const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
      const b=await page.locator('#stick').boundingBox()
      const center={id:1,x:b.x+b.width/2,y:b.y+b.height/2}
      await touch('touchStart',center)
      await touch('touchMove',{...center,x:center.x+28})
      await page.waitForTimeout(160)
      await touch('touchEnd')
    }else{
      await page.keyboard.down('d');await page.waitForTimeout(160);await page.keyboard.up('d')
    }
    await wait('#lead[data-go=canal]')
    await page.waitForSelector('#route',{state:'hidden'})
    await shot('resume')
    await press('#lead')
    await wait('#route')
    if(map){
      assert((await page.locator('#flat .trail').getAttribute('points')).split(' ').length>=3)
    }
    await page.waitForFunction(()=>Number(document.querySelector('#route strong')?.textContent.split(' ')[0])<=22)
    await shot('turn')
  }
  await wait('#game[data-near=canal]')
  await page.waitForTimeout(800)
  await shot('other-bank')
  if(!process.env.BUILD){
    await press('#act')
    await press('#sheet [data-choice="1"]')
    assert.match(await page.locator('#sheet [data-do=next]').textContent(),/浣纱埠/)
    await press('#sheet .close')
    await wait('#lead[data-go=rice]')
    await shot('unread')
    await press('#lead')
    await wait('#route')
    await page.waitForFunction(()=>Number(document.querySelector('#route strong')?.textContent.split(' ')[0])<=17)
    await press('#route')
    await page.waitForSelector('#route',{state:'hidden'})
    assert.equal(await page.locator('#lead[data-go=rice]:visible').count(),0)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
