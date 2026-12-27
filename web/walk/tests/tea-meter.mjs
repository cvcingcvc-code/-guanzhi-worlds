// Counts explicit WebGL allocations in the study canvas only. No storage
// fixtures or edits to application state. Record a lost context separately.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
export async function teaMeter(page,out){
  await page.addInitScript(()=>{
    const meta=window.measures={live:{},calls:0,firstDraw:0,contexts:0,lost:0,allocations:0}
    const contexts=new WeakSet(),handles=new WeakSet()
    let enter=0
    addEventListener('click',e=>{
      if(!enter&&e.target.closest('[data-tool=divide]'))enter=performance.now()
    },true)
    const open=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      const gl=open.call(this,type,...args)
      if(type==='webgl2'&&gl&&this.closest('.artifact')&&!contexts.has(gl)){
        contexts.add(gl);meta.contexts++
        this.addEventListener('webglcontextlost',()=>meta.lost++)
      }
      return gl
    }
    const api=WebGL2RenderingContext.prototype
    for(const name of ['Buffer','Program','Texture','Shader','VertexArray','Renderbuffer','Framebuffer']){
      const make=api['create'+name],remove=api['delete'+name]
      meta.live[name]=0
      api['create'+name]=function(...args){
        const h=make.apply(this,args)
        if(h&&contexts.has(this)){handles.add(h);meta.live[name]++;meta.allocations++}
        return h
      }
      api['delete'+name]=function(h){
        if(handles.delete(h))meta.live[name]--
        return remove.call(this,h)
      }
    }
    for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){
      const draw=api[name]
      api[name]=function(...args){
        const r=draw.apply(this,args)
        if(contexts.has(this)){
          meta.calls++
          if(enter&&!meta.firstDraw)meta.firstDraw=+(performance.now()-enter).toFixed(2)
        }
        return r
      }
    }
  })
  const readings=[]
  async function sample(label){
    const value=await page.evaluate(async()=>{
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
      return window.measures
    })
    readings.push({label,...value})
    await writeFile(out+'/resources.json',JSON.stringify(readings)+'\n')
    return value
  }
  async function repeat(n,action,seat,state){
    let previous=await sample('warm')
    assert(previous.contexts===1&&previous.calls>0&&previous.live.Program>0)
    for(let j=0;j<n;j++){
      await action('clear')
      for(const i of j%2?[1,0,2,2,1,0]:[0,1,2,0,1,2])await seat(i)
      await state(6,'read')
      await seat(j%3)
      await state(6,'offer')
      const v=await sample('turn '+(j+1))
      assert.equal(v.contexts,1);assert.equal(v.lost,0)
      assert.deepEqual(v.live,previous.live)
      assert(v.calls>previous.calls)
      previous=v
    }
    const idle=await sample('still')
    assert.equal(idle.calls,previous.calls)
  }
  async function closed(){
    await page.waitForFunction(()=>window.measures.lost===1)
    const last=await sample('context released')
    assert.equal(last.live.Program,0)
    console.log('OK table reuse',readings.length,'samples, ms from click to first draw',last.firstDraw)
  }
  return {sample,repeat,closed}
}
