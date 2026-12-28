/** Browser tests against files in a subdirectory on a transient loopback-only HTTP server. */
import assert from 'node:assert/strict'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {join, dirname, basename, resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {local, launch, diagnostics} from '../tests/serve.mjs'

const [source, dest, ...subset] = process.argv.slice(2)
assert.ok(source && dest, 'Provide the site directory and an unused results directory')
const site = resolve(source)
const prefix = '/'+basename(site)+'/'
const manifest = JSON.parse(await readFile(join(site,'manifest.json'),'utf8'))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
for (const [key,value] of Object.entries(manifest)) {
  const bytes = await readFile(join(site,key))
  assert.equal(bytes.length,value.bytes)
  assert.equal(sha(bytes),value.sha256)
}
await mkdir(dest, {recursive:false})
const server = await local({directory:dirname(site),csp:"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'"})
const browser = await launch()
const url = server.origin+prefix
const entry = url+(manifest['outside.html']?'outside.html':'')
const info = {browser:browser.version(),driver:'Chromium headless, ANGLE SwiftShader',prefix,
  script:manifest['folio.js'].sha256,assets:sha(await readFile(join(site,'manifest.json'))),checks:{}}
const inspect = page=>page.evaluate(async()=>(await import('./folio.js')).inspect())
async function phase(page, state='ready') {
  if (state==='failed') return page.waitForSelector('#exhibit[data-phase="failed"]')
  const node=await page.waitForSelector('#exhibit:is([data-phase=ready],[data-phase=failed])')
  assert.equal(await node.getAttribute('data-phase'),state)
}
const nextFrame = (page, time=2)=>page.evaluate(n=>new Promise(resolve=>{
  const step = ()=>--n ? requestAnimationFrame(step) : resolve()
  requestAnimationFrame(step)
}),time)
const click = (page,id)=>page.locator(id).click()
async function shot(page,key) {
  await click(page,'#shots [data-key="'+key+'"]')
  await phase(page)
  const stat = await inspect(page)
  assert.equal(stat.key,key)
  assert.ok(stat.triangles>0 && stat.geometries>0 && stat.frames>0)
  return stat
}
async function capture(page,name) {
  await nextFrame(page)
  if ((await page.locator('#exhibit').getAttribute('data-kind'))==='study') {
    const state=await inspect(page)
    if (state.phase==='ready' && state.pose.zoom===0) {
      const boxes=state.bounds.filter(Boolean)
      assert.ok(boxes.length && boxes.flat().every(v=>v>=.04 && v<=.96),name+' clipped')
      if (state.pose.split===1 && state.pose.layer<0 && state.pose.x===0 && state.bounds.length===8) {
        const screen=await page.locator('#screen').boundingBox()
        const button=await page.locator('#fullscreen').boundingBox()
        if(button) {
          const [l,t,r,b]=state.bounds[2]
          assert.ok(screen.x+l*screen.width>=button.x+button.width || screen.x+r*screen.width<=button.x ||
            screen.y+t*screen.height>=button.y+button.height || screen.y+b*screen.height<=button.y,
            name+' window covers screen')
        }
      }
    }
  }
  const bytes = await page.screenshot({path:join(dest,name+'.png'),fullPage:true, animations:'disabled'})
  return sha(bytes)
}
async function check(name, options, run) {
  if (subset.length && !subset.includes(name)) return
  const page = await browser.newPage({viewport:{width:1440,height:900},...options})
  const errors = diagnostics(page)
  page.setDefaultTimeout(180000)
  const outside = []
  const start = server.requests.length
  page.on('request',request=>{
    const u = request.url()
    if (!u.startsWith(url) && !/^(blob:|data:)/.test(u)) outside.push(u)
  })
  try {
    const result = await run(page)
    if (name==='recovery') {
      assert.equal(errors.filter(s=>s.includes('404')).length,1)
      assert.deepEqual(errors.filter(s=>!s.includes('404')),[])
    } else assert.deepEqual(errors,[])
    assert.deepEqual(outside,[])
    const requests = server.requests.slice(start)
    info.checks[name] = {result,requests}
    await writeFile(join(dest,'test.json'),JSON.stringify(info,null,2)+'\n')
    console.log('OK', name, requests.length,'local requests')
  } catch (error) {
    console.error(name, String(error), errors, outside)
    await capture(page,name+'-failed').catch(()=>{})
    throw error
  } finally {await page.close()}
}
async function start(page, query='') {
  await page.goto(entry+query)
  await phase(page)
  await page.evaluate(async()=>{ window.viewerTest=await import('./folio.js') })
  await page.evaluate(()=>document.fonts.ready)
  await nextFrame(page)
  const report = await page.evaluate(()=>{
    const canvas=document.querySelector('canvas')
    const gl=canvas.getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const res=performance.getEntriesByType('resource')
    const glbs=res.filter(r=>r.name.endsWith('.glb'))
    return {width:innerWidth, height:innerHeight, dpr:devicePixelRatio, driver:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      firstReadyMs:Math.round(performance.now()), entries:res.map(r=>({file:new URL(r.name).pathname,body:r.encodedBodySize,wire:r.transferSize})),
      models:glbs.length,wire:[...res,...performance.getEntriesByType('navigation')].reduce((a,b)=>a+b.transferSize,0)}
  })
  assert.equal(report.models,1)
  return report
}
async function layout(page) {
  const metrics = await page.evaluate(()=>{
    const rect = selector=>{
      const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
      return [x,y,width,height]
    }
    const canvas = document.querySelector('canvas')
    return {width:innerWidth, scroll:document.documentElement.scrollWidth, screen:rect('#screen'),panel:rect('aside'),strip:rect('#shots'),
      overflow:[...document.querySelectorAll('#shots button,#layers button,.toolbar,.status')]
        .filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim()),
      kind:document.getElementById('exhibit').dataset.kind,buffer:[canvas.width,canvas.height]}
  })
  assert.ok(metrics.scroll<=metrics.width+1,JSON.stringify(metrics))
  assert.deepEqual(metrics.overflow,[])
  const aspect = metrics.width<=550 && metrics.kind==='study' ? 5/4 : 16/9
  assert.ok(Math.abs(metrics.screen[2]/metrics.screen[3]-aspect)<.01, JSON.stringify(metrics))
  assert.ok(Math.abs(metrics.buffer[0]/metrics.buffer[1]-aspect)<.01, JSON.stringify(metrics))
  return metrics
}
async function end(page) {
  const state = await page.evaluate(async()=>{
    const m=await import('./folio.js')
    m.destroy()
    m.destroy()
    return {...m.inspect(), canvases:document.querySelectorAll('canvas').length}
  })
  assert.equal(state.phase,'closed')
  assert.equal(state.canvases,0)
  for (const k of ['bytes','triangles','geometries','textures']) assert.equal(state[k],0,k)
  return state
}
let homeKey
try {
  await check('desktop',{},async page=>{
    const first = await start(page)
    const initial = await inspect(page)
    const dimensions = await layout(page)
    homeKey = initial.key
    await capture(page,'desktop')
    const keys = await page.locator('#shots button').evaluateAll(list=>list.map(el=>el.dataset.key))
    const visits=[]
    for (const key of keys) {
      visits.push(await shot(page,key))
      if (key!==initial.key) await capture(page,'scene-'+key)
    }
    await shot(page,initial.key)
    const canvas=page.locator('canvas')
    await canvas.focus()
    await page.keyboard.press('Home')
    await nextFrame(page)
    const before=sha(await canvas.screenshot({path:join(dest,'initial.png')}))
    const box=await canvas.boundingBox()
    await page.mouse.move(box.x+box.width*.8,box.y+box.height*.6)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width*.12,box.y+box.height*.15,{steps:3})
    await page.mouse.up()
    await page.mouse.wheel(0,-180)
    await page.waitForFunction(()=>window.viewerTest.inspect().pose.zoom>0)
    await nextFrame(page)
    const moved = await inspect(page)
    assert.ok(moved.pose.x>.95 && moved.pose.y<-.9)
    assert.notDeepEqual(moved.eye,initial.eye)
    assert.notEqual(before,sha(await canvas.screenshot()))
    await capture(page,'side')
    await canvas.focus()
    await page.keyboard.press('Home')
    await nextFrame(page)
    assert.deepEqual((await inspect(page)).pose,initial.pose)
    assert.equal(sha(await canvas.screenshot({path:join(dest,'home.png')})),before)
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('=')
    await nextFrame(page)
    const keyed=await inspect(page)
    assert.ok(keyed.pose.x>0 && keyed.pose.zoom>0)
    await click(page,'#playback')
    await nextFrame(page,4)
    const playback=await inspect(page)
    assert.ok(playback.running && playback.frames>keyed.frames)
    assert.ok(playback.canvas[0]<=keyed.canvas[0])
    await click(page,'#playback')
    await nextFrame(page)
    assert.deepEqual((await inspect(page)).canvas,keyed.canvas)
    if (await page.locator('#fullscreen').isVisible()) {
      await click(page,'#fullscreen')
      await page.waitForFunction(()=>document.fullscreenElement)
      await nextFrame(page)
      await capture(page,'full')
      await click(page,'#fullscreen')
      await page.waitForFunction(()=>!document.fullscreenElement)
    }
    await click(page,'#help')
    assert.ok(await page.locator('dialog').isVisible())
    await page.keyboard.press('Escape')
    return {first,initial,dimensions,visits,moved,keyed,playback,end:await end(page)}
  })
  await check('study',{},async page=>{
    await start(page)
    await click(page,'#study')
    await phase(page)
    const assembled = await inspect(page)
    assert.ok(assembled.layers.length>1 && assembled.layers.every(v=>v===0))
    await capture(page,'study')
    await click(page,'#spread')
    await page.waitForFunction(()=>window.viewerTest.inspect().pose.split===1)
    await nextFrame(page)
    const split = await inspect(page)
    assert.equal(split.pose.split,1)
    assert.equal(split.moving,false)
    assert.ok(split.layers.every((v,k,a)=>k===0 || v>a[k-1]))
    await capture(page,'split')
    await page.locator('canvas').focus()
    for (let i=0;i<7;i++) await page.keyboard.press('ArrowRight')
    await nextFrame(page)
    const back = await inspect(page)
    assert.notDeepEqual(back.eye,split.eye)
    await capture(page,'back')
    const isolates=[]
    for(let i=0;i<split.layers.length;i++) {
      await click(page,'#layers [data-layer="'+i+'"]')
      await nextFrame(page)
      const data=await inspect(page)
      assert.equal(data.layers.filter(v=>v!==null).length,1)
      assert.ok(data.triangles>0 && data.triangles<assembled.triangles)
      isolates.push(data.triangles)
      if(i===2) await capture(page,'isolated')
    }
    await click(page,'#restore')
    await nextFrame(page)
    assert.equal(isolates.reduce((n,val)=>n+val,0),assembled.triangles)
    assert.deepEqual((await inspect(page)).layers,assembled.layers)
    const edge = page.locator('canvas')
    await edge.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await nextFrame(page)
    const side = await inspect(page)
    assert.ok(side.pose.x>.3 && side.pose.y<0)
    await capture(page,'structure')
    if (isolates.length===8) {
      await click(page,'#layers [data-layer="4"]')
      await capture(page,'brackets')
      await click(page,'#layers [data-layer="4"]')
      await nextFrame(page)
      assert.deepEqual((await inspect(page)).layers,assembled.layers)
      await click(page,'#layers [data-layer="6"]')
      await edge.focus()
      await page.keyboard.press('ArrowDown')
      await capture(page,'tiles-edge')
      for (let i=0;i<4;i++) await page.keyboard.press('ArrowDown')
      await capture(page,'tiles-below')
      const tiles=await inspect(page)
      assert.ok(tiles.pose.y<-.7 && tiles.triangles===isolates[6])
    }
    await click(page,'#visit')
    await phase(page)
    return {assembled,split,back,isolates,side,end:await end(page)}
  })
  await check('touch',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,reducedMotion:'reduce'},async page=>{
    const first=await start(page)
    await page.evaluate(()=>{
      window.touchLog=[]
      for(const type of ['pointerdown','pointerup','pointercancel','click'])
        document.addEventListener(type,event=>window.touchLog.push([type,event.target.id||event.target.nodeName]),true)
    })
    const sizes=[await layout(page)]
    await capture(page,'mobile')
    const client=await page.context().newCDPSession(page)
    const box=await page.locator('canvas').boundingBox()
    const send=(type,...xs)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({id:id+1,x,y:box.y+box.height*.5}))})
    await send('touchStart',150,235)
    await send('touchMove',125,260)
    await send('touchMove',100,285)
    await send('touchEnd')
    await nextFrame(page)
    const pinch=await inspect(page)
    assert.ok(pinch.pose.zoom>.45)
    await send('touchStart',230)
    await send('touchMove',160)
    await send('touchEnd')
    await nextFrame(page)
    const drag=await inspect(page)
    assert.ok(drag.pose.x>.25)
    await page.locator('#study').tap()
    await page.waitForSelector('#exhibit[data-kind=study]',{timeout:30000}).catch(async error=>{
      console.error(await page.evaluate(()=>window.touchLog))
      throw error
    })
    await phase(page)
    await page.locator('#spread').tap()
    await nextFrame(page)
    assert.equal((await inspect(page)).pose.split,1)
    sizes.push(await layout(page))
    await capture(page,'mobile-split')
    for (const width of [320,375,768,834,1024,1280]) {
      await page.setViewportSize({width,height:800})
      await nextFrame(page)
      sizes.push(await layout(page))
      if (width===320 || width===834) await capture(page,'narrow-'+width)
    }
    return {first,sizes,pinch,drag,touchLog:await page.evaluate(()=>window.touchLog),end:await end(page)}
  })
  await check('noWebGL',{},async page=>{
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args) {
        return type==='webgl2'?null:get.call(this,type,...args)
      }
    })
    await page.goto(entry)
    await phase(page,'failed')
    const keys=await page.locator('#shots button').evaluateAll(list=>list.map(b=>b.dataset.key))
    const posters=[]
    for(const key of [...keys,'study']) {
      await click(page,key==='study'?'#study':'#shots [data-key="'+key+'"]')
      await phase(page,'failed')
      const detail=await page.locator('#poster').evaluate(async i=>{
        await i.decode()
        return {path:new URL(i.src).pathname,width:i.naturalWidth,height:i.naturalHeight}
      })
      assert.equal(detail.path,prefix+'assets/'+key+'.webp')
      assert.equal(detail.width*9,detail.height*16)
      posters.push(detail)
    }
    assert.equal(await page.locator('canvas').count(),0)
    assert.ok(await page.locator('#retry').isVisible())
    const status=await page.locator('.status').boundingBox()
    const poster=await page.locator('#screen').boundingBox()
    assert.ok(status.y>=poster.y+poster.height-1)
    await capture(page,'no-webgl')
    return {posters,end:await end(page)}
  })
  await check('recovery',{},async page=>{
    if (!homeKey) {
      const probe = await browser.newPage()
      try {await start(probe); homeKey=(await inspect(probe)).key}
      finally {await probe.close()}
    }
    server.missing.add(prefix+'assets/'+homeKey+'.glb')
    await page.goto(entry)
    await phase(page,'failed')
    await capture(page,'fallback')
    assert.ok(await page.locator('#poster').evaluate(i=>i.complete && i.naturalWidth>0))
    server.missing.clear()
    await click(page,'#retry')
    await phase(page)
    const retry=await inspect(page)
    assert.equal(retry.key,homeKey)
    await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await phase(page,'failed')
    await click(page,'#retry')
    await phase(page)
    const restored=await inspect(page)
    assert.equal(restored.key,homeKey)
    return {retry,restored,end:await end(page)}
  })
  await check('release',{},async page=>{
    await start(page)
    const initial=await inspect(page)
    const keys=await page.locator('#shots button').evaluateAll(list=>list.map(b=>b.dataset.key))
    const history=[]
    for (let i=0;i<2;i++) {
      for (const key of keys.slice(1)) history.push(await shot(page,key))
      await click(page,'#study')
      await phase(page)
      history.push(await inspect(page))
      const reset=await shot(page,initial.key)
      for(const k of ['geometries','textures','triangles','calls','bytes']) assert.equal(reset[k],initial[k])
      history.push(reset)
    }
    await page.evaluate(()=>{
      const btns=document.querySelectorAll('#shots button')
      btns[1].click()
      document.getElementById('study').click()
      btns[0].click()
    })
    await phase(page)
    const raced=await inspect(page)
    assert.equal(raced.key,initial.key)
    return {initial,history,raced,end:await end(page)}
  })
  assert.ok(Object.keys(info.checks).length)
} finally {await browser.close(); server.close()}
