/** Diagnostic cost of the CPU path. Workload is fixed by seek, not a frame-rate test. */
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {local,launch,fixture,diagnostics,base,open} from './serve.mjs'

const [out,shot='arch',quality='light',w='704',frames='16',mode='auto']=process.argv.slice(2)
const count=Number(frames),width=Number(w)
assert.ok(out&&Number.isSafeInteger(count)&&count>2&&width>200)
const hash=async path=>createHash('sha256').update(await readFile(join(base,path))).digest('hex')
const http=await local({files:fixture()}),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width,height:Math.ceil(width*9/16)+178}})
  const errors=diagnostics(page)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({name,value})=>[name,value]))
  // Timestamp only our renderer. Keep the GLB decoder, the data, the camera, and presentation intact.
  await page.addInitScript(()=>{
    const original=WebAssembly.instantiate
    window.durations=[]
    WebAssembly.instantiate=async(...args)=>{
      const object=await original.apply(WebAssembly,args)
      const e=object.exports
      if(!e?.weather||!e?.draw||!e?.shade||!e?.clear)return object
      const api={...e}
      for(const method of ['draw','shade','clear','weather']){
        api[method]=(...p)=>{
          const before=performance.now(),value=e[method](...p)
          const ms=performance.now()-before
          durations.push({method,ms,kind:method==='draw'?p[12]:undefined})
          return value
        }
      }
      return {exports:api}
    }
  })
  const info=await open(page,http.origin,{engine:'cpu',quality,shot,auto:mode==='auto',paused:true})
  assert.ok(info.ok,JSON.stringify(info.errors))
  const initial=await page.evaluate(()=>{
    const init=durations.splice(0)
    for(let i=0;i<4;i++)player.seek(i/8)
    durations.length=0
    return init
  })
  const start=await metrics()
  const rows=await page.evaluate(n=>{
    const rows=[]
    for(let i=0;i<n;i++){
      const before=performance.now(),t=i*.4375
      player.seek(t)
      const ms=performance.now()-before
      const {frames,pose,raster}=player.getState()
      rows.push({t,ms,frames,pose,raster,events:durations.splice(0)})
    }
    return rows
  },count)
  const end=await metrics()
  assert.equal(rows.length,count)
  await mkdir(out,{recursive:true})
  await page.locator('canvas').screenshot({path:join(out,'last.png')})
  const finished=await page.evaluate(()=>{player.destroy();return player.getState()})
  assert.equal(finished.phase,'destroyed')
  assert.deepEqual(errors,[])
  const mean=fn=>Number((rows.reduce((s,r)=>s+fn(r),0)/count).toFixed(4))
  const cost=method=>mean(r=>r.events.filter(e=>e.method===method).reduce((s,e)=>s+e.ms,0))
  for(const row of rows){
    const reuse=!!row.raster.reused
    const river=['stern','arch','tea'].includes(shot)
    if(reuse)assert.notEqual(mode,'auto')
    const draws=row.events.filter(e=>e.method==='draw')
    if(reuse&&river){
      assert.deepEqual(draws.map(e=>e.kind).sort(),[1,6,7])
    }else if(shot==='axis'&&reuse){
      assert.deepEqual(draws.map(e=>e.kind),Math.abs(((row.t+9)%29+29)%29-9)<8?[5]:[])
    }else assert.equal(draws.length>0,!reuse)
    assert.equal(row.events.filter(e=>e.method==='shade').length,reuse&&!river?0:1)
  }
  const summary={ms:mean(r=>r.ms),cpuMs:Math.round(1e6*(end.ThreadTime-start.ThreadTime)/count)/1000,
    calls:mean(r=>r.raster.calls),clear:cost('clear'),draw:cost('draw'),shade:cost('shade'),weather:cost('weather')}
  assert.ok(summary.cpuMs>0)
  const report={browser:browser.version(),cpu:os.cpus()[0].model,load:os.loadavg(),date:new Date(),
    bundle:await hash('index.js'),manifest:await hash('manifest.json'),argv:process.argv.slice(2),
    info,initial,start,end,rows,summary}
  await writeFile(join(out,'profile.json'),JSON.stringify(report,null,2)+'\n')
  console.log('Controlled samples',JSON.stringify(summary))
}finally{http.close();await browser.close()}
