/** Six live cameras and two return visits. No interception, asset mocks, time scaling or screenshots in the timer. */
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import os from 'node:os'
import assert from 'node:assert/strict'
import {local,launch,base,diagnostics,fixture} from './serve.mjs'
const [dest,profile='desktop',engine='auto',quality='auto',steps='12']=process.argv.slice(2)
const touch=profile==='touch'
const count=Number(steps)
assert(dest&&['touch','desktop'].includes(profile)&&['webgl','cpu','auto'].includes(engine)
       &&['auto','light','standard'].includes(quality)&&Number.isSafeInteger(count)&&count>=4&&count<=240)
const cameras=['axis','gallery','lantern','tea','arch','stern','axis','stern']
const options={viewport:touch?{width:390,height:844}:{width:1120,height:860},
  isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?2:1}
const id=async name=>createHash('sha256').update(await readFile(join(base,name))).digest('hex')
const text=async f=>(await readFile(f,'utf8')).trim()
const round=x=>Number(x.toFixed(3))
const sum=arr=>arr.reduce((a,b)=>a+b,0)
const rusage=async()=>({hostLoad:os.loadavg(),cpuStat:await text('/sys/fs/cgroup/cpu.stat')})
await mkdir(dest,{recursive:true})
const server=await local({files:fixture()})
const browser=await launch()
try{
  const sys=await browser.newBrowserCDPSession()
  const snapshot=async()=>{
    const {processInfo}=await sys.send('SystemInfo.getProcessInfo')
    const rows=await Promise.all(processInfo.map(async({type,id,cpuTime})=>{
      const status=await text('/proc/'+id+'/status').catch(()=>'')
      return {type,rssKiB:Number(status.match(/VmRSS:\s+(\d+)/)?.[1]||0),seconds:cpuTime}
    }))
    return {sumRssMiB:round(sum(rows.map(v=>v.rssKiB))/1024),processes:rows}
  }
  const page=await browser.newPage(options)
  const errors=diagnostics(page)
  const meta={date:new Date(),browser:browser.version(),cpu:os.cpus()[0].model,
    quota:await text('/sys/fs/cgroup/cpu.max'),memoryLimit:await text('/sys/fs/cgroup/memory.max'),
    bundle:await id('index.js'),assets:await id('manifest.json'),stylesheet:await id('viewer.css'),
    options,profile,engine,quality,count,cameras,initial:await rusage(),initialRam:await snapshot(),
    conditions:'Chromium headless, ANGLE SwiftShader if using WebGL. New context, loopback HTTP. Per-frame completion via readback at canvas centre. Sum RSS includes shared pages.',
    visits:[]}
  await page.goto(server.origin+'/probe.html')
  await page.evaluate(()=>{
    performance.setResourceTimingBufferSize(500)
    window.faults=[]
    window.world.addEventListener('gz:error',e=>window.faults.push(String(e.detail.error)))
  })
  for(const shot of cameras){
    const result=await page.evaluate(async({engine,quality,shot,count})=>{
      const start=performance.now(),first=!window.player
      const record=performance.getEntriesByType('resource').length
      if(first){
        const {initialize}=await import('./index.js')
        window.player=initialize(window.world,{shot,engine,quality,auto:true,paused:true})
      }
      const p=window.player
      if(!await (first?p.ready:p.setShot(shot)))throw Error('Cannot display '+shot+' '+window.faults)
      const ready=performance.now()
      const canvas=document.querySelector('canvas')
      const gl=p.getState().engine==='webgl'?canvas.getContext('webgl2'):null
      const gpu=gl?.getExtension('WEBGL_debug_renderer_info')
      const ctx=gl?null:canvas.getContext('2d')
      const data=new Uint8Array(4)
      const sample=()=>{
        if(gl)gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
        else data.set(ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data)
        const t=performance.now(),s=p.getState()
        if(!data[3]||gl?.getError()||!s.visible||s.phase!=='ready'||s.shot!==shot)throw Error('Bad readback '+shot)
        return {t,frames:s.frames,pose:s.pose,time:s.time,rgba:Array.from(data),draws:s.calls,triangles:s.triangles}
      }
      const frame=sample()
      const poster=document.querySelector('.gz-poster')
      await poster.decode()
      const decode=performance.now(),s=p.getState()
      const history=[]
      await new Promise((resolve,reject)=>{
        function tick(){
          try{
            history.push(sample())
            if(history.length<count+1)requestAnimationFrame(tick)
            else{p.pause();resolve()}
          }catch(e){reject(e)}
        }
        p.resume()
        requestAnimationFrame(tick)
      })
      const resources=performance.getEntriesByType('resource').slice(first?0:record)
             .map(r=>({path:new URL(r.name).pathname,transfer:r.transferSize,body:r.encodedBodySize,
                       decoded:r.decodedBodySize,ms:r.duration,received:r.responseEnd-r.startTime}))
      return {shot,initial:first,start,ready,decode,submitted:ready-start,firstPixel:frame.t-start,frame,
        gpu:gl?gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):'CPU Wasm',state:s,resources,history,
        canvas:[canvas.width,canvas.height],heap:performance.memory?.usedJSHeapSize,
        observedHardwareConcurrency:navigator.hardwareConcurrency,errors:window.faults}
    },{engine,quality,shot,count})
    assert.deepEqual(result.errors,[])
    assert.deepEqual(errors,[])
    assert.equal(result.history.length,count+1)
    const diffs=result.history.slice(1).map((s,i)=>{
      const prev=result.history[i]
      assert.equal(s.frames,prev.frames+1)
      assert(s.time>prev.time)
      assert(s.t>prev.t)
      return s.t-prev.t
    })
    assert.notDeepEqual(result.history[0].pose,result.history.at(-1).pose)
    const ordered=diffs.slice().sort((a,b)=>a-b)
    const assets=result.resources.filter(f=>f.path.startsWith('/assets/'))
    const reading={...result,ram:await snapshot(),fps:round(count*1000/sum(diffs)),p95_ms:round(ordered[Math.ceil(count*.95)-1]),
      assetEncoded:sum(assets.map(a=>a.body)),assetTransferred:sum(assets.map(a=>a.transfer)),
      transferred:sum(result.resources.map(a=>a.transfer)),hostLoad:os.loadavg()}
    meta.visits.push(reading)
    console.log(shot,reading.state.engine,reading.state.level,round(result.firstPixel),reading.fps,reading.assetTransferred)
  }
  meta.final=await page.evaluate(()=>{
    window.player.destroy()
    return {state:window.player.getState(),children:window.world.childElementCount}
  })
  assert.equal(meta.final.children,0)
  assert.equal(meta.final.state.phase,'destroyed')
  meta.finalRam=await snapshot()
  meta.end=await rusage()
  meta.server=server.requests
  assert.deepEqual(errors,[])
  await writeFile(join(dest,'switch.json'),JSON.stringify(meta,null,2)+'\n',{flag:'wx'})
}finally{await browser.close();server.close()}
