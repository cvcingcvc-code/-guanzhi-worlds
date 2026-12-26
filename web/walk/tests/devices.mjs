// Count live resources allocated by the actual scene canvas. No retained GL
// references, synthetic GPU, timer overrides or calls to the game internals.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/devices')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const report=[]
const turns=Number(process.env.HEAP_SWITCHES??6)
assert(Number.isInteger(turns)&&turns>=6&&turns<=300&&turns%2===0)
const memory=[]
try{
  const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
  const touch=width<900
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
  const wait=s=>page.locator(s).waitFor()
  const shot=id=>page.screenshot({path:out+'/'+id+'.jpg',quality:95})
  await page.addInitScript(()=>{
    window.stages=[]
    const ids=new WeakMap()
    const fn=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      const gl=fn.call(this,name,...args)
      if(name==='webgl2'&&this.id==='vista'&&gl&&!ids.has(gl)){
        const record={lost:0}
        window.stages.push(record)
        ids.set(gl,record)
        this.addEventListener('webglcontextlost',()=>record.lost++)
      }
      return gl
    }
    const g=WebGL2RenderingContext.prototype
    for(const key of ['Buffer','Texture','Shader','Program','Framebuffer','Renderbuffer','VertexArray']){
      const live=new WeakSet()
      for(const op of ['create','delete']){
        const original=g[op+key]
        g[op+key]=function(...args){
          const obj=original.apply(this,args),rec=ids.get(this)
          if(rec){
            if(op==='create'&&obj){live.add(obj);rec[key]=(rec[key]||0)+1}
            if(op==='delete'&&live.delete(args[0]))rec[key]--
          }
          return obj
        }
      }
    }
  })
  const ready=land=>wait('#game[data-view="3d"][data-scene='+land+']')
  const enter=async land=>{
    await tap('.world-select')
    await tap('[data-land='+land+']')
  }
  const start=()=>page.goto(server.origin+'/?scene=river')
  const snapshots=process.env.HEAP_TYPES?(await import('./heap-types.mjs')).heapTypes:undefined
  const cdp=process.env.HEAP_SWITCHES?await page.context().newCDPSession(page):null
  if(cdp)await cdp.send('Runtime.enable')
  await start()
  for(let i=0;i<=turns;i++){
    const land=i%2?'snow':'river'
    if(i)await enter(land)
    await ready(land)
    const current=await page.evaluate(()=>{
      const el=document.querySelector('#vista'),gl=el.getContext('webgl2')
      return {n:window.stages.length,live:window.stages.at(-1),error:gl.getError(),hour:el.dataset.light}
    })
    console.log(i,land,JSON.stringify(current))
    report.push(current)
    if(cdp){
      await cdp.send('HeapProfiler.collectGarbage')
      const heap=await cdp.send('Runtime.getHeapUsage')
      const counters=await cdp.send('Memory.getDOMCounters')
      const mib=value=>Math.round(value/10485.76)/100
      memory.push({index:i,land,js:mib(heap.usedSize),buffers:mib(heap.backingStorageSize),embedder:mib(heap.embedderHeapUsedSize),...counters})
      if(i%10===0)console.log('HEAP',memory.at(-1))
      if(snapshots&&[10,30,turns].includes(i))
        await writeFile(out+'/groups-'+i+'.json',JSON.stringify(await snapshots(cdp),null,2)+'\n')
    }
    if(i===0||i===5||i===6||i>=turns-1)await shot(land+i)
    if(i===2){
      await tap('#act')
      await tap('[data-choice="0"]')
      await tap('#sheet .close')
    }
  }
  assert.equal(await page.textContent('#counter'),'1/5')
  for(const [i,frame] of report.entries()){
    assert.equal(frame.error,0)
    assert.equal(frame.n,1,'new stage acquired a second GPU context')
    assert.equal(frame.live.lost,0)
    if(i>=3)assert.deepEqual(frame.live,report[i-2].live,'matching scenes have different live allocations')
  }
  await page.route('**/art/bay.bin',route=>route.fulfill({status:200,contentType:'application/octet-stream',body:'short'}),{times:1})
  await start();await ready('river')
  await enter('snow')
  await wait('#game[data-view=map][data-scene=snow]')
  await wait('#toast:not([hidden])')
  await tap('#head [data-do=options]')
  await tap('#sheet [data-do=three]');await ready('snow')
  await shot('recovered')
  await enter('river');await ready('river')
  assert.equal(await page.textContent('#counter'),'1/5')
  assert.equal(await page.evaluate(()=>window.stages.length),2,'bad surface was not replaced exactly once')
  assert.deepEqual(errors,[])
  console.log('OK stable resources, context reuse, corrupt transfer, fresh device recovery, preserved stamp')
}finally{
  if(memory.length)await writeFile(out+'/heap.json',JSON.stringify(memory,null,2)+'\n')
  await writeFile(out+'/devices.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
