import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/poetry')
const sizes=(process.env.SIZES||'390x844').split(' ')
const flat=process.env.PLAY==='map'
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const issues=[]
try{
  const mobile=process.env.MOBILE!=='0'
  const [width,height]=sizes[0].split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:process.env.MOTION?'no-preference':'reduce'})
  if(process.env.PANELS==='1')await (await import('./panel-clock.mjs')).profilePanels(page,out)
  const errors=diagnostics(page),press=s=>mobile?page.tap(s):page.click(s)
  const wait=s=>page.waitForSelector(s)
  const wind=k=>press('[data-wind='+k+']')
  await page.addInitScript(()=>{
    window.trace=[]
    for(const ev of ['pointerdown','pointerup','click','pointercancel','touchcancel','contextmenu'])document.addEventListener(ev,e=>{
      window.trace.push([ev,Math.round(e.timeStamp),e.target.closest('button')?.dataset.wind||e.target.id])
    },true)
  })
  const shot=async id=>{
    for(const size of sizes){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await page.screenshot({path:out+'/'+size+'-'+id+'.jpg',quality:92})
      const metric=await page.locator('#sheet').evaluate(sheet=>{
        const box=sheet.open?sheet:document.querySelector('#game')
        const buttons=[...box.querySelectorAll(sheet.open?'button:not([disabled]),a#keep,summary,details[open] a':'#head button,.quick button')]
        const misses=[]
        for(const b of buttons){
          const r=b.getBoundingClientRect()
          if(!r.width||!r.height||getComputedStyle(b).visibility==='hidden')continue
          if(r.x<-.5||r.right>innerWidth+.5||!b.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))misses.push(b.title||b.textContent.trim()||b.id)
        }
        return {x:box.scrollWidth-box.clientWidth,y:box.scrollHeight-box.clientHeight,misses}
      })
      if(metric.x>1||metric.y>1||metric.misses.length)issues.push([id,size,metric])
      console.log(size,id,metric)
    }
    await page.setViewportSize({width,height})
  }
  await page.goto(server.origin+'/?stop=catkin'+(flat?'&mode=map':''))
  await wait('#game[data-near=catkin]')
  await page.waitForTimeout(790)
  await shot('plum')
  await press('#act')
  await press('[data-choice="0"]')
  await shot('entry')
  await press('#sheet summary')
  assert.match(await page.getAttribute('#sheet details[open] a','href'),/KR3l0002.*#L1515-L1520/)
  await press('#sheet summary')
  await press('#sheet [data-study=catkin]')
  await wait('.poetry[data-mode="'+(flat?'paper':'3d')+'"]')
  await shot('first')
  assert(await page.isDisabled('[data-wind=write]'))
  await wind('salt')
  assert.match(await page.innerText('#wind-title'),/撒盐空中差可拟/)
  assert(await page.isDisabled('[data-wind=write]'))
  await shot('salt')
  await wind('tuft')
  await shot('willow')
  const bounds=await page.locator('#weather').boundingBox()
  if(mobile){
    const c=await page.context().newCDPSession(page)
    const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
    const a={id:1,x:bounds.x+bounds.width*.8,y:bounds.y+bounds.height*.55}
    await touch('touchStart',a)
    await touch('touchMove',{...a,x:a.x-bounds.width*.4})
    await touch('touchEnd')
  }else{
    await page.focus('#weather');await page.keyboard.press('ArrowLeft')
  }
  await shot('gust')
  if(process.env.LOSS){
    await page.locator('#weather canvas').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await wait('.poetry[data-mode=paper]')
    assert.match(await page.innerText('#wind-tip'),/轻量窗景/)
    await shot('paper')
  }
  await wind('write')
  await page.waitForSelector('.poetry[data-verse=compose]',{timeout:3000}).catch(()=>{})
  const state=await page.getAttribute('.poetry','data-verse')
  if(state!=='compose'){
    console.log('Swipe events',await page.evaluate(()=>window.trace.slice(-12)))
    await page.screenshot({path:out+'/miss.jpg'})
  }
  assert.equal(state,'compose')
  assert(await page.isDisabled('[data-wind=save]'))
  await press('[data-piece="01"]')
  assert(await page.isDisabled('[data-wind=save]'))
  await press('[data-piece="10"]')
  await shot('compose')
  await wind('save')
  assert.equal(await page.textContent('.finished .line'),'一群白蝶绕灯飞')
  await shot('finish')
  if(!flat){
    await wind('picture')
    await wait('#finder')
    await press('[data-lens=snap]')
    await wait('#picture')
    assert.match(await page.innerText('#verse'),/一群白蝶绕灯飞.*当代拟句/)
    await shot('print')
    const data=await page.getAttribute('#picture','src')
    await writeFile(out+'/letter.jpg',Buffer.from(data.split(',')[1],'base64'))
    await press('#collect')
    await wait('#collect[data-do=album]')
    await press('#collect')
    await press('.prints button')
    assert.match(await page.innerText('#verse'),/一群白蝶绕灯飞.*当代拟句/)
    await press('#sheet .close')
    await wait('#perform[data-study=catkin]')
  }else await press('#sheet .close')
  await page.reload()
  await wait('#game[data-near=catkin]')
  assert.equal(await page.textContent('#counter'),'1/5')
  await press('#book')
  assert.match(await page.innerText('[data-review=catkin]'),/一群白蝶绕灯飞/)
  await shot('journal')
  await press('[data-review=catkin]')
  await press('#sheet [data-study=catkin]')
  await wind('tuft');await wind('salt');await wind('write')
  assert.equal(await page.innerText('.compose .line'),'一群白蝶绕灯飞')
  await press('[data-piece="02"]');await wind('save')
  assert.equal(await page.textContent('.finished .line'),'满天碎玉绕灯飞')
  await wind('reset')
  assert(await page.isDisabled('[data-wind=write]'))
  await press('#sheet .close')
  await press('#book')
  assert.match(await page.innerText('[data-review=catkin]'),/满天碎玉绕灯飞/)
  assert.deepEqual(errors,[])
  assert.deepEqual(issues,[])
  console.log('OK observe, gesture, two-part line, print, album, reload, replay',sizes)
}finally{await browser.close();server.close()}
