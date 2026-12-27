// A reproducible approach from the boat landing, including the final shoulder camera.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/framing')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  for(const size of (process.env.SIZES||'1200x800 390x844').split(' ')){
    const [width,height]=size.split('x').map(Number),mobile=width<900
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    const snap=async name=>page.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:94})
    await page.goto(server.origin+'/?scene=river')
    await page.waitForSelector('#game[data-view="3d"][data-near=boat]')
    await snap('start')
    await page.click('[data-do=atlas]')
    await page.click('.map-row[data-go=tea]')
    await page.waitForSelector('#game[data-near=tea]')
    await page.waitForTimeout(490)
    await snap('enter')
    await page.waitForTimeout(2100)
    await snap('tea')
    await page.click('[data-pin=tea]')
    assert.equal(await page.textContent('#heading'),'一盏茶的三沸')
    assert.deepEqual(errors,[])
    console.log('OK tea approach',width,height)
    await page.close()
  }
}finally{await browser.close();server.close()}
