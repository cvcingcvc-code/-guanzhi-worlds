// Drive the ordinary controls, then count writes and releases of the actual
// single-channel snow impression texture. No access to the game's state.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/tracks')
const base=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:base}),browser=await launch()
await mkdir(out,{recursive:true})
const report=[]
try{
  for(const [width,height] of [[390,844],[1280,800]]){
    const touch=width===390
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
    page.setDefaultTimeout(54000)
    await page.addInitScript(()=>{
      const stat=window.traces={writes:0,live:0,low:128,high:128}
      const seen=new WeakSet()
      const gl=WebGL2RenderingContext.prototype
      for(const key of ['texSubImage2D','deleteTexture']){
        const fn=gl[key]
        gl[key]=function(...args){
          const result=fn.apply(this,args)
          if(key==='deleteTexture'&&seen.delete(args[0]))stat.live--
          if(key==='texSubImage2D'&&args[4]===768&&args[5]===768&&args[6]===this.RED){
            // Three's binding cache may switch back to an already bound unit.
            const t=this.getParameter(this.TEXTURE_BINDING_2D)
            if(!seen.has(t)){stat.live++;seen.add(t)}
            stat.writes++
            for(const value of args[8]){
              if(value<stat.low)stat.low=value
              if(value>stat.high)stat.high=value
            }
          }
          return result
        }
      }
    })
    if(process.env.TRACE)await page.addInitScript(()=>{
      const rows=window.motionTrace=[]
      const add=(name,...data)=>rows.push([Math.round(performance.now()),name,...data])
      for(const k of ['pointerdown','pointermove','pointerup','keydown','keyup','click']){
        addEventListener(k,e=>{
          if(k!=='pointermove'||e.buttons)add(k,e.code||e.target?.id||'',Math.round(e.timeStamp))
        },true)
      }
      const gl=WebGL2RenderingContext.prototype
      const end=gl.fenceSync
      gl.fenceSync=function(...args){
        const r=end.apply(this,args)
        add('fence',this.drawingBufferWidth,this.drawingBufferHeight,window.traces.writes)
        return r
      }
      const upload=gl.texSubImage2D
      gl.texSubImage2D=function(...args){
        const r=upload.apply(this,args)
        if(args[4]===768&&args[5]===768&&args[6]===this.RED){
          let pixels=0
          for(const v of args[8])if(v!==128)pixels++
          add('ink',pixels)
        }
        return r
      }
    })
    const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
    const ready=land=>page.waitForSelector('#game[data-view="3d"][data-scene='+land+']')
    async function photo(name){
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await page.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:94})
    }
    await page.goto(server.origin+'/?scene=snow')
    await ready('snow')
    await photo('start')
    const session=await page.context().newCDPSession(page)
    const touchInput=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    if(touch){
      const rect=await page.locator('#stick').boundingBox()
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2
      await touchInput('touchStart',{id:1,x,y})
      await touchInput('touchMove',{id:1,x:x+12,y:y+39})
      await page.waitForTimeout(1260)
      await touchInput('touchEnd')
    }else{
      await page.keyboard.down('s');await page.waitForTimeout(1260);await page.keyboard.up('s')
    }
    await tap('#footer [data-do=eyes]')
    if(touch){
      await touchInput('touchStart',{id:1,x:242,y:446})
      await touchInput('touchMove',{id:1,x:242,y:307})
      await touchInput('touchEnd')
    }else{
      await page.mouse.move(828,470);await page.mouse.down();await page.mouse.move(828,198,{steps:4});await page.mouse.up()
    }
    await photo('steps')
    const moved=await page.evaluate(()=>({...window.traces}))
    console.log('after walking',width,moved)
    if(process.env.TRACE){
      const events=await page.evaluate(()=>window.motionTrace)
      await writeFile(out+'/'+width+'-trace.json',JSON.stringify({width,height,moved,events},null,2)+'\n')
    }
    if(!process.env.BASELINE){
      assert(moved.writes>=3&&moved.low<72&&moved.high>141)
      assert.equal(moved.live,1)
    }
    const switchTo=async land=>{
      await tap('.world-select');await tap('[data-land='+land+']');await ready(land)
      return page.evaluate(()=>({...window.traces}))
    }
    const away=await switchTo('river')
    const back=await switchTo('snow')
    if(!process.env.BASELINE){
      assert.equal(away.live,0);assert.equal(back.live,1)
    }
    await photo('return')
    console.log('OK contact and release',width,away,back)
    report.push({width,height,touch,moved,away,back})
    assert.deepEqual(errors,[])
    await page.close()
  }
  await writeFile(out+'/walk.json',JSON.stringify(report))
}finally{await browser.close();server.close()}
