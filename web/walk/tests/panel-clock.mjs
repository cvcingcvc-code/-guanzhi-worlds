// Opt-in instrumentation for the actual route and study tests.
// No saved state, script fixtures or changes to controls. Record every
// newly created object view, including views recreated after reloading.
import {appendFile,writeFile} from 'node:fs/promises'
export async function profilePanels(page,out){
  const log=out+'/panels.ndjson'
  await writeFile(log,'')
  await page.exposeFunction('recordPanel',row=>appendFile(log,JSON.stringify(row)+'\n'))
  await page.addInitScript(()=>{
    let input=0
    addEventListener('click',e=>input=e.timeStamp,true)
    const now=()=>performance.now(),round=x=>Math.round(x*10)/10
    const times=new WeakMap(),contexts=new WeakMap()
    const native=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      const start=now()
      const result=native.call(this,kind,...args)
      if(!result)return result
      if(kind==='2d'&&!contexts.has(this))contexts.set(this,!!args[0]?.willReadFrequently)
      if(kind==='webgl2'&&this.id!=='vista'&&!times.has(result)){
        const origin=input||start
        const row={from:input?'recent-click':'context',page:document.getElementById('game')?.dataset.near||'',
          surface:this.parentElement?.className||'',sinceInput:round(start-origin),
          context:round(now()-start),programs:0,draws:0,uploads:[],origin}
        times.set(result,row)
      }
      return result
    }
    const gl=WebGL2RenderingContext.prototype
    for(const method of ['texImage2D','texSubImage2D','createProgram','drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
      const fn=gl[method]
      gl[method]=function(...args){
        const row=times.get(this)
        if(!row||row.sent)return fn.apply(this,args)
        const elapsed=()=>round(now()-row.origin)
        if(method==='createProgram')row.programs++
        if(method.startsWith('tex')){
          const canvas=args.find(x=>x instanceof HTMLCanvasElement)
          if(canvas)row.uploads.push([canvas.width,canvas.height,contexts.get(canvas)])
        }
        if(method.startsWith('draw')&&++row.draws===1){
          row.first=elapsed()
          queueMicrotask(()=>{
            row.sent=elapsed()
            const fence=this.fenceSync(this.SYNC_GPU_COMMANDS_COMPLETE,0)
            if(!fence){window.recordPanel({...row,failed:true});return}
            this.flush()
            const watch=()=>{
              const state=this.clientWaitSync(fence,0,0)
              if(state===this.TIMEOUT_EXPIRED){requestAnimationFrame(watch);return}
              this.deleteSync(fence)
              window.recordPanel({...row,failed:state===this.WAIT_FAILED,end:elapsed()})
            }
            requestAnimationFrame(watch)
          })
        }
        return fn.apply(this,args)
      }
    }
  })
}
