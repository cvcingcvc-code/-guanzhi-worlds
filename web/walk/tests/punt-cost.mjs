// Two optional source trees, same local assets and lens. Separate contexts in one browser.
// The readback deliberately includes software-renderer and queue costs.
// These forced frames and wall times are not a game FPS measurement.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {walkable} from './places'
const canvas=document.getElementById('vista')
const device=createDevice(canvas),r=device.renderer,gl=device.context
const signal=new AbortController().signal
const view=await createView(canvas,'river',await loadModel('river',signal),signal,'fine','scene',device)
let items=[]
const raw=r.render.bind(r)
r.render=(scene,camera)=>{
  raw(scene,camera)
  items.push({mirror:!!r.getRenderTarget(),calls:r.info.render.calls,triangles:r.info.render.triangles})
}
const live=()=>({programs:r.info.programs.length,geometries:r.info.memory.geometries,textures:r.info.memory.textures})
const bytes=new Uint8Array(4)
const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
window.run=(key,order)=>{
  const w=new Walker('river')
  if(key!=='opening'){
    const [x,z]=key==='near'?[5.71,11.87]:key==='far'?[1.3,-4.52]:[-5.93,8.65]
    if(!walkable('river',x,z))throw Error('unreachable bank')
    w.x=x;w.z=z;w.eyes=true;w.yaw=Math.atan2(3.36-x,z-12.72)
    w.pitch=Math.atan2(w.y+1.596-1.22,Math.hypot(x-3.36,z-12.72))
  }
  // Alternate the lens by 3.4 degrees to measure both passes each time.
  w.yaw+=(order%2)*.06
  items=[]
  const at=performance.now()
  view.draw(w,.082,false,undefined,'boat',false)
  const call=performance.now()
  flush()
  const end=performance.now()
  return {key,order,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],items,live:live(),error:gl.getError(),
    submitMs:call-at,readbackMs:end-at}
}
window.done=()=>{
  view.dispose()
  const after=live()
  device.close()
  return after
}`
const out=resolve(process.env.OUT||'.artifacts/walk/punt-cost')
const sizes=(process.env.SIZES||'390x844').split(' '),rounds=Number(process.env.SAMPLES||6)
assert(Number.isInteger(rounds)&&rounds>=4&&rounds<=64)
const root=fileURLToPath(new URL('../src/',import.meta.url))
const files=new Map()
const configs=process.env.FROM?[['previous',resolve(process.env.FROM)],['present',root]]:[['present',root]]
for(const [id,resolveDir] of configs){
 const js=await build({stdin:{contents:source,resolveDir},bundle:true,write:false,format:'esm'})
 files.set('/'+id+'.js',js.outputFiles[0].contents)
 files.set('/'+id+'.html','<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100dvh}</style><canvas id="vista"></canvas><script type="module" src="/'+id+'.js"></script></html>')
}
const server=await local({files,directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const result={engine:browser.version(),protocol:'Forced frames, fine, cloud software rendering, fixed adjacent lenses. Elapsed time to read one pixel includes GL, browser scheduling and CPU contention. Independent of display and FPS. One warm-up per pose.',runs:[]}
const percentiles=values=>{
 const sorted=values.slice().sort((a,b)=>a-b)
 const q=v=>Math.round(sorted[Math.ceil(v*sorted.length)-1]*100)/100
 return {p50:q(.5),p95:q(.95),min:sorted[0],max:sorted.at(-1)}
}
try{
 for(const size of sizes){
  const [width,height]=size.split('x').map(Number)
  const fixtures=[]
  for(const [id] of configs){
    const page=await browser.newPage({viewport:{width,height},isMobile:width<800,reducedMotion:'no-preference'})
    const errors=diagnostics(page)
    await page.goto(server.origin+'/'+id+'.html')
    await page.waitForFunction(()=>!!window.run,null,{timeout:120000})
    const row={id,size,shots:[],summaries:{}}
    result.runs.push(row)
    fixtures.push({page,row,errors})
  }
  for(const key of ['opening','near','opposite','far']){
    for(let i=0;i<=rounds;i++){
      const pair=[]
      for(const {page,row} of i%2?fixtures:fixtures.slice().reverse()){
        const sample=await page.evaluate(([key,i])=>window.run(key,i),[key,i])
        assert.equal(sample.error,0)
        const count=stat=>sample.items.reduce((n,c)=>n+c[stat],0)
        sample.faces=count('triangles')
        sample.calls=count('calls')
        if(i){
          assert(sample.items.length===2&&sample.faces>5000)
          row.shots.push(sample)
        }
        pair.push({id:row.id,sample})
      }
      if(i&&pair.length===2){
        const old=pair.find(a=>a.id==='previous').sample,changed=pair.find(a=>a.id==='present').sample
        assert.deepEqual(old.buffer,changed.buffer)
        assert.equal(old.live.programs,changed.live.programs)
        assert.equal(old.live.textures,changed.live.textures)
        assert(changed.calls<=old.calls+2&&changed.faces<=old.faces+12400)
      }
    }
    for(const {row} of fixtures){
      const entries=row.shots.filter(s=>s.key===key)
      const stats=Object.fromEntries(['submitMs','readbackMs','calls','faces'].map(k=>[k,percentiles(entries.map(r=>r[k]))]))
      row.summaries[key]=stats
      console.log(size,key,row.id,stats.submitMs.p50,stats.readbackMs.p50,stats.faces.p50,stats.calls.p50)
    }
  }
  for(const {page,row,errors} of fixtures){
    row.released=await page.evaluate(()=>window.done())
    assert.deepEqual(row.released,{geometries:0,textures:0,programs:0})
    assert.deepEqual(errors,[])
    await page.close()
  }
 }
 assert.deepEqual([...server.missing],[])
}finally{
 await writeFile(out+'/cost.json',JSON.stringify(result,null,2)+'\n')
 await browser.close();server.close()
}
