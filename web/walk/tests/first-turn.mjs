// Real key events on a newly loaded release. Record GL submission, a
// nonblocking fence, and browser Event Timing independently. None is an
// estimate of display scanout. No state or measurements leave loopback.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const out=resolve(process.env.OUT||'.artifacts/walk/first-turn')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
const [width,height]=(process.env.SIZE||'1280x800').split('x').map(Number)
const quality=process.env.QUALITY||'auto',dpr=Number(process.env.DPR||1)
const labels=(process.env.SCENES||'river snow').split(' ')
const count=Number(process.env.RUNS||1)
const summary={width,height,quality,dpr,note:'Browser cold launch, fresh processes. Times in ms. Fence observed at an animation frame, including compositor or scheduling delay. Event Timing measures response to the input event, not necessarily the new view.',rows:[]}
await mkdir(out,{recursive:true})

function install(){
  const clock=()=>Math.round(performance.now()*10)/10
  const trace=window.timing={commands:[],long:[],events:[],links:[],watch:[],waits:[],slow:[]}
  let canvas,gl,down=false,queued,job
  const value=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width')
  for(const name of ['width','height']){
    const base=name==='width'?value:Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'height')
    Object.defineProperty(HTMLCanvasElement.prototype,name,{...base,set(v){
      const at=clock()
      base.set.call(this,v)
      if(this.id==='vista')trace.watch.push([at,name,v,clock()-at])
    }})
  }
  const proto=WebGL2RenderingContext.prototype
  let visible=true
  function observe(key){
    const mark=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(!mark)return
    function test(){
      const s=gl.clientWaitSync(mark,0,0)
      if(s===gl.TIMEOUT_EXPIRED)return requestAnimationFrame(test)
      gl.deleteSync(mark)
      if(s===gl.CONDITION_SATISFIED||s===gl.ALREADY_SIGNALED)trace[key]=clock()
      else trace.lost=true
    }
    requestAnimationFrame(test)
  }
  const active=new MutationObserver(()=>{
    const g=document.querySelector('#game')
    if(g?.dataset.view!=='3d'||!document.querySelector('#splash')?.hidden)return
    active.disconnect()
    canvas=document.getElementById('vista')
    gl=canvas.getContext('webgl2')
    trace.ui=clock()
    trace.scene=g.dataset.scene
    observe('first')
  })
  active.observe(document,{subtree:true,attributes:true,attributeFilter:['data-view','hidden']})
  for(const type of ['keydown','keyup']){
    window.addEventListener(type,e=>{
      if(e.code!=='KeyR')return
      trace[type]=[clock(),e.timeStamp]
      down=type==='keydown'
    },true)
  }
  for(const type of ['event','longtask']){
    if(PerformanceObserver.supportedEntryTypes.includes(type)){
      const observer=new PerformanceObserver(list=>{
        for(const e of list.getEntries()){
          if(type==='longtask')trace.long.push([e.startTime,e.duration])
          else if(e.name==='keydown'||e.name==='keyup')trace.events.push([e.name,e.startTime,e.duration,e.processingStart,e.processingEnd])
        }
      })
      observer.observe(type==='event'?{type,durationThreshold:16}:{type})
    }
  }
  function finish(){
    if(!job)return
    job.end=clock()
    trace.commands.push(job)
    if(job.down&&job.screen&&!queued){queued=true;observe('motion')}
    job=undefined
  }
  for(const name of ['bindFramebuffer','linkProgram','useProgram','getProgramInfoLog','getProgramParameter','getUniformLocation','checkFramebufferStatus','drawArrays','drawElements','clientWaitSync','bufferData','bufferSubData','viewport','clear','fenceSync']){
    const orig=proto[name]
    proto[name]=function(...args){
      if(this.canvas.id!=='vista')return orig.apply(this,args)
      const at=clock()
      const result=orig.apply(this,args),delay=clock()-at
      if(delay>12)trace.slow.push([name,at,delay])
      if(name==='linkProgram')trace.links.push([at,delay])
      if(name==='clientWaitSync'&&trace.ui&&trace.waits.length<160)trace.waits.push([at,Number(result===this.TIMEOUT_EXPIRED)])
      if(name==='bindFramebuffer'&&args[0]!==this.READ_FRAMEBUFFER)visible=args[1]===null
      if(name==='drawArrays'||name==='drawElements'){
        if(!job){
          job={start:at,down,screen:0,off:0,pixels:[this.canvas.width,this.canvas.height]}
          queueMicrotask(finish)
        }
        if(visible){job.screen++;job.main??=at}
        else job.off++
      }
      return result
    }
  }
}
for(let run=0;run<count;run++)for(const scene of labels){
  assert(['river','snow'].includes(scene))
  const server=await local({directory}),browser=await launch()
  summary.engine=browser.version()
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:width<=900,isMobile:width<=900,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  try{
    await page.addInitScript(install)
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
    await page.goto(server.origin+'/?scene='+scene+'&quality='+quality,{waitUntil:'commit'})
    await page.waitForSelector('#game[data-view="3d"][data-scene="'+scene+'"]',{timeout:62000})
    await page.keyboard.down('r')
    try{await page.waitForTimeout(4800)}finally{await page.keyboard.up('r')}
    const trace=await page.evaluate(()=>window.timing)
    const sent=trace.commands.filter(x=>x.down&&x.screen)
    const time=trace.keydown[0]
    const difference=v=>v===undefined?null:Math.round((v-time)*10)/10
    const result={run,scene,ui:trace.ui,firstFence:trace.first??null,down:time,up:trace.keyup[0],downLag:difference(trace.keydown[1])*-1,
      firstMain:difference(sent[0]?.main),firstEnd:difference(sent[0]?.end),observed:difference(trace.motion),frames:sent.length,
      links:trace.links.filter(a=>a[0]>time&&a[0]<trace.keyup[0]).length,
      blocked:trace.long.filter(e=>e[0]>time&&e[0]<trace.keyup[0]).reduce((a,e)=>a+e[1],0)}
    console.log(JSON.stringify(result))
    summary.rows.push({result,trace,errors})
    await page.screenshot({path:out+'/'+scene+'-'+run+'.jpg',quality:93})
    assert.equal(trace.scene,scene)
    assert(!trace.lost)
    assert(sent.length>=2,'at least two distinct submissions while held')
    assert(trace.motion&&trace.first,'both fences must complete before release')
    assert.deepEqual([...errors,...server.missing],[])
  }finally{
    await writeFile(out+'/first.json',JSON.stringify(summary,null,2)+'\n')
    await browser.close()
    server.close()
  }
}
