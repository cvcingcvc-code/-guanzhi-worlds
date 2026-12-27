// Repeatable render cost of one delayed-callback frame in a cold scene.
// The sync at the centre is intentional here only. This does not measure
// presentation latency, physical GPU times, or a live device's frame rate.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const source=`import {createDevice,createView} from './renderer'
import {Walker} from './navigation'
import {loadModel} from './assets'
const canvas=document.getElementById('vista')
const signal=new AbortController().signal
const params=new URLSearchParams(location.search)
const q=params.get('quality'),land=params.get('scene')
const actor=new Walker(land),first=actor.yaw
const device=createDevice(canvas),gl=device.context,r=device.renderer
const view=await createView(canvas,land,await loadModel(land,signal),signal,q,'scene',device)
const sample=new Uint8Array(4)
const read=()=>gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample)
const show=(hold,still=false)=>view.draw(actor,0,still,undefined,'boat',hold?'hold':false)
show(false,true)
read()
view.busy(performance.now()+630,true,true)
let links=0,port,changes=0
const original=gl.linkProgram.bind(gl)
gl.linkProgram=(...args)=>{links++;return original(...args)}
const raw=gl.drawElements.bind(gl)
let real=gl.bindFramebuffer.bind(gl),screen=true
gl.bindFramebuffer=(target,next)=>{
  if(target!==gl.READ_FRAMEBUFFER)screen=!next
  return real(target,next)
}
let viewport=[...gl.getParameter(gl.VIEWPORT)]
const set=gl.viewport.bind(gl)
gl.viewport=(...v)=>{viewport=v;return set(...v)}
gl.drawElements=(...args)=>{
  if(screen)port=viewport.slice()
  return raw(...args)
}
for(const key of ['width','height']){
  const def=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,key)
  Object.defineProperty(canvas,key,{...def,set(value){changes++;def.set.call(this,value)}})
}
window.step=({i,hold,png})=>{
  actor.yaw=first+[.095,.246,.14,.31,.032,-.17][i%6]
  const start=performance.now()
  port=null
  show(hold)
  const issued=performance.now()
  read()
  const stop=performance.now()
  const px=[canvas.width,canvas.height]
  const sw=canvas.clientWidth,sh=canvas.clientHeight
  const hit=[.002,.5,.998].every(x=>[.002,.5,.998].every(y=>document.elementFromPoint(sw*x,sh*y)===canvas))
  const after=[...gl.getParameter(gl.VIEWPORT)]
  const {triangles,calls}=r.info.render
  const scaled=canvas.dataset.motionWindow??''
  const image=png?canvas.toDataURL('image/png').split(',')[1]:undefined
  return {i,hold,ms:+(stop-start).toFixed(2),submit:+(issued-start).toFixed(2),rgba:[...sample],
    px,port,after,calls,triangles,links,changes,hit,overflow:document.documentElement.scrollWidth>sw,
    scaled,image,scissor:gl.isEnabled(gl.SCISSOR_TEST),err:gl.getError()}
}
window.release=()=>{view.dispose();const residual=[r.info.programs.length,r.info.memory.geometries,r.info.memory.textures,canvas.style.transform];device.close();return residual}`
const out=resolve(process.env.OUT||'.artifacts/walk/held-window')
const [width,height]=(process.env.SIZE||'1280x800').split('x').map(Number)
const dpr=Number(process.env.DPR||1),count=Number(process.env.COUNT||6)
const scene=process.env.LAND||'river',quality=process.env.QUALITY||'auto'
assert(count>=2&&['auto','fine','smooth'].includes(quality))
const root=fileURLToPath(new URL('../src/',import.meta.url))
const sources=process.env.FROM?[['before',resolve(process.env.FROM)],['after',root]]:[['after',root]]
const files=new Map()
for(const [key,resolveDir] of sources){
  const js=await build({stdin:{contents:source,resolveDir},bundle:true,format:'esm',write:false})
  files.set('/'+key+'.js',js.outputFiles[0].contents)
  files.set('/'+key+'.html','<!doctype html><html lang=zh><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><link rel=stylesheet href="/walk.css"><main id=game><div id=stage><canvas id=vista></canvas></div></main><script type=module src="/'+key+'.js"></script></html>')
}
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const trials=[],report={engine:browser.version(),width,height,dpr,scene,quality,count,trials}
await mkdir(out,{recursive:true})
const pages=[]
try{
  for(const [name] of sources){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,deviceScaleFactor:dpr,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    await page.addInitScript(()=>{
      const proto=HTMLCanvasElement.prototype,get=proto.getContext
      proto.getContext=function(kind,opts){
        return get.call(this,kind,kind==='2d'?{...opts,willReadFrequently:true}:opts)
      }
    })
    await page.goto(server.origin+'/'+name+'.html?scene='+scene+'&quality='+quality)
    await page.waitForFunction(()=>!!window.step,null,{timeout:30000})
    pages.push({name,page,errors})
  }
  for(const [i,hold,label] of [[0,false,'start'],[1,true,'turn'],...Array.from({length:count},(_,i)=>[i+2,true,'']),[1,false,'rest']]){
    const pair=[]
    for(const {name,page} of i%2?pages.slice().reverse():pages){
      if(label)await page.bringToFront()
      const {image,...data}=await page.evaluate(p=>window.step(p),{i,hold,png:!!label})
      if(label){
        data.png=createHash('sha256').update(Buffer.from(image,'base64')).digest('hex')
        await page.screenshot({path:resolve(out,name+'-'+label+'.jpg'),quality:96,scale:'css'})
      }
      pair.push(data)
      trials.push({name,label,...data})
      const [x,y,a,b]=data.port
      assert(!data.err&&!data.scissor&&data.hit&&!data.overflow)
      assert.equal(data.links,0,'new program during held look')
      assert.equal(data.changes,0,'rewrote a backing size')
      assert(data.rgba.slice(0,3).some(c=>c>10))
      assert(data.calls>20&&data.triangles>4000)
      if(name==='before'||!hold||quality==='fine'||Math.min(...data.px)*(quality==='auto'?.65:.5)<247){
        assert.equal(data.scaled,'')
        assert.deepEqual(data.port,data.after)
      }else{
        assert(x>0&&y>0&&a>0&&b>0)
        assert.deepEqual(data.px,[2*x+a,2*y+b])
        assert.equal(data.scaled,a+'x'+b)
        assert(a*b<data.px[0]*data.px[1]*.45)
        assert(Math.min(a,b)>=248)
      }
    }
    if(pair.length>1){
      for(const k of ['px','calls','triangles','after'])assert.deepEqual(pair[0][k],pair[1][k],k)
      if(!hold||quality==='fine')assert.equal(pair[0].png,pair[1].png,'restored image')
    }
  }
  for(const {name,page,errors} of pages){
    assert.deepEqual(await page.evaluate(()=>window.release()),[0,0,0,''])
    assert.deepEqual(errors,[])
    const series=trials.filter(t=>t.name===name&&!t.label).map(t=>t.ms).sort((a,b)=>a-b)
    console.log('centre readback',name,series,'median',(series[Math.floor(count/2)]+series[Math.floor((count-1)/2)])/2)
  }
  assert.deepEqual([...server.missing],[])
}finally{
  await writeFile(out+'/windows.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
