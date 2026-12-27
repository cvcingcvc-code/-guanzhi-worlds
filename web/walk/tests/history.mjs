// Full UI run. No storage fixtures, unlock flags or privileged teleports.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/history')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const map=process.env.PLAY==='map',mode=map?'map':'3d',touch=width<900
const selected=(process.env.PICKS||'211').split('').map(Number)
const rows=[],bad=[]
await mkdir(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),acceptDownloads:true,reducedMotion:process.env.ANIMATE?'no-preference':'reduce'})
  if(process.env.PANELS==='1')await (await import('./panel-clock.mjs')).profilePanels(page,out)
  const errors=diagnostics(page)
  const tap=s=>touch?page.tap(s):page.click(s),wait=s=>page.waitForSelector(s)
  const stage=s=>wait('#sheet [data-page='+s+']')
  const cmd=name=>tap('[data-path='+name+']')
  const game=land=>wait('#game[data-scene='+land+'][data-view="'+mode+'"]')
  const sweep=process.env.SWEEP==='1'
  const resetScroll=()=>page.locator('#sheet').evaluate(el=>{el.scrollTop=0})
  const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const start=Date.now()
  const capture=async(name,full,width,height)=>{
    await frame()
    const info=await page.evaluate(()=>{
      const sheet=document.querySelector('#sheet'),e=sheet.open?sheet:document.body
      const buttons=sheet.open?[...sheet.querySelectorAll('button,a,input,select,summary')].filter(b=>b.offsetHeight&&b.getBoundingClientRect().height<43.9).map(b=>b.innerText?.slice(0,11)||b.id):[]
      return {overflow:Math.max(0,e.scrollWidth-e.clientWidth),scroll:Math.max(0,e.scrollHeight-e.clientHeight),buttons}
    })
    if(!process.env.NO_SHOTS)await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
    if(full&&info.scroll>0){
      await page.locator('#sheet').evaluate(el=>{el.scrollTop=el.scrollHeight})
      await frame();await page.screenshot({path:out+'/'+name+'-more.jpg',quality:93});await resetScroll()
    }
    console.log((Date.now()-start)/1000,name,info.overflow,info.scroll,info.buttons)
    const sample={name,width,height,mode,...info}
    if(info.overflow>1||info.buttons.length)bad.push(sample)
    rows.push(sample)
  }
  const shot=async(name,full=false)=>{
    await capture(name,full,width,height)
    if(sweep&&['00-routes','01-home','letter-choice','terrace-choice','letter-compare','17-work'].includes(name)){
      for(const size of '1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320'.split(' ')){
        const [w,h]=size.split('x').map(Number)
        await page.setViewportSize({width:w,height:h})
        await resetScroll()
        await capture(w+'-'+name,false,w,h)
      }
      await page.setViewportSize({width,height});await resetScroll()
    }
  }
  const previous=async()=>{
    await tap('#book')
    await tap('.journal-title .route-link')
    await wait('.route-page')
    await tap('[data-do=history]')
    await stage('home')
  }
  const arrive=async id=>{
    await game('snow')
    await wait('#game[data-near="'+id+'"]')
    await page.waitForSelector('#route',{state:'hidden'})
    await wait('#lead[data-do=record-next]')
  }
  const open=async id=>{
    await arrive(id)
    await shot(id+'-arrive')
    if(!map){
      const beacon=page.locator('.beacon[data-pin="'+id+'"]')
      await page.waitForSelector('.beacon.near[data-pin="'+id+'"][data-label="执笔"]')
      assert.equal(await beacon.locator('small').textContent(),'执笔')
    }
    if(process.env.BEACON&&!map)await tap('.beacon.near[data-pin="'+id+'"]')
    else await tap('#act')
    await stage('activity')
    await wait('.h-stage[data-mode="'+(map?'paper':'3d')+'"]')
    await wait('.h-object:enabled')
  }
  const landing=!!process.env.FROM_HOME
  await page.goto(server.origin+'/?'+(landing?'':'route=history&')+(map?'mode=map':''))
  if(landing){
    await game('river')
    assert(!server.requests.some(r=>r.path.endsWith('paths.css')))
    await tap('#lead[data-home]')
    await wait('.route-page')
    await shot('00-routes')
    await tap('[data-do=history]')
  }
  await stage('home')
  await shot('01-home',true)
  await cmd('start')
  for(const [i,id] of ['drum','letter','terrace'].entries()){
    await open(id)
    await shot(id+'-start',true)
    assert(await page.isDisabled('[data-ink]'))
    if(!map&&i===0){
      const box=await page.locator('.h-object').boundingBox()
      const x=box.x+box.width*.5,y=box.y+box.height*.5
      await page.mouse.move(x,y);await page.mouse.down()
      await page.mouse.move(x+71,y+20,{steps:6});await page.mouse.up()
      await frame()
      assert.equal(await page.locator('.h-stage').getAttribute('data-level'),'0')
    }
    if(i===0)await tap('.h-object')
    if(i===1&&process.env.SKIP_MIDDLE){
      await page.focus('.h-tools input')
      await page.keyboard.press('End')
      await wait('.h-stage[data-level="2"]')
      assert(await page.isDisabled('[data-ink]'))
      assert.match(await page.innerText('.h-motion'),/尚未读到/)
      await shot('skipped')
      await tap('[data-play]')
      await wait('.h-stage[data-level="1"]')
    }else if(i===1){
      await tap('[data-play]')
      await frame()
      await shot('scroll-open')
      await tap('[data-play]')
    }
    if(i===2){
      await tap('.h-object')
      await page.focus('.h-tools input')
      for(let j=0;j<4;j++)await page.keyboard.press('ArrowRight')
      await wait('.h-stage[data-level="5"]')
      await shot('balance-half')
      await page.keyboard.press('End')
    }
    await wait('.h-stage[data-ready=true]')
    if(process.env.ANIMATE)await page.waitForTimeout(680)
    await tap('[data-voice="'+selected[i]+'"]')
    assert(!await page.isDisabled('[data-ink]'))
    const my=await page.innerText('.h-note')
    await shot(id+'-choice',true)
    if(process.env.SHORT==='1')await (await import('./compact-stage.mjs')).compactStage(page,id,out)
    await tap('[data-ink]')
    await stage('compare')
    assert.equal(await page.innerText('.h-my p'),my)
    await shot(id+'-compare',true)
    if(i===0&&process.env.REWRITE){
      await cmd('rewrite');await stage('activity');await wait('.h-object:enabled')
      await tap('[data-play]')
      await tap('[data-voice="'+((selected[0]+1)%3)+'"]')
      await tap('[data-ink]');await stage('compare')
      assert.notEqual(await page.innerText('.h-my p'),my)
    }
    if(i===1&&process.env.RESUME){
      await cmd('pause')
      await page.reload()
      await game('snow')
      if(landing)await previous()
      await stage('home')
      await shot('resume')
      await cmd('start')
      await game('snow')
      await wait('#game[data-near="'+id+'"]')
      if(!await page.locator('#sheet[open]').count()){
        await wait('#lead[data-do=record-next]');await tap('#lead')
      }
      await stage('compare')
      assert.equal(await page.innerText('.h-my p'),my)
    }
    await cmd('keep')
  }
  await stage('finish')
  await shot('16-finish')
  await page.fill('.h-line input','<img src=x>')
  await cmd('sign')
  assert(await page.locator('.h-line input').isVisible())
  assert.match(await page.textContent('#h-help'),/请选择|请选/)
  const line='谁还没有开口'
  await page.fill('.h-line input',line)
  await cmd('sign')
  await stage('work')
  assert.equal(await page.innerText('.h-own'),line)
  assert.equal(await page.locator('.h-refs details').count(),3)
  await shot('17-work',true)
  await tap('.h-refs details:nth-child(2) summary')
  await wait('.h-refs details[open] a')
  assert.match(await page.innerText('.h-refs details[open]'),/其除肉刑/)
  await shot('17-reference')
  await cmd('export')
  const image=await wait('#h-art img')
  const img=await image.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight,img.src.split(',')[1]]})
  assert.deepEqual(img.slice(0,2),[1080,1820])
  await writeFile(out+'/history.png',Buffer.from(img[2],'base64'))
  await shot('18-export')
  const [file]=await Promise.all([page.waitForEvent('download'),tap('#h-art a')])
  assert.match(file.suggestedFilename(),/手记\.png$/)
  await cmd('restart')
  await stage('home')
  await cmd('start')
  await arrive('drum')
  assert.match(await page.textContent('#lead'),/记录/)
  await previous()
  await cmd('saved')
  assert.equal(await page.innerText('.h-own'),line)
  await shot('19-archive')
  await writeFile(out+'/history.json',JSON.stringify({rows,bad,selected}))
  assert.deepEqual(errors,[])
  assert.deepEqual(bad,[])
  console.log('OK history route',mode,width,height,'three stops, source comparison, thought, export, restart, past work')
}catch(e){
  const page=browser.contexts()[0]?.pages()[0]
  if(page){
    console.log('ON ERROR',await page.locator('#game').evaluate(el=>[el.dataset.scene,el.dataset.dialog,el.dataset.near,el.dataset.view]),(await page.locator('body').innerText()).slice(-305))
    await page.screenshot({path:out+'/failure.jpg',quality:90})
  }
  throw e
}finally{await browser.close();server.close()}
