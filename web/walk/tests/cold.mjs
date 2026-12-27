// New browser per run. One GL fence immediately after the real loader
// retires. Signal time bounds completion of submitted work, not display scanout.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/cold')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const mbps=+(process.env.MBPS||20),latency=+(process.env.RTT||40),runs=+(process.env.RUNS||1)
await mkdir(out,{recursive:true})
const summary={width,height,mbps,latency,rows:[]}
const labels=(process.env.ROUTES||'river snow').split(' ')
for(const label of labels)assert(['river','snow','journey','history','family','plain','map'].includes(label))
const urls={river:'?scene=river',snow:'?scene=snow',plain:'',journey:'?route=snow-bell',history:'?route=history',family:'?route=family',map:'?mode=map'}
for(let run=0;run<runs;run++)for(const label of labels){
  const server=await local({directory})
  const browser=await launch()
  summary.engine=browser.version()
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:width<900,hasTouch:width<900,reducedMotion:'no-preference'})
    const errors=diagnostics(page)
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency,downloadThroughput:mbps*125000,uploadThroughput:625000})
    await page.addInitScript(()=>{
      const now=()=>Math.round(performance.now())
      const record=window.timeline={started:now(),webgl:[],long:[],paints:{}}
      const native=HTMLCanvasElement.prototype.getContext
      let handle
      HTMLCanvasElement.prototype.getContext=function(kind,...options){
        if(this.id!=='vista'||kind!=='webgl2')return native.call(this,kind,...options)
        const start=now()
        handle=native.call(this,kind,...options)
        record.webgl.push([start,now()])
        return handle
      }
      const proto=WebGL2RenderingContext.prototype
      for(const method of ['createProgram','bufferData','texImage2D','linkProgram','drawElements','drawArrays']){
        const original=proto[method]
        proto[method]=function(...args){
          if(this===handle&&!record[method])record[method]=now()
          return original.apply(this,args)
        }
      }
      for(const type of ['paint','longtask']){
        const obs=new PerformanceObserver(list=>{
          for(const e of list.getEntries()){
            if(type==='paint')record.paints[e.name]=Math.round(e.startTime)
            else if(e.duration>50&&!record.gpu&&record.long.length<25)record.long.push([Math.round(e.startTime),Math.round(e.duration)])
          }
        })
        obs.observe({type,buffered:true})
      }
      document.addEventListener('DOMContentLoaded',()=>record.dcl=now())
      const observer=new MutationObserver(()=>{
        const mode=document.getElementById('game')?.dataset.view
        if(mode==='loading'&&!record.loading)record.loading=now()
        if((mode!=='3d'&&mode!=='map')||!document.querySelector('#splash[hidden]'))return
        observer.disconnect()
        record.ui=now();record.mode=mode
        record.scene=document.getElementById('game').dataset.scene
        requestAnimationFrame(()=>requestAnimationFrame(()=>record.twoFrames=now()))
        if(!handle||mode==='map')return
        const fence=handle.fenceSync(handle.SYNC_GPU_COMMANDS_COMPLETE,0)
        if(!fence){record.noFence=true;return}
        handle.flush()
        const check=()=>{
          const result=handle.clientWaitSync(fence,0,0)
          if(result===handle.TIMEOUT_EXPIRED&&now()-record.ui<25000)return requestAnimationFrame(check)
          record.gpu=now()
          record.valid=result===handle.ALREADY_SIGNALED||result===handle.CONDITION_SATISFIED
          handle.deleteSync(fence)
        }
        requestAnimationFrame(check)
      })
      observer.observe(document,{subtree:true,attributes:true,attributeFilter:['data-view','hidden']})
    })
    await page.goto(server.origin+'/'+urls[label],{waitUntil:'commit'})
    await page.waitForFunction(()=>window.timeline?.twoFrames&&(window.timeline.mode==='map'||window.timeline.gpu||window.timeline.noFence))
    const info=await page.evaluate(()=>{
      const resources=performance.getEntriesByType('resource').map(r=>[new URL(r.name).pathname,Math.round(r.startTime),Math.round(r.responseEnd),r.encodedBodySize])
      const r=window.timeline
      return {...r,resources,transfer:resources.reduce((n,a)=>n+a[3],0),nav:Math.round(performance.getEntriesByType('navigation')[0].responseEnd)}
    })
    const photos=join(out,label+'-'+run+'.jpg')
    await page.screenshot({path:photos,quality:95})
    const {ui,mode,gpu,webgl,valid,loading,bufferData,drawElements,twoFrames,paints,resources}=info
    const bins=resources.filter(r=>r[0].endsWith('.bin'))
    await writeFile(join(out,label+'-'+run+'-capture.json'),JSON.stringify({info,received:server.requests},null,2)+'\n')
    const copies=new Set(resources.map(row=>row[0]))
    if(process.env.BEFORE==='1'){
      // The old mark was fetched both by <img> and by the browser UI.
      const marks=resources.filter(([key])=>key==='/seal.svg').length
      assert(marks>=1&&marks<=2)
      assert.equal(copies.size,resources.length-marks+1)
    }else assert.equal(copies.size,resources.length,'Repeated request')
    if(label==='map'){
      assert.equal(mode,'map');assert.equal(webgl.length,0);assert.equal(bins.length,0)
    }else{
      assert.equal(mode,'3d');assert(valid);assert(gpu>=ui)
      assert.equal(webgl.length,1);assert.equal(bins.length,1)
      assert.equal(bins[0][0],info.scene==='river'?'/art/boat.bin':'/art/bay.bin')
      assert(ui>=drawElements&&drawElements>=bufferData&&drawElements>=loading)
    }
    if(['river','snow','plain','map'].includes(label)){
      await page.click('#book')
      await page.waitForSelector('#sheet.sheet-journal')
      await page.keyboard.press('Escape')
      await page.waitForSelector('#sheet:not([open])',{state:'attached'})
    }
    assert.deepEqual(errors,[])
    assert(!server.requests.some(r=>r.status===404))
    console.log({run,label,paints,loading,webgl,bufferData,drawElements,ui,twoFrames,gpu})
    summary.rows.push({label,run,...info})
    await writeFile(join(out,'cold.json'),JSON.stringify(summary,null,2)+'\n')
  }finally{await browser.close();server.close()}
}
