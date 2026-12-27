// Every change of hour must repaint the entire light map. Count the shader
// lifecycle separately, without relying on the driver's own program cache.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {createHash} from 'node:crypto'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/relight')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const record=process.env.RECORD==='1'
const baseline=process.env.BASELINE?JSON.parse(await readFile(process.env.BASELINE,'utf8')):null
if(record)assert(!baseline,'record and compare separately')
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
import {lighting} from './light'
import {Scene,MeshBasicMaterial,WebGLRenderTarget} from 'three'
const canvas=document.getElementById('vista')
const d=createDevice(canvas),gl=d.context,r=d.renderer
const signal=new AbortController().signal
let view,track,programs=new Set()
const call=r.render.bind(r)
let state
const names=['createProgram','linkProgram','deleteProgram','getProgramInfoLog','getActiveUniform','getActiveAttrib','compileShader']
for(const name of names){
  const original=gl[name]
  gl[name]=function(...args){
    const t=performance.now()
    const result=original.apply(this,args)
    if(state){
      state[name]++
      state.glMs+=performance.now()-t
      if(name==='createProgram')programs.add(result)
    }
    if(name==='deleteProgram'&&programs.delete(args[0]))track.removed++
    return result
  }
}
r.render=(scene,camera)=>{
  if(!scene.overrideMaterial?.isMeshDepthMaterial)return call(scene,camera)
  const s=performance.now()
  state=Object.fromEntries(names.map(k=>[k,0]))
  state.glMs=0
  try{
    call(scene,camera)
    track.maps.push({...state,elapsed:performance.now()-s,draws:r.info.render.calls,triangles:r.info.render.triangles})
  }finally{state=null}
}
window.openStage=async land=>{
  const model=await loadModel(land,signal)
  const w=new Walker(land),v=new Skiff('boat')
  track={maps:[],removed:0}
  view=await createView(canvas,land,model,signal,'auto','scene',d)
  const point=new Uint8Array(4)
  window.step=hour=>{
    const aboard=hour==='aboard'
    if(!aboard)view.setHour(hour)
    const t=performance.now()
    view.draw(w,0,true,aboard?v:undefined)
    const draw=performance.now()
    gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,point)
    const end=performance.now()
    const row={hour,actual:canvas.dataset.light,ms:end-t,submit:draw-t,...track,
      live:programs.size,programCount:r.info.programs.length,err:gl.getError(),pixel:[...point],
      image:canvas.toDataURL('image/png').split(',')[1]}
    track={maps:[],removed:0}
    return row
  }
}
window.end=()=>{
  view.dispose()
  return {shadows:programs.size,total:r.info.programs.length,deleted:track.removed}
}
window.fault=()=>{
  const light=lighting('river',true)
  const target=new WebGLRenderTarget(8,8),outside=new MeshBasicMaterial()
  const scene=new Scene(),real=r.render
  const injected=Error('Simulated failed light pass')
  let caught=false
  try{
    scene.overrideMaterial=outside
    r.setRenderTarget(target)
    r.render=()=>{throw injected}
    try{light.bake(r,scene)}catch(e){caught=e===injected}
    if(!caught||scene.overrideMaterial!==outside||r.getRenderTarget()!==target)return false
    r.render=real
    light.bake(r,scene)
    return scene.overrideMaterial===outside&&r.getRenderTarget()===target&&gl.getError()===0
  }finally{
    r.render=real
    r.setRenderTarget(null)
    target.dispose()
    outside.dispose()
    light.dispose()
  }
}
window.done=()=>d.close()`
const result=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/lamp.js',result.outputFiles[0].contents],['/lamp.html','<!doctype html><meta charset="utf-8"><meta name=viewport content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id=vista></canvas><script type=module src="./lamp.js"></script>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const report={width,height,record,engine:browser.version(),method:'Same viewport, motion disabled. Depth-only pass calls. Draw through centre readPixels in ms. PNG encoding outside timing.',rows:[],released:[]}
const rows=report.rows
try{
  const page=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  // Avoid platform font raster differences in the auxiliary textures.
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(ctx,opts){
      return get.call(this,ctx,ctx!=='2d'?opts:{...opts,willReadFrequently:true})
    }
  })
  await page.goto(server.origin+'/lamp.html')
  await page.waitForFunction(()=>!!window.openStage)
  for(const land of ['river','snow']){
    await page.evaluate(q=>window.openStage(q),land)
    const hours=['scene','dawn','night','dusk','dusk',...(land==='river'?['aboard','dusk']:[]),'scene','night','dawn','dusk']
    let last
    for(const [i,hour] of hours.entries()){
      const {image,...state}=await page.evaluate(h=>window.step(h),hour)
      const bytes=Buffer.from(image,'base64')
      const sha=createHash('sha256').update(bytes).digest('hex')
      const row={land,...state,sha}
      rows.push(row)
      if(i<7)await writeFile(out+'/'+land+'-'+i+'-'+hour+'.png',bytes)
      assert.equal(state.actual,hour==='aboard'?'night':hour)
      assert.equal(state.err,0)
      assert(state.pixel[3]&&state.pixel.slice(0,3).some(c=>c>8))
      const changed=last!==state.actual
      assert.equal(state.maps.length,+changed)
      const layer=state.maps[0]
      if(changed){
        assert(layer.draws>5&&layer.triangles>5000)
        const linked=+(i===0||record)
        assert.equal(layer.linkProgram,linked)
        assert.equal(layer.createProgram,linked)
        assert.equal(layer.compileShader,linked*2)
        if(!linked)for(const key of ['getProgramInfoLog','getActiveUniform','getActiveAttrib'])assert.equal(layer[key],0,key)
      }
      if(!changed)assert.equal(sha,rows.at(-2).sha)
      assert.equal(state.live,+!record)
      assert.equal(state.removed,+(record&&changed))
      last=state.actual
    }
    const released=await page.evaluate(()=>window.end())
    report.released.push({land,...released})
    assert.deepEqual(released,{shadows:0,total:0,deleted:+!record})
    console.log('OK',land,hours.length,'frames and release',released)
  }
  if(!record){
    report.restored=await page.evaluate(()=>window.fault())
    assert.equal(report.restored,true,'restore previous shadow state after an interrupted and a successful draw')
  }
  await page.evaluate(()=>window.done())
  assert.deepEqual(errors,[])
  const maps=rows.flatMap(q=>q.maps)
  report.totals=Object.fromEntries(['compileShader','linkProgram','getProgramInfoLog','getActiveAttrib','getActiveUniform'].map(k=>[k,maps.reduce((s,q)=>s+q[k],0)]))
  if(baseline){
    assert(baseline.record)
    for(const k of ['engine','width','height'])assert.equal(report[k],baseline[k])
    const compare=x=>x.rows.map(({land,hour,actual,sha,maps})=>[land,hour,actual,sha,...maps.map(({draws,triangles})=>[draws,triangles])])
    assert.deepEqual(compare(report),compare(baseline),'same GL output, light and geometry')
    report.matched=rows.length
  }
  console.log('OK',maps.length,'depth passes',report.totals,report.matched||'')
}finally{
  await writeFile(out+'/relight.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
  server.close()
}
