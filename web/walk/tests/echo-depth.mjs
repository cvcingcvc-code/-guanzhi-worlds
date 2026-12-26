// The cursor is a DOM button. Count actual fragment differences, so a
// beautifully projected button above an occluded ripple still fails here.
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/echo-depth')
await mkdir(out,{recursive:true})
const source=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
import {listeningLens} from './echo-lens'
import {reaches} from './echo-bank'
const canvas=document.querySelector('#vista'),device=createDevice(canvas),gl=device.context,renderer=device.renderer
const signal=new AbortController().signal,walker=new Walker('river')
const stage=await createView(canvas,'river',await loadModel('river',signal),signal,'auto','scene',device)
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
window.pose=async(z,side=0,warming=false)=>{
  const boat=new Skiff('boat')
  boat.z=z
  for(let i=0;i<16;i++)boat.update(.04,side,0)
  boat.stop()
  if(!boat.bell)throw new Error('out of bounds')
  stage.draw(walker,0,true,boat)
  const lens=listeningLens(boat),surface=stage.soundView(lens)
  if(warming){
    surface.render({still:true,seconds:0})
    surface.dispose()
    return {...renderer.info.memory,programs:renderer.info.programs.length}
  }
  const read=async focus=>{
    let marks
    do{
      await frame()
      marks=surface.render({focus,still:true,seconds:0})
    }while(!marks)
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
    const pixels=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return {pixels,marks,w,h}
  }
  const {pixels:base,marks,w,h}=await read(),visible={}
  for(const key of reaches){
    const {pixels}=await read(key)
    const {x,y}=marks[key]
    let changed=0,inside=0
    for(let i=0;i<base.length;i+=4)if(pixels[i]-base[i]>20){
      const dx=(i/4%w)-x*w,dy=h-Math.floor(i/(w*4))-y*h
      if(Math.abs(dx)<.25*h&&Math.abs(dy)<.14*h)changed++
      if(Math.abs(dx)<.08*h&&Math.abs(dy)<.04*h)inside++
    }
    visible[key]={changed,inside,x:Math.round(x*innerWidth),y:Math.round(y*innerHeight)}
  }
  const built={...renderer.info.memory,programs:renderer.info.programs.length}
  surface.dispose()
  return {z,side,built,visible,w,h,error:gl.getError(),...renderer.info.memory,programs:renderer.info.programs.length}
}
window.end=()=>{stage.dispose();device.close()}`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,format:'esm',write:false})
const files=new Map([['/sound.js',script.outputFiles[0].contents],['/sound.html','<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./sound.js"></script>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const result={engine:browser.version(),warm:[],poses:[]}
try{
  const page=await browser.newPage({reducedMotion:'reduce',hasTouch:true,isMobile:true})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/sound.html')
  await page.waitForFunction(()=>!!window.pose)
  // A new viewing direction uploads previously unseen meshes and signs.
  // Draw those exact viewpoints WITHOUT the ripple geometry first. Retain
  // cold growth, then compare every allocation and its release independently.
  for(const warming of [true,false])for(const size of (process.env.SIZES||'360x740,844x390').split(',')){
    const [width,height]=size.split('x').map(Number)
    await page.setViewportSize({width,height})
    for(const [z,side] of [[-.05,0],[-8.4,0],[1.64,-1],[1.64,1],[-4.49,-1],[-4.49,1],[-4.51,-1],[-4.51,1],[-10,-1],[-10,1]]){
      const data=await page.evaluate(([z,side,warm])=>window.pose(z,side,warm),[z,side,warming])
      if(warming){result.warm.push({size,z,side,...data});continue}
      console.log(size,z,side,Object.values(data.visible).map(o=>o.inside),data.error,data.geometries,data.programs)
      assert.equal(data.error,0)
      result.poses.push({size,...data})
      await page.screenshot({path:out+'/wake-'+size+'-'+z+'-'+side+'.jpg',quality:94})
    }
  }
  await page.evaluate(()=>window.end())
  assert.deepEqual(errors,[])
  assert.deepEqual([...server.missing],[])
  for(const p of result.poses)for(const [k,d] of Object.entries(p.visible)){
    assert(d.inside>=12,[p.size,p.z,p.side,k,d.inside].join(' '))
  }
  const stable=[result.warm.at(-1),...result.poses]
  for(const p of result.poses){
    assert.equal(p.built.geometries,p.geometries+1)
    assert.equal(p.built.textures,p.textures)
    assert.equal(p.built.programs,p.programs+1)
  }
  for(const k of ['geometries','textures','programs'])assert(Math.max(...stable.map(p=>p[k]))-Math.min(...stable.map(p=>p[k]))<=1,k)
  console.log('OK visible',result.poses.length*3)
}finally{
  await writeFile(out+'/depth.json',JSON.stringify(result))
  await browser.close();server.close()
}
