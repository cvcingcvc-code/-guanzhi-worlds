import {build} from 'esbuild'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/tea-lens')
await mkdir(out,{recursive:true})
const code=`import {loadModel} from './assets'
import {createView,createDevice} from './renderer'
import {Walker} from './navigation'
import {findPin,heading,bank,distance} from './places'
import {Vector3} from 'three'
const canvas=document.querySelector('#vista'),device=createDevice(canvas),renderer=device.renderer
const signal=new AbortController().signal,tea=findPin('tea')
const render=renderer.render.bind(renderer)
let eye,view
renderer.render=(s,c)=>{
  if(c.isPerspectiveCamera&&!renderer.getRenderTarget())eye=c
  return render(s,c)
}
window.buildStage=async ()=>{
  view=await createView(canvas,'river',await loadModel('river',signal),signal,'auto','scene',device)
  window.pose=({at,offer,hour,offset,scale,samples})=>{
    const p=tea.pos,host=view.keeper?.counter
    const w=new Walker('river')
    Object.assign(w,p)
    const target=host||{x:-13.748,z:3.571}
    if(at){
      const [x,z,aim=target,alt=1.33]=at
      Object.assign(w,{x,z,eyes:true})
      w.yaw=heading(w,aim);w.pitch=Math.atan2(1.596-alt,distance(w,aim))
    }else{
      w.arrived=tea;w.turning=w.framed=true
      for(let i=0;i<65;i++)w.update(.05,0,0,false)
      if(offset!==undefined)w.yaw=heading(w,tea.marker)-offset
    }
    if(offer)view.keeper?.offer()
    view.setHour(hour||'scene')
    view.dolly(0)
    if(scale)view.dolly(scale)
    view.draw(w,0,true)
    // Flush one pixel for comparison of equal, still views on this host.
    // This is a forced synchronous cost, not an animation or input benchmark.
    const ms=[]
    if(samples){
      const gl=device.context,pixel=new Uint8Array(4)
      const complete=()=>gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      complete()
      for(let i=0;i<samples;i++){
        const start=performance.now()
        view.draw(w,0,true);complete()
        ms.push(+(performance.now()-start).toFixed(2))
      }
    }
    function point(x,y,z){
      const u=new Vector3(x,y+bank,z).project(eye)
      return [+(innerWidth*(1+u.x)*.5).toFixed(1),+(innerHeight*(1-u.y)*.5).toFixed(1)]
    }
    return {ms,buffer:[canvas.width,canvas.height],yaw:w.yaw,eye:eye.position.toArray(),head:point(target.x+.08,1.6,target.z),
      cup:point(target.x+.35,1.17,target.z),hat:point(w.x,1.76,w.z),marker:point(tea.marker.x,tea.height,tea.marker.z),
      status:canvas.dataset.keeper,programs:renderer.info.programs.length,triangles:renderer.info.render.triangles,
      calls:renderer.info.render.calls,error:device.context.getError()}
  }
}
window.done=()=>{view.dispose();const n=renderer.info.programs.length;device.close();return n}`
const built=await build({stdin:{contents:code,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/stage.js',built.outputFiles[0].contents],['/stage.html','<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./stage.js"></script>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const summary=[]
try{
  const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:width<900,isMobile:width<900})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/stage.html')
  await page.waitForFunction(()=>!!window.buildStage)
  await page.evaluate(()=>window.buildStage())
  const aim=[-11.08,3.31]
  const poses={arrive:{},door:{at:[-8.3,3.62]},bank:{at:[-6.21,3.43]},across:{at:[-11.34,1.75]},work:{at:aim,scale:1.45},
    reach:{at:aim,offer:true},receive:{at:aim,offer:true,scale:2.28},dusk:{at:aim,offer:true,hour:'dusk',scale:1.6},
    night:{at:[-11.42,4.28],offer:true,hour:'night',scale:1.5}}
  if(process.env.ANGLES)for(const a of process.env.ANGLES.split(' '))poses['a'+a]={offset:+a}
  for(const [name,pose] of Object.entries(poses)){
    const r=await page.evaluate(args=>window.pose(args),{...pose,samples:+(process.env.SAMPLES||0)})
    summary.push({width,height,name,...r})
    await page.screenshot({path:out+'/'+name+'.jpg',quality:98})
    console.log(name,r.head,r.cup,r.hat,r.status,r.triangles,r.calls)
    assert.equal(r.error,0)
    if(!process.env.BEFORE){
      const state=name==='bank'||name==='door'?'work':pose.offer||pose.offset!==undefined?'offer':'welcome'
      assert.equal(r.status,state)
    }
  }
  assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>window.done()),0)
}finally{
  await writeFile(out+'/frames.json',JSON.stringify(summary)+'\n')
  await browser.close();server.close()
}
