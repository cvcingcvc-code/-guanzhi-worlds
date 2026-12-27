// Stop an actual loopback HTTP response between two chunks. The game
// must remain operable and must not treat a partial model as a cache hit.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const out=resolve(process.env.OUT||'.artifacts/walk/stream')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
await mkdir(out,{recursive:true})
const streams=new Map(),server=await local({streams,directory}),browser=await launch()
const until=p=>new Promise((ok,bad)=>{
  const timer=setTimeout(()=>bad(new Error('Unreleased stream')),14000)
  p.then(x=>{clearTimeout(timer);ok(x)},e=>{clearTimeout(timer);bad(e)})
})
function blocked(path,known){
  let begin
  const started=new Promise(ok=>{begin=ok})
  streams.set(path,(data,response,mime)=>{
    response.setHeader('Content-Type',mime)
    response.setHeader('Cache-Control','no-store')
    if(known)response.setHeader('Content-Length',data.length)
    const closed=once(response,'close')
    response.write(data.subarray(0,36921))
    begin({data,response,closed})
  })
  return started
}
const logs=[]
const sizes=[[1920,1080],[1440,900],[1280,800],[768,1024],[430,932],[393,852],[390,844],[375,812],[360,740],[320,568],[844,390],[568,320]]
try{
  for(const [key,link,known] of [['boat','?scene=river',true],['bay','?stop=catkin',false]]){
    const path='/art/'+key+'.bin'
    const pending=blocked(path,known)
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    await page.goto(server.origin+'/'+link,{waitUntil:'domcontentloaded'})
    const {data,response,closed}=await until(pending)
    const wait=n=>page.waitForFunction(x=>document.querySelector('#received').innerText.includes(x),n)
    await wait('36.9 KB')
    const text=await page.innerText('#received')
    if(known)assert(text.includes((data.length/1000).toFixed(1)+' KB'))
    else assert(!text.includes('/')&&!text.includes('%')&&text.includes('已收'))
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForFunction(([w,h])=>w===innerWidth&&h===innerHeight,[width,height])
      const measure=await page.evaluate(()=>{
        const get=s=>document.querySelector(s)
        const skip=get('#skip'),s=skip.getBoundingClientRect()
        const status=get('#received').getBoundingClientRect(),title=get('.splash-text').getBoundingClientRect()
        return {overflow:document.documentElement.scrollWidth-innerWidth,gap:Math.floor(status.top-title.bottom),
          bounds:s.height>=44&&s.bottom<=innerHeight&&s.top>=status.bottom&&s.left>=0&&s.right<=innerWidth&&title.top>=0,
          visible:skip.contains(document.elementFromPoint(s.x+.5*s.width,s.y+.5*s.height))}
      })
      await page.screenshot({path:join(out,key+'-'+width+'.jpg'),quality:95})
      assert(measure.bounds&&measure.visible&&measure.overflow===0&&measure.gap>=0,JSON.stringify([width,height,measure]))
      logs.push({key,width,height,text,...measure})
    }
    await page.setViewportSize({width:390,height:844})
    response.write(data.subarray(36921,83667))
    await wait('83.7 KB')
    streams.delete(path)
    if(known){
      response.end(data.subarray(83667))
      await page.waitForSelector('#game[data-view="3d"][data-near=boat]')
      await page.tap('#act')
      await page.waitForSelector('#heading')
    }else{
      await page.tap('#skip')
      await page.waitForSelector('#game[data-view=map][data-near=catkin]')
      await until(closed)
      assert(!response.writableFinished)
      await page.tap('#act')
      assert.match(await page.textContent('#heading'),/白雪/)
      await page.keyboard.press('Escape')
      await page.tap('#head [data-do=options]')
      await page.tap('#sheet [data-do=three]')
      await page.waitForSelector('#game[data-view="3d"][data-scene=snow][data-near=catkin]')
    }
    await until(closed)
    assert.equal(server.requests.filter(x=>x.path===path).length,known?1:2)
    assert.deepEqual(errors,[])
    await page.screenshot({path:join(out,key+'-finished.jpg'),quality:93})
    console.log('OK',key,text,known?'complete':'abort, map, preserve destination and retry')
    await page.close()
  }
  // Withhold the model and fail an engine dependency. The paper fallback
  // must not leave a fetch running, even without an explicit skip.
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
  page.setDefaultTimeout(60000)
  const faults=[]
  page.on('pageerror',e=>faults.push(e.message))
  await page.goto(server.origin+'/?mode=map')
  await page.waitForSelector('#game[data-view=map]')
  const module=await page.locator('#engine-files').evaluate(e=>new URL(e.content.querySelector('link:last-of-type').getAttribute('href'),document.baseURI).pathname)
  const path='/art/boat.bin',active=blocked(path,true)
  let failed=0
  streams.set(module,(_,response)=>{
    active.then(()=>{failed++;response.writeHead(404);response.end()})
  })
  await page.goto(server.origin+'/?scene=river',{waitUntil:'domcontentloaded'})
  const {response,closed}=await until(active)
  await page.waitForSelector('#game[data-view=map]')
  assert(failed>0)
  await until(closed)
  assert(!response.writableFinished)
  streams.clear()
  await page.click('#head [data-do=options]')
  await page.click('#sheet [data-do=three]')
  await page.waitForSelector('#game[data-view="3d"][data-near=boat]')
  await page.screenshot({path:join(out,'engine-retry.jpg'),quality:94})
  assert.deepEqual(faults,[])
  assert(server.requests.filter(r=>r.path===module).length>failed)
  console.log('OK stopped transfer on failed engine request, then re-entered 3D')
  await writeFile(join(out,'stream.json'),JSON.stringify({tests:logs,failedEngineResponses:failed,aborted:true,retried:true})+'\n')
}finally{await browser.close();server.close()}
