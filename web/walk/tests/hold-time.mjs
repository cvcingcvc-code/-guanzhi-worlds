// Delay game animation callbacks during a real timed hold. Chromium's
// input events and clocks run normally. Busy, frozen and hidden windows
// additionally skip interval callbacks. Keep this fault
// injection separate from banks.mjs and from device performance claims.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/hold-time')
const view=process.env.PLAY||'3d'
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))}),browser=await launch()
const report={engine:browser.version(),view,condition:'Delayed animation callbacks while holding, real input and clocks. Read positions from map in game.',rows:[]}
try{
 for(const kind of (process.env.CASES||'stick key blur cancel busy frozen hidden').split(' ')){
  const touch=kind!=='key'&&kind!=='blur',width=touch?390:1080,height=touch?844:710
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'})
  const errors=diagnostics(page),key='w'
  const session=await page.context().newCDPSession(page)
  page.setDefaultTimeout(85000)
  await page.addInitScript(kind=>{
    const next=requestAnimationFrame.bind(window),queue=[]
    const events=[]
    // Also cover one long busy frame and a gap so long that motion must
    // be capped. No clocks accelerated, no changes to the shipped app.
    const interval=window.setInterval.bind(window),clear=window.clearInterval.bind(window)
    let suppressed=0,started=0
    const live=new Set()
    window.setInterval=(fn,ms,...args)=>{
      const id=interval(()=>{
        if(deferred&&events[0]&&(kind==='frozen'||document.hidden||kind==='busy'&&performance.now()-events[0].at<895)){
          suppressed++
          return
        }
        fn(...args)
      },ms)
      if(deferred&&events[0]){started++;live.add(id)}
      return id
    }
    window.clearInterval=id=>{live.delete(id);clear(id)}
    let deferred=false,missed=0
    window.requestAnimationFrame=fn=>next(t=>{
      if(deferred){missed++;queue.push(fn)}else fn(t)
    })
    window.halt=async()=>{
      await new Promise(r=>next(r))
      deferred=true
      await new Promise(r=>next(r))
    }
    window.release=()=>{
      deferred=false
      while(queue.length)next(queue.shift())
      return {events,missed,suppressed,started,active:live.size}
    }
    for(const type of ['pointerdown','pointerup','pointercancel','keydown','keyup','blur']){
      window.addEventListener(type,e=>{
        if(!deferred||type==='blur'&&e.target!==window||type.startsWith('key')&&e.code!=='KeyW')return
        events.push({type,at:performance.now(),sent:e.timeStamp})
      },true)
    }
  },kind)
  await page.goto(server.origin+'/?scene=river'+(view==='map'?'&mode=map':''))
  await page.waitForSelector('#game[data-view="'+view+'"][data-near=boat]')
  if(view==='3d')await page.waitForSelector('#vista[data-egret=west]')
  const r=touch?await page.locator('#stick').boundingBox():null
  const span=touch?r.width*.286*.343:0
  const point=touch?{x:r.x+r.width/2+span*Math.sin(.343),y:r.y+r.height/2-span*Math.cos(.343),id:1}:null
  const dispatch=(type,touchPoints=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  await page.evaluate(()=>window.halt())
  if(touch)await dispatch('touchStart',[point])
  else await page.keyboard.down(key)
  const interrupted=['blur','cancel','hidden'].includes(kind)
  await page.waitForTimeout(touch?interrupted?650:1940:interrupted?482:746)
  if(kind==='hidden'){
    await page.evaluate(async()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true})
      document.dispatchEvent(new Event('visibilitychange'))
      if(document.querySelector('#stick.held'))window.retainedInput=true
      // The client should have cancelled its own timer by now. Verify
      // the background suppression independently with a sentinel timer.
      const guard=setInterval(()=>{window.retainedInput=true},54)
      await new Promise(r=>setTimeout(r,250))
      clearInterval(guard)
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.waitForTimeout(560)
    await dispatch('touchEnd')
  }else if(kind==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  else if(touch)await dispatch(kind==='cancel'?'touchCancel':'touchEnd')
  else await page.keyboard.up(key)
  if(interrupted)await page.waitForTimeout(655)
  if(kind==='blur')await page.keyboard.up(key)
  const {events,missed,suppressed,started,active,retained}=await page.evaluate(()=>({...window.release(),retained:!!window.retainedInput}))
  const event=(type)=>events.find(q=>q.type===type)
  const on=event(touch?'pointerdown':'keydown')
  const off=event(kind==='blur'?'blur':kind==='cancel'?'pointercancel':touch?'pointerup':'keyup')
  assert(on&&off&&missed>0,'hold actually crosses unavailable animation frames')
  const held=off.at-on.at
  const atlas='#head [data-do=atlas]'
  if(touch)await page.tap(atlas)
  else await page.click(atlas)
  const pos=await page.locator('#sheet .walker').evaluate(n=>({x:parseFloat(n.style.left)/2-25,z:parseFloat(n.style.top)/2-25}))
  const metres=Math.hypot(pos.x+6.86,pos.z-12.9)
  const distance=Math.hypot(pos.x+4.87,pos.z-10.965)
  // The west quay bounds lateral travel at x = -5.52. A diagonal
  // push continues along z after contact. Check both axes and the norm.
  const walk=((kind==='frozen'?.38/.343:held*.001)-.035)*3.15*(touch?.343:1)
  const angle=(view==='map'?0:.444)+(touch?.343:0)
  const target={x:Math.min(-5.52,-6.86+walk*Math.sin(angle)),z:12.9-walk*Math.cos(angle)}
  const expected=Math.hypot(target.x+6.86,target.z-12.9)
  const west=await page.getAttribute('#vista','data-egret')
  const flags=[]
  if(['frozen','busy','hidden'].includes(kind)&&!suppressed)flags.push('missing delay')
  if(!started||active)flags.push('timer lifetime')
  if(retained)flags.push('held while hidden')
  if(kind==='frozen'&&metres>1.2)flags.push('jump after stall')
  if(kind==='hidden'&&(metres<.30||metres>.76))flags.push('stale movement on return')
  if(['busy','stick'].includes(kind)&&distance>=1.68)flags.push('short of the west post')
  if(touch&&view==='3d'&&west!=='west')flags.push('startled at walking pace')
  if(kind!=='hidden'&&Math.max(Math.abs(metres-expected),Math.hypot(pos.x-target.x,pos.z-target.z))>(touch?.14:.26))flags.push('motion duration')
  if(await page.locator('#stick.held').count())flags.push('stick held')
  report.rows.push({kind,width,held,events,missed,suppressed,started,active,retained,metres,distance,walk:kind==='hidden'?null:walk,expected:kind==='hidden'?[.30,.76]:expected,target:kind==='hidden'?null:target,pos,west,flags,errors})
  console.log(kind,Math.round(held),metres.toFixed(2),kind==='hidden'?'until hidden':expected.toFixed(2),distance.toFixed(2),flags)
  await page.screenshot({path:out+'/'+kind+'.jpg',quality:93})
  await page.close()
  assert.deepEqual(errors,[])
 }
 assert(report.rows.every(r=>r.flags.length===0),'preserve gentle movement and release')
}finally{
 await writeFile(out+'/hold.json',JSON.stringify(report,null,2)+'\n')
 await browser.close();server.close()
}
