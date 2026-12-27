import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/sight')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const studies=[]
try{
  for(const [width,height] of [[1280,800],[390,844]]){
    const touch=width<700
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    const press=sel=>touch?page.tap(sel):page.click(sel)
    const ready=sel=>page.waitForSelector(sel,{timeout:90000})
    async function state(name){
      await page.waitForTimeout(1200)
      const state=await page.evaluate(()=>{
        const b=document.querySelector('.beacon.near:not([hidden])')
        return {pose:JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.river,flags:
          [...document.querySelectorAll('.beacon:not([hidden])')].map(b=>b.dataset.pin),center:b?.style.transform}
      })
      studies.push({width,name,...state})
      await page.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:94})
      return state
    }
    await page.goto(server.origin+'/?scene=river')
    await ready('#game[data-view="3d"][data-near=boat]')
    const start=await state('before')
    await press('#head [data-do=atlas]');await press('.map-row[data-go=tea]')
    await ready('#game[data-near=tea]')
    await page.waitForSelector('#route',{state:'hidden'})
    if(!process.env.BEFORE)await ready('#game[data-composed=tea]')
    await page.waitForTimeout(1300)
    await press('#book');await press('#sheet .close')
    const read=await state('arrive')
    await press('[data-pin=tea]')
    await press('[data-choice="0"]')
    await press('#sheet .close')
    const back=await state('back')
    if(!process.env.BEFORE){
      assert(!start.flags.includes('tea'))
      assert.equal(read.pose.framed,true)
      assert.deepEqual(read.pose,back.pose)
      assert.equal(read.center,back.center)
    }
    await page.keyboard.press('v')
    const first=await state('first')
    if(!process.env.BEFORE){
      assert(first.pose.eyes&&first.pose.framed&&first.pose.pitch>.28)
      await page.keyboard.press('v')
      const shoulder=await state('shoulder')
      assert(shoulder.pose.framed&&!shoulder.pose.eyes)
      assert(Math.abs(shoulder.pose.yaw-read.pose.yaw)<.004)
      assert(Math.abs(shoulder.pose.pitch-read.pose.pitch)<.004)
      await page.keyboard.press('v')
    }
    await page.keyboard.down('s');await page.waitForTimeout(610);await page.keyboard.up('s')
    await page.keyboard.press('v')
    await state('door')
    assert.deepEqual(errors,[])
    await page.close()
    console.log('OK approach, story, movement and view',width,read.pose.framed,'=>',back.pose.framed,start.flags)
  }
}finally{
  await writeFile(out+'/report.json',JSON.stringify(studies,null,2))
  await browser.close();server.close()
}
