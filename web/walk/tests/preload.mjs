// A deliberately held model response. Observe the real WebGL allocation,
// transfer or loss, including the case where the user changes their mind.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/preload')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(65000)
  const errors=diagnostics(page)
  await page.addInitScript(()=>{
    const native=HTMLCanvasElement.prototype.getContext
    const old=new WeakSet()
    const p=window.gpu={live:0,requests:0,losses:0,acquired:0}
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      const gl=native.call(this,name,...args)
      if(this.id==='vista'&&name==='webgl2'){
        p.requests++
        if(gl&&!old.has(gl)){
          old.add(gl)
          p.acquired++;p.live++
          this.addEventListener('webglcontextlost',()=>{p.live--;p.losses++},{once:true})
        }
      }
      return gl
    }
  })
  const state=()=>page.evaluate(()=>window.gpu)
  const map='#game[data-view="map"]',real='#game[data-view="3d"]'
  await page.goto(server.origin+'/?mode=map')
  await page.waitForSelector(map)
  assert.equal((await state()).requests,0)
  const dependencies=await page.locator('#engine-files').evaluate(t=>
    Array.from(t.content.querySelectorAll('link'),l=>new URL(l.getAttribute('href'),document.baseURI).pathname))
  assert.ok(dependencies.length)
  assert.ok(!server.requests.some(r=>dependencies.includes(r.path)||r.path.endsWith('.bin')))
  const files='**/art/boat.bin'
  let release,model
  const hold=new Promise(ok=>{release=ok}),seen=new Promise(ok=>{model=ok})
  await page.route(files,async r=>{model();await hold;await r.continue().catch(()=>{})})
  try{
    await page.goto(server.origin+'/',{waitUntil:'domcontentloaded'})
    await seen
    await page.waitForSelector('#skip')
    assert.equal((await state()).live,1)
    await page.screenshot({path:out+'/choice.jpg',quality:94})
    await page.tap('#skip')
    await page.waitForSelector(map)
    await page.waitForFunction(()=>window.gpu.live===0)
    assert.equal((await state()).losses,1)
  }finally{release();await page.unroute(files)}
  await page.tap('#head [data-do=options]')
  await page.tap('#sheet [data-do=three]')
  await page.waitForSelector(real+'[data-near=boat]')
  await page.screenshot({path:out+'/resumed.jpg',quality:94})
  for(const path of dependencies)
    assert.equal(server.requests.filter(r=>r.path===path).length,1,path+' should use one fetch')
  const observed=await state()
  assert.deepEqual(observed,{live:1,requests:2,losses:1,acquired:2})
  assert.deepEqual(errors,[])
  console.log('OK map avoids context, loading is concurrent, early exit releases the surface and retry owns a new one',observed)
}finally{await browser.close();server.close()}
