// A real same-origin parent and a second port. No calls into player internals.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/handoff')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const mode=process.env.PLAY||'map',ns='guanzhi.walk.v1'
const foreign=await local({directory})
const files=new Map([['/guide-test.html',`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="./seal.svg">
<style>body{margin:0}main{height:100dvh}</style><main></main>
<script type="module">
import {mountWalk} from './embed.js'
window.events=[];window.wire=[];window.done=[]
window.addEventListener('message',e=>{if(e.data?.ns==='${ns}')window.wire.push(e.data)})
const cross=location.search.includes('other')
const url=(cross?'${foreign.origin}':'')+'/index.html?scene=river${mode==='map'?'&mode=map':''}'
const host=document.querySelector('main')
window.api=mountWalk(host,{url,onComplete:id=>done.push(id),onEvent:e=>events.push(e)})
window.rejects=['bad','river','<bad>','unknown'].map(route=>api.route(route))
window.valid=api.present({route:'family',lens:'effort',lang:'en',audience:'school'})
api.pause()
window.features=api.discover()
</script></html>`]])
const server=await local({directory,files})
const browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900
const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
page.setDefaultTimeout(49000)
const f=page.frameLocator('iframe'),errors=diagnostics(page)
const wait=s=>f.locator(s).first().waitFor()
const tap=s=>touch?f.locator(s).tap():f.locator(s).click()
const call=(name,value)=>page.evaluate(([name,value])=>window.api[name](value),[name,value])
const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:92})
const timing=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
const samples=[],failures=[]
const show=async(name,offer)=>{
  assert.deepEqual(await call('present',offer),{ok:true})
  await wait('.host-brief[data-audience="'+offer.audience+'"][lang="'+offer.lang+'"]')
  await timing();await shot(name)
}
const opened=async marker=>{await tap('[data-enter]');await wait(marker)}
try{
  if(process.env.HOLD_MODEL){
    assert.equal(mode,'3d')
    let release
    const blocked=new Promise(resolve=>{release=resolve})
    await page.route('**/art/boat.bin',async route=>{
      await blocked
      await route.continue().catch(()=>{})
    },{times:1})
    const req=page.waitForRequest('**/art/boat.bin')
    await page.goto(server.origin+'/guide-test.html',{waitUntil:'domcontentloaded'})
    await req
    try{
      const early=await page.evaluate(()=>window.features)
      console.log('Contract while model is withheld',early.ok,early.reason||early.features.contract)
      await shot('waiting')
      assert.equal(early.ok,true)
      assert.equal(await f.locator('#game').getAttribute('data-view'),'loading')
      assert.equal(await f.locator('#sheet[open]').count(),0)
      assert.deepEqual(await page.evaluate(()=>wire),[{ns,type:'capabilities',contract:'guanzhi.walk/1.1'}])
    }finally{release()}
  }else await page.goto(server.origin+'/guide-test.html')
  await wait('#sheet[inert] .host-brief[lang=en]')
  assert.deepEqual(await page.evaluate(()=>[rejects,valid]),[[false,false,false,false],{ok:true}])
  const initial=await page.evaluate(()=>window.features)
  assert.equal(initial.ok,true,initial.reason);assert.equal(initial.features.reportByDefault,false)
  assert.deepEqual(initial.features.routes,['snow-bell','history','family'])
  // The controller may answer before the stage. Both messages must occur
  // exactly once and neither may disclose session data.
  assert.deepEqual(await page.evaluate(()=>wire.slice().sort((a,b)=>a.type.localeCompare(b.type))),[{ns,type:'available'},{ns,type:'capabilities',contract:'guanzhi.walk/1.1'}])
  assert.deepEqual(await page.evaluate(()=>[events,done]),[[],[]])
  assert.match(await f.locator('.host-brief').innerText(),/in Chinese/)
  assert.match(await f.locator('.brief-task').innerText(),/pairs/)
  await shot('paused')
  const pos=await f.locator('[data-lang]').boundingBox()
  if(pos.y+pos.height<height){
    await page.mouse.click(pos.x+pos.width/2,pos.y+pos.height/2)
    await wait('.host-brief[lang=en]')
  }
  await call('resume')
  await wait('#sheet:not([inert])')
  for(const [offer,reason] of [
      [{route:'history',prompt:'do not relay'},'fields'],[{route:'family',lens:'bad'},'lens'],
      [{route:'history',story:'boat'},'one-target'],[{stop:'nowhere'},'destination'],
      [{scene:'snow',lang:'jp'},'language'],[{theme:'choice',audience:'child'},'audience']]){
    assert.deepEqual(await call('present',offer),{ok:false,reason})
  }
  await page.evaluate(()=>window.api.frame.contentWindow.postMessage({ns:'guanzhi.walk.v1',type:'present',offer:{route:'family',lens:'gift',html:'<img>'}},location.origin))
  await timing()
  assert.equal(await f.locator('.host-brief[lang=en]').count(),1)
  await shot('en')
  if(process.env.SWEEP){
    for(const size of '1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320'.split(' ')){
      const [w,h]=size.split('x').map(Number)
      await page.setViewportSize({width:w,height:h})
      await timing()
      await f.locator('#sheet').evaluate(el=>el.scrollTop=0)
      await shot(w+'-en')
      const data=await f.locator('#sheet').evaluate(s=>{
        const close=s.querySelector('.close').getBoundingClientRect()
        const bad=[...s.querySelectorAll('button:not(.close),a')].filter(n=>{
          const b=n.getBoundingClientRect()
          return b.width<44||b.height<44||b.right>close.left&&b.top<close.bottom
        }).map(n=>n.innerText)
        return {over:s.scrollWidth-s.clientWidth,scroll:s.scrollHeight-s.clientHeight,bad}
      })
      const row={w,h,...data}
      samples.push(row);console.log(w,data.scroll,data.over,data.bad)
      if(data.bad.length||data.over>1)failures.push(row)
    }
    await page.setViewportSize({width,height})
  }
  await tap('[data-lang]');await wait('.host-brief[lang=zh]')
  await shot('zh')
  await opened('.f-route[data-viewpoint=effort]')
  await shot('family')
  await call('route','history');await wait('[data-path=start]')
  await show('pair',{theme:'listening',lang:'en',audience:'guest'})
  await opened('.theme-pair')
  await show('story',{story:'boat',lang:'zh',audience:'parent'})
  await opened('.choices')
  assert.match(await f.locator('#heading').innerText(),/雪夜访戴/)
  await show('scene',{scene:'snow',lang:'en',audience:'public'})
  await opened('#game[data-scene=snow][data-view="'+mode+'"]')
  await show('stop',{stop:'drum',lang:'zh',audience:'curator'})
  await opened('#game[data-near=drum]')
  await f.locator('#route').waitFor({state:'hidden'})
  assert.equal(await f.locator('#sheet[open]').count(),0)
  await shot('arrive')
  assert.deepEqual(await page.evaluate(()=>[events,done]),[[],[]])
  assert.equal(await call('setCompletionReporting',true),true)
  await show('gift',{route:'family',lens:'gift',lang:'en',audience:'parent'})
  await opened('.f-route[data-viewpoint=gift]')
  if(!process.env.FAST){
    await tap('[data-family=begin]')
    for(const id of ['letter','tea','terrace']){
      await wait('#game[data-near='+id+']')
      await wait('#lead[data-do=record-next]')
      await tap('#act')
      await wait('.h-object:enabled')
      if(id==='tea')await tap('[data-open]')
      else if(id==='letter')await tap('[data-token="1"]')
      else{
        const order=['一年','二年','三年']
        for(let i=0;i<3;i++){
          const sorted=await f.locator('[data-token]').allTextContents()
          const n=sorted.indexOf(order[i])
          if(i!==n){await tap('[data-token="'+n+'"]');await tap('[data-token="'+i+'"]')}
        }
      }
      await tap('[data-gift="1"]');await tap('[data-seal]')
      await tap('[data-family=accept]')
    }
    await f.locator('.h-line input').fill('愿日后同读一卷')
    assert.deepEqual(await page.evaluate(()=>done),[])
    await tap('[data-family=save]');await page.waitForFunction(()=>done.length)
    await shot('done')
    assert.deepEqual(await page.evaluate(()=>done),['family'])
    assert.deepEqual(await page.evaluate(()=>events),[])
    assert.deepEqual(await page.evaluate(()=>wire.filter(x=>x.type==='finished')),[{ns,type:'finished',id:'family'}])
    assert.equal(await call('setCompletionReporting',false),true)
    await call('route','family');await wait('[data-family=saved]')
    await tap('[data-family=saved]')
    await wait('.h-own')
    assert.deepEqual(await page.evaluate(()=>done),['family'])
  }
  const payload=await page.evaluate(()=>window.wire)
  assert(!/scene|count|ink:|愿日后|coordinates|data:image|gift|effort|prompt|audience|do not relay|verse/.test(JSON.stringify(payload)))
  for(const event of payload)assert(['finished','available','capabilities'].includes(event.type))
  await call('destroy')
  assert.deepEqual(await call('present',{route:'family'}),{ok:false,reason:'destroyed'})
  assert.equal(await page.locator('iframe').count(),0)
  await page.goto(server.origin+'/guide-test.html?other')
  await wait('#game[data-view="'+mode+'"]')
  assert.deepEqual(await page.evaluate(()=>[events,done,wire,valid]),[[],[],[],{ok:false,reason:'origin'}])
  assert.deepEqual(await page.evaluate(()=>features),{ok:false,reason:'origin'})
  assert.equal(await call('setCompletionReporting',true),false)
  assert.equal(await f.locator('#sheet[open],#game[inert]').count(),0)
  await writeFile(out+'/handoff.json',JSON.stringify({mode,features:initial.features,payload,samples,failures,errors}))
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[])
  console.log('OK embedded offer, discover, pause, languages, audiences, no raw input, same-origin, completion opt-in',mode,payload.length)
}catch(e){
  await shot('fail').catch(()=>{})
  console.log(errors,await page.evaluate(()=>window.wire).catch(()=>[]))
  throw e
}finally{await browser.close();server.close();foreign.close()}
