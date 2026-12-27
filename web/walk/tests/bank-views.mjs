// Render each reflected pass into two targets: prior frustum and
// frustum plus bank edges. Render the same main pass with each texture.
// Do not substitute estimated triangle counts or compare only the sky.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/bank-views')
await mkdir(out,{recursive:true})
const script=`import {createView,createDevice} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {Skiff} from './boat'
import {Kit} from './kit'
import {ReflectedBanks} from './reflected-banks'
const canvas=document.querySelector('#vista')
const device=createDevice(canvas),{renderer,context:gl}=device
const normal=renderer.render.bind(renderer)
const focus=Kit.prototype.focus,excludes=ReflectedBanks.prototype.excludes
let mirror,removed,control=false,prior,actual,stats,old,live,pass=0,seen=0
ReflectedBanks.prototype.excludes=function(box){return !control&&excludes.call(this,box)}
Kit.prototype.focus=function(camera,detail,isMirror){
 if(!isMirror)return focus.call(this,camera,detail,false)
 mirror=camera
 control=true
 try{focus.call(this,camera,detail,true)}
 finally{control=false}
 const before=this.group.children.filter(m=>m.visible)
 focus.call(this,camera,detail,true)
 removed=before.filter(m=>!m.visible)
 if(before.length-removed.length!==this.group.children.filter(m=>m.visible).length)throw Error('newly visible')
}
const sum=()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
function read(){
 const a=new Uint8Array(canvas.width*canvas.height*4)
 gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a)
 return a
}
renderer.render=(scene,eye)=>{
 const rt=renderer.getRenderTarget()
 if(rt&&eye===mirror){
   if(!prior)prior=rt.clone()
   prior.setSize(rt.width,rt.height)
   renderer.setRenderTarget(prior)
   for(const m of removed)m.visible=true
   normal(scene,eye)
   const before=sum()
   for(const m of removed)m.visible=false
   renderer.setRenderTarget(rt)
   normal(scene,eye)
   const after=sum()
   actual=rt
   stats={before,after,omitted:removed.length,width:rt.width,height:rt.height,pass:++pass}
   return
 }
 if(rt||!eye.isPerspectiveCamera||!actual)return normal(scene,eye)
 const channel=scene.children.find(m=>m.material?.uniforms?.river?.value===actual.texture)
 if(!channel)throw Error('no water')
 const ref=channel.material.uniforms.river
 ref.value=prior.texture
 normal(scene,eye)
 old={raw:read(),png:canvas.toDataURL(),...sum()}
 ref.value=actual.texture
 normal(scene,eye)
 live={raw:read(),png:canvas.toDataURL(),...sum()}
 seen++
}
const signal=new AbortController().signal
const stage=await createView(canvas,'river',await loadModel('river',signal),signal,'auto','scene',device)
const walker=new Walker('river')
let boat
window.paint=row=>{
 const [label,hour,quality,view,turn,dt]=row
 if(quality)stage.setQuality(quality)
 if(hour)stage.setHour(hour)
 if(view==='boat'){
   boat=new Skiff('boat')
   boat.sail('canal')
   for(let j=0;j<88;j++)boat.update(.04,0,0)
 }else if(view){
   boat=undefined
   const [x,z,yaw,pitch]=view
   Object.assign(walker,{x,z,yaw,pitch,face:yaw,eyes:true})
 }
 if(turn)walker.yaw+=turn
 const start=pass,draw=seen
 stage.draw(walker,dt||0,!dt,boat,'boat',!!dt)
 if(!old||seen!==draw+1)return {label,skipped:true}
 let changed=0,max=0,light=0
 for(let i=0;i<old.raw.length;i++){
   const d=Math.abs(old.raw[i]-live.raw[i])
   if(d)changed++
   max=Math.max(max,d)
   if(i%4!==3)light+=old.raw[i]
 }
 const a={...old,raw:null},b={...live,raw:null}
 old=live=undefined
 return {label,changed,max,light,err:gl.getError(),w:canvas.width,h:canvas.height,fresh:pass!==start,summary:stats,old:a,live:b}
}
window.end=()=>{prior?.dispose();stage.dispose();device.close()}
`
const bundle=await build({stdin:{contents:script,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/water.js',bundle.outputFiles[0].contents],['/water.html','<!doctype html><html><meta name=viewport content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./water.js"></script></html>']])
const server=await local({directory:resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))),files})
const browser=await launch()
const report={engine:browser.version(),note:'Same-frame RGBA and PNG comparison on loopback. Two render targets, alternating water texture only. Geometry counters are renderer.info for each mirror. No frame-time claims.',views:[]}
const cases=[
 ['dock','scene','auto'],['rain','scene','fine',[-6.39,6.91,1.1,.28]],
 ['step','dawn','auto',[-8.58,17.82,.66,.16]],['shift',null,null,null,.004],
 ['run','dusk','smooth',[-8.17,4.28,1.82,.32],0,.16],
 ['turn',null,null,null,.062,.16],['follow',null,null,null,.26,.16],['rush',null,null,null,.18,.16],
 ['porch','night','auto',[-11.08,3.31,1.431,.19]],
 ['east','dawn','fine',[6.092,-.527,-1.29,.18]],
 ['shallow','scene','auto',[7.85,-12.47,-.63,.09]],
 ['wide','scene','smooth',[5.95,8.49,-2.18,.22],0,.08],
 ['west-rain','scene','auto',[-5.95,7.65,0,.21]],
 ['west-slow',null,null,null,.002],['turn-back',null,null,null,.28,.16],
 ['east-run','dawn','smooth',[6.2,-11.55,.131,.21],0,.16],
 ['water-lane','night','fine',[-5.95,7.65,-.13,.21]],
 ['near-bridge','dusk','auto',[-8,1.58,-.132,.21]],
 ['high-bank','scene','smooth',[7.93,13.25,.26,.12],0,.16],
 ['oar','night','auto','boat'],['arch',null,'smooth',null,null,.07],['final',null,'fine']
]
try{
 for(const size of (process.env.SIZES||'390x844 1280x800').split(' ')){
  const [width,height]=size.split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,isMobile:width<900,reducedMotion:process.env.STILL?'reduce':'no-preference'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/water.html',{timeout:120000})
  await page.waitForFunction(()=>!!window.paint,null,{timeout:120000})
  let saved=0,reused=0
  for(const pose of cases){
   const r=await page.evaluate(v=>window.paint(v),pose)
   report.views.push({size,...r})
   assert(!r.skipped,'missing pass '+r.label)
   for(const id of ['old','live']){
     const data=Buffer.from(r[id].png.split(',')[1],'base64')
     delete r[id].png
     r[id].sha256=createHash('sha256').update(data).digest('hex')
     await writeFile(resolve(out,size+'-'+r.label+'-'+id+'.png'),data)
   }
   const {before,after,omitted}=r.summary
   if(r.fresh)saved+=before.triangles-after.triangles
   else reused++
   console.log(size,r.label,r.fresh?'new':'reuse',omitted,before.triangles,after.triangles,r.changed)
   assert.equal(r.err,0)
   assert(r.light>r.w*r.h*30)
   assert(after.calls<=before.calls&&after.triangles<=before.triangles)
   assert.equal(r.changed,0)
   assert.deepEqual(r.old,r.live)
  }
  assert(saved>0&&reused>0,'must exercise both savings and reuse')
  await page.evaluate(()=>window.end())
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{
 await writeFile(resolve(out,'banks.json'),JSON.stringify(report,null,2)+'\n')
 await browser.close()
 server.close()
}
