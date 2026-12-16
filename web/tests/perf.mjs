/** Compare the real player over HTTP, no mocked assets and no disabled caches. */
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {local,launch,diagnostics,fixture,base} from './serve.mjs'

const [out,shot='axis',quality='standard',w='1024',n='12',runs='2',profile='desktop',engine='webgl']=process.argv.slice(2)
const width=Number(w),count=Number(n),mobile=profile==='touch'
if(!out||count<3||!Number.isSafeInteger(count))throw Error('Usage: node tests/perf.mjs dest shot quality width frames runs [desktop|touch]')
const raw=async p=>(await readFile(p,'utf8')).trim()
const sum=arr=>arr.reduce((a,b)=>a+b,0)
const round=x=>Math.round(x*1000)/1000
const hash=async p=>createHash('sha256').update(await readFile(join(base,p))).digest('hex')
const browser=await launch(),http=await local({files:fixture()})
try{
  const proc=await browser.newBrowserCDPSession()
  async function memory(){
    const {processInfo}=await proc.send('SystemInfo.getProcessInfo')
    const rows=await Promise.all(processInfo.map(async({id,type,cpuTime})=>{
      const status=await raw('/proc/'+id+'/status').catch(()=>'')
      const rssKiB=Number(status.match(/VmRSS:\s+(\d+)/)?.[1]??0)
      return {type,rssKiB,cpuSeconds:cpuTime}
    }))
    return {sumRssMiB:round(sum(rows.map(r=>r.rssKiB))/1024),processes:rows}
  }
  await mkdir(out,{recursive:true})
  const viewport={width,height:mobile?844:Math.ceil(width*9/16)+154}
  const page=await browser.newPage({viewport,deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile})
  const errors=diagnostics(page)
  const report={platform:os.platform(),release:os.release(),os:(await raw('/etc/os-release')).split('\n')[0],
    date:new Date(),cpu:os.cpus()[0].model,quota:await raw('/sys/fs/cgroup/cpu.max'),
    memoryLimit:await raw('/sys/fs/cgroup/memory.max'),startLoad:os.loadavg(),browser:browser.version(),
    argv:process.argv.slice(2),viewport,simulatedTouch:mobile,shot,quality,
    bundle:await hash('index.js'),manifest:await hash('manifest.json'),runs:[]}
  for(let i=0;i<Number(runs);i++){
    const offset=http.requests.length
    const before=await memory()
    await page.goto(http.origin+'/probe.html')
    const first=await page.evaluate(async({shot,quality,backend})=>{
      const engine=await import('./index.js')
      const loaded=performance.now()
      window.events=[]
      window.world.addEventListener('gz:error',e=>window.events.push(String(e.detail.error)))
      const player=window.player=engine.initialize(window.world,{shot,quality,engine:backend,auto:true,paused:true})
      const mounted=performance.now()
      const ok=await player.ready
      const submit=performance.now()
      if(!ok)throw Error('Player failed '+window.events.join(' '))
      const canvas=document.querySelector('canvas')
      const gl=backend==='cpu'?null:canvas.getContext('webgl2')
      const ctx=gl?null:canvas.getContext('2d')
      const gpu=gl?.getExtension('WEBGL_debug_renderer_info')
      const data=new Uint8Array(4)
      const times=window.times=[]
      window.sample=()=>{
        if(gl)gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
        else data.set(ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data)
        const now=performance.now(),error=gl?.getError()??0
        if(error||!data[3])throw Error('Invalid pixel readback, error '+error+' alpha '+data[3])
        const st=player.getState()
        times.push({now,pose:st.pose,time:st.time,frame:st.frames,rgba:[...data],triangles:st.triangles,calls:st.calls})
        return now
      }
      const firstPixel=window.sample()
      const image=document.querySelector('.gz-poster')
      await image.decode()
      const resources=performance.getEntriesByType('resource').map(r=>({
        file:new URL(r.name).pathname,bytes:r.encodedBodySize,transfer:r.transferSize,decoded:r.decodedBodySize,
        start:r.startTime,end:r.responseEnd,duration:r.duration}))
      return {loaded,mounted,submit,firstPixel,gpu:gl?gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):"CPU · Wasm",
        attributes:(gl??ctx).getContextAttributes(),hardwareConcurrency:navigator.hardwareConcurrency,
        dpr:devicePixelRatio,state:player.getState(),resources,heap:performance.memory?.usedJSHeapSize}
    },{shot,quality,backend:engine})
    const prepared=await memory()
    await page.locator('canvas').screenshot({path:join(out,i?'warm.png':'cold.png')})
    // The probe callback is enqueued just after the player's own callback on every frame.
    // Reading a centre pixel forces completion instead of measuring JS submissions.
    const playback=await page.evaluate(async n=>{
      const player=window.player
      await new Promise((ok,bad)=>{
        const step=()=>{
          try{
            window.sample()
            if(times.length>=n+2){player.pause();ok()}
            else requestAnimationFrame(step)
          }catch(e){bad(e)}
        }
        player.resume()
        requestAnimationFrame(step)
      })
      const after=player.getState()
      const heap=performance.memory?.usedJSHeapSize
      const samples=window.times
      player.destroy()
      return {after,heap,samples,disposed:player.getState(),errors:window.events}
    },count)
    const samples=playback.samples.slice(1)
    assert.deepEqual(playback.errors,[])
    assert.equal(samples.length,count+1)
    const deltas=samples.slice(1).map((s,k)=>{
      assert.equal(s.frame,samples[k].frame+1)
      assert(s.time>=samples[k].time)
      assert(s.now>samples[k].now)
      return s.now-samples[k].now
    })
    const ascending=deltas.slice().sort((a,b)=>a-b)
    const fps=round(1000*count/sum(deltas))
    const ms={median:round((ascending[Math.floor((count-1)/2)]+ascending[Math.floor(count/2)])/2),
      p95:round(ascending[Math.ceil(count*.95)-1]),max:round(ascending.at(-1))}
    const assetRows=first.resources.filter(r=>r.file.startsWith('/assets/'))
    const totals={assets:sum(assetRows.map(r=>r.bytes)),body:sum(first.resources.map(r=>r.bytes)),
      transferred:sum(first.resources.map(r=>r.transfer)),assetTransfer:sum(assetRows.map(r=>r.transfer))}
    report.runs.push({pass:i?'same-context reload':'new context',first,totals,playback,ms,fps,
      memory:{before,prepared,disposed:await memory()},server:http.requests.slice(offset)})
    console.log('Completed',shot,quality,i,first.firstPixel.toFixed(1),'ms',fps,'fps',ms,totals)
    assert.deepEqual(errors,[])
    report.load= os.loadavg()
    await writeFile(join(out,'measure.json'),JSON.stringify(report,null,2)+'\n')
  }
}finally{await browser.close();http.close()}
