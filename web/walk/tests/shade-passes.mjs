// Hold the game clock with reduced motion. Only change the real render
// pass (rest, motion, photo-quality reflections, rest). BASELINE points
// at the JSON captured from another build on this same driver.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/shade-passes')
const baseline=process.env.BASELINE?JSON.parse(await readFile(process.env.BASELINE,'utf8')):null
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
await mkdir(out,{recursive:true})
const script=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
const signal=new AbortController().signal
const canvas=document.querySelector('#vista'),device=createDevice(canvas)
const {renderer,context:gl}=device
const direct=renderer.renderBufferDirect.bind(renderer)
const phases=new Set(),maps=new Set()
window.textures=()=>Array.from(maps,c=>c.toDataURL())
let stage,valid=true
renderer.renderBufferDirect=(c,s,g,m,o,group)=>{
  if(m.map?.image instanceof HTMLCanvasElement&&!m.isSpriteMaterial)maps.add(m.map.image)
  const pass=m.uniforms?.reflectionPass
  if(g.attributes.ink&&pass&&!s.overrideMaterial){
    phases.add(pass.value)
    if(Boolean(m.defines.QUICK_COLOUR)!==Boolean(pass.value))valid=false
  }
  direct(c,s,g,m,o,group)
}
window.setup=async land=>{
  stage?.dispose()
  stage=await createView(canvas,land,await loadModel(land,signal),signal,'auto','scene',device)
  window.pose=(name,hour,view)=>{
    stage.setHour(hour)
    const w=new Walker(land)
    if(view){
      const [x,z,yaw,pitch]=view
      Object.assign(w,{x,z,yaw,pitch,eyes:true,face:yaw})
    }
    let boat
    if(name==='bridge'){
      boat=new Skiff('boat');boat.sail('canal')
      for(let i=0;i<84;i++)boat.update(.04,0,0)
    }
    window.frame=mode=>{
      const moving=mode==='moving'
      stage.setQuality(moving?'smooth':mode==='fine'?'fine':'auto')
      phases.clear()
      const t=performance.now()
      stage.draw(w,0,!moving,boat,'boat',moving)
      const bytes=new Uint8Array(canvas.width*canvas.height*4)
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      const ms=Math.round((performance.now()-t)*10)/10
      let energy=0
      for(let i=0;i<bytes.length;i+=4)energy+=bytes[i]+bytes[i+1]+bytes[i+2]
      const image=canvas.toDataURL('image/png').split(',')[1]
      const {calls,triangles}=renderer.info.render
      return {image,mode,width:canvas.width,height:canvas.height,calls,triangles,ms,valid,phases:[...phases],energy,
        programs:renderer.info.programs.length,err:gl.getError()}
    }
  }
}
window.done=()=>{stage.dispose();const n=renderer.info.programs.length;device.close();return n}`
const built=await build({stdin:{contents:script,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([['/probe.js',built.outputFiles[0].contents],['/probe.html','<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./probe.js"></script>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const report={width,height,engine:browser.version(),softwareInk:process.env.SOFTWARE_INK==='1',frames:[]}
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  // A second, explicitly separate experiment can pin the 2D canvas backend.
  // This never applies to WebGL or to a normal game page.
  if(report.softwareInk)await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(ctx,opts){
      return get.call(this,ctx,ctx!=='2d'?opts:{...opts,willReadFrequently:true})
    }
  })
  await page.goto(server.origin+'/probe.html')
  await page.waitForFunction(()=>!!window.setup)
  const matrix={
    river:{dock:['scene'],bridge:['night'],tea:['dusk',[-11.08,3.31,-1.431,.19]],bank:['dawn',[6.092,-.527,-1.29,-.015]]},
    snow:{court:['scene'],plum:['night',[-10.246,9.622,-1.811,-.058]],roof:['dawn',[-.73,-13.99,.132,-.67]]}
  }
  for(const [land,poses] of Object.entries(matrix)){
    await page.evaluate(world=>window.setup(world),land)
    for(const [name,view] of Object.entries(poses)){
      await page.evaluate(args=>window.pose(...args),[name,...view])
      let warm
      for(const mode of ['rest','moving','fine','restored','moving2','again']){
        const {image,...stats}=await page.evaluate(phase=>window.frame(phase),mode==='moving2'?'moving':mode)
        const bytes=Buffer.from(image,'base64')
        const sha=createHash('sha256').update(bytes).digest('hex')
        const row={land,name,...stats,mode,sha}
        if(!mode.endsWith('2')&&mode!=='again')await writeFile(join(out,name+'-'+mode+'.png'),bytes)
        report.frames.push(row)
        assert.equal(row.err,0)
        assert(row.energy>row.width*row.height*30&&row.calls>3&&row.triangles>2000)
        if(process.env.LEGACY!=='1')assert(row.valid)
        if(mode.startsWith('moving'))assert(row.phases.includes(2)&&!row.phases.includes(0))
        else assert(row.phases.includes(0)&&!row.phases.includes(2))
        if(mode==='fine')assert(!row.phases.includes(1))
        if(mode==='restored')warm=row.programs
        if(warm)assert.equal(row.programs,warm)
      }
      console.log('OK',land,name,report.frames.slice(-6).map(r=>r.phases.join('/')),warm,'programs')
    }
  }
  const images=await page.evaluate(()=>window.textures())
  report.maps=images.map(data=>createHash('sha256').update(data).digest('hex'))
  report.remaining=await page.evaluate(()=>window.done())
  assert.equal(report.remaining,0)
  assert.deepEqual(errors,[])
  if(baseline){
    assert.equal(baseline.engine,report.engine)
    assert.equal(baseline.softwareInk,report.softwareInk)
    assert.deepEqual(baseline.maps,report.maps)
    function comparable(rows){
      return rows.map(({land,name,mode,width,height,phases,calls,triangles,energy,sha})=>({land,name,mode,width,height,phases,calls,triangles,energy,sha}))
    }
    assert.deepEqual(comparable(report.frames),comparable(baseline.frames))
    report.matched=report.frames.length
    console.log('OK matched all buffers, draws, triangle counts and PNG digests',report.matched)
  }
}finally{
  await writeFile(join(out,'passes.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
