// Open a real story on a clean profile. All state comes from public actions.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/bridge')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900,mode=process.env.PLAY||'3d'
const en=process.env.LANG_EN==='1'
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const rows=[],errors=[],faults=[]
const opts={viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:process.env.ANIMATE?'no-preference':'reduce',deviceScaleFactor:Number(process.env.DPR||1)}
const ctx=await browser.newContext(opts)
const lang=en?'en':'zh-Hans'
const url=server.origin+'/?story=law'+(en?'&lang=en':'')+(mode==='map'?'&mode=map':'')
const page=await ctx.newPage()
errors.push(diagnostics(page))
page.setDefaultTimeout(84000)
const tap=(s,p=page)=>touch?p.tap(s):p.click(s)
const wait=(s,p=page)=>p.locator(s).first().waitFor({state:'visible'})
const snap=async(key,p=page)=>{
  await p.evaluate(()=>document.fonts.ready)
  const info=await p.evaluate(()=>{
    const board=document.getElementById('sheet')
    const small=[],over=[],covered=[]
    const box=board.getBoundingClientRect()
    for(const btn of board.querySelectorAll('button:enabled,a,input,summary,h2,p,b,em')){
      if(btn.closest('details:not([open])')&&!btn.matches('summary'))continue
      const rect=btn.getBoundingClientRect()
      if(!rect.width||!rect.height||getComputedStyle(btn).visibility==='hidden')continue
      const name=btn.className||btn.tagName
      if(rect.x<box.x-.5||rect.right>box.right+.5||btn.clientWidth>0&&btn.scrollWidth>btn.clientWidth+1)over.push(name)
      if(!btn.matches('button,a,summary,input'))continue
      if(rect.width<43.9||rect.height<43.9)small.push(name)
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2
      if(y<box.top||y>box.bottom)continue
      const at=document.elementFromPoint(x,y)
      if(!btn.contains(at)&&at?.closest('button,a,summary,input'))covered.push(name)
    }
    return {width:innerWidth,height:innerHeight,extra:board.scrollWidth-board.clientWidth,scroll:board.scrollHeight-board.clientHeight,small,over,covered}
  })
  rows.push({key,...info})
  if(info.extra>1||info.small.length||info.over.length||info.covered.length)faults.push({key,...info})
  await p.screenshot({path:out+'/'+key+'.jpg',quality:94})
  console.log(key,info.extra,info.scroll,info.small,info.over,info.covered)
}
try{
  await page.goto(url)
  await wait('.tale[lang="'+lang+'"] .choices')
  await snap('01-story')

  const primary=process.env.ROAD?'road':'below'
  const first='[data-lamp='+primary+']',other=primary==='road'?'below':'road'
  const court='.court[data-model="'+(mode==='map'?'paper':'3d')+'"]'
  const see=async()=>{await tap('.bridge-entry');await wait(court)}
  await see()
  await snap('02-court')
  assert.equal(await page.isDisabled('.bridge-next'),true)
  await tap(first)
  await snap('03-wait')
  await tap('.bridge-next')
  await snap('04-emerge')

  if(mode!=='map'&&process.env.TURN){
    const r=await page.locator('.bridge-box canvas').boundingBox()
    const x=Math.round(r.x+r.width*.42),y=Math.round(r.y+r.height*.6)
    const turn=async dx=>{
      if(touch){
        const dev=await ctx.newCDPSession(page)
        for(const [type,offset] of [['touchStart',0],['touchMove',dx*.47],['touchMove',dx],['touchEnd',null]]){
          await dev.send('Input.dispatchTouchEvent',{type,touchPoints:offset===null?[]:[{x:x+offset,y:y+dx*.32}]})
        }
        await dev.detach()
      }else{
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(x+dx,y+dx*.32,{steps:3})
        await page.mouse.up()
      }
    }
    const left=await page.locator('.bridge-box canvas').screenshot()
    await turn(105)
    await snap('04-turn')
    const right=await page.locator('.bridge-box canvas').screenshot()
    assert(!left.equals(right))
    await turn(-105)
    if(process.env.LOSE){
      await page.locator('.bridge-box canvas').evaluate(n=>n.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
      await wait('.court[data-model=paper]')
      assert.equal(await page.inputValue('.bridge-rail input'),'52')
      assert(await page.isVisible('.bridge-sketch'))
      await snap('04-fallback')
    }
  }

  const value=async()=>page.inputValue('.bridge-rail input')
  await page.locator('.bridge-rail input').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await value(),'53')
  await page.keyboard.press('Home')
  await tap('[data-lamp='+other+']')
  assert.equal(await value(),'0')
  await tap('[data-moment="1"]')
  assert.equal(await value(),'52')
  await snap('04-other')
  await tap(first)
  assert.equal(await value(),'52')

  await tap('.bridge-next')
  await snap('05-alarm')
  await tap('.bridge-next')
  assert.equal(await page.locator('.court').getAttribute('data-side'),other)
  assert.equal(await page.inputValue('.bridge-rail input'),'100')
  await snap('06-decision')
  if(process.env.SWEEP){
    for(const [i,size] of '390x844 360x740 375x812 393x852 430x932 768x1024 1280x800 1440x900 1920x1080 844x390 740x360 667x375 568x320 320x568 390x671'.split(' ').entries()){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.locator('#sheet').evaluate(n=>{n.scrollTop=0;n.querySelector('.bridge-desk').scrollTop=0})
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await snap('06-size-'+size)
      assert.equal(await value(),'100')
      assert.equal(await page.locator('.court').getAttribute('data-seen'),'2')
      if(i===0){
        await page.evaluate(()=>{
          for(const node of document.querySelectorAll('.court button,.court small,.court b,.court h2,.court h3,.court p')){
            node.setAttribute('data-before-size',parseFloat(getComputedStyle(node).fontSize))
          }
          for(const node of document.querySelectorAll('[data-before-size]')){
            node.style.fontSize=node.dataset.beforeSize*1.5+'px'
          }
        })
        await snap('06-size-large-type')
        await page.evaluate(()=>{
          for(const node of document.querySelectorAll('[data-before-size]')){
            node.style.removeProperty('font-size')
            node.removeAttribute('data-before-size')
          }
        })
      }
    }
    await page.setViewportSize({width,height})
  }
  await tap('[data-ask-law=rule]')
  await snap('07-chosen')
  const fileBox=await page.locator('[data-file-law]').boundingBox()
  assert(fileBox.y>=0&&fileBox.y+fileBox.height<=height,'save visible')
  assert(!(await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1'))?.hearing)))
  await tap('[data-file-law]')
  await wait('.bridge-note[data-status=saved][data-witness='+primary+'-rule]')
  await page.locator('.bridge-note').evaluate(b=>b.scrollIntoView({block:'center'}))
  await snap('08-original')

  const disk=async p=>p.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
  const saved=primary+'-rule'
  const lines=async p=>p.locator('.bridge-note q').allTextContents()
  const correct=['久之，以为行已过，即出。','令他马，固不败伤我乎？']
  if(primary==='road')correct.reverse()
  assert.deepEqual(await lines(page),correct)
  assert.equal((await disk(page)).hearing,saved)
  await tap('.tale-language')
  await wait('.tale[lang="'+(en?'zh-Hans':'en')+'"] .bridge-note')
  assert.deepEqual(await lines(page),correct)
  await page.locator('.bridge-note').evaluate(b=>b.scrollIntoView({block:'center'}))
  await snap('09-translation')
  await tap('#sheet .close')
  if(mode==='map'){
    await page.reload()
    await wait('.bridge-entry')
    await tap('#sheet .close')
  }
  await tap('#book')
  await tap('[data-review=law]')
  await wait('.bridge-note[data-status=review][data-witness='+saved+']')
  assert.deepEqual(await lines(page),correct)
  await snap('10-revisit')

  if(process.env.CONFLICT){
    // A different tab wins. An abandoned or stale question must never replace it.
    await tap('#sheet .close')
    await tap('#act')
    await see()
    await tap('[data-court-back]')
    await wait('.bridge-entry')
    await see()
    const peer=await ctx.newPage();errors.push(diagnostics(peer))
    await peer.goto(url)
    await tap('.bridge-entry',peer)
    await wait(court,peer)
    const pick=async(p,kind)=>{
      await tap(first,p)
      await tap('[data-moment="2"]',p)
      await tap('[data-lamp='+other+']',p)
      await tap('[data-ask-law='+kind+']',p)
      await tap('[data-file-law]',p)
      await wait('.bridge-decide:not([hidden])',p)
      assert((await p.innerText('[data-file-law]')).match(/替换|Replace/))
    }
    await pick(page,'time')
    await pick(peer,'fear')
    assert.equal((await disk(peer)).hearing,saved)
    await tap('[data-file-law]',peer)
    await wait('.bridge-note[data-status=saved]',peer)
    const winning=primary+'-fear'
    assert.equal((await disk(peer)).hearing,winning)
    await page.bringToFront()
    await tap('[data-file-law]')
    await wait('.bridge-note[data-status=changed]')
    assert.equal((await disk(page)).hearing,winning)
    await page.locator('.bridge-note').evaluate(b=>b.scrollIntoView({block:'center'}))
    await snap('11-protected')
    await tap('#sheet .close')
    await tap('#act')
    await see()
    await pick(page,'time')
    await tap('[data-file-law]')
    await wait('.bridge-note[data-status=saved]')
    assert.equal((await disk(page)).hearing,primary+'-time')
    await peer.close()
  }
  assert.deepEqual(errors.flat(),[])
  assert.deepEqual(faults,[])
}finally{
  await writeFile(out+'/law.json',JSON.stringify({width,height,mode,en,rows,errors:errors.flat(),faults},null,2)+'\n')
  await browser.close()
  server.close()
}
