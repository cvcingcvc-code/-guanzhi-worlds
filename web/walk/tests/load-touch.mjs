// Deliver real bytes while the visitor is pressing the exit on the loader.
// Use actual touch, keyboard or mouse input, not a dispatchEvent or .click().
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/load-touch')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const land=process.env.LAND||'river'
assert(['river','snow'].includes(land))
const kind=process.env.KIND||(width<900?'touch':'mouse')
assert(['touch','mouse','keyboard'].includes(kind))
const touch=kind==='touch'
const stream=land==='snow'?'/art/bay.bin':'/art/boat.bin'
const streams=new Map(),server=await local({directory,streams}),browser=await launch()
const broken=process.env.BROKEN==='1'
const report={broken,engine:browser.version(),land,kind,width,height,rows:[]}
async function run(caseName){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(90000)
  let release
  const arrived=new Promise(ready=>streams.set(stream,(data,response,mime)=>{
    response.writeHead(200,{'Content-Type':mime,'Content-Length':data.length})
    response.write(data.subarray(0,16))
    if(broken)data[data.length-1]^=255 // deliberately damage the deflate trailer
    release=()=>response.end(data.subarray(16))
    ready()
  }))
  const click=key=>touch?page.tap(key):page.click(key)
  const shot=label=>page.screenshot({path:out+'/'+caseName+'-'+label+'.jpg',quality:90})
  const row={caseName,errors}
  report.rows.push(row)
  const cdp=await page.context().newCDPSession(page)
  const state=()=>page.evaluate(()=>({mode:document.querySelector('#game').dataset.view,
    received:document.querySelector('#received').innerText,button:!!document.querySelector('#skip').offsetHeight,
    events:window.record.events.slice(),live:window.record.live,lost:window.record.lost,
    acquired:window.record.acquired,firstDraw:window.record.firstDraw,now:Math.round(performance.now())}))
  try{
    await page.addInitScript(()=>{
      const record=window.record={events:[],acquired:0,lost:0,live:0,firstDraw:0}
      const original=HTMLCanvasElement.prototype.getContext,seen=new WeakSet()
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        const gl=original.call(this,name,...args)
        if(gl&&name==='webgl2'&&this.id==='vista'&&!seen.has(gl)){
          seen.add(gl);record.acquired++;record.live++
          this.addEventListener('webglcontextlost',()=>{record.live--;record.lost++},{once:true})
        }
        return gl
      }
      for(const name of ['drawElements','drawArrays']){
        const fn=WebGL2RenderingContext.prototype[name]
        WebGL2RenderingContext.prototype[name]=function(...args){
          if(!record.firstDraw&&this.canvas.id==='vista')record.firstDraw=Math.round(performance.now())
          return fn.apply(this,args)
        }
      }
      for(const type of ['pointerdown','pointerup','pointercancel','keydown','keyup','click']){
        document.addEventListener(type,e=>record.events.push([type,e.target.closest?.('button')?.id||e.target.id,e.isTrusted,Math.round(performance.now())]),true)
      }
    })
    await page.goto(server.origin+'/?scene='+land,{waitUntil:'domcontentloaded'})
    await page.waitForSelector('#skip')
    await arrived
    await page.waitForFunction(()=>window.record.acquired===1)
    const button=page.locator('#skip'),r=await button.boundingBox()
    const pt={id:1,x:r.x+r.width/2,y:r.y+r.height/2}
    const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    if(touch)await send('touchStart',pt)
    else if(kind==='mouse'){
      await page.mouse.move(pt.x,pt.y)
      await page.mouse.down()
    }else{
      await button.focus()
      await page.keyboard.down('Space')
    }
    row.down=await state()
    assert(row.down.events.some(e=>e[1]==='skip'&&e[2]))
    await shot('press')
    release();release=null;streams.delete(stream)
    await page.waitForFunction(bad=>(bad?window.record.lost===1:/模型就绪/.test(document.querySelector('#received').textContent))||
      document.querySelector('#game').dataset.view!=='loading',broken)
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))))
    row.held=await state()
    await shot('held')
    if(caseName==='slide'){
      if(touch)await send('touchMove',{...pt,y:pt.y-118})
      else await page.mouse.move(pt.x,pt.y-118)
    }
    if(touch)await send(caseName==='cancel'?'touchCancel':'touchEnd')
    else if(kind==='mouse')await page.mouse.up()
    else await page.keyboard.up('Space')
    await page.waitForFunction(()=>document.querySelector('#game').dataset.view!=='loading')
    await page.waitForTimeout(175)
    row.end=await state()
    await shot('done')
    console.log(kind,caseName,'held',row.held.mode,'ended',row.end.mode,'first draw while held',row.held.firstDraw)
    assert.equal(row.end.mode,caseName==='choose'||broken?'map':'3d')
    assert.equal(row.held.mode,'loading')
    assert(row.held.button)
    assert.equal(row.held.firstDraw,0)
    if(caseName==='choose'){
      await page.waitForFunction(()=>window.record.live===0)
      assert.equal(row.end.firstDraw,0)
      assert(row.end.events.some(e=>e[0]==='click'&&e[1]==='skip'&&e[2]))
      await click('#head [data-do=options]')
      await click('[data-do="three"]')
      await page.waitForSelector('#game[data-view="3d"]')
      row.retry=await state()
      assert.equal(row.retry.live,1)
      assert.equal(row.retry.acquired,2)
      await shot('retry')
    }else if(broken){
      assert.equal(row.end.live,0)
      assert.equal(row.end.firstDraw,0)
      assert.equal(row.end.lost,1)
      assert(!row.end.events.some(e=>e[0]==='click'))
    }else{
      assert.equal(row.end.live,1)
      assert(row.end.firstDraw>0)
    }
    assert.deepEqual(errors,[])
  }finally{
    release?.()
    streams.delete(stream)
    await page.close()
  }
}
try{
 for(const name of (process.env.CASES||(touch?'choose slide cancel':kind==='mouse'?'choose slide':'choose')).split(' ')){
   assert(['choose','slide','cancel'].includes(name))
   await run(name)
 }
 assert(!server.requests.some(r=>r.status>=400))
}finally{
 await writeFile(out+'/press.json',JSON.stringify(report,null,2)+'\n')
 await browser.close();server.close()
}
