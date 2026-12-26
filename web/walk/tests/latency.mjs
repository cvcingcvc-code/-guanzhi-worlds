// Separate input queueing, journal work, sheet visibility and the next
// presentation opportunity. No synthetic event handlers or saved data.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/latency')
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const dpr=Number(process.env.DPR||3),touch=width<900
const details={width,height,dpr,rows:[]}
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference',hasTouch:touch,isMobile:touch,deviceScaleFactor:dpr})
  const errors=diagnostics(page),tap=id=>touch?page.tap(id):page.click(id)
  const flat=process.env.PLAY==='map',wait=id=>page.waitForSelector(id)
  await page.addInitScript(()=>{
    const sample=window.delay={recent:[],events:[],tasks:[],clicks:[],entered:0}
    const now=()=>Math.round(performance.now())
    const graphics=WebGL2RenderingContext.prototype
    const sync=graphics.fenceSync
    graphics.fenceSync=function(...args){
      if(this.canvas.id==='vista')sample.recent.push({draw:now(),width:this.drawingBufferWidth})
      return sync.apply(this,args)
    }
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(['click','pointerdown','pointerup'].includes(e.name)){
        sample.events.push({name:e.name,time:Math.round(e.startTime),ms:Math.round(e.duration),
          queue:Math.round(e.processingStart-e.startTime),work:Math.round(e.processingEnd-e.processingStart)})
      }
    }).observe({type:'event',durationThreshold:16,buffered:true})
    new PerformanceObserver(list=>{
      for(const e of list.getEntries())sample.tasks.push([Math.round(e.startTime),Math.round(e.duration)])
    }).observe({type:'longtask',buffered:true})
    let current
    window.addEventListener('click',e=>{
      if(!e.target.closest('#book'))return
      const event=Math.round(e.timeStamp)
      current={event,queue:now()-event,start:now(),draw:sample.recent.at(-1),entered:sample.entered}
      sample.clicks.push(current)
    },true)
    document.addEventListener('click',e=>{
      if(!current||!e.target.closest('#book'))return
      current.work=now()-current.start
    })
    new MutationObserver(list=>{
      for(const {target:t} of list){
        if(t.id==='game'&&t.dataset.view!=='loading')sample.entered=now()
        if(t.id==='sheet'&&t.open&&current&&!current.exposed){
          const record=current
          record.visible=now()-record.event
          requestAnimationFrame(()=>requestAnimationFrame(()=>record.twoFrames=now()-record.event))
          record.exposed=true
          record.calm=t.hasAttribute('data-calm')
          record.hud=getComputedStyle(document.getElementById('head')).visibility
        }
      }
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['open','data-view']})
  })
  const ready=land=>wait('#game[data-view="'+(flat?'map':'3d')+'"][data-scene='+land+']')
  await page.goto(server.origin+'/?scene=river'+(flat?'&mode=map':''))
  await ready('river')
  await tap('.world-select');await tap('[data-land=snow]');await ready('snow')
  for(let i=0;i<Number(process.env.SWITCHES||4);i++){
    const land=i%2?'snow':'river'
    await tap('.world-select');await tap('[data-land='+land+']');await ready(land)
    for(const phase of ['arrival','reading']){
      if(phase==='reading')await page.waitForTimeout(480)
      await tap('#book')
      await wait('#sheet.sheet-journal[open]')
      await page.waitForFunction(()=>!!window.delay.clicks.at(-1)?.twoFrames)
      const row=await page.evaluate(()=>window.delay.clicks.at(-1))
      assert(Number.isFinite(row.work)&&Number.isFinite(row.queue))
      details.rows.push({land,phase,...row})
      console.log(land,phase,'queue',row.queue,'work',row.work,'on screen opportunity',row.twoFrames,'from draw',row.draw&&row.event-row.draw.draw)
      if(!i&&phase==='arrival')await page.screenshot({path:out+'/journal.jpg',quality:93})
      await tap('#sheet .close')
      await wait('#head #book')
    }
  }
  // Give the browser a chance to deliver the final buffered timing.
  await page.waitForFunction(()=>window.delay.events.some(e=>e.name==='click'&&Math.abs(e.time-window.delay.clicks.at(-1).event)<3),undefined,{timeout:2000}).catch(()=>{})
  Object.assign(details,await page.evaluate(()=>window.delay))
  // Event Timing includes presentation and can be much longer than two
  // animation-frame callbacks. Missing entries are left null, never zero.
  for(const row of details.rows){
    row.presentation=details.events.find(e=>e.name==='click'&&Math.abs(e.time-row.event)<3)?.ms??null
    row.extra=details.recent.filter(e=>e.draw>row.entered&&e.draw<=row.event).length
    console.log('Journal',row.land,row.phase,'calm',row.calm,'extra draws',row.extra,'presentation',row.presentation)
  }
  assert.deepEqual(errors,[])
}finally{
  await writeFile(out+'/latency.json',JSON.stringify(details,null,2)+'\n')
  await browser.close();server.close()
}
