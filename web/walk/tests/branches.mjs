// Reproduce two poses reached by backing out of the tea room (not test-only camera URLs).
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/branches')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
try{
  for(const [width,height] of [[390,844],[1280,800]]){
    const touch=width===390
    const old=touch?[-8.915628,3.492263,1.6545525]:[-9.885455,3.410593,1.6412532]
    const [x,z,face]=old
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    await page.addInitScript(p=>localStorage.setItem('guanzhi.walk.v1',JSON.stringify({land:'river',found:['tea'],saved:{river:p}})),
      {x,z,face,yaw:-1.486784015,pitch:.163,eyes:false,framed:false})
    await page.goto(server.origin+'/?scene=river')
    await page.waitForSelector('#game[data-view="3d"][data-near=tea]')
    await page.screenshot({path:out+'/'+width+'-door.jpg',quality:94})
    await page.keyboard.press('i')
    await page.waitForSelector('#restore')
    await page.mouse.move(width*.65,height*.51)
    await page.mouse.down()
    await page.mouse.move(width*.52,height*.54,{steps:3})
    await page.mouse.up()
    await page.screenshot({path:out+'/'+width+'-angle.jpg',quality:94})
    await page.keyboard.press('i')
    await page.click('[data-pin=tea]')
    await page.waitForSelector('#sheet .choices')
    await page.click('#sheet .close')
    const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.river)
    assert.equal(p.x,x);assert.equal(p.z,z)
    assert.notEqual(p.yaw,-1.486784015)
    assert.deepEqual(errors,[])
    await page.close()
    console.log('OK restored pose, orbit and read',width)
  }
}finally{await browser.close();server.close()}
