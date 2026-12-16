/** Time real WebGL2 or software interactions. A 1 px synchronous read is included on each sample to drain the GPU queue. */
import {launch,diagnostics,local} from './serve.mjs'
import {writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
const [directory,file,sizes='desk,pocket',mode='auto',samples='18',repeat='1']=process.argv.slice(2)
const folder=resolve(directory)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const server=await local({directory:folder})
const browser=await launch()
const log={browser:browser.version(),mode,labels:sizes.split(','),repeat:+repeat,
  method:'loopback Chromium SwiftShader, DPR 1, synchronous 1x1 readPixels or getImageData after drawing; JS wall time includes presentation wait',
  files:{},runs:[]}
for(const path of ['main.js','studio.js','assets/studio.bin','assets/bay.glb','assets/boat.glb']){
  const bytes=await readFile(join(folder,path))
  log.files[path]={sha256:sha(bytes),bytes:bytes.length}
}
const screens={desk:[1440,900,'bay'],pocket:[390,844,'boat'],small:[320,640,'bay'],wide:[932,465,'boat']}
try{
 for(let pass=1;pass<=Number(repeat);pass++)for(const size of log.labels){
   const [width,height,key]=screens[size]
   const p=await browser.newPage({viewport:{width,height},hasTouch:key==='boat',isMobile:key==='boat'})
   const errors=diagnostics(p)
   const before=server.requests.length
   await p.goto(server.origin+'/index.html?study='+key+'&quality='+mode,{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>document.body.dataset.state==='ready')
   const t=await p.evaluate(async samples=>{
     const cn=document.querySelector('canvas'),engine=document.body.dataset.engine??'webgl'
     const gl=engine==='webgl'?cn.getContext('webgl2'):null
     const ctx=gl?null:cn.getContext('2d')
     const body=document.body
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     const view=()=>JSON.parse(body.dataset.view)
     const pixel=new Uint8Array(4)
     const complete=()=>gl?gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel):ctx.getImageData(0,0,1,1)
     const now=()=>performance.now()
     await frame();complete()
     const first=now(),initial=view()
     const info=gl?.getExtension('WEBGL_debug_renderer_info')
     const driver=ctx?'WebAssembly':info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown'
     const times=async run=>{
       const out=[]
       let start=now()
       for(let i=0;i<samples;i++){
          run(i)
          await frame();complete()
          const end=now()
          out.push({ms:end-start,...view()})
          start=end
       }
       const dt=out.map(x=>x.ms).sort((a,b)=>a-b)
       return {out,fps:1000*samples/dt.reduce((a,b)=>a+b,0),median:dt[Math.floor(samples/2)],p95:dt[Math.ceil(.95*samples)-1]}
     }
     const orbit=await times(()=>cn.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',repeat:true})))
     const slider=document.querySelector('#timeline')
     const move=await times(i=>{
       slider.value=String(7+35*((i+1)/samples))
       slider.dispatchEvent(new Event('input',{bubbles:true}))
     })
     const paint=performance.getEntriesByType('paint').map(e=>[e.name,e.startTime])
     return {initial,first,driver,engine,paint,orbit,move,error:gl?.getError()??0}
   },Number(samples))
   const requested=server.requests.slice(before)
   const payload=requested.reduce((n,r)=>n+r.size,0)
   assert.deepEqual(errors,[])
   assert.equal(t.error,0)
   assert.equal(new Set(t.orbit.out.map(t=>t.yaw)).size,+samples)
   assert.equal(new Set(t.move.out.map(t=>t.frame)).size,+samples)
   log.runs.push({pass,size,width,height,key,requested,payload,...t})
   console.log(pass,size,mode,payload,t.first.toFixed(1),t.orbit.fps.toFixed(2),t.move.fps.toFixed(2))
   await p.close()
   await writeFile(file,JSON.stringify(log,null,2)+'\n')
 }
}finally{await browser.close();server.close()}
