/** Compare two kernels against the very same live geometry, textures, and camera.
 * Replays the raster commands only. Does not estimate whole-player frames per second.
 */
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {local,launch,fixture,diagnostics,base,open} from './serve.mjs'

const [out,variant,shot='arch',quality='light',w='704',loops='8']=process.argv.slice(2)
const count=Number(loops),width=Number(w)
assert.ok(out&&variant&&Number.isSafeInteger(count)&&count>1&&width>200)
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
const http=await local({files:fixture()}),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width,height:Math.ceil(width*9/16)+178}})
  const errors=diagnostics(page)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Performance.enable')
  const metrics=async()=>(await cdp.send('Performance.getMetrics')).metrics.find(r=>r.name==='ThreadTime').value
  await page.addInitScript(async b64=>{
    const original=WebAssembly.instantiate,alt=original.call(WebAssembly,Uint8Array.from(atob(b64),c=>c.charCodeAt(0)))
    WebAssembly.instantiate=async(...args)=>{
      const object=await original.apply(WebAssembly,args),a=object.exports
      if(!a?.weather||!a?.draw||!a?.shade||!a?.clear)return object
      const b=(await alt).instance.exports
      const log=[],api={...a}
      for(const key of ['clear','draw','shade','weather'])api[key]=(...v)=>{
        if(key==='clear')log.length=0
        // W41 restores clean static pixels in JS before a fresh snowfall. To
        // replay the equivalent complete pass, retain only the latest flake draw.
        if(key==='weather'&&log.at(-1)?.key==='weather')log.pop()
        log.push({key,v})
        return a[key](...v)
      }
      const buf=x=>x.memory.buffer
      const invoke=(x,n)=>{
        for(let i=0;i<n;i++)for(const {key,v} of log)x[key](...v)
      }
      window.compare=()=>{
        if(log[0]?.key!=='clear'||!log.some(s=>s.key==='shade'))throw Error('No commands')
        const heap=a.__heap_base.value
        if(b.__heap_base.value>heap)throw Error('Candidate heap overlaps input buffers')
        const cells=buf(a).byteLength-buf(b).byteLength
        if(cells>0)b.memory.grow(cells/65536)
        new Uint8Array(buf(b),heap).set(new Uint8Array(buf(a),heap))
        const setup=log.find(s=>s.key==='shade').v
        if(b.interior)b.interior(...setup.slice(9,13))
        invoke(b,1)
        const [w,h,,z,,address]=log.find(s=>s.key==='shade').v
        const image=x=>new Uint8Array(buf(x),address,w*h*4)
        const depth=x=>new Float32Array(buf(x),z,w*h)
        const p=image(a),q=image(b),za=depth(a),zb=depth(b)
        let different=0,significant=0,abs=0,max=0,holes=0
        for(let i=0;i<w*h;i++){
          const j=i*4
          const gap=Math.max(Math.abs(p[j]-q[j]),Math.abs(p[j+1]-q[j+1]),Math.abs(p[j+2]-q[j+2]))
          abs+=gap
          max=Math.max(max,gap)
          if(gap)different++
          if(gap>12)significant++
          if(!!za[i]!==!!zb[i])holes++
        }
        return {w,h,different,significant,max,holes,meanMax:abs/(w*h),calls:log.length}
      }
      window.drawPass=({candidate,n})=>{
        const before=performance.now()
        invoke(candidate?b:a,n)
        return performance.now()-before
      }
      window.picture=second=>{
        const [w,h,,,,address]=log.find(s=>s.key==='shade').v
        const canvas=document.createElement('canvas')
        canvas.width=w;canvas.height=h
        const src=new Uint8ClampedArray(buf(second?b:a),address,w*h*4)
        canvas.getContext('2d').putImageData(new ImageData(src,w,h),0,0)
        return canvas.toDataURL().split(',')[1]
      }
      return {exports:api}
    }
  },(await readFile(variant)).toString('base64'))
  const info=await open(page,http.origin,{engine:'cpu',quality,shot,auto:false,paused:true})
  assert.ok(info.ok,JSON.stringify(info.errors))
  const rows=[],passes=[]
  await mkdir(out,{recursive:true})
  for(const [id,x,y,z] of [['mid',0,0,0],['left',-1,.62,.45],['right',1,-.81,-.86]]){
    // Invalidate the held view before recording commands. This isolates the complete
    // pass, including its static depth input, from subsequent JS memory copies.
    const result=await page.evaluate(p=>{
      player.setPose({...p,x:p.x>.4?-.25:.75})
      player.setPose(p)
      return compare()
    },{x,y,z})
    rows.push({id,...result})
    for(const side of ['original','trial']){
      const png=await page.evaluate(b=>picture(b),side==='trial')
      await writeFile(join(out,id+'-'+side+'.png'),Buffer.from(png,'base64'))
    }
  }
  for(const candidate of [false,true,true,false])await page.evaluate(v=>drawPass(v),{candidate,n:5})
  for(const candidate of [false,true,true,false,false,true,true,false]){
    const before=await metrics()
    const wall=await page.evaluate(v=>drawPass(v),{candidate,n:count})
    const thread=(await metrics()-before)*1000
    passes.push({candidate,n:count,wall,thread,threadMs:thread/count})
  }
  const disposed=await page.evaluate(()=>{player.destroy();return player.getState()})
  assert.equal(disposed.phase,'destroyed')
  assert.deepEqual(errors,[])
  const average=second=>passes.filter(v=>v.candidate===second).reduce((n,p)=>n+p.threadMs,0)*.25
  const summary={first:average(false),second:average(true),ratio:average(true)/average(false)}
  const report={browser:browser.version(),cpu:os.cpus()[0].model,load:os.loadavg(),date:new Date(),
    bundle:await hash(join(base,'index.js')),manifest:await hash(join(base,'manifest.json')),candidate:await hash(variant),
    argv:process.argv.slice(2),info,rows,passes,summary}
  await writeFile(join(out,'kernel.json'),JSON.stringify(report,null,2)+'\n')
  console.log('Tested',shot,JSON.stringify(summary),rows.map(r=>r.significant+' / '+r.different).join(', '))
}finally{http.close();await browser.close()}
