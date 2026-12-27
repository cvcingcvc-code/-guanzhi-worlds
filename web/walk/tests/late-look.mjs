// Hold a control while only the game's animation callbacks are delayed.
// Real page, GPU, input, timers and screenshots. This is a fault-injection
// test of feedback, not a measurement of screen FPS or a real device.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/late-look')
const source=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const land=process.env.LAND||'river',dpr=Number(process.env.DPR||1)
assert(['snow','river'].includes(land)&&dpr>0)
const server=await local({directory:source}),browser=await launch()
await mkdir(out,{recursive:true})
const result={land,dpr,engine:browser.version(),setup:'Delayed animation callbacks only while holding and immediately after release, normal input and timers. WebGL draw timestamps are submissions, not presentation.',rows:[]}
try{
 for(const kind of (process.env.CASES||'key stick pause background fence').split(' ')){
  const touch=['stick','background'].includes(kind)
  const [width,height]=(process.env.SIZE||(touch?'390x844':'1024x702')).split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,deviceScaleFactor:dpr,hasTouch:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page),session=await page.context().newCDPSession(page)
  const shot=name=>page.screenshot({path:out+'/'+kind+'-'+name+'.jpg',quality:93})
  await page.addInitScript(kind=>{
    const raf=requestAnimationFrame.bind(window),later=[]
    let sleeping=false,stamp=0,open=false
    const stats={input:[],draws:[],timer:[],lost:0,links:[]}
    const link=WebGL2RenderingContext.prototype.linkProgram
    WebGL2RenderingContext.prototype.linkProgram=function(...args){
      if(sleeping&&this.canvas.id==='vista')stats.links.push(mark())
      return link.apply(this,args)
    }
    const mark=()=>+(performance.now()-stamp).toFixed(1)
    window.requestAnimationFrame=callback=>raf(time=>{
      if(sleeping){stats.lost++;later.push(callback)}
      else callback(time)
    })
    const check=WebGL2RenderingContext.prototype.clientWaitSync
    stats.blocked=0
    WebGL2RenderingContext.prototype.clientWaitSync=function(...args){
      if(sleeping&&kind==='fence'&&stats.draws.length){
        stats.blocked++
        return this.TIMEOUT_EXPIRED
      }
      return check.apply(this,args)
    }
    const raw=WebGL2RenderingContext.prototype.drawElements
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      if(sleeping&&this.canvas.id==='vista'){
        if(!open){
          open=true
          stats.draws.push({at:mark(),size:[this.drawingBufferWidth,this.drawingBufferHeight],calls:0})
          queueMicrotask(()=>{
            stats.draws.at(-1).region=this.canvas.dataset.motionWindow||null
            open=false
          })
        }
        stats.draws.at(-1).calls++
      }
      return raw.apply(this,args)
    }
    for(const type of ['keydown','keyup','pointerdown','pointerup','pointercancel','visibilitychange']){
      addEventListener(type,e=>{
        if(sleeping&&(!e.code||e.code==='KeyR'))stats.input.push([type,mark()])
      },true)
    }
    const interval=window.setInterval.bind(window)
    window.setInterval=(fn,t,...rest)=>interval((...args)=>{
      if(sleeping)stats.timer.push(mark())
      fn(...args)
    },t,...rest)
    window.block=()=>{stamp=performance.now();sleeping=true}
    window.peek=()=>structuredClone(stats)
    window.resumeFrames=()=>{
      sleeping=false
      for(const f of later)raf(f)
      return stats
    }
  },kind)
  await page.goto(server.origin+'/?scene='+land+'&measure=simulation&quality='+(process.env.QUALITY||'auto'))
  await page.waitForSelector('#game[data-view="3d"][data-scene='+land+']'+(land==='river'?'[data-near=boat]':''))
  const r=await page.locator('#stick').boundingBox()
  const point=touch?{x:r.x+r.width/2,y:r.y+r.height*.376,id:1}:null
  const dispatch=(type,touchPoints=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const startSize=await page.evaluate(()=>[document.querySelector('#vista').width,document.querySelector('#vista').height])
  await shot('before')
  await page.evaluate(()=>window.block())
  if(touch)await dispatch('touchStart',[point])
  else await page.keyboard.down('r')
  const interrupt=kind==='pause'||kind==='background'
  await page.waitForTimeout(interrupt?662:kind==='fence'?2920:1470)
  if(kind==='pause')await page.keyboard.press('m')
  if(kind==='background')await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const hold=await page.evaluate(()=>window.peek())
  await shot('holding')
  await page.waitForTimeout(600)
  if(touch)await dispatch('touchEnd')
  else await page.keyboard.up('r')
  const end=await page.evaluate(()=>window.peek())
  await page.waitForTimeout(658)
  if(kind==='background')await page.evaluate(()=>{
    delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))
  })
  const stats=await page.evaluate(()=>window.resumeFrames())
  if(kind==='pause')await page.keyboard.press('Escape')
  await page.waitForTimeout(670)
  await shot('rest')
  const settled=await page.evaluate(()=>[document.querySelector('#vista').width,document.querySelector('#vista').height])
  const flags=[]
  if(!stats.lost||stats.input.length<2)flags.push('invalid hold')
  if(!hold.draws.length)flags.push('no movement response')
  if(stats.links.length)flags.push('linked a program while animation was delayed')
  if(stats.draws.some(d=>d.size.some((v,i)=>v!==startSize[i])))flags.push('resized while animation was delayed')
  if(interrupt&&hold.draws.length!==end.draws.length)flags.push('render continued behind interruption')
  if(end.draws.length!==stats.draws.length)flags.push('render timer after release')
  if(dpr===1&&!process.env.QUALITY&&(settled[0]!==width||settled[1]!==height))flags.push('did not return to full size')
  if(settled.some((v,i)=>v!==startSize[i]))flags.push('did not restore initial pixels')
  if(!await page.evaluate(()=>{
    const canvas=document.querySelector('#vista')
    return !canvas.style.transform&&!canvas.dataset.motionWindow&&document.documentElement.scrollWidth===innerWidth
  }))flags.push('residual scaling or overflow')
  if(kind==='fence'&&(!stats.blocked||stats.draws.length!==1))flags.push('pending work was not respected')
  await page.keyboard.press('h')
  await page.click('[data-do=measurement]')
  const saved=page.waitForEvent('download')
  await page.click('[data-do=save-measure]')
  const file=await saved
  const record=JSON.parse(await readFile(await file.path(),'utf8'))
  const motion=record.motion.find(row=>row.scene===land)
  if(!motion||motion.assistedSubmissions!==stats.draws.length||motion.draws.total<stats.draws.length)flags.push('submission accounting')
  const regions=stats.draws.filter(row=>row.region)
  if((motion?.heldWindows?.n||0)!==regions.length)flags.push('viewport accounting')
  if(regions.length){
    const {width:w,height:h}=motion.heldWindows.common
    if(!regions.every(row=>row.region===w+'x'+h&&w<startSize[0]&&h<startSize[1]))flags.push('viewport dimensions')
    if(!(await page.locator('.device-report details').textContent()).includes('画布内缩小绘制'))flags.push('no pixel explanation')
  }
  if(stats.draws.length&&!(await page.locator('.device-report details').textContent()).includes('累计补绘 '+stats.draws.length+' 次'))flags.push('missing explanation')
  result.rows.push({kind,width,height,startSize,settled,atHold:hold.draws.length,flags,stats,motion})
  console.log(kind,width,hold.draws.length,stats.draws.map(d=>d.at),stats.lost,settled,flags)
  await page.close()
  assert.deepEqual(errors,[])
 }
 assert.deepEqual([...server.missing],[])
 assert(result.rows.every(r=>!r.flags.length),'a live change while holding, quiet after release')
}finally{
 await writeFile(out+'/look.json',JSON.stringify(result,null,2)+'\n')
 await browser.close();server.close()
}
