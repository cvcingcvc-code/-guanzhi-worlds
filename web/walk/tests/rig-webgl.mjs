// Observe the WebGL calls for moving costumes in the full game renderer.
// Neither drawing nor vertex attributes are replaced. Read backs are
// intentionally synchronous, so this study cannot report FPS.
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
const source=`import {Walker} from './navigation'
import {createDevice,createView} from './renderer'
import {loadModel} from './assets'
import {walkable} from './places'
const canvas=document.querySelector('#vista')
const signal=new AbortController().signal,device=createDevice(canvas),gl=device.context,r=device.renderer
const view=await createView(canvas,'river',await loadModel('river',signal),signal,'fine','scene',device)
const buffers=new Map(),wanted=new Map(),bind=gl.bindBuffer.bind(gl)
let current=null,uploads=[],passes=[]
gl.bindBuffer=(kind,addr)=>{
  if(kind===gl.ARRAY_BUFFER)current=addr
  return bind(kind,addr)
}
function count(v,size,offset){
  const tag=wanted.get(v)
  if(!tag)return
  uploads.push({tag,total:v.byteLength,size,offset})
  buffers.set(v,current)
}
const data=gl.bufferData.bind(gl),sub=gl.bufferSubData.bind(gl)
gl.bufferData=(...p)=>{
  if(p[0]===gl.ARRAY_BUFFER&&ArrayBuffer.isView(p[1]))count(p[1],p[1].byteLength,null)
  return data(...p)
}
gl.bufferSubData=(...p)=>{
  if(p[0]===gl.ARRAY_BUFFER)count(p[2],((p[4]||p[2].length-(p[3]||0)))*p[2].BYTES_PER_ELEMENT,p[1])
  return sub(...p)
}
const draw=r.render.bind(r)
r.render=(stage,camera)=>{
  const one=stage.getObjectByName('Punt on the east bank')
  const two=stage.getObjectByName('Distant punt')
  const tea=stage.getObjectByName('teahouse-keeper')
  const watch=(m,label)=>{
    if(m)for(const k of ['position','normal'])wanted.set(m.geometry.attributes[k].array,label+'-'+k)
  }
  watch(one,'punt');watch(two,'small')
  tea?.children.forEach(m=>watch(m,m.geometry.attributes.position.count>9000?'host':'apron'))
  draw(stage,camera)
  passes.push([!!r.getRenderTarget(),r.info.render.calls,r.info.render.triangles,r.info.programs.length,r.info.memory.textures])
}
window.shot=(location,i)=>{
  const w=new Walker('river')
  const tea=location.startsWith('tea')
  const near=location.endsWith('near')
  w.eyes=true
  w.x=tea?near?-11.08:-5.96:near?5.67:-5.91
  w.z=tea?3.31:11.95
  if(!walkable('river',w.x,w.z))throw Error('camera on forbidden ground '+location)
  const x=tea?-13.748:3.516,z=tea?3.571:12.98
  w.yaw=w.face=Math.atan2(x-w.x,w.z-z)+i*.041
  w.pitch=Math.atan2(w.y+1.596-1.26,Math.hypot(x-w.x,z-w.z))
  uploads=[];passes=[]
  view.draw(w,.083,false)
  const previous=current
  let checked=0
  for(const [a,tag] of wanted){
    if(!uploads.some(x=>x.tag===tag))continue
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers.get(a))
    const result=new Uint8Array(a.byteLength)
    gl.getBufferSubData(gl.ARRAY_BUFFER,0,result)
    const ref=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
    for(let j=0;j<ref.length;j++)if(ref[j]!==result[j])throw Error('GPU byte mismatch '+tag+' '+j)
    checked+=result.byteLength
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,previous)
  return {uploads,checked,passes,location,i,error:gl.getError(),photo:canvas.toDataURL().split(',')[1]}
}
window.done=()=>{
  view.dispose()
  const counts=[r.info.memory.geometries,r.info.memory.textures,r.info.programs.length]
  device.close();return counts
}`
const out=resolve(process.env.OUT||'.artifacts/walk/rig-webgl')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
await mkdir(out,{recursive:true})
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const groups=process.env.FROM?[['before',resolve(process.env.FROM)],['current',dir]]:[['current',dir]]
const files=new Map()
for(const [tag,resolveDir] of groups){
  const js=await build({stdin:{contents:source,resolveDir},bundle:true,format:'esm',write:false})
  files.set('/'+tag+'.js',js.outputFiles[0].contents)
  files.set('/'+tag+'.html','<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id=vista></canvas><script type=module src="./'+tag+'.js"></script>')
}
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const result={engine:browser.version(),scope:'Full river stage. Typed array byte counts at WebGL API, confirmed against GPU buffer content. Fine setting, time step 83 ms, independent of wall time. Not device throughput.',width,height,rows:[],closed:{}}
try{
  for(const [tag] of groups){
    const page=await browser.newPage({viewport:{width,height},isMobile:width<800,reducedMotion:'no-preference'})
    const errors=diagnostics(page)
    await page.goto(server.origin+'/'+tag+'.html')
    await page.waitForFunction(()=>!!window.shot,null,{timeout:120000})
    for(const place of ['punt-near','tea-far','tea-near','punt-far','punt-near'])for(let i=0;i<3;i++){
      const {photo,...raw}=await page.evaluate(args=>window.shot(...args),[place,i-1])
      const png=Buffer.from(photo,'base64')
      const index=result.rows.filter(r=>r.tag===tag).length
      const r={tag,index,...raw,sha256:createHash('sha256').update(png).digest('hex')}
      result.rows.push(r)
      await writeFile(out+'/'+tag+'-'+index+'.png',png)
      console.log(tag,index,place,raw.checked,raw.uploads.map(u=>u.tag+':'+u.size).join(' '))
      assert.equal(raw.error,0)
      const lead=place==='tea-near'?'host':place==='tea-far'?'apron':place==='punt-near'?'punt':'small'
      assert(raw.uploads.some(a=>a.tag===lead+'-position'),lead+' not submitted')
      assert(raw.checked>0)
      for(const entry of r.uploads){
        if(entry.offset===null)assert.equal(entry.total,entry.size)
        else{
          assert.equal(entry.offset+entry.size,entry.total)
          if(tag==='current')assert(entry.offset>0,'sent immutable prefix')
        }
      }
      const before=result.rows.find(t=>t.tag==='before'&&t.index===index)
      if(tag==='current'&&before){
        assert.deepEqual(raw.passes,before.passes)
        assert.equal(raw.checked,before.checked)
        assert.equal(r.sha256,before.sha256,'screen pixels differ')
      }
    }
    result.closed[tag]=await page.evaluate(()=>window.done())
    await page.close()
    assert.deepEqual(result.closed[tag],[0,0,0])
    assert.deepEqual(errors,[])
  }
  assert.deepEqual([...server.missing],[])
}finally{
  await writeFile(out+'/webgl.json',JSON.stringify(result,null,2)+'\n')
  await browser.close();server.close()
}
