import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/objects')
await mkdir(out,{recursive:true})
const source=`import {specimen} from './specimen'
let signal
window.create=id=>{
  signal?.abort()
  const c=document.createElement('canvas')
  document.body.replaceChildren(c)
  signal=new AbortController()
  window.item=specimen(c,id,signal.signal,()=>{throw Error('Context interrupted')})
}`
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},
  bundle:true,format:'esm',write:false})
const files=new Map([
  ['/stage.html','<!doctype html><html lang="zh"><link rel=icon href="data:,"><style>body{margin:0;background:radial-gradient(ellipse at 51% 30%,#48564b,#1d3331 48%, #102022)}canvas{display:block;width:100vw;height:100vh}</style><body><script type=module src="./test.js"></script></body></html>'],
  ['/test.js',bundle.outputFiles[0].contents]
])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files}),browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:680,height:425},reducedMotion:'reduce'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/stage.html')
  const shot=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    await page.screenshot({path:out+'/'+name+'.jpg',quality:94})
    console.log('object',name)
  }
  for(const id of ['tea','drum']){
    await page.evaluate(id=>window.create(id),id)
    await shot(id)
    if(id==='tea'){
      await page.evaluate(()=>window.item.phase(2))
      await shot('second')
      await page.evaluate(()=>window.item.phase(3))
      await shot('third')
    }
    await page.evaluate(()=>window.item.aim(.92,-.23))
    await shot(id+'-side')
    await page.evaluate(()=>window.item.aim(1.3,.82))
    await shot(id+'-high')
  }
  // Reproducible frame comparison on the actual animated, WebGL renderer.
  const now=new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:now})
  await page.clock.pauseAt(new Date(now.getTime()+1000))
  await page.emulateMedia({reducedMotion:'no-preference'})
  const pose=async(name,ms)=>{
    await page.clock.runFor(ms)
    await page.screenshot({path:out+'/'+name+'.jpg',quality:94})
    console.log('animated',name)
  }
  await page.evaluate(()=>{window.create('tea');window.item.phase(2);window.item.act()})
  await pose('spoon',682)
  await pose('spoon-full',486)
  await page.evaluate(()=>{window.item.phase(3,'tea')})
  await pose('tea-waves',233)
  await page.evaluate(()=>{window.item.phase(1,'froth');window.item.act(true)})
  await pose('pour',889)
  await pose('froth',1202)
  await page.evaluate(()=>{window.create('drum');window.item.act()})
  await pose('impact',227)
  await pose('echo',281)
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
