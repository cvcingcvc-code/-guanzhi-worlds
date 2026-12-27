// Enter via a real destination, play the three boils, request the host's
// gesture, and take over the camera again. No fixture writes to storage.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/serve-tea')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const map=process.env.PLAY==='map',before=process.env.BEFORE==='1',motion=process.env.MOTION==='1'
const touch=width<900
const browser=await launch(),server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
await mkdir(out,{recursive:true})
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:+(process.env.DPR||1),reducedMotion:motion?'no-preference':'reduce'})
const errors=diagnostics(page)
page.setDefaultTimeout(26000)
const tap=s=>touch?page.tap(s):page.click(s)
const wait=s=>page.waitForSelector(s)
const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:96})
const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
const read=async()=>{
  await tap('#book');await wait('#sheet.sheet-journal')
  const p=await save()
  await tap('#sheet .close')
  return p.saved.river
}
try{
  await page.goto(server.origin+'/?stop=tea'+(map?'&mode=map':'')+(process.env.HOUR?'&hour='+process.env.HOUR:''))
  await wait('#game[data-view="'+(map?'map':'3d')+'"][data-near=tea]')
  if(!map&&!before)await wait('#vista[data-keeper=welcome]')
  const start=await read()
  await shot('start')
  await tap('#act');await tap('[data-choice="0"]')
  await tap('#sheet [data-study=tea]')
  await wait('.studio[data-mode="'+(map?'paper':'3d')+'"]')
  await tap('[data-tool=heat]');await tap('[data-tool=scoop]')
  await wait('.studio[data-result=solved]')
  assert.deepEqual((await save()).studied,['tea'])
  assert.equal(await page.locator('[data-do=tea-host]').count(),0)
  await tap('[data-tool=scoop]')
  await wait('.studio[data-brew=tea]')
  assert.equal(await page.locator('[data-do=tea-host]').count(),0)
  await tap('[data-tool=scoop]')
  await wait('.studio[data-brew=froth]')
  await shot('froth')
  if(map||before){
    assert.equal(await page.locator('[data-do=tea-host]').count(),0)
    await tap('.studio [data-do=close]')
    await wait('#game[data-near=tea] #act')
    await shot('back')
    console.log('OK no 3D offer',map?'map':'reference')
  }else{
    const control='[data-do=tea-host]'
    const box=await page.locator(control).boundingBox()
    assert(box&&box.width>=44&&box.height>=44&&box.y+box.height<=height,JSON.stringify(box))
    await tap(control)
    await wait('#vista[data-keeper=offer]')
    await wait('[data-do=eyes][aria-pressed=true]')
    await shot('offer')
    await page.waitForSelector('#toast',{state:'hidden',timeout:9000})
    await shot('held')
    const end=await read()
    assert.deepEqual([end.x,end.z],[start.x,start.z])
    assert(end.eyes)
    await page.keyboard.press('Equal');await page.keyboard.press('Equal');await page.keyboard.press('Equal')
    await page.waitForFunction(()=>Number(document.querySelector('#vista').dataset.zoom)>1.3)
    await page.waitForTimeout(950)
    await shot('detail')
    await page.keyboard.press('0')
    await tap('[data-do=eyes]')
    await wait('[data-do=eyes][aria-pressed=false]')
    await wait('[data-pin=tea].near')
    await tap('#act')
    await wait('.sheet-story[open]')
    await tap('#sheet .close')
    await page.keyboard.down('s')
    try{await page.waitForTimeout(620)}finally{await page.keyboard.up('s')}
    const moved=await read()
    assert(Math.hypot(moved.x-end.x,moved.z-end.z)>.08)
    await shot('walk')
    await writeFile(out+'/host.json',JSON.stringify({width,height,motion,start,end,moved,box})+'\n')
    console.log('OK offer, steady feet, zoom, read again, walk',width,height,box)
    if(process.env.REVIEW==='1'){
      await page.goto(server.origin+'/?scene=snow')
      await wait('#game[data-view="3d"]')
      await tap('#book');await tap('[data-journal=river]')
      await tap('.journal-row[data-review=tea]');await tap('#sheet [data-study=tea]')
      await wait('.studio[data-mode="3d"]')
      await tap('[data-tool=heat]')
      for(let i=0;i<3;i++)await tap('[data-tool=scoop]')
      await wait('.studio[data-brew=froth]')
      assert.equal(await page.locator('[data-do=tea-host]').count(),0)
      await shot('remote')
      await tap('.studio [data-do=close]')
      const pos=await read()
      assert.deepEqual(pos,moved)
      console.log('OK reviewed from the snow world, no false offer and no change of position')
    }
  }
  assert.deepEqual(errors,[])
} catch(e){
  await shot('failed')
  console.error(await page.locator('#game').evaluate(x=>x.dataset).catch(()=>null),errors)
  throw e
} finally{await browser.close();server.close()}
