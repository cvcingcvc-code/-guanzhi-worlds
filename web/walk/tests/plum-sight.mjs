// Render the same viewpoints that are offered in the study. The visitor's
// own camera must stay where it was as the study lens moves.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/plum-sight')
await mkdir(out,{recursive:true})
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
import {walkable} from './places'
import {cameraClear} from './sight'
import {lastView,plumView,flowersInWindow} from './plum-view'
const canvas=document.querySelector('#vista'),signal=new AbortController().signal
const actor=new Walker('snow')
const stage=await createView(canvas,'snow',await loadModel('snow',signal),signal,'auto',${JSON.stringify(process.env.LIGHT||'scene')})
stage.draw(actor,0,true)
const where=()=>stage.project({x:-1.28,z:11.85},2.068)
window.before=where()
window.count=lastView
window.sample=async i=>{
  const f=plumView(i),[x,y,z]=f.from
  if(!walkable('snow',x,z)||!cameraClear('snow',x,y,z))throw Error('Blocked eye '+i)
  const shot=await stage.detailView(f,'plum')
  return {frame:shot.toDataURL('image/jpeg',.946),where:where(),petals:flowersInWindow(i,stage.blossoms)}
}
window.finish=()=>stage.dispose()`
const js=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/pilot.js',js.outputFiles[0].contents],['/pilot.html','<!doctype html><html lang=zh><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./pilot.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
try{
  const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/pilot.html')
  await page.waitForFunction(()=>!!window.sample)
  const [count,before]=await page.evaluate(()=>[window.count,window.before])
  assert(before,'starting lens')
  const frames=new Set()
  for(let i=0;i<=count;i++){
    const {frame,where,petals}=await page.evaluate(i=>window.sample(i),i)
    console.log('Angle',i,'flower centres',petals)
    assert.deepEqual(where,before)
    assert(!frames.has(frame));frames.add(frame)
    await writeFile(out+'/'+String(i).padStart(2,'0')+'.jpg',Buffer.from(frame.split(',')[1],'base64'))
  }
  await page.evaluate(()=>window.finish())
  assert.deepEqual(errors,[])
  console.log('OK reachable, distinct, same original camera',frames.size)
}finally{await browser.close();server.close()}
