// Measure the real page, no simulated clock. Counts include the reflected view and all passes.
// Chromium software rendering in this harness is not an estimate of phone GPU performance.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/metrics')
const build=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:build})
await mkdir(out,{recursive:true})
const browser=await launch()
const width=Number(process.env.WIDTH||390),height=Number(process.env.HEIGHT||844),dpr=+(process.env.DPR||1)
const mobile=width<=900
const config={width,height,dpr,mbps:20,latency:40,engine:browser.version(),build:process.env.LABEL||'current'}
const report={config,frames:[],switches:[],heap:[],events:[]}
const rnd=x=>Math.round(x*10)/10
const summarize=a=>{
  const sorted=[...a].sort((a,b)=>a-b)
  return {mean:rnd(a.reduce((n,v)=>n+v,0)/a.length),p50:rnd(sorted[Math.floor(a.length*.5)]),p95:rnd(sorted[Math.floor(a.length*.95)])}
}
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'})
  const errors=diagnostics(page)
  const session=await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled',{cacheDisabled:true})
  await session.send('Network.emulateNetworkConditions',{offline:false,latency:config.latency,downloadThroughput:config.mbps*125000,uploadThroughput:625000})
  await page.addInitScript(()=>{
    const run=window.sample={frames:[],events:[],last:0,calls:0,tris:0}
    const proto=WebGL2RenderingContext.prototype
    for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
      const original=proto[name]
      proto[name]=function(...args){
        if(this.canvas.id==='vista'){
          run.calls++
          const size=args[name.includes('Arrays')?2:1]
          if(args[0]===4)run.tris+=size/3*(name.endsWith('Instanced')?args.at(-1):1)
        }
        return original.apply(this,args)
      }
    }
    new MutationObserver(()=>{
      const game=document.getElementById('game')
      if(game?.dataset.view!=='3d'||!document.querySelector('#splash[hidden]'))return
      if(!run.interactive)run.interactive=performance.now()
      if(run.transition){
        run.switchTime=performance.now()-run.transition
        run.transition=0
      }
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-view','hidden']})
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-land]'))run.transition=performance.now()
      const label=e.target.closest('button')?.dataset.do
      if(!label)return
      const when=e.timeStamp
      queueMicrotask(()=>run.events.push({label,ms:performance.now()-when}))
    })
    function track(t){
      if(run.calls&&run.last){
        const canvas=document.getElementById('vista')
        run.frames.push({ms:t-run.last,calls:run.calls,tri:run.tris,buffer:[canvas.width,canvas.height]})
      }
      if(run.calls)run.last=t
      run.calls=run.tris=0
      requestAnimationFrame(track)
    }
    requestAnimationFrame(track)
  })
  const tap=s=>mobile?page.tap(s):page.click(s)
  const heap=async label=>{
    // GC outside timed segments. This observes JS only, not texture or driver allocations.
    await session.send('HeapProfiler.collectGarbage')
    const heap=await session.send('Runtime.getHeapUsage')
    report.heap.push({label,jsMiB:rnd(heap.usedSize/1048576),buffersMiB:rnd(heap.backingStorageSize/1048576)})
  }
  const shot=async label=>page.screenshot({path:out+'/'+label+'.jpg',quality:93})
  const wait=s=>page.waitForSelector(s)
  await page.goto(server.origin+'/?scene=river'+(process.env.QUALITY?'&quality='+process.env.QUALITY:''))
  await wait('#game[data-view="3d"][data-near=boat]')
  report.first=await page.evaluate(()=>{
    const gl=document.querySelector('#vista').getContext('webgl2')
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    return {engine:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'hidden',uiMs:Math.round(window.sample.interactive),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
  })
  report.first.bytes=server.requests.reduce((n,x)=>n+(x.size||0),0)
  console.log('First interactive',report.first)
  await shot('river');await heap('river')
  async function motion(land){
    await page.keyboard.down('r')
    try{
      await page.evaluate(()=>window.sample.frames.length=0)
      const count=Number(process.env.FRAMES||36)
      await page.waitForFunction(n=>window.sample.frames.length>=n+4,count,{timeout:180000})
      const frames=await page.evaluate(n=>window.sample.frames.slice(4,4+n),count)
      const ms=summarize(frames.map(f=>f.ms))
      const summary={land,n:frames.length,fps:rnd(1000/ms.mean),frameMs:ms,calls:summarize(frames.map(f=>f.calls)),triangles:summarize(frames.map(f=>f.tri))}
      summary.buffers=frames.reduce((counts,item)=>{
        const key=item.buffer.join('x')
        counts[key]=(counts[key]||0)+1;return counts
      },{})
      report.frames.push(summary)
      console.log('Rendering',JSON.stringify(summary))
    }finally{await page.keyboard.up('r')}
  }
  await motion('river')
  for(let i=0;i<+(process.env.SWITCHES||4);i++){
    const land=i%2?'river':'snow'
    await tap('.world-select')
    await tap('[data-land='+land+']')
    await wait('#game[data-view="3d"][data-scene="'+land+'"]')
    const ms=await page.evaluate(()=>window.sample.switchTime)
    assert(ms>0)
    report.switches.push({land,ms:rnd(ms)})
    if(!i){await shot(land);await motion(land)}
    await heap(land+(i+1))
  }
  await tap('#book')
  await wait('#sheet[open]')
  report.events=await page.evaluate(()=>window.sample.events.map(e=>({...e,ms:Math.round(e.ms*10)/10})))
  report.totalBytes=server.requests.reduce((n,x)=>n+(x.size||0),0)
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status===404))
  console.log('Switch times',report.switches,'heap',report.heap,'clicks',report.events)
  console.log('OK',report.totalBytes,'bytes from test origin')
}finally{
  await writeFile(out+'/metrics.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
