// Fixed-camera visual comparison, separate from real-time metrics. Feed
// two 180 ms movement intervals to both versions, without changing the
// device, clearing old quality settings or replacing browser timers.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/motion-frames')
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390').split(' ')
await mkdir(out,{recursive:true})
const source=`import {createView} from './renderer'
import {loadModel} from './assets'
import {Walker} from './navigation'
const canvas=document.querySelector('#vista'),signal=new AbortController().signal
const actor=new Walker('river')
const stage=await createView(canvas,'river',await loadModel('river',signal),signal,'auto','scene')
window.draw=moving=>{
  stage.draw(actor,.18,false,undefined,'boat',moving)
  return [canvas.width,canvas.height]
}
window.done=()=>stage.dispose()`
const script=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},format:'esm',bundle:true,write:false})
const files=new Map([['/demo.js',script.outputFiles[0].contents],['/demo.html','<!doctype html><html lang=zh><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><style>*{margin:0}#vista{display:block;width:100vw;height:100vh}</style><canvas id="vista"></canvas><script type=module src="./demo.js"></script></html>']])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const report=[]
try{
  for(const touch of [false,true]){
    const group=sizes.map(size=>size.split('x').map(Number)).filter(([w])=>(w<=900)===touch)
    if(!group.length)continue
    const [w,h]=group[0]
    const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,reducedMotion:'reduce'})
    const errors=diagnostics(page)
    await page.goto(server.origin+'/demo.html')
    await page.waitForFunction(()=>!!window.draw)
    for(const [width,height] of group){
      await page.setViewportSize({width,height})
      const draw=moving=>page.evaluate(m=>window.draw(m),moving)
      const shot=tag=>page.screenshot({path:out+'/'+tag+'-'+width+'x'+height+'.jpg',quality:96})
      const full=await draw(false)
      if(width===w&&height===h){
        await draw(true)
        await draw(true)
      }
      const moving=await draw(true)
      await shot('moving')
      const still=await draw(false)
      await shot('still')
      console.log('Pixels',width,height,{full,moving,still})
      assert.deepEqual(still,full)
      assert(moving[0]<full[0]&&moving[1]<full[1])
      report.push({width,height,full,moving,still})
    }
    await page.evaluate(()=>window.done())
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{
  await writeFile(out+'/frames.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
