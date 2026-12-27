// Controlled camera. Same Walker and court as regular play, same paths
// as the numeric checks. Only the presentation cadence is sparse.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/sparse-views')
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const source=`import {createView} from './renderer'
import {Walker} from './navigation'
import {loadModel} from './assets'
const signal=new AbortController().signal
const stage=await createView(document.querySelector('canvas'),'snow',await loadModel('snow',signal),signal,'auto','scene')
const w=new Walker('snow'),p=stage.resident.actor
Object.assign(w,{x:5.76,z:3.9,face:0,yaw:0,pitch:.62,eyes:true})
p.settle(w)
Object.assign(p,{x:-3.58,z:5.29,face:2.91,working:0,clock:0})
stage.draw(w,0,true)
window.go=kind=>{
  let submissions=0
  for(let i=0;i<24;i++){
    const side=kind==='turn'&&i>=10&&i<18
    const reverse=kind==='turn'&&i>=18
    w.update(.06,side?1:0,side?0:reverse?-1:1)
    stage.contact?.(w,p)
    if(kind==='turn'&&i===11){stage.draw(w,.34,true);submissions++}
  }
  w.yaw=kind==='turn'? -1.027:Math.PI
  w.pitch=kind==='turn'?.933:.76
  stage.draw(w,.34,true)
  return {kind,x:w.x,z:w.z,heading:w.yaw,pitch:w.pitch,moved:w.steps,submissions:submissions+1,contact:!!stage.contact}
}
window.inspect=pitch=>{w.pitch=pitch;stage.draw(w,0,true)}
window.end=()=>stage.dispose()`
const compile=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}canvas{display:block;width:100vw;height:100dvh}</style><canvas></canvas><script type=module src="./check.js"></script>'
const files=new Map([['/check.js',compile.outputFiles[0].contents],['/check.html',html]])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
const shots=[]
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(70000)
  for(const kind of (process.env.STEPS||'walk turn').split(' ')){
    assert(['walk','turn'].includes(kind))
    await page.goto(server.origin+'/check.html')
    await page.waitForFunction(()=>!!window.go)
    const q=await page.evaluate(k=>window.go(k),kind)
    shots.push(q)
    assert(q.moved>4&&q.moved<4.6)
    await page.screenshot({path:out+'/'+kind+'.png'})
    if(kind==='walk'){
      await page.evaluate(()=>window.inspect(1))
      await page.screenshot({path:out+'/'+kind+'-closer.png'})
    }
    await page.evaluate(()=>window.end())
    console.log(kind,q.moved,q.submissions,q.contact)
  }
  assert.deepEqual(errors,[])
  assert(!server.requests.some(q=>q.status>=400))
  await writeFile(out+'/views.json',JSON.stringify({width,height,shots})+'\n')
}finally{await browser.close();server.close()}
