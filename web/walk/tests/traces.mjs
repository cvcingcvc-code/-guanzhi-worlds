import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/traces')
await mkdir(out,{recursive:true})
const source=`import {createView} from './renderer'
import {Walker} from './navigation'
import {loadModel} from './assets'
const signal=new AbortController().signal
const stage=await createView(document.querySelector('canvas'),'snow',await loadModel('snow',signal),signal,'auto',${JSON.stringify(process.env.LIGHT||'scene')})
const w=new Walker('snow'),p=stage.resident.actor
const url=new URL(location.href)
const x=Number(url.searchParams.get('lane'))
p.settle(w)
Object.assign(p,{x:-3.58,z:5.29,face:2.91,working:0,clock:0})
Object.assign(w,{x,z:4.3,face:0,yaw:0,pitch:.421,eyes:true})
const draw=dt=>stage.draw(w,dt,true)
const walk=count=>{
  for(let i=0;i<count;i++){
    for(let j=0;j<5;j++)w.update(.04,0,1)
    draw(.2)
  }
}
window.take=name=>{
  if(name==='clean')draw(0)
  if(name==='first'){
    walk(7);w.update(.05,0,0);w.yaw=Math.PI;w.pitch=.634;draw(0)
  }
  if(name==='down'){w.pitch=.916;draw(0)}
  if(name==='turn'){
    w.face=w.yaw=.07;w.pitch=.21;w.eyes=false;draw(0)
  }
  if(name==='shoe'){
    Object.assign(w,{x:-3.315,z:7.309,yaw:.207,pitch:.772,eyes:true})
    p.working=1;p.clock=-.509
    draw(.135)
  }
  if(name==='sweep'){
    for(let i=0;i<10;i++){p.clock+=.118;draw(.118)}
  }
  if(name==='broom'){
    Object.assign(w,{x:-3.07,z:7.198,yaw:.227,pitch:.431})
    draw(.1)
  }
}
window.stopView=()=>stage.dispose()
window.ready=true`
const compiled=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const files=new Map([['/qa.js',compiled.outputFiles[0].contents],['/qa.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>body{margin:0}canvas{display:block;width:100vw;height:100dvh}</style><canvas id="vista"></canvas><script type="module" src="./qa.js"></script>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
try{
  const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<=900,isMobile:width<=900,reducedMotion:'no-preference'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(90000)
  await page.goto(server.origin+'/qa.html?lane='+(process.env.X||'6.32'))
  await page.waitForFunction(()=>window.ready)
  const metrics=[]
  for(const id of ['clean','first','down','turn','shoe','sweep','broom']){
    await page.evaluate(name=>window.take(name),id)
    await page.screenshot({path:out+'/'+id+'.jpg',quality:96})
    assert.deepEqual(errors,[])
    metrics.push(id);console.log(id)
  }
  await page.evaluate(()=>window.stopView())
  await writeFile(out+'/sequence.json',JSON.stringify({width,height,steps:metrics}))
}finally{await browser.close();server.close()}
