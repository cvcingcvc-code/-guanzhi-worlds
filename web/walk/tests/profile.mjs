// Observe the critical path without modifying game sources, GL outputs, browser clocks or inputs.
// The timestamps are renderer submission on the browser thread, not GPU completion.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/profile')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=diagnostics(page),session=await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled',{cacheDisabled:true})
  await session.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:2500000,uploadThroughput:625000})
  await page.addInitScript(()=>{
    const data=window.cost={times:[],longTasks:[],slow:[],passes:[],live:false}
    const round=()=>Math.round(performance.now())
    const mark=label=>data.times.push({label,ms:round()})
    new PerformanceObserver(list=>list.getEntries().forEach(e=>data.longTasks.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})
    window.addEventListener('DOMContentLoaded',()=>mark('DOM'))
    const context=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(...args){
      const measure=args[0]==='webgl2'&&this.id==='vista'
      if(measure)mark('context request')
      const ctx=context.apply(this,args)
      if(measure)mark('context ready')
      return ctx
    }
    const proto=WebGL2RenderingContext.prototype
    let viewport='',last,screen=true
    for(const name of ['bindFramebuffer','viewport','linkProgram','getProgramInfoLog','getProgramParameter','getActiveUniform','getActiveAttrib','texImage2D','createShader','compileShader','bufferData','drawArrays','drawElements']){
      const original=proto[name]
      proto[name]=function(...args){
        if(data.live||this.canvas.id!=='vista')return original.apply(this,args)
        const start=round()
        if(name==='viewport')viewport=args[2]+'x'+args[3]
        if(name==='bindFramebuffer')screen=!args[1]
        if(name.startsWith('draw')){
          const target=screen?'screen':'offscreen'
          if(!last||last.viewport!==viewport||last.target!==target){
            last={start,viewport,target,calls:0,tri:0,groups:[]}
            data.passes.push(last)
          }
          last.calls++
          if(args[0]===4){
            const count=args[name==='drawArrays'?2:1]/3
            last.tri+=count
            if(count>1500)last.groups.push(count)
          }
          last.end=start
        }
        const result=original.apply(this,args)
        const ms=round()-start
        if(ms>=7)data.slow.push([name,start,ms])
        return result
      }
    }
    new MutationObserver(()=>{
      if(data.live||document.querySelector('#game')?.dataset.view!=='3d')return
      mark('ready')
      data.live=true
      requestAnimationFrame(()=>requestAnimationFrame(()=>{mark('two frames');data.done=true}))
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-view']})
  })
  for(const land of (process.env.SCENES||'river snow').split(' ')){
    await page.goto(server.origin+'/?scene='+land).catch(async error=>{
      console.log('Navigation failure',land,errors,server.requests.map(r=>r.path||r.status))
      await page.evaluate(()=>[document.readyState,document.querySelector('#game')?.dataset.view,window.cost?.times]).then(console.log).catch(()=>{})
      throw error
    })
    await page.waitForFunction(()=>window.cost.done||document.querySelector('#game')?.dataset.view==='map',undefined,{timeout:65000}).catch(async error=>{
      console.log('Timed state',await page.evaluate(()=>[document.readyState,document.querySelector('#game')?.dataset.view,window.cost?.times]),errors)
      throw error
    })
    if(!await page.evaluate(()=>window.cost.done)){
      console.log('Fallback during timing',land,await page.evaluate(()=>window.cost.times),errors)
      throw Error('Expected a live three-dimensional view during profiling')
    }
    const facts=await page.evaluate(()=>{
      const files=performance.getEntriesByType('resource').map(r=>[r.name.split('/').at(-1),Math.round(r.startTime),Math.round(r.responseEnd),r.encodedBodySize])
      return {...window.cost,files}
    })
    console.log(land,JSON.stringify(facts))
    await writeFile(out+'/'+land+'.json',JSON.stringify(facts,null,2))
    assert(facts.passes.some(p=>p.target==='screen'&&p.tri>0))
    await page.screenshot({path:out+'/'+land+'.jpg',quality:95})
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
