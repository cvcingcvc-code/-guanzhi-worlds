// A real-time stability run. No virtual clock. Occasional switches,
// reading, rotating and navigating keep the active WebGL page exercised.
// Compare visits at equal positions after an identical interaction cycle.
// Use metrics:walk separately for timing, without the allocation probes.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/endurance')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const duration=Number(process.env.SECONDS_RUN||1800)
const cycles=Number(process.env.SWITCHES||20)
assert(Number.isFinite(duration)&&duration>=0&&duration<=86400&&Number.isInteger(cycles)&&cycles>=4&&cycles<=500)
await mkdir(out,{recursive:true})
const root=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:root}),browser=await launch()
const mobile=width<=900
const data={version:2,engine:browser.version(),width,height,duration,cycles,notes:'Real elapsed time. GL allocations count objects, not driver bytes. JS after explicit GC. Not a timing benchmark.',samples:[],complete:false}
const save=()=>writeFile(out+'/endurance.json',JSON.stringify(data,null,2)+'\n')
const tenth=v=>Math.round(v*10)/10
// Extra diagnostic only. Snapshots can include private application data.
// Only sums by VM category and fixed label leave the local test process.
// Timing and memory curves with this enabled must be reported separately.
async function sampleHeap(cdp,i){
  const chunks=[]
  const take=({chunk})=>chunks.push(chunk)
  cdp.on('HeapProfiler.addHeapSnapshotChunk',take)
  try{await cdp.send('HeapProfiler.takeHeapSnapshot',{captureNumericValue:false})}
  finally{cdp.off('HeapProfiler.addHeapSnapshotChunk',take)}
  const {snapshot:{meta},nodes,strings}=JSON.parse(chunks.join(''))
  chunks.length=0
  const ix=k=>meta.node_fields.indexOf(k)
  const ti=ix('type'),labels=meta.node_types[ti],ni=ix('name'),si=ix('self_size')
  const totals=Object.create(null),groups=Object.create(null)
  function add(target,k,b){
    const row=target[k]??={n:0,bytes:0}
    row.n++;row.bytes+=b
  }
  for(let n=0;n<nodes.length;n+=meta.node_fields.length){
    const kind=labels[nodes[n+ti]],name=strings[nodes[n+ni]],size=nodes[n+si]
    add(totals,kind,size)
    let tag
    if(kind==='native'&&/ArrayBuffer/.test(name))tag='backing'
    if(kind==='native'&&/^(Node|HTML|SVG|CSS|Detached)/.test(name))tag='dom'
    if(kind==='native'&&/WebGL/.test(name))tag='gpu'
    if(kind==='native'&&/EventListener/.test(name))tag='events'
    if(kind==='object'&&/^(Uint|Int|Float|ArrayBuffer)/.test(name))tag='typed'
    if(kind==='object'&&/^(Set|WeakSet|Map|WeakMap)$/.test(name))tag='sets'
    if(kind==='object'&&/Context/.test(name))tag='state'
    if(kind==='code'){
      tag=/bytecode|compiled/i.test(name)?'bytecode':/feedback/i.test(name)?'feedback':
        /instruction|code |code$|code\)|^\(code/i.test(name)?'compiled':/scope/i.test(name)?'scope':'other-code'
    }
    if(tag)add(groups,tag,size)
  }
  await writeFile(out+'/totals-'+i+'.json',JSON.stringify({i,totals,groups}))
}
try{
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'})
  page.setDefaultTimeout(90000)
  const errors=diagnostics(page)
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    // Only retain weak references to closed maps. An ElementHandle in
    // this loop would pin each atlas and all of its SVG descendants.
    window.dismissed=[]
    const run=window.run={live:{},contexts:0,lost:0,frames:0,draws:0,background:0}
    const handles=new WeakSet(),active=new WeakSet()
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      const gl=original.call(this,type,...args)
      if(type==='webgl2'&&gl&&this.id==='vista'&&!active.has(gl)){
        active.add(gl);run.contexts++
        this.addEventListener('webglcontextlost',()=>run.lost++)
      }
      return gl
    }
    addEventListener('visibilitychange',()=>{if(document.hidden)run.background++})
    const proto=WebGL2RenderingContext.prototype
    for(const type of ['Buffer','Texture','Shader','Program','Framebuffer','Renderbuffer','VertexArray','Query','Sampler','Sync']){
      const a=type==='Sync'?'fenceSync':'create'+type,b='delete'+type
      const create=proto[a],destroy=proto[b]
      if(!create||!destroy)continue
      run.live[type]=0
      proto[a]=function(...args){
        const obj=create.apply(this,args)
        if(active.has(this)&&obj){handles.add(obj);run.live[type]++}
        return obj
      }
      proto[b]=function(obj){
        if(handles.delete(obj))run.live[type]--
        return destroy.call(this,obj)
      }
    }
    for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key]
      proto[key]=function(...args){
        if(active.has(this))run.draws++
        return fn.apply(this,args)
      }
    }
    let prev=0
    function count(){
      if(run.draws!==prev){run.frames++;prev=run.draws}
      requestAnimationFrame(count)
    }
    requestAnimationFrame(count)
  })
  const cdp=await page.context().newCDPSession(page)
  const tap=id=>mobile?page.tap(id):page.click(id)
  const shot=async id=>page.screenshot({path:out+'/'+id+'.jpg',quality:91})
  await page.goto(server.origin+'/?scene=river')
  const wait=selector=>page.locator(selector).waitFor({state:'visible'})
  const ready=land=>wait('#game[data-view="3d"][data-scene='+land+']')
  await ready('river')
  const started=performance.now()
  data.software=await page.evaluate(()=>{
    const gl=document.querySelector('#vista').getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return info?/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):null
  })
  await tap('#act')
  await tap('[data-choice="0"]')
  await tap('#sheet .close')
  for(let i=0;i<=cycles;i++){
    const land=i%2?'snow':'river'
    if(i){
      const until=started+1000*duration*i/cycles
      const last=await page.evaluate(()=>window.run.frames)
      const slack=until-performance.now()
      if(slack>0)await page.waitForTimeout(slack)
      if(slack>12000)assert((await page.evaluate(()=>window.run.frames))>last,'visible idle animation stalled')
      await tap('.world-select')
      await tap('[data-land='+land+']')
      await ready(land)
    }
    await page.keyboard.down('r')
    const final=await page.evaluate(()=>window.run.frames+3)
    try{await (await page.waitForFunction(n=>window.run.frames>=n,final)).dispose()}
    finally{await page.keyboard.up('r')}
    await tap('#head [data-do=atlas]')
    await wait('#sheet .atlas')
    await page.evaluate(()=>{window.dismissed.push(new WeakRef(document.querySelector('#sheet .atlas')))})
    await tap('#sheet .close')
    await tap('#book')
    await wait('#sheet.sheet-journal[open]')
    await cdp.send('HeapProfiler.collectGarbage')
    const heap=await cdp.send('Runtime.getHeapUsage')
    const dom=await cdp.send('Memory.getDOMCounters')
    const entry=await page.evaluate(()=>{
      const gl=document.getElementById('vista').getContext('webgl2')
      const oldMaps=window.dismissed.filter(ref=>ref.deref()).length
      return {...window.run,oldMaps,error:gl.getError(),stamps:document.getElementById('counter').textContent}
    })
    const sample={index:i,land,...dom,embedderMiB:tenth(heap.embedderHeapUsedSize/1048576),elapsed:tenth((performance.now()-started)/1000),jsMiB:tenth(heap.usedSize/1048576),buffersMiB:tenth(heap.backingStorageSize/1048576),...entry}
    data.samples.push(sample)
    console.log('visit',i,land,sample.elapsed,sample.jsMiB,sample.buffersMiB,sample.frames,sample.nodes,sample.oldMaps,JSON.stringify(sample.live))
    if(process.env.HEAP_TOTALS==='1'&&[2,8,16,24,32,40,cycles].includes(i))await sampleHeap(cdp,i)
    await save()
    assert.equal(sample.contexts,1)
    assert.equal(sample.oldMaps,0,'a dismissed atlas is still retained')
    assert.equal(sample.error,0)
    assert.equal(sample.lost,0)
    assert.equal(sample.background,0)
    assert.ok(sample.live.Sync<=1&&sample.live.Sync>=0)
    if(land==='river')assert.equal(sample.stamps,'1/5')
    if(i>0)assert(sample.frames>data.samples[i-1].frames)
    await tap('#sheet .close')
    if(i<=1||i===cycles||i===Math.floor(cycles/2)||i===cycles-1)await shot('stage-'+i)
    assert.deepEqual(errors,[])
  }
  const last=data.samples.at(-1)
  assert(last.elapsed>=duration)
  for(const land of ['river','snow']){
    // Some buffers, e.g. signs that are visible from one bearing, upload
    // lazily. Track the range rather than equating a different view to a leak.
    const rows=data.samples.filter(r=>r.land===land&&r.index>=1)
    for(const key of ['Program','Framebuffer','Renderbuffer','Texture','Buffer','VertexArray']){
      const counts=rows.map(r=>r.live[key])
      const drift=counts.at(-1)-counts[0]
      const growth=counts.length>3&&counts.slice(1).every((n,j)=>n>counts[j])
      assert(!growth,land+' steady growth in '+key)
      if(key==='Framebuffer'||key==='Renderbuffer')assert.equal(drift,0,land+' render targets')
    }
  }
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status>=400))
  data.complete=true
  console.log('Completed',last.elapsed,'seconds',cycles,'switches, one context, no page errors or context loss')
}finally{
  await save()
  await browser.close();server.close()
}
