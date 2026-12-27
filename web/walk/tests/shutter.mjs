// Exercise the public viewfinder and ordinary downloads against the
// production build. Observe event timing without calling app internals.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/shutter')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900,dpr=Number(process.env.DPR||(touch?3:1))
const scene=process.env.SCENE||'snow',repeat=Number(process.env.TIMES||2)
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const stats={width,height,dpr,scene,chromium:browser.version(),rows:[],source:'local server, reduced motion, headless Chromium with SwiftShader'}
try{
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:touch,isMobile:touch,deviceScaleFactor:dpr})
  const errors=diagnostics(page),wait=s=>page.waitForSelector(s),tap=s=>touch?page.tap(s):page.click(s)
  await page.addInitScript(()=>{
    const store=window.trace={events:[],frames:[],shots:[],times:[]}
    const now=()=>Math.round(performance.now())
    // Group indexed draws from the same synchronous submission.
    // The times describe CPU submission only, never GPU completion.
    let batch
    store.draws=[]
    const gl=WebGL2RenderingContext.prototype,draw=gl.drawElements
    gl.drawElements=function(...args){
      if(!batch){
        batch={time:now(),count:0,triangles:0}
        store.draws.push(batch)
        queueMicrotask(()=>{batch.submitted=now();batch=null})
      }
      batch.count++
      if(args[0]===this.TRIANGLES)batch.triangles+=args[1]/3
      return draw.apply(this,args)
    }
    let current
    window.addEventListener('click',e=>{
      const button=e.target.closest('[data-lens]')
      if(!button)return
      const time=Math.round(e.timeStamp)
      current={id:button.dataset.lens,time,queue:now()-time}
      store.events.push(current)
      if(current.id==='snap')store.shots.push(current)
    },true)
    document.addEventListener('click',e=>{
      if(!current||!e.target.closest('[data-lens]'))return
      const record=current
      record.handler=now()-record.time-record.queue
      requestAnimationFrame(()=>requestAnimationFrame(()=>record.twoFrames=now()-record.time))
    })
    new MutationObserver(()=>{
      if(current?.id!=='snap')return
      if(!current.notice&&document.querySelector('#finder[aria-busy=true]'))current.notice=now()-current.time
      if(!current.picture&&document.querySelector('#picture[src]'))current.picture=now()-current.time
    }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-busy','src']})
    new PerformanceObserver(list=>{
      for(const event of list.getEntries())if(event.name==='click')store.times.push([Math.round(event.startTime),event.duration])
    }).observe({type:'event',durationThreshold:16,buffered:true})
    new MutationObserver(changes=>{
      if(changes.some(item=>item.target.id==='vista')){
        const el=document.getElementById('vista')
        store.frames.push([now(),el.width,el.height])
      }
    }).observe(document,{attributes:true,subtree:true,attributeFilter:['width','height']})
  })
  await page.goto(server.origin+'/?scene='+scene)
  await wait('#game[data-view="3d"][data-scene='+scene+']')
  if(touch)await tap('#camera')
  else await page.keyboard.press('p')
  await wait('#finder [data-lens=snap]')
  const frame=await page.locator('.opening').boundingBox()
  const initial=await page.locator('#vista').evaluate(c=>[c.width,c.height])
  stats.opening=frame;stats.pixels=initial
  const still=async label=>page.screenshot({path:out+'/'+label+'.jpg',quality:93})
  await still('ready')
  for(let i=0;i<repeat;i++){
    if(i){
      await tap('[data-do=retake]');await wait('#game[data-camera=active] #finder')
      if(process.env.RECHECK){
        await still('retake-'+i)
        await page.waitForTimeout(610)
        await still('settled-'+i)
      }
      await tap('[data-lens=figure]')
    }
    for(let j=0;j<3;j++)await tap('[data-lens=plus]')
    await tap('[data-lens=minus]')
    await page.waitForFunction(()=>window.trace.events.at(-1)?.twoFrames)
    await page.waitForTimeout(1050)
    await still('before-'+i)
    await tap('[data-lens=snap]')
    await wait('#picture')
    const shot=await page.locator('#picture').evaluate(async img=>{
      await img.decode()
      return {width:img.naturalWidth,height:img.naturalHeight}
    })
    await page.waitForFunction(()=>window.trace.shots.at(-1)?.twoFrames&&window.trace.shots.at(-1).picture)
    const row=await page.evaluate(()=>window.trace.shots.at(-1))
    stats.rows.push({...row,shot})
    console.log('click',i,row.handler,'ms handler,',row.picture,'ms to picture,',row.twoFrames,'ms to two frames,',shot)
    await page.selectOption('#caption','plain')
    const photo=await page.locator('#picture').evaluate(async img=>{
      await img.decode()
      const c=document.createElement('canvas')
      c.width=32;c.height=32
      const ctx=c.getContext('2d')
      ctx.drawImage(img,0,0,32,32)
      const pairs=ctx.getImageData(0,0,32,32).data
      const q=new Set()
      for(let i=0;i<pairs.length;i+=4)q.add([pairs[i]>>4,pairs[i+1]>>4,pairs[i+2]>>4].join(','))
      return {colours:q.size,width:img.naturalWidth,height:img.naturalHeight,source:img.src}
    })
    assert(photo.colours>21&&Math.abs(photo.width/photo.height-frame.width/frame.height)<.012)
    assert.equal(photo.source,await page.getAttribute('#keep','href'))
    await writeFile(out+'/photo-'+i+'.jpg',Buffer.from(photo.source.split(',')[1],'base64'))
    stats.rows.at(-1).plain=[photo.width,photo.height]
    stats.rows.at(-1).colours=photo.colours
  }
  await tap('#sheet .close')
  await wait('#camera')
  await page.waitForFunction(p=>{const c=document.getElementById('vista');return c.width===p[0]&&c.height===p[1]},initial)
  Object.assign(stats,await page.evaluate(()=>window.trace))
  for(const e of stats.events)e.presented=stats.times.find(([start])=>Math.abs(start-e.time)<3)?.[1]??null
  assert.equal(await page.locator('#vista').evaluate(c=>c.style.scale),'')
  assert.deepEqual(errors,[])
  console.log('OK photos, real crop, return at previous resolution',initial)
}finally{
  await writeFile(out+'/shutter.json',JSON.stringify(stats,null,2)+'\n')
  await browser.close();server.close()
}
