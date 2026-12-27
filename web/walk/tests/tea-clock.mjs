// End-to-end panel timing. Start at real browser input, distinguish
// click handling from draw submission, presentation and fence completion.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/tea-clock')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const motion=process.env.MOTION==='1',touch=width<900
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
await mkdir(out,{recursive:true})
const browser=await launch()
const report={width,height,motion,touch,version:browser.version(),runs:[]}
try{
  for(let run=0;run<+(process.env.RUNS||2);run++){
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:motion?'no-preference':'reduce'})
    const errors=diagnostics(page)
    page.setDefaultTimeout(40000)
    await page.addInitScript(()=>{
      const list=window.sample={operations:[],events:[],long:[],gpu:[]}
      const now=()=>performance.now()
      let current,gl,seen=false
      const dec=n=>Math.round(n*10)/10
      for(const name of ['event','longtask']){
        const obs=new PerformanceObserver(queue=>{
          for(const t of queue.getEntries()){
            if(name==='longtask')list.long.push([dec(t.startTime),dec(t.duration)])
            else if(t.name==='click')list.events.push([dec(t.startTime),dec(t.duration)])
          }
        })
        obs.observe({type:name,buffered:true,durationThreshold:16})
      }
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        const x=original.call(this,name,...args)
        if(x&&name==='webgl2'&&this.closest('.artifact'))gl=x
        return x
      }
      function finished(row,ctx){
        const fence=ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE,0)
        ctx.flush()
        const watch=()=>{
          const ret=ctx.clientWaitSync(fence,0,0)
          if(ret===ctx.TIMEOUT_EXPIRED){requestAnimationFrame(watch);return}
          ctx.deleteSync(fence)
          if(ret===ctx.WAIT_FAILED)row.failure=true
          row.complete=dec(now()-row.start)
        }
        requestAnimationFrame(watch)
      }
      const proto=WebGL2RenderingContext.prototype
      for(const name of ['createProgram','linkProgram','bufferData','texImage2D','drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
        const original=proto[name]
        proto[name]=function(...args){
          if(this!==gl)return original.apply(this,args)
          const time=now(),value=original.apply(this,args),elapsed=now()-time
          if(elapsed>5)list.gpu.push([name,dec(time),dec(elapsed)])
          const row=current
          if(row&&!row.submitted){
            if(name==='createProgram')row.programs++
            if(name.startsWith('draw')){
              row.draws++
              if(!seen){
                seen=true
                row.first=dec(time-row.start)
                // Sample at the end of the command batch, never in the
                // middle of a THREE.render() invocation.
                const c=this
                queueMicrotask(()=>{
                  row.submitted=dec(now()-row.start)
                  finished(row,c)
                })
              }
            }
          }
          return value
        }
      }
      window.addEventListener('click',e=>{
        const b=e.target.closest('[data-tool],[data-study],[data-seat],[data-cup]')
        if(!b)return
        const name=b.dataset.tool||b.dataset.study||b.dataset.cup||'seat'+b.dataset.seat
        seen=false
        const r=current={name,start:dec(e.timeStamp),queue:dec(now()-e.timeStamp),draws:0,programs:0}
        list.operations.push(r)
        requestAnimationFrame(()=>requestAnimationFrame(()=>{r.twoFrames=dec(now()-r.start)}))
      },true)
      window.addEventListener('click',()=>{
        if(current&&!current.handled)current.handled=dec(now()-current.start)
      })
    })
    const tap=s=>touch?page.tap(s):page.click(s)
    await page.goto(server.origin+'/?stop=tea')
    await page.waitForSelector('#game[data-near=tea][data-view="3d"]')
    await tap('#act');await tap('[data-choice="0"]')
    async function measure(button){
      const n=await page.evaluate(()=>window.sample.operations.length)
      await tap(button)
      await page.waitForFunction(n=>window.sample.operations[n]?.complete&&window.sample.operations[n]?.twoFrames,n)
      await page.waitForTimeout(345)
    }
    const tool=name=>measure('[data-tool='+name+']')
    await measure('[data-study=tea]')
    await tool('heat')
    for(let i=0;i<3;i++)await tool('scoop')
    await tool('divide')
    await measure('[data-seat="0"]')
    await measure('[data-cup=back]')
    await tool('divide')
    await measure('[data-seat="2"]')
    const current=await page.evaluate(()=>window.sample)
    for(const step of current.operations){
      assert(!step.failure)
      step.event=current.events.find(p=>Math.abs(p[0]-step.start)<1)?.[1]??null
    }
    report.runs.push(current)
    console.log(run,current.operations.map(s=>s.name+'['+[s.queue,s.handled,s.first,s.submitted,s.complete,s.event].join(',')+']').join(' '))
    assert.equal(current.operations.length,10)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{
  await writeFile(out+'/timing.json',JSON.stringify(report)+'\n')
  await browser.close();server.close()
}
