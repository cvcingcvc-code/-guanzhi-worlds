/** Time the released page from its local HTTP entry point. No screenshots during sampling. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {arch,cpus,platform,release} from 'node:os'
import {basename,dirname,join,resolve} from 'node:path'
import {diagnostics,launch,local} from '../tests/serve.mjs'

const [source,output,mode='full']=process.argv.slice(2)
assert.ok(source && output && ['full','quick'].includes(mode))
const desktop={viewport:{width:1440,height:900}}
const touch={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}
const site=resolve(source),prefix='/'+basename(site)+'/'
const sha=buffer=>createHash('sha256').update(buffer).digest('hex')
const bytes=await readFile(join(site,'manifest.json')),files=JSON.parse(bytes)
assert.ok(files['mural.js'] && files['assets/pond.glb'])
for (const [name,file] of Object.entries(files)) {
  const buffer=await readFile(join(site,name))
  assert.equal(file.sha256,sha(buffer),name)
  assert.equal(file.bytes,buffer.length)
}
await mkdir(output)
const limit=async name=>readFile('/sys/fs/cgroup/'+name,'utf8').then(s=>s.trim(),()=>null)
const browser=await launch()
const server=await local({directory:dirname(site)})
const url=server.origin+prefix
const readout={method:'A new context on each visit. Navigation time origin to the first real WebGL draw and synchronous 1 × 1 centre readback. FPS uses completed frame intervals including readback.',
  mode,started:new Date().toISOString(),browser:browser.version(),node:process.version,
  cpu:cpus()[0]?.model,cpuMax:await limit('cpu.max'),memoryMax:await limit('memory.max'),
  system:[platform(),release(),arch()],entry:prefix,manifest:sha(bytes),runs:[]}
const save=()=>writeFile(join(output,'measure.json'),JSON.stringify(readout,null,2)+'\n')
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]

async function visit(options,iteration) {
  const settings={...options,reducedMotion:'no-preference'}
  const page=await browser.newPage(settings)
  const errors=diagnostics(page),external=[]
  const frames=iteration===1 ? (mode==='full'?7:3) : 0
  page.setDefaultTimeout(300000)
  page.on('request',request=>{
    if(!request.url().startsWith(url) && !/^(blob:|data:)/.test(request.url())) external.push(request.url())
  })
  const first=server.requests.length
  try {
    await page.addInitScript(count=>{
      const target=window.traces={idle:[],travel:[]}
      const read=()=>{
        const submitMs=performance.now()
        const canvas=document.querySelector('canvas')
        const gl=canvas.getContext('webgl2')
        const pixel=new Uint8Array(4)
        gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        const readyMs=performance.now()
        return {submitMs,readyMs,waitMs:readyMs-submitMs,error:gl.getError(),centre:[...pixel],canvas:[canvas.width,canvas.height]}
      }
      window.addEventListener('dh:fallback',event=>{target.failure=event.detail})
      window.addEventListener('dh:ready',event=>{
        target.initial={...read(),shot:event.detail}
        const gl=document.querySelector('canvas').getContext('webgl2')
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        target.driver=ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        target.antialias=gl.getContextAttributes().antialias
        target.done=count===0
      },{once:true})
      window.addEventListener('dh:draw',event=>{
        if (target.done || !target.initial || !event.detail.moving) return
        const visiting=event.detail.walking
        if(visiting && !event.detail.at) return
        const data=visiting ? target.travel : target.idle
        const sample={...read(),...event.detail}
        if(data.length) sample.intervalMs=sample.readyMs-data.at(-1).readyMs
        data.push(sample)
        if (data.length===count) {
          if (visiting) target.done=true
          else document.getElementById('cruise').click()
        }
      })
    },frames)
    await page.goto(url)
    await page.waitForFunction(()=>window.traces.failure || window.traces.done)
    const run=await page.evaluate(async()=>{
      const viewer=await import('./mural.js')
      const state=viewer.inspect()
      viewer.destroy()
      const transfer=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
        .reduce((sum,item)=>sum+item.transferSize,0)
      return {...window.traces,state,transfer,disposed:viewer.inspect()}
    })
    assert.ok(!run.failure,JSON.stringify({run,errors}))
    assert.equal(run.initial.shot,'pond')
    assert.equal(run.state.phase,'ready')
    assert.equal(run.state.bytes,files['assets/pond.glb'].bytes)
    assert.ok(run.state.alive && run.state.motion)
    assert.equal(run.disposed.phase,'closed')
    for(const k of ['bytes','geometries','textures','triangles']) assert.equal(run.disposed[k],0,k)
    for(const s of [run.initial,...run.idle,...run.travel]) {
      assert.equal(s.error,0)
      assert.ok(s.readyMs>=s.submitMs && s.centre[3]===255)
    }
    const requests=server.requests.slice(first)
    assert.equal(requests.filter(r=>r.path.endsWith('.glb')).length,1)
    assert.ok(!requests.some(r=>r.status || r.path.includes('outside.') || r.path.includes('folio.')))
    assert.deepEqual(external,[])
    assert.deepEqual(errors,[])
    const report={iteration,settings,...run,requests,payload:requests.reduce((n,r)=>n+r.size,0)}
    if(frames) {
      for(const key of ['idle','travel']) {
        const rows=run[key]
        assert.equal(rows.length,frames)
        assert.ok(rows.every((r,i)=>!i || (r.intervalMs>0 && (key==='idle'?r.at===rows[0].at:r.at>rows[i-1].at))))
        report[key+'Fps']=1000*(rows.length-1)/(rows.at(-1).readyMs-rows[0].readyMs)
      }
      assert.ok(run.state.time>0 && run.state.position.at>run.idle[0].at)
    }
    readout.runs.push(report)
    await save()
    console.log(settings.viewport.width,iteration,Math.round(run.initial.readyMs),'ms',report.payload,'bytes')
  } catch(error) {
    console.error(errors,external)
    throw error
  } finally {
    await page.close()
  }
}

try {
  const devices=mode==='full'?[desktop,touch]:[desktop]
  for(let i=1;i<=(mode==='full'?3:1);i++) for(const device of devices) await visit(device,i)
  readout.summary={}
  for(const {viewport:{width}} of devices) {
    const rows=readout.runs.filter(r=>r.settings.viewport.width===width)
    readout.summary[width]={visits:rows.length,readyMedianMs:median(rows.map(r=>r.initial.readyMs)),
      submitMedianMs:median(rows.map(r=>r.initial.submitMs)),payloadBytes:rows[0].payload,
      transferBytes:rows[0].transfer,idleFps:rows[0].idleFps,travelFps:rows[0].travelFps}
  }
  readout.ended=new Date().toISOString()
  await save()
  console.log(readout.summary)
} finally {
  await browser.close()
  server.close()
}
