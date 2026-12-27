// Re-render one main pass with the loaded bay's index range changed.
// Asset, camera, render size, lighting, snow, motion state and neighbours
// remain identical. The absent model isolates its visible contribution.
// Timing is deliberately excluded. Diagnostic frames are not gameplay.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {readStudy} from './read-study.mjs'

const out=resolve(process.env.OUT||'.artifacts/walk/bay')
await mkdir(out,{recursive:true})
const directory=resolve(process.env.BUILD||fileURLToPath(new URL("../../walk-dist",import.meta.url)))
const base=await readStudy(resolve(directory,'art/bay.bin'))
const start=12+10*base.readUInt16LE(0)+2*base.readUInt32LE(4)
const trials=[]
if(process.env.OLD_MESH){
  const raw=await readStudy(resolve(process.env.OLD_MESH,'art/bay.bin'))
  assert(raw.subarray(0,8).equals(base.subarray(0,8)))
  assert(raw.subarray(12,start).equals(base.subarray(12,start)),'the near mesh must match')
  assert.equal(raw.length,start+2*raw.readUInt32LE(8))
  trials.push(['prior',Array.from(new Uint16Array(raw.buffer,raw.byteOffset+start,raw.readUInt32LE(8)))])
}
const runs=Number(process.env.PULSE||0)
assert(Number.isInteger(runs)&&runs>=0&&runs%2===0&&runs<=40)
if(runs)assert(trials.length,'PULSE requires a prior model')
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {walkable,heading} from './places'
import {BufferAttribute} from 'three'
const canvas=document.querySelector('#vista'),device=createDevice(canvas),gl=device.context,renderer=device.renderer
const signal=new AbortController().signal,render=renderer.render.bind(renderer)
let scene,eye,model
renderer.render=(s,c)=>{
  if(!renderer.getRenderTarget()&&c.isPerspectiveCamera){scene=s;eye=c}
  render(s,c)
}
const data=await loadModel('snow',signal)
const stage=await createView(canvas,'snow',data,signal,'auto','scene',device)
const first=new Walker('snow')
stage.draw(first,0,true)
scene.traverse(o=>{if(o.isMesh&&o.geometry.index?.array===data.indices)model=o})
if(!model)throw Error('No central bay')
const ends=Object.entries({near:data.indices.slice(0,data.full),live:data.indices.slice(data.full),empty:[]})
let regions={}
window.install=trials=>{
  const index=[]
  for(const [label,arr] of ends.concat(trials)){
    regions[label]=[index.length,arr.length]
    for(const i of arr)index.push(i)
  }
  model.geometry.setIndex(new BufferAttribute(new Uint16Array(index),1))
}
window.take=([pose,runs])=>{
  const [id,x,z,eyes=true,pitch]=pose
  const w=new Walker('snow')
  if(x!=null){
    if(!walkable('snow',x,z))throw Error('outside walkable court '+id)
    Object.assign(w,{x,z,eyes,pitch})
    w.turning=false
    w.face=w.yaw=heading(w,{x:0,z:-19})
  }
  const frames={}
  for(let i=0;i<4;i++)stage.draw(w,.16,false,undefined,'boat',true)
  const range={...model.geometry.drawRange}
  const distance=eye.position.distanceTo(model.position)
  const [a,b]=[canvas.width,canvas.height]
  const view=eye.position.toArray()
  // Isolated main pass comparison. A one-pixel read drains queued work.
  // Exclude images, alternate paired order, time submission separately.
  const timing=[]
  if(range.start===data.full&&runs){
    const drain=new Uint8Array(4)
    const finish=()=>gl.readPixels(a>>1,b>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,drain)
    finish()
    for(let pair=-2;pair<runs;pair++){
      for(const label of pair%2?['live','prior']:['prior','live']){
        model.geometry.setDrawRange(...regions[label])
        const start=performance.now()
        render(scene,eye)
        const submitted=performance.now()
        finish()
        if(pair>=0)timing.push({pair,label,submitMs:submitted-start,toReadMs:performance.now()-start})
      }
    }
  }
  for(const [label,[start,count]] of Object.entries(regions)){
    model.geometry.setDrawRange(start,count)
    render(scene,eye)
    const pixels=new Uint8Array(a*b*4)
    gl.readPixels(0,0,a,b,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    frames[label]={pixels,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,png:canvas.toDataURL()}
  }
  model.geometry.setDrawRange(range.start,range.count)
  render(scene,eye)
  const repeated=canvas.toDataURL()
  const stats={}
  for(const [label,{pixels,calls,triangles,png}] of Object.entries(frames)){
    let diff=0,notice=0,abs=0,lost=0,added=0,left=a,right=0,top=b,bot=0
    const ref=frames.near.pixels,empty=frames.empty.pixels
    for(let i=0;i<ref.length;i+=4){
      let gap=0,u=0,v=0
      for(let k=i;k<i+3;k++){
        const d=Math.abs(ref[k]-pixels[k])
        abs+=d
        gap=Math.max(gap,d)
        u=Math.max(u,Math.abs(empty[k]-ref[k]))
        v=Math.max(v,Math.abs(empty[k]-pixels[k]))
      }
      if(gap>0)diff++
      if(gap>=8){
        notice++
        const x=(i/4)%a,y=b-1-Math.floor(i/4/a)
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bot=Math.max(bot,y)
      }
      if(u>=8&&v===0)lost++
      if(v>=8&&u===0)added++
    }
    stats[label]={diff,notice,abs,lost,added,rect:notice?[left,top,right,bot]:null,calls,triangles,png}
  }
  const active=range.start===data.full?'live':'near'
  return {id,size:[a,b],view,distance,range,active,match:repeated===frames[active].png,err:gl.getError(),stats,timing}
}
window.end=()=>{stage.dispose();device.close()}
`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/court.js',script.outputFiles[0].contents],['/court.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./court.js"></script></html>']])
const server=await local({directory,files})
const browser=await launch()
const poses=[['start'],['walk',0,1,false,-.14],['base',0,-6.3,true,-.39],['left',-9,-5,false,-.18],['right',11,-5,true,-.28],['wing',12.8,-14,true,-.33],['up',1.28,-13.4,true,-.66]]
const sizes=process.env.SIZES||'390x844 1280x800'
const result={engine:browser.version(),note:'Automatic motion quality. Exact main pass with synthetic frame time. Columns compare each range to full geometry. Empty removes the bay. Notice means one or more RGB channels differed by at least 8. Synthetic interval forces the movement range. Optional PULSE alternates control order, 2 warmups per variant. Submit and render to one-pixel read, including contention, never game FPS.',samples:[]}
try{
 for(const size of sizes.split(' ')){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/court.html')
  await page.waitForFunction(()=>!!window.take,null,{timeout:120000})
  await page.evaluate(t=>window.install(t),trials)
  for(const pose of poses){
    if(process.env.VIEWS&&!process.env.VIEWS.split(' ').includes(pose[0]))continue
    const row=await page.evaluate(p=>window.take(p),[pose,runs])
    for(const [id,item] of Object.entries(row.stats)){
      await writeFile(resolve(out,size+'-'+row.id+'-'+id+'.png'),Buffer.from(item.png.split(',')[1],'base64'))
      delete item.png
    }
    console.log(size,row.id,row.active,row.match,row.size.join('x'),Object.entries(row.stats).map(([k,v])=>k+' '+v.notice+'/'+v.lost).join(' '))
    result.samples.push({...row,viewport:size})
    assert.equal(row.err,0)
    assert(row.match)
    assert.equal(row.active,row.distance>12?'live':'near')
    const {live,prior,near,empty}=row.stats
    assert(empty.notice>0,'building is off screen')
    assert(live.calls===near.calls&&live.triangles<near.triangles)
    assert(live.triangles-empty.triangles<=8000,'budget for the distant model')
    if(prior&&row.active==='live'){
      assert.equal(live.calls,prior.calls)
      assert(live.abs<prior.abs&&live.notice<prior.notice&&live.lost<prior.lost,'the new range must improve this visible pose')
    }
  }
  await page.evaluate(()=>window.end())
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{
 await writeFile(resolve(out,'lens.json'),JSON.stringify(result,null,2)+'\n')
 await browser.close()
 await server.close()
}
