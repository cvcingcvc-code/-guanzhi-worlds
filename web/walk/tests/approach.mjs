// Real route and GL submission timestamps, with no motion/clock overrides.
// Match share-tea's 28.5 s deadline after navigation. If it is missed,
// observe the remainder separately so that a slow route is distinguishable
// from a blocked one. A late arrival still fails.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/approach')
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'1280x800').split('x').map(Number)
const stop=process.env.STOP||'tea'
assert(/^[a-z-]+$/.test(stop))
const touch=width<900
const browser=await launch(),server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:+(process.env.DPR||1),
  reducedMotion:process.env.MOTION==='1'?'no-preference':'reduce'})
const errors=diagnostics(page),report={engine:browser.version(),width,height,stop,errors}
page.setDefaultTimeout(28500)
try{
  await page.addInitScript(()=>{
    const record=window.approach={route:[],submits:[],tasks:[],webgl:[],input:[]}
    const ms=()=>Math.round(performance.now())
    const context=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(id,...args){
      const start=ms(),gl=context.apply(this,[id,...args])
      if(this.id==='vista'&&id==='webgl2')record.webgl.push([start,ms()])
      return gl
    }
    const gl=WebGL2RenderingContext.prototype,submit=gl.fenceSync
    gl.fenceSync=function(...args){
      if(this.canvas.id==='vista')record.submits.push([ms(),this.canvas.width,this.canvas.height])
      return submit.apply(this,args)
    }
    new PerformanceObserver(entries=>{
      for(const e of entries.getEntries())record.tasks.push([Math.round(e.startTime),Math.round(e.duration)])
    }).observe({type:'longtask',buffered:true})
    document.addEventListener('DOMContentLoaded',()=>{
      const game=document.querySelector('#game'),route=document.querySelector('#route')
      const visit=()=>{
        const state=game.dataset,leg=state.view+' '+(route.hidden?state.near:route.textContent)
        if(leg!==record.route.at(-1)?.[1])record.route.push([ms(),leg])
      }
      new MutationObserver(visit).observe(game,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','data-view','data-near']})
      visit()
    })
    document.addEventListener('click',e=>record.input.push([Math.round(e.timeStamp),ms(),e.target.closest('button')?.id||'']),true)
  })
  const t=performance.now()
  await page.goto(server.origin+'/?stop='+stop)
  report.navigation=Math.round(performance.now()-t)
  const selector='#game[data-view="3d"][data-near="'+stop+'"]'
  const wait=performance.now()
  let late
  try{await page.locator(selector).waitFor()}catch(e){
    late=e
    await page.screenshot({path:out+'/late.jpg',quality:91})
    await page.locator(selector).waitFor({timeout:75000})
  }
  report.wait=Math.round(performance.now()-wait)
  report.punctual=!late
  const data=report.data=await page.evaluate(()=>window.approach)
  console.log(stop,report.wait,'within',!late,'mode',data.route[1],'frames',data.submits.length,'last',data.route.at(-1))
  await page.screenshot({path:out+'/arrival.jpg',quality:94})
  if(touch)await page.tap('#act')
  else await page.click('#act')
  await page.waitForSelector('.tale')
  await page.screenshot({path:out+'/read.jpg',quality:94})
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status>=400))
  if(late)throw late
}finally{
  report.data=await page.evaluate(()=>window.approach).catch(()=>report.data)
  await writeFile(out+'/approach.json',JSON.stringify(report,null,2)+'\n')
  await browser.close();server.close()
}
