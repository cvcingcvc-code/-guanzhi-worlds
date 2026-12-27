// Open a real story on a clean profile. All state comes from public actions.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/canal')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900,mode=process.env.PLAY||'3d'
const en=process.env.LANG_EN==='1'
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const rows=[],errors=[],faults=[],stability=[],picks=[]
const opts={viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:process.env.ANIMATE?'no-preference':'reduce',deviceScaleFactor:Number(process.env.DPR||1)}
const ctx=await browser.newContext(opts)
const lang=en?'en':'zh-Hans'
const url=server.origin+'/?story=canal'+(en?'&lang=en':'')+(mode==='map'?'&mode=map':'')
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

  const ship=!!process.env.SHIP,flat=mode==='map'
  const accept=process.env.ROLE||'hands'
  const first=ship?'ship':'cut',saved=first+'-'+accept
  const disk=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
  const sea='.canal-work[data-model="'+(flat?'paper':'3d')+'"]'
  const start=async()=>{await tap('.canal-entry');await wait(sea)}
  await start()
  if(process.env.RETURN){
    await tap('[data-flow]')
    await tap('[data-canal-back]')
    await wait('.tale[lang="'+lang+'"] .canal-entry')
    assert(!(await disk())?.labour)
    await start()
  }
  const rail='[data-water] input'
  const value=()=>page.inputValue(rail)
  assert.equal(await value(),'0')
  await snap('02-works')
  async function swipe(delta){
    const el=page.locator('.canal-work .bridge-box')
    await el.scrollIntoViewIfNeeded()
    const r=await el.boundingBox()
    const x=r.x+r.width*(delta>0?.113:.864),y=r.y+r.height*.49,dx=delta*r.width
    if(touch){
      const dev=await ctx.newCDPSession(page)
      for(const [type,offset] of [['touchStart',0],['touchMove',dx*.47],['touchMove',dx],['touchEnd',null]]){
        await dev.send('Input.dispatchTouchEvent',{type,touchPoints:offset===null?[]:[{x:x+offset,y}]})
      }
      await dev.detach()
    }else{
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+dx,y,{steps:4})
      await page.mouse.up()
    }
  }
  const position=async()=>{
    const rect=await page.locator('.canal-work .bridge-box').boundingBox()
    return [rect.x,rect.y,rect.width,rect.height]
  }
  async function stable(key,before){
    const after=await position()
    const movement=Math.max(...before.map((v,i)=>Math.abs(v-after[i])))
    const record={key,before,after,movement}
    console.log('Study table',key,movement)
    stability.push(record)
    if(movement>1)faults.push(record)
  }
  async function river(){
    await tap('[data-flow]')
    assert.equal(await value(),'34')
    await snap('03-flow')
    await tap('[data-drain]')
    assert.equal(await value(),'0')
    await page.locator(rail).focus()
    await page.keyboard.press('ArrowRight')
    assert.equal(await value(),'1')
    await page.locator('.canal-work .bridge-box').scrollIntoViewIfNeeded()
    const start=await position()
    await swipe(.71)
    assert.equal(await value(),'100')
    await snap('04-water')
    await stable('water',start)
    await swipe(-.257)
    assert(+await value()>25&&+await value()<77)
    assert(!await page.isVisible('.bridge-decide'))
    await page.locator(rail).focus()
    await page.keyboard.press('End')
    assert.equal(await value(),'100')
  }
  const timbers=['board','beam','oar']
  const part=k=>'button[data-timber='+k+']'
  async function boat(){
    await tap('[data-job=ship]')
    await wait('[data-timbers]:visible')
    await snap('05-loose')
    if(process.env.DIRECT){
      const el=page.locator('.bridge-box canvas')
      await el.scrollIntoViewIfNeeded()
      const r=await el.boundingBox()
      const prev=await el.screenshot()
      const [x,y]=(process.env.PICK||'.49 .69').split(' ').map(Number)
      const which=page.locator('[data-timber][aria-pressed=true]')
      const testSpot=async(label,u,v,expect)=>{
        if(touch)await page.touchscreen.tap(u,v)
        else await page.mouse.click(u,v)
        const found=await which.evaluateAll(list=>list.map(b=>b.dataset.timber))
        picks.push({label,u,v,box:r,found})
        console.log('3D pick',label,u.toFixed(1),v.toFixed(1),found)
        assert.deepEqual(found,expect?[expect]:[],label)
      }
      if(process.env.EDGES){
        await testSpot('empty table',r.x+r.width*.081,r.y+r.height*.092)
        const tip=r.y+r.height*.5-r.width*.186
        await testSpot('above the oar',r.x+r.width*.49,tip-20)
        await testSpot('near the oar',r.x+r.width*.49,tip-7,'oar')
        await snap('05-handle')
        await which.click()
        assert.equal(await which.count(),0)
        await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
        await testSpot('middle brace',r.x+r.width*.49,r.y+r.height*.5-r.width*.114,'beam')
        await snap('05-brace')
        await which.click()
        assert.equal(await which.count(),0)
        await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
      }
      await testSpot('outer board',r.x+r.width*x,r.y+r.height*y,'board')
      assert.equal(await which.count(),1,'touch one loose part')
      console.log('3D pick',await which.getAttribute('data-timber'))
      await snap('05-picked')
      await which.click()
      await swipe(.29)
      assert.equal(await which.count(),0)
      assert(!prev.equals(await el.screenshot()),'rotated view')
      await snap('05-turn')
      await swipe(-.29)
    }
    await page.locator(part('board')).scrollIntoViewIfNeeded()
    const pos=await position()
    for(const k of timbers){
      await tap(part(k))
      const state=await page.getAttribute(part(k),'aria-pressed')
      if(state!=='true')await snap('06-miss-'+k)
      assert.equal(state,'true','attach '+k)
      if(k==='board')await snap('06-side')
    }
    await snap('07-joined')
    await stable('boat',pos)
    await tap(part('oar'))
    assert(!await page.isVisible('.bridge-decide'))
    await tap(part('oar'))
    if(process.env.LOSE){
      await page.locator('.bridge-box canvas').evaluate(n=>n.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
      await wait('.canal-work[data-model=paper]')
      for(const k of timbers)assert.equal(await page.getAttribute(part(k),'aria-pressed'),'true')
      assert(await page.isVisible('[data-plan=ship]'))
      await snap('07-fallback')
    }
  }
  if(ship){await boat();await tap('[data-swap]');await river()}
  else{await river();await tap('[data-swap]');await boat()}
  await wait('.canal-work[data-ready=true]')
  assert.equal(await page.locator('.canal-work').getAttribute('data-first'),first)
  assert(await page.isDisabled('[data-file-canal]'))
  if(process.env.SWEEP){
    for(const [i,size] of '390x844 360x740 375x812 393x852 430x932 768x1024 1280x800 1440x900 1920x1080 844x390 740x360 667x375 568x320 320x568 390x671'.split(' ').entries()){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.locator('#sheet').evaluate(n=>{n.scrollTop=0;n.querySelector('.bridge-desk').scrollTop=0})
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await snap('06-size-'+size)
      assert.equal(await value(),'100')
      assert.equal(await page.locator('.canal-work').getAttribute('data-ready'),'true')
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
  await tap('[data-people='+accept+']')
  const save='[data-file-canal]'
  await snap('08-decision')
  const fileBox=await page.locator(save).boundingBox()
  assert(fileBox.y>=0&&fileBox.y+fileBox.height<=height+.1,'save visible')
  assert(!(await disk())?.labour)
  await tap(save)
  const note='.labour-note[data-labour='+saved+']'
  await wait(note+'[data-status=saved]')
  assert.equal((await disk()).labour,saved)
  assert.equal((await disk()).found.filter(x=>x==='canal').length,1)
  const lines=await page.locator(note+' q').allTextContents()
  const both=['發河南諸郡男女百餘萬，開通濟渠','往江南採木，造龍舟']
  if(accept==='makers'||accept==='both'&&ship)both.reverse()
  assert.deepEqual(lines,both)
  await page.locator(note).evaluate(b=>b.scrollIntoView({block:'center'}))
  await snap('09-note')
  await tap('.tale-language')
  await wait('.tale[lang="'+(en?'zh-Hans':'en')+'"] '+note)
  assert.deepEqual(await page.locator(note+' q').allTextContents(),both)
  await page.locator(note).evaluate(b=>b.scrollIntoView({block:'center'}))
  await snap('10-switch')
  await tap('#sheet .close')
  if(flat){
    await page.reload()
    await wait('.canal-entry')
    await tap('#sheet .close')
  }
  await tap('#book')
  await tap('[data-review=canal]')
  await wait(note+'[data-status=review]')
  assert.deepEqual(await page.locator(note+' q').allTextContents(),both)
  await snap('11-review')
  if(process.env.CONFLICT){
    assert(flat)
    const peer=await ctx.newPage()
    errors.push(diagnostics(peer))
    const startReading=async p=>{
      await p.goto(url)
      await p.waitForSelector('.tale[lang="'+lang+'"] .canal-entry')
      await tap('.canal-entry',p)
      await p.waitForSelector(sea)
    }
    await startReading(page);await startReading(peer)
    const edit=async(p,role)=>{
      await tap('[data-job=ship]',p)
      for(const k of timbers)await tap(part(k),p)
      await tap('[data-swap]',p)
      for(let i=0;i<3;i++)await tap('[data-flow]',p)
      await tap('[data-people='+role+']',p)
      await tap(save,p)
      assert.match(await p.innerText(save),/替换|Replace/)
    }
    await edit(page,'both')
    await edit(peer,'makers')
    assert.equal((await disk()).labour,saved)
    await tap(save,peer)
    await peer.waitForSelector('.labour-note[data-status=saved]')
    await tap(save)
    await wait('.labour-note[data-status=changed]')
    assert.equal((await disk()).labour,'ship-makers')
    await page.locator('.labour-note [role=status]').scrollIntoViewIfNeeded()
    await snap('12-stale')
    await startReading(page)
    await edit(page,'hands')
    await tap(save)
    await wait('.labour-note[data-status=saved]')
    assert.equal((await disk()).labour,'ship-hands')
    await peer.close()
  }
  assert.deepEqual(errors.flat(),[])
  assert.deepEqual(faults,[])
}finally{
  await writeFile(out+'/canal.json',JSON.stringify({width,height,mode,en,rows,errors:errors.flat(),faults,stability,picks},null,2)+'\n')
  await browser.close()
  server.close()
}
