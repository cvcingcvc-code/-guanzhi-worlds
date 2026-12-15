/** A held shot must still animate weather, boats, foliage and water. Compare a redraw and a cache hit for every pose. */
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import os from 'node:os'
import {local,launch,fixture,diagnostics,base,open} from './serve.mjs'

const [out,shot='lantern',quality='light',w='704',loops='12',original,role]=process.argv.slice(2)
const width=Number(w),count=Number(loops)
assert.ok(out && width>255 && width%16===0 && Number.isInteger(count) && count>=3)
const bytes=await readFile(original||join(base,'index.js'))
const hash=data=>createHash('sha256').update(data).digest('hex')
const http=await local({files:fixture()}),browser=await launch()
const river=['stern','arch','tea'].includes(shot)
const held=river||['axis','lantern','gallery'].includes(shot)
await mkdir(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width,height:width*9/16+178}})
  const errors=diagnostics(page)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const now=async()=>(await cdp.send('Performance.getMetrics')).metrics.find(v=>v.name==='ThreadTime').value
  await page.route('**/index.js',r=>r.fulfill({body:bytes,contentType:'text/javascript'}))
  const info=await open(page,http.origin,{engine:'cpu',quality,shot,auto:false,paused:true})
  assert.ok(info.ok,JSON.stringify(info.errors))
  const poses=await page.evaluate(()=>{
    const canvas=document.querySelector('canvas')
    const read=()=>new Uint8Array(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.buffer)
    const snapshot=async()=>{
      const raw=read()
      const {raster,frames,pose,time,calls,triangles}=player.getState()
      const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',raw))].map(k=>k.toString(16).padStart(2,'0')).join('')
      return {hash,raster,frames,pose,time,calls,triangles,w:canvas.width,h:canvas.height}
    }
    window.capture=snapshot
    return (async()=>{
      const shots=[]
      for(const [x,y,z,t,level] of [[0,0,0,0,0],[.63,-.37,.85,1.23,1],[-1,.62,.45,3.87,.83],[1,-.81,-.86,5.46,.5]]){
        player.setPose({x:x+.235>1?0:x+.235,y,z})
        player.setWeather(level)
        player.seek(t)
        player.setPose({x,y,z})
        const redraw=await snapshot()
        player.seek(t+.72)
        const next=await snapshot()
        player.seek(t)
        const again=await snapshot()
        player.setWeather(0)
        const dry=await snapshot()
        player.setWeather(level)
        const back=await snapshot()
        shots.push({redraw,next,again,dry,back})
      }
      return shots
    })()
  })
  const reuse=(!original||role==='candidate')&&held
  for(const [k,{redraw,next,again,dry,back}] of poses.entries()){
    assert.equal(!!redraw.raster.reused,false)
    assert.ok(redraw.triangles>0)
    for(const row of [again,dry,back,next]){
      assert.equal(!!row.raster.reused,reuse)
      if(reuse&&shot==='axis')assert.equal(row.triangles,5*5496/3)
      else if(reuse&&river)assert.ok(row.triangles>0&&row.triangles<redraw.triangles)
      else assert.equal(row.triangles===0,reuse)
      assert.equal(row.raster.rasterBytes,redraw.raster.rasterBytes)
    }
    assert.equal(again.hash,redraw.hash)
    assert.equal(back.hash,redraw.hash)
    if(k){assert.notEqual(next.hash,redraw.hash);assert.notEqual(dry.hash,redraw.hash)}
  }
  const performance=[]
  for(const mode of ['manual','auto']){
    await page.evaluate(auto=>{player.setAuto(auto);for(const t of [0,.42,.74,1.2])player.seek(t)},mode==='auto')
    const before=await now()
    const batch=await page.evaluate(n=>{
      let reused=0
      const t=window.performance.now()
      for(let j=0;j<n;j++){
        player.seek(j*.4375+2)
        if(player.getState().raster.reused)reused++
      }
      return {wall:window.performance.now()-t,reused}
    },count)
    const threadMs=1000*((await now())-before)/count
    assert.equal(batch.reused,reuse&&mode==='manual'?count:0)
    performance.push({mode,...batch,count,threadMs,last:await page.evaluate(()=>capture())})
  }
  await page.evaluate(()=>{player.setAuto(false);player.seek(2.91);player.seek(2.91)})
  const before=await page.evaluate(()=>capture())
  await page.setViewportSize({width:width-88,height:width*9/16+178})
  await page.waitForFunction(w=>document.querySelector('canvas').width!==w,before.w)
  const resized=await page.evaluate(()=>capture())
  assert.notEqual(before.w,resized.w)
  const repeat=await page.evaluate(()=>{player.seek(2.91);return capture()})
  assert.equal(resized.hash,repeat.hash)
  assert.equal(!!repeat.raster.reused,reuse)
  const end=await page.evaluate(()=>{player.destroy();return player.getState()})
  assert.equal(end.phase,'destroyed')
  assert.deepEqual(errors,[])
  const result={shot,quality,width,browser:browser.version(),date:new Date(),cpu:os.cpus()[0].model,load:os.loadavg(),
    manifest:hash(await readFile(join(base,'manifest.json'))),bundle:hash(bytes),poses,performance,resize:{before,resized,repeat}}
  await writeFile(join(out,'test.json'),JSON.stringify(result,null,2)+'\n')
  console.log(shot,quality,'thread ms per seek',performance.map(r=>r.threadMs.toFixed(3)))
}finally{http.close();await browser.close()}
