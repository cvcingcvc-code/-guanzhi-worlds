/** Inspect the actual packaged mural over a private HTTP loopback, never a published site. */
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {basename,dirname,join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {cpus,platform,release} from 'node:os'
import {local,launch,diagnostics} from '../tests/serve.mjs'

const [source,output,...modes]=process.argv.slice(2)
assert.ok(source && output)
const directory=resolve(source),prefix='/'+basename(directory)+'/'
const sha=b=>createHash('sha256').update(b).digest('hex')
const index=await readFile(join(directory,'manifest.json'))
const files=JSON.parse(index), models={}
assert.ok(files['mural.js'] && files['outside.html'] && files['folio.js'])
for (const [name,{bytes,sha256}] of Object.entries(files)) {
  const b=await readFile(join(directory,name))
  assert.equal(bytes,b.length)
  assert.equal(sha(b),sha256)
  if (!name.endsWith('.glb')) continue
  const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const {mural,counts}=doc.scenes[0].extras
  if (mural) models[basename(name,'.glb')]={bytes,triangles:counts.triangles,parts:mural.motion.length,frames:mural.trail.length}
}
assert.ok(models.pond)
await mkdir(output)
const server=await local({directory:dirname(directory)})
const browser=await launch()
const path=server.origin+prefix
const data={started:new Date().toISOString(),browser:browser.version(),node:process.version,cpu:cpus()[0].model,
  platform:[platform(),release()],manifest:sha(index),models,checks:{}}
const compact={width:640,height:360}
const wide={width:1440,height:900}
const narrow={width:390,height:844}
const landmarks={
  pond:[84,186], bloom:[52,118], river:[89,172], procession:[93,151], revel:[128,177], dusk:[46,77,168]
}
const supports=key=>modes.length?modes.includes(key):['desktop','touch','fallback','recovery'].includes(key)
const report=()=>writeFile(join(output,'tests.json'),JSON.stringify(data,null,2)+'\n')
const wait=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
const state=page=>page.evaluate(()=>window.dh.inspect())

async function check(key,viewport,options={}) {
  if(!supports(key)) return
  const settings={viewport,reducedMotion:'reduce',...options}
  const page=await browser.newPage(settings)
  const errors=diagnostics(page),external=[]
  const start=server.requests.length
  const evidence={settings,screenshots:{},samples:[]}
  page.setDefaultTimeout(240000)
  page.on('request',r=>{if(!r.url().startsWith(path) && !/^(blob:|data:)/.test(r.url())) external.push(r.url())})
  page.on('console',e=>{if(e.type()==='error') console.error(e.text().slice(0,2400))})
  const snap=async label=>{
    evidence.screenshots[label]=sha(await page.screenshot({animations:'disabled',path:join(output,label+'.png')}))
  }
  const valid=async expected=>{
    await page.waitForFunction(()=>['failed','closed'].includes(window.dh.inspect().phase) || window.dh.inspect().settled)
    const s=await state(page)
    assert.equal(s.phase,'ready',JSON.stringify({s,errors}))
    assert.equal(s.shot,expected)
    assert.equal(s.triangles,models[expected].triangles)
    assert.equal(s.bytes,models[expected].bytes)
    assert.ok(s.geometries && (s.motion || s.pathTracks) && s.draws && s.frame>=1)
    return s
  }
  const layout=async()=>{
    const result=await page.evaluate(()=>{
      const shell=document.getElementById('mural')
      const screen=document.getElementById('world').getBoundingClientRect()
      const buttons=[...shell.querySelectorAll('button,a,input')].filter(b=>b.getClientRects().length && getComputedStyle(b).visibility==='visible')
      const bounds=buttons.map(b=>b.getBoundingClientRect())
      const clipped=[],overlapping=[],overflowing=[]
      const name=i=>buttons[i].id||buttons[i].dataset.key
      bounds.forEach((r,i)=>{
        if(r.x<-.5 || r.right>innerWidth+.5 || r.y<-.5 || r.bottom>innerHeight+.5) clipped.push(name(i))
        if(buttons[i].matches('button,a') && buttons[i].scrollWidth>buttons[i].clientWidth+1)
          overflowing.push(name(i))
        for(let j=i+1;j<bounds.length;j++) {
          const q=bounds[j]
          if(Math.min(q.right,r.right)-Math.max(q.x,r.x)>1 && Math.min(q.bottom,r.bottom)-Math.max(q.y,r.y)>1)
            overlapping.push([name(i),name(j)])
        }
      })
      return {width:innerWidth,height:innerHeight,box:[screen.width,screen.height],clipped,overlapping,overflowing}
    })
    assert.deepEqual(result.box,[result.width,result.height])
    assert.deepEqual(result.clipped,[],JSON.stringify(result))
    assert.deepEqual(result.overlapping,[],JSON.stringify(result))
    assert.deepEqual(result.overflowing,[],JSON.stringify(result))
    return result
  }
  try {
    await page.addInitScript(fallback=>{
      if (fallback) {
        const context=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args) {
          return type==='webgl2'?null:context.call(this,type,...args)
        }
      }
      window.framesRead=[]
      window.addEventListener('dh:ready',e=>{
        const submit=performance.now()
        const canvas=document.querySelector('canvas')
        const gl=canvas.getContext('webgl2')
        const center=new Uint8Array(4)
        gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,center)
        const stamp=performance.now()
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        window.framesRead.push({shot:e.detail,submitMs:submit,readyMs:stamp,center:[...center],
          error:gl.getError(),driver:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)})
      })
    },key==='fallback')
    if(key==='recovery') server.missing.add(prefix+'assets/pond.glb')
    const initial=/^(sample|portrait|score|upright)-/.test(key)?key.split('-')[1]:'pond'
    await page.goto(path+(initial==='pond'?'':'?shot='+initial))
    await page.evaluate(async()=>{window.dh=await import('./mural.js');await document.fonts.ready})
    if(key==='fallback' || key==='recovery') {
      await page.waitForSelector('#mural[data-phase=failed]')
      await page.locator('#cover').evaluate(img=>img.decode())
      await snap(key)
      if(key==='fallback') {
        evidence.sizes=[]
        for (const width of [320,390,640,768,844,1120,1440]) {
          await page.setViewportSize({width,height:width===640?360:844})
          await wait(page)
          evidence.sizes.push(await layout())
          if([320,640,1440].includes(width)) await snap('fallback-'+width)
        }
        for (const id of Object.keys(models)) {
          await page.click('#chapters [data-key="'+id+'"]')
          await page.waitForSelector('#mural[data-phase=failed]')
          await page.locator('#cover').evaluate(img=>img.decode())
          assert.equal((await state(page)).shot,id)
        }
        assert.equal(server.requests.slice(start).filter(r=>r.path.endsWith('.glb')).length,0)
        await page.click('#outside')
        await page.waitForSelector('#exhibit[data-phase=failed]')
        await page.click('.wordmark')
        await page.waitForSelector('#mural[data-phase=failed]')
        await page.evaluate(async()=>{window.dh=await import('./mural.js')})
      } else {
        server.missing.clear()
        await page.click('#retry')
        evidence.retry=await valid(initial)
        await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
        await page.waitForSelector('#mural[data-phase=failed]')
        await page.click('#retry')
        evidence.restored=await valid(initial)
      }
    } else {
      evidence.initial=await valid(initial)
      evidence.layout=await layout()
      const assets=server.requests.slice(start)
      assert.equal(assets.filter(r=>r.path.endsWith('.glb')).length,1)
      assert.ok(assets.every(r=>!r.path.includes('folio.') && !r.path.includes('outside.')))
      evidence.payload=assets.reduce((sum,r)=>sum+r.size,0)
      evidence.transfer=await page.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
        .reduce((sum,i)=>sum+i.transferSize,0))
      await snap(key)
      if (key.startsWith('score-') || key.startsWith('upright-')) {
        await page.click('#clean')
        assert.ok((await state(page)).hidden)
        for(const frame of landmarks[initial]) {
          // Follow the real input path. Its one-thousand divisions correspond
          // to the nearest fraction of a frame on these short scenes.
          const step=Math.round((frame-1)/(models[initial].frames-1)*1000)
          await page.locator('#route').evaluate((r,v)=>{
            r.value=String(v)
            r.dispatchEvent(new Event('input',{bubbles:true}))
          },step)
          await page.waitForFunction(n=>Math.abs(window.dh.inspect().frame-n)<.2,frame)
          await wait(page)
          const pose=await state(page)
          assert.ok(!pose.walking && !pose.alive)
          assert.equal(pose.pathSeconds,step/1000*pose.seconds)
          if (initial==='revel') assert.equal(pose.poseSeconds,pose.pathSeconds)
          evidence.samples.push(pose)
          await snap(key+'-'+frame)
        }
      }
      if(key==='typeset') {
        // Opening the guide pauses actual rendering while leaving the
        // controls in place. Measure the layout at the responsive breakpoints.
        await page.click('#help')
        await page.waitForSelector('dialog[open]')
        evidence.sizes=[]
        for(const width of [320,360,370,390,412,549,550,640,768,770,771,900,971,1024,1150,1151,1280,1440,1920]) {
          await page.setViewportSize({width,height:844})
          evidence.sizes.push(await layout())
        }
        for(const width of [568,626,627,640,736,768,812,844,932]) {
          await page.setViewportSize({width,height:360})
          evidence.sizes.push(await layout())
        }
      }
      if(key==='desktop') {
        await page.locator('canvas').focus()
        await page.keyboard.press('ArrowUp')
        await page.keyboard.press('ArrowRight')
        await page.keyboard.press('=')
        await wait(page)
        evidence.keyed=await state(page)
        assert.ok(evidence.keyed.position.at>evidence.initial.position.at &&
          evidence.keyed.position.pan>0 && evidence.keyed.position.zoom>1)
        assert.equal(evidence.keyed.pathSeconds,evidence.keyed.position.at*evidence.keyed.seconds)
        assert.equal(evidence.keyed.poseSeconds,evidence.initial.poseSeconds)
        assert.ok(Number.isFinite(evidence.keyed.position.anchor))
        assert.notDeepEqual(evidence.keyed.eye,evidence.initial.eye)
        await page.keyboard.press('Home')
        await wait(page)
        evidence.home=await state(page)
        assert.equal(evidence.home.frame,1)
        assert.deepEqual(evidence.home.position,{at:0,pan:0,zoom:1})
        if(evidence.initial.frame===1) assert.deepEqual(evidence.home.eye,evidence.initial.eye)
        await page.mouse.move(400,320)
        await page.mouse.wheel(0,315)
        await page.waitForFunction(()=>window.dh.inspect().position.at>.1)
        await page.click('#cruise')
        await page.waitForFunction(()=>window.dh.inspect().position.at>.19)
        await page.click('#cruise')
        assert.ok(!(await state(page)).walking)
        await page.click('#wind')
        await page.waitForFunction(()=>window.dh.inspect().time>.08)
        await page.click('#wind')
        evidence.paused=await state(page)
        assert.ok(!evidence.paused.alive)
        await page.click('#clean')
        assert.ok((await state(page)).hidden)
        await snap('immersive')
        await page.keyboard.press('h')
        assert.ok(!(await state(page)).hidden)
        await page.click('#help')
        await page.waitForSelector('dialog[open]')
        await page.keyboard.press('Escape')
        await page.click('#help')
        await page.click('#fromFirst')
        evidence.fromFirst=await valid(Object.keys(models)[0])
        assert.ok(evidence.fromFirst.walking)
        await page.click('#cruise')
        assert.ok(!(await state(page)).walking)
        for (const id of [...Object.keys(models).filter(id=>id!==initial),initial]) {
          await page.click('#chapters [data-key="'+id+'"]')
          evidence.samples.push(await valid(id))
          await snap('view-'+id)
        }
        const back=await state(page)
        for(const prop of ['geometries','textures','triangles','bytes']) assert.equal(back[prop],evidence.initial[prop],prop)
        await page.evaluate(()=>{
          const buttons=document.querySelectorAll('#chapters button')
          if(buttons.length>1) {buttons[1].click();buttons[0].click()}
        })
        evidence.afterInterrupt=await valid(initial)
      }
      if(key==='touch') {
        assert.ok(await page.locator('#swipe').isVisible())
        const client=await page.context().newCDPSession(page)
        const send=(type,...points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],i)=>({id:i+1,x,y}))})
        await send('touchStart',[200,520])
        await send('touchMove',[113,375])
        await send('touchEnd')
        await send('touchStart',[120,400],[250,400])
        await send('touchMove',[95,400],[290,400])
        await send('touchEnd')
        await wait(page)
        evidence.gestures=await state(page)
        assert.ok(Number.isFinite(evidence.gestures.position.anchor))
        const {at,pan,zoom}=evidence.gestures.position
        assert.ok(at>evidence.initial.position.at+.1 && pan>.3 && zoom>1.1)
        assert.ok(!(await page.locator('#swipe').isVisible()))
        await page.locator('#clean').tap()
        assert.ok((await state(page)).hidden)
        await page.touchscreen.tap(145,400)
        assert.ok(!(await state(page)).hidden)
        if(Object.keys(models).length>1) {
          const id=Object.keys(models).find(v=>v!==initial)
          await page.locator('#chapters [data-key="'+id+'"]').tap()
          evidence.touchNext=await valid(id)
        }
      }
    }
    evidence.readback=await page.evaluate(()=>window.framesRead)
    assert.ok(evidence.readback.every(row=>row.error===0))
    evidence.end=await page.evaluate(()=>{
      window.dh.destroy()
      window.dh.destroy()
      return {...window.dh.inspect(),canvases:document.querySelectorAll('canvas').length}
    })
    assert.equal(evidence.end.phase,'closed')
    for (const prop of ['geometries','textures','bytes','triangles','canvases']) assert.equal(evidence.end[prop],0,prop)
    assert.deepEqual(external,[])
    if(key==='recovery') {
      assert.equal(errors.filter(e=>e.includes('404')).length,1)
      assert.deepEqual(errors.filter(e=>!e.includes('404')),[])
    } else assert.deepEqual(errors,[])
    evidence.requests=server.requests.slice(start)
    data.checks[key]=evidence
    await report()
    console.log('OK',key,evidence.payload??0,'bytes')
  } catch (error) {
    console.error(key,errors,external)
    await snap(key+'-failed').catch(()=>{})
    throw error
  } finally {server.missing.clear();await page.close()}
}
try {
  await check('sample',compact)
  for (const name of Object.keys(models)) await check('sample-'+name,compact)
  for (const name of Object.keys(models)) await check('portrait-'+name,narrow,{isMobile:true,hasTouch:true})
  for (const name of Object.keys(models).filter(k=>landmarks[k])) {
    await check('score-'+name,compact)
    await check('upright-'+name,narrow,{isMobile:true,hasTouch:true})
  }
  await check('fallback',narrow)
  await check('typeset',narrow)
  await check('desktop',wide)
  await check('touch',narrow,{deviceScaleFactor:2,isMobile:true,hasTouch:true})
  await check('recovery',compact)
  assert.ok(Object.keys(data.checks).length)
  data.ended=new Date().toISOString()
  await report()
} finally {await browser.close();server.close()}
