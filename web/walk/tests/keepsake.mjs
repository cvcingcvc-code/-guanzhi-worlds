import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {verifyEdition} from './press.mjs'
const out=resolve(process.env.OUT||'.artifacts/walk/keepsake')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const mode=process.env.PLAY||'3d'
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<=900,blocked=!!process.env.BLOCK
const browser=await launch()
const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
const errors=diagnostics(page)
const tap=s=>touch?page.tap(s):page.click(s)
const shot=async tag=>{
  const shape=await page.evaluate(()=>{
    const panel=document.querySelector('dialog[open]')||document.getElementById('game')
    const missed=[]
    for(const item of panel.querySelectorAll('button:enabled,a[download]')){
      const r=item.getBoundingClientRect()
      if(!r.width||!r.height||getComputedStyle(item).visibility==='hidden')continue
      if(item.closest('#game[data-camera]')&&!item.closest('#finder'))continue
      if(!item.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))missed.push(item.id||item.innerText)
    }
    return [panel.scrollWidth-panel.clientWidth,panel.scrollHeight-panel.clientHeight,missed]
  })
  console.log(tag,shape)
  await page.screenshot({path:out+'/'+tag+'.jpg',quality:93})
  assert(shape[0]<2)
  if(!tag.includes('album'))assert.deepEqual(shape[2],[])
}
try{
  await page.addInitScript(blocked=>{
    if(!localStorage.getItem('guanzhi.walk.v1')){
      localStorage.setItem('guanzhi.walk.v1',JSON.stringify({found:['boat','bell','catkin'],studied:['catkin'],land:'snow',verse:'line11',saved:{}}))
      localStorage.setItem('guanzhi.walk.snow-bell.v1',JSON.stringify({phase:'finished',lines:['line11'],verse:'line11',heard:'silent'}))
    }
    if(blocked)Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Denied','SecurityError')}})
  },blocked)
  await page.goto(server.origin+'/?scene='+(process.env.LAND||'snow')+'&route=snow-bell'+(mode==='map'?'&mode=map':''))
  await page.waitForSelector('#game[data-view="'+mode+'"]')
  await page.waitForSelector('.route-page[data-step=finished]')
  await verifyEdition(page,{mode,tap,out,shot,blocked})
  assert.deepEqual(errors,[])
  console.log('OK',width,height,mode,'blocked',blocked,'full',!!process.env.FILL)
}catch(e){
  await page.screenshot({path:out+'/fail.jpg',quality:92}).catch(()=>{})
  console.log(errors)
  throw e
}finally{await browser.close();server.close()}
