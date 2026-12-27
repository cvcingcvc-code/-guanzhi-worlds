// Exercise an in-progress journey through the last stop. The IME uses Chromium
// composition events. The visual keyboard height is a separate simulation.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/ink')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const sizes=(process.env.SIZES||'390x844 360x740 844x390').split(' ')
const [width,height]=sizes[0].split('x').map(Number)
const mode=process.env.PLAY||'3d',touch=width<=900,paper=mode==='map'
const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
const errors=diagnostics(page)
const tap=s=>touch?page.tap(s):page.click(s)
const wind=id=>tap('[data-wind='+id+']')
const wait=s=>page.waitForSelector(s)
const field=page.locator('#my-verse'),save=page.locator('[data-wind=save]')
const sent=[]
page.on('request',req=>{
  if(req.url().startsWith('http'))sent.push(decodeURI(req.url())+' '+(req.postData()||''))
})
const text5='梅影落寒窗',text7='风牵一树雪过墙'
async function shot(tag,onlyFirst=false){
  for(const size of onlyFirst?sizes.slice(0,1):sizes){
    const [w,h]=size.split('x').map(Number)
    await page.setViewportSize({width:w,height:h})
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    const state=await page.evaluate(()=>{
      const sheet=document.querySelector('dialog[open]')
      const misses=[...sheet.querySelectorAll('button,input,a[download],select')].filter(b=>{
        const r=b.getBoundingClientRect()
        if(!r.width||!r.height||getComputedStyle(b).visibility==='hidden')return false
        return !b.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5))
      }).map(e=>e.id||e.textContent)
      return {x:sheet.scrollWidth-sheet.clientWidth,y:sheet.scrollHeight-sheet.clientHeight,misses}
    })
    await page.screenshot({path:out+'/'+tag+'-'+size+'.jpg',quality:94})
    console.log(tag,size,state)
    assert(state.x<2);assert.deepEqual(state.misses,[])
    if(tag==='keyboard')assert(await save.evaluate(e=>e.getBoundingClientRect().bottom<window.visualViewport.height))
  }
  await page.setViewportSize({width,height})
}
try{
  await page.addInitScript(()=>{
    if(localStorage.getItem('guanzhi.walk.v1'))return
    localStorage.setItem('guanzhi.walk.v1',JSON.stringify({found:['boat','bell'],land:'snow',saved:{}}))
    localStorage.setItem('guanzhi.walk.snow-bell.v1',JSON.stringify({phase:'catkin',lines:[],heard:'silent'}))
  })
  const base=server.origin+'/?scene=snow'+(paper?'&mode=map':'')
  await page.goto(base+'&stop=catkin')
  await wait('#game[data-view="'+mode+'"][data-near=catkin]')
  await tap('#act');await tap('[data-choice="1"]')
  await tap('#sheet [data-study=catkin]')
  await wait('.poetry[data-mode="'+(paper?'paper':'3d')+'"]')
  await wind('salt');await wind('tuft');await wind('write')
  await tap('[data-piece="01"]');await tap('[data-piece="10"]')
  await wind('hand')
  await wait('#my-verse')
  for(const value of ['',"<img src=x onerror=alert(1)>",'一路梅和雪！','月色又入窗边','one two','风过窗\u202e满雪','手持一枝梅花入梦来']){
    await field.fill(value)
    assert(await save.isDisabled(),value)
  }
  assert.equal(await page.locator('.manuscript img').count(),0)
  await field.fill('')
  const client=await page.context().newCDPSession(page)
  await client.send('Input.imeSetComposition',{text:text5,selectionStart:5,selectionEnd:5})
  assert(await save.isDisabled(),'cannot save while choosing characters')
  await client.send('Input.insertText',{text:text5})
  assert.equal(await field.inputValue(),text5)
  assert(await save.isEnabled())
  await wind('hand')
  assert.equal(await page.innerText('.compose .line'),'一群白蝶绕灯飞')
  await wind('hand')
  assert.equal(await field.inputValue(),text5)
  await shot('hand')
  if(touch&&width===390){
    await field.focus()
    await page.evaluate(()=>{
      Object.defineProperty(visualViewport,'height',{configurable:true,value:364})
      visualViewport.dispatchEvent(new Event('resize'))
    })
    await shot('keyboard',true)
    await wind('save')
    await page.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'))})
  }else await wind('save')
  await wait('.finished')
  assert.match(await page.innerText('.finished'),/玩家自题/)
  assert.equal(await page.innerText('.finished .line'),text5)
  await wind('change')
  assert.equal(await field.inputValue(),text5)
  await field.fill(text7)
  await field.press('Enter')
  assert(await field.isVisible(),'keyboard Done does not post the line')
  await wind('save')
  assert.equal(await page.innerText('.finished .line'),text7)
  await wind('picture');await wait('[data-step=finished]')
  assert((await page.innerText('.route-page')).includes(text7))
  const history=await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.snow-bell.v1')).lines)
  assert.deepEqual(history,['ink:'+text7,'ink:'+text5])
  assert.equal(await page.locator('#archive option').count(),2)
  await page.selectOption('#archive',{index:1})
  await shot('earlier',true)
  await tap('[data-do=edition]');await wait('#edition img')
  assert((await page.getAttribute('#edition img','alt')).includes(text5))
  await writeFile(out+'/five.jpg',Buffer.from((await page.getAttribute('#edition img','src')).split(',')[1],'base64'))
  await tap('#edition [data-do=journey]')
  assert.equal(await page.inputValue('#archive'),'0')
  await tap('[data-do=edition]');await wait('#edition img')
  assert.match(await page.innerText('#edition'),/玩家自题/)
  assert((await page.getAttribute('#edition img','alt')).includes(text7))
  await shot('edition')
  await writeFile(out+'/poem.jpg',Buffer.from((await page.getAttribute('#edition img','src')).split(',')[1],'base64'))
  await tap('#bind');await wait('#bind[data-do=album]')
  await page.goto(base)
  await wait('#game[data-view="'+mode+'"]')
  await tap('#book')
  assert((await page.innerText('[data-review=catkin]')).includes(text7))
  await tap('.album-link');await tap('.prints button')
  assert.match(await page.innerText('#album-entry #verse'),/玩家自题/)
  await tap('#sheet .close');await tap('#book');await tap('[data-review=catkin]');await tap('#sheet [data-study=catkin]')
  await wind('salt');await wind('tuft');await wind('write')
  assert.equal(await field.inputValue(),text7)
  await wind('hand')
  await tap('[data-piece="02"]');await tap('[data-piece="12"]')
  await wind('save')
  assert.equal(await page.innerText('.finished .line'),'满天碎玉过朱门')
  assert.match(await page.innerText('.finished'),/玩家选配/)
  await tap('#sheet .close');await tap('#book');await tap('.journal-title .route-link')
  await tap('.route-actions [data-do=follow]')
  await wait('#game[data-scene=river]')
  await wait('#game[data-near=boat]')
  if(await page.isVisible('#sheet .close'))await tap('#sheet .close')
  await tap('#book');await tap('.journal-title .route-link')
  await page.selectOption('#archive',{index:1})
  await tap('[data-do=edition]');await wait('#edition img')
  assert((await page.getAttribute('#edition img','alt')).includes(text5))
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.snow-bell.v1')).phase),'boat')
  assert(!sent.some(value=>value.includes(text5)||value.includes(text7)))
  assert.deepEqual(errors,[])
  console.log('OK',mode,'custom line / IME / reload / paired replay / no request containing either line')
}catch(e){
  await page.screenshot({path:out+'/fail.jpg'}).catch(()=>{})
  console.log(errors);throw e
}finally{await browser.close();server.close()}
