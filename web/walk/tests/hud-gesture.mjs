// A trusted tap may be delivered without the derived click. Remove that
// one event before the app receives it; leave all actual pointer events intact.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/hud-gesture')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))}),browser=await launch()
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
const errors=diagnostics(page)
const client=await page.context().newCDPSession(page)
const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
const log=[]
await page.addInitScript(()=>{
  let clicks=0
  window.taps={masked:false,buttons:[],pointer:0,held:0}
  window.addEventListener('pointerup',e=>{if(e.isTrusted&&e.target.closest('#head'))window.taps.pointer++},true)
  window.addEventListener('click',e=>{
    const b=e.target.closest('#head button')
    if(!b)return
    if(e.isTrusted&&e.detail&&window.taps.masked){
      window.taps.held++
      e.stopImmediatePropagation()
      e.preventDefault()
      return
    }
  },true)
  // Count only clicks that reach the button, after the game's capture guards.
  document.addEventListener('click',e=>{
    const b=e.target.closest('#head button')
    if(b)window.taps.buttons.push([b.dataset.do,e.isTrusted,++clicks])
  },true)
})
const stats=()=>page.evaluate(()=>window.taps)
async function check(name,active){
  await page.waitForTimeout(205)
  const q=await stats()
  const open=await page.locator('#sheet[open]').count()
  log.push({name,...q,open});console.log(name,q.buttons.length,q.held,open)
  assert.equal(open,+active,name)
}
try{
  await page.goto(server.origin+'/?mode=map')
  await page.waitForSelector('#game[data-view=map]')
  const box=await page.locator('.world-select').boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2)
  const A={x,y,id:1},B={x:x+40,y:y+81,id:2}
  await page.evaluate(()=>{window.taps.masked=true})
  await touch('touchStart',A);await touch('touchCancel')
  await check('cancel',false)
  await touch('touchStart',A);await touch('touchMove',{...A,x:x+17});await touch('touchEnd')
  await check('drag',false)
  await touch('touchStart',A);await touch('touchMove',{...A,y:y+94});await touch('touchEnd')
  await check('outside',false)
  await touch('touchStart',A);await touch('touchStart',A,B);await touch('touchEnd')
  await check('two',false)
  await touch('touchStart',A);await page.waitForTimeout(745);await touch('touchEnd')
  await check('hold',false)
  assert.equal((await stats()).buttons.length,0)
  for(const key of ['worlds','atlas','journal','options']){
    await page.tap('#head [data-do='+key+']')
    await page.waitForSelector('#sheet.sheet-'+key+'[open]',{timeout:5000})
    await check('no native click '+key,true)
    assert.deepEqual((await stats()).buttons.at(-1).slice(0,2),[key,false])
    await page.tap('#sheet .close')
  }
  const q=await stats()
  assert(q.pointer>=4)
  assert.equal(q.buttons.length,4)
  await page.evaluate(()=>{window.taps.masked=false})
  await touch('touchStart',A);await touch('touchMove',{...A,x:x+17});await touch('touchEnd')
  await check('unmasked drag',false)
  await touch('touchStart',A);await page.waitForTimeout(745);await touch('touchEnd')
  await check('unmasked long press',false)
  assert.equal((await stats()).buttons.length,4)
  await page.tap('.world-select')
  await check('ordinary touch',true)
  assert.equal((await stats()).buttons.length,5)
  await page.tap('#sheet .close')
  await page.locator('.world-select').focus()
  await page.keyboard.press('Enter')
  await check('keyboard',true)
  assert.equal((await stats()).buttons.length,6)
  assert.equal((await stats()).buttons.at(-1)[1],true)
  await page.screenshot({path:out+'/menu.jpg',quality:94})
  assert.deepEqual(errors,[])
  console.log('OK no false recovery, single action, four masked taps and keyboard')
}finally{
  await writeFile(out+'/hud.json',JSON.stringify({width,height,log,errors},null,2)+'\n')
  await browser.close();server.close()
}
