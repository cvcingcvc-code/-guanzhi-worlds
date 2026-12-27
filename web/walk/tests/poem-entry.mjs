// Enter by public URL or by an original question. No saved-state fixtures.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/poem-entry')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const map=process.env.PLAY==='map',before=process.env.BEFORE==='1'
const touch=width<900,mode=map?'map':'3d',extra=map?'&mode=map':''
const rows=[],bad=[]
const browser=await launch()
const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce',deviceScaleFactor:+(process.env.DPR||1)})
const page=await context.newPage()
await mkdir(out,{recursive:true})
const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
const wait=s=>page.waitForSelector(s)
const shot=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:96})
const ready='#game[data-view="'+mode+'"][data-scene=river]'
const url=server.origin+'/?route=snow-bell'+extra
const first='.route-page[data-step=intro]'
const book=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.snow-bell.v1')))
const original='创业失败了，想重新开始，M56。'
page.on('request',r=>{
  if(new URL(r.url()).origin!==server.origin||r.method()!=='GET'||/M56|创业/.test(decodeURI(r.url())))bad.push(r.url().split('?')[0])
})
async function look(key,w,h){
  if(process.env.LARGE){
    // Enlarge actual rendered font sizes, including those expressed in px.
    // Test only. Do not feed these styles to the game.
    await page.evaluate(()=>{
      const elements=[...document.querySelectorAll('.overture,.overture :not(svg,svg *)')]
      for(const el of elements)el.style.removeProperty('font-size')
      const sizes=elements.map(el=>parseFloat(getComputedStyle(el).fontSize))
      elements.forEach((el,i)=>el.style.setProperty('font-size',sizes[i]*1.25+'px','important'))
    })
  }
  await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  })
  const row=await page.evaluate(()=>{
    const s=document.querySelector('#sheet')
    const bad=[],check=el=>{
      const {x,y,width:w,height:h}=el.getBoundingClientRect()
      if(!w)return
      if(w<43.9||h<43.9||!el.contains(document.elementFromPoint(x+w*.5,y+h*.5)))bad.push(el.innerText||el.className)
    }
    s.querySelectorAll('button').forEach(check)
    const c=s.querySelector('.close').getBoundingClientRect()
    const overlap=[]
    for(const p of s.querySelectorAll('h2,h3,p')){
      const range=document.createRange()
      range.selectNodeContents(p)
      for(const box of range.getClientRects()){
        if(box.right>c.left&&box.left<c.right&&box.bottom>c.top&&box.top<c.bottom)overlap.push(p.className)
      }
    }
    return {bad,overlap,horizontal:s.scrollWidth-s.clientWidth,vertical:s.scrollHeight-s.clientHeight}
  })
  rows.push({key,w,h,...row})
  await shot(key)
}
try{
  if(process.env.GUIDE){
    await page.goto(server.origin+'/guide.html'+(map?'?mode=map':''))
    await page.fill('#note',original)
    await tap('#send')
    await tap('[data-confirm]')
    const href=await page.getAttribute('[data-start]','href')
    assert.match(href,/route=snow-bell/)
    assert(!/M56|创业/.test(decodeURI(href)))
    await shot('guide')
    await tap('[data-start]')
  }else await page.goto(url)
  await wait(ready);await wait(first)
  await look('start',width,height)
  if(!before){
    assert.equal(await page.locator('.overture .route-stops li').count(),3)
    assert.match(await page.innerText('#heading'),/一场雪/)
    assert.doesNotMatch(await page.innerText('.overture'),/造门|兴尽|便回|M56|创业/)
    assert.equal((await book())?.phase,undefined)
    for(const size of process.env.SIZES?.split(' ')||[]){
      const [w,h]=size.split('x').map(Number)
      await page.setViewportSize({width:w,height:h})
      await look(size,w,h)
    }
    if(process.env.SIZES)await page.setViewportSize({width,height})
    await tap('.overture [data-do=journey]')
    await wait('.volumes')
    assert.equal(await page.locator('.volumes .volume').count(),3)
    await shot('other')
    await tap('#sheet .close')
    await page.waitForSelector('#sheet',{state:'hidden'})
    assert.equal((await book())?.phase,undefined)
    await page.goto(url)
    await wait('.overture')
    if(process.env.PAIR){
      // An explicit scene wins. Without that override, a new poem starts
      // on the river even if the player last visited the capital.
      await page.goto(url+'&scene=snow')
      await wait('#game[data-scene=snow]');await wait('.overture')
      assert.match(await page.innerText('.overture .primary'),/引路到乌篷渡/)
      await page.goto(url)
      await wait(ready);await wait('.overture')
      const peer=await context.newPage()
      const issues=diagnostics(peer)
      await peer.goto(server.origin+'/?route=family'+extra)
      await peer.click('[data-family=begin]')
      await peer.waitForSelector('#game[data-near=tea]')
      await peer.click('#act')
      await peer.click('[data-open]');await peer.click('[data-gift="1"]');await peer.click('[data-seal]')
      await peer.waitForSelector('[data-page=compare]')
      await wait('.overture')
      assert.doesNotMatch(await page.innerText('.overture'),/各自守一册|我愿让三册/)
      await peer.goto(url)
      await peer.click('#sheet [data-do=follow]')
      await wait('.route-page[data-step=boat]')
      assert.equal(await page.locator('.overture').count(),0)
      await shot('advanced')
      await peer.close()
      assert.deepEqual(issues,[])
      const denied=await context.newPage()
      const warnings=diagnostics(denied)
      await denied.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Disabled','SecurityError')}}))
      await denied.goto(url)
      await denied.waitForSelector('.overture')
      assert.match(await denied.innerText('.overture'),/仅本页/)
      await denied.screenshot({path:out+'/denied.jpg'})
      await denied.click('#sheet [data-do=follow]')
      await denied.waitForSelector('.tale [data-do=night-cast]')
      await denied.reload()
      await denied.waitForSelector('.overture')
      await denied.close()
      assert.deepEqual(warnings,[])
    }
    await tap('#sheet [data-do=follow]')
    await wait('.tale [data-do=night-cast]')
    assert.equal((await book()).phase,'boat')
    assert.doesNotMatch(await page.innerText('.tale'),/造门|兴尽/)
    await shot('decision')
    await page.goto(url)
    await wait('.route-page[data-step=boat]')
    assert.equal(await page.locator('.overture').count(),0)
    await shot('resume')
    const walk=(await page.innerText('#sheet [data-do=follow]')).includes('引路')
    const atPier=await page.locator('#game[data-near=boat]').count()>0
    assert.equal(walk,!atPier)
    if(!process.env.PAIR)assert(atPier,'fresh start must open the story without walking')
    await tap('#sheet [data-do=follow]')
    if(walk){
      await wait('#game[data-near=boat]')
      assert.equal(await page.locator('#sheet[open]').count(),0)
      await wait('#lead[data-do=follow]')
      assert.match(await page.innerText('#lead'),/读雪夜访戴/)
      if(map)assert.equal(await page.innerText('#flat-location'),'乌篷渡')
      await shot('at-pier')
      await tap('#lead')
    }
    await wait('.tale [data-do=night-cast]')
    for(const r of rows){
      assert.equal(r.horizontal,0,r.key)
      assert.deepEqual(r.overlap,[],r.key)
      assert.deepEqual(r.bad,[],r.key)
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[])
  console.log('OK',mode,rows.length,before?'before':'direct route, switch, close, begin, resume')
}catch(e){
  await shot('failed')
  console.log(rows.filter(r=>r.horizontal||r.bad.length||r.overlap.length))
  throw e
}finally{
  await writeFile(out+'/layout.json',JSON.stringify(rows)+'\n')
  await browser.close();server.close()
}
