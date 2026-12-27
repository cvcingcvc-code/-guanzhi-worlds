// A cold open and consecutive size changes. Observe the emitted WebGL
// surface dimensions, logical pixels and actual scene contents independently.
// The synchronous PNG is for checking equivalence, never for timing frames.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/surface')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
const cases=(process.env.SIZES||'390x844 844x390 768x1024 1024x768 360x740 568x320 390x844').split(' ')
const dpr=Number(process.env.DPR||2)
const scene=process.env.LAND||'river'
const quality=process.env.QUALITY||'auto'
const ink=process.env.SOFTWARE_INK==='1'
const reference=process.env.BASELINE?JSON.parse(await readFile(process.env.BASELINE,'utf8')):null
const source=process.env.RECORD==='1'
assert(['river','snow'].includes(scene)&&['auto','fine','smooth'].includes(quality))
assert(dpr>0&&dpr<=4)
await mkdir(out,{recursive:true})
const [width,height]=cases[0].split('x').map(Number)
const server=await local({directory}),browser=await launch()
const report={engine:browser.version(),scene,quality,ink,dpr,source,rows:[]}
try{
  const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:width<900,
    deviceScaleFactor:dpr,reducedMotion:'reduce'})
  const errors=diagnostics(p)
  await p.addInitScript(ink=>{
    const proto=HTMLCanvasElement.prototype
    const writes=window.writes=[]
    const frames=window.framesSeen=[]
    if(ink){
      const get=proto.getContext
      proto.getContext=function(kind,attrs){
        return get.call(this,kind,kind==='2d'?{...attrs,willReadFrequently:true}:attrs)
      }
    }
    for(const key of ['width','height']){
      const def=Object.getOwnPropertyDescriptor(proto,key)
      Object.defineProperty(proto,key,{...def,set(v){
        const then=performance.now()
        def.set.call(this,v)
        if(this.id==='vista')writes.push([key,v,this.width,this.height,Math.round((performance.now()-then)*10)/10])
      }})
    }
    const gl=WebGL2RenderingContext.prototype
    let next
    for(const fn of ['drawArrays','drawElements']){
      const call=gl[fn]
      gl[fn]=function(...args){
        if(this.canvas.id==='vista'){
          if(!next){
            next={calls:0}
            queueMicrotask(()=>{
              const c=this.canvas
              const image=c.toDataURL('image/png').split(',')[1]
              frames.push({...next,css:[c.clientWidth,c.clientHeight],size:[c.width,c.height],
                buffer:[this.drawingBufferWidth,this.drawingBufferHeight],count:writes.length,err:this.getError(),image})
              next=undefined
            })
          }
          next.calls++
        }
        return call.apply(this,args)
      }
    }
  },ink)
  let last=0
  for(const [i,size] of cases.entries()){
    const [x,y]=size.split('x').map(Number)
    if(i)await p.setViewportSize({width:x,height:y})
    else{
      await p.goto(server.origin+'/?scene='+scene+'&quality='+quality)
      await p.waitForSelector('#game[data-view="3d"]',{timeout:65000})
    }
    await p.waitForFunction(([x,y])=>window.framesSeen.at(-1)?.css.join()===[x,y].join(),[x,y],{timeout:65000})
    const snapshot=await p.evaluate(async expected=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
      // The first draw includes the shadow bake. A later HUD resize
      // may schedule a normal redraw with only a main pass. Compare like
      // with like and keep the count of every observed follow-up pass.
      const atSize=window.framesSeen.filter(f=>f.css.join()===expected.join())
      const f=atSize[0],observed=atSize.map(q=>[q.calls,q.count,...q.size,q.err])
      window.framesSeen.length=0
      return {...f,observed,writes:window.writes,count:window.writes.length}
    },[x,y])
    const {image,writes,count,...frame}=snapshot
    const operations=writes.slice(last,count)
    last=count
    const png=Buffer.from(image,'base64')
    const sha=createHash('sha256').update(png).digest('hex')
    const row={size,...frame,sha,writes:operations}
    report.rows.push(row)
    await writeFile(resolve(out,i+'-'+size+'.png'),png)
    await p.screenshot({path:resolve(out,i+'-'+size+'.jpg'),quality:90,scale:'css'})
    console.log(size,frame.buffer,operations.length,frame.calls,sha.slice(0,12))
    assert.equal(frame.err,0)
    for(const [calls,mark,w,h,err] of frame.observed){
      assert(calls>2&&mark===count)
      assert.deepEqual([w,h,err],[...frame.buffer,0])
    }
    assert.deepEqual(frame.size,frame.buffer)
    assert.deepEqual(frame.css,[x,y])
    assert(frame.calls>2&&png.length>12000)
  }
  if(!source)for(const [i,row] of report.rows.entries()){
    assert(row.writes.length<=2,'one width and height per size, at '+row.size)
    if(reference){
      const r=reference.rows[i]
      for(const k of ['size','css','buffer','calls','sha'])assert.deepEqual(row[k],r[k],k+' at '+row.size)
    }
  }
  assert.deepEqual([...errors,...server.missing],[])
  if(reference)assert.equal(report.rows.length,reference.rows.length)
  console.log('OK',report.rows.length,report.rows.reduce((a,b)=>a+b.writes.length,0),'writes')
}finally{
  await writeFile(resolve(out,'surface.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close()
  server.close()
}
