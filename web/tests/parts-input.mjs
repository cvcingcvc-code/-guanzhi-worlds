/** Exercise the documented iframe, gestures, late results and fallback inside an isolated local site. */
import {local,launch,diagnostics} from './serve.mjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const [src,dest]=process.argv.slice(2)
const dir=resolve(src)
await mkdir(dest,{recursive:true})
const markup='<!DOCTYPE html><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><link href="/host.css" rel="stylesheet"><iframe title="构件" src="./parts/?study=bay" loading="lazy"></iframe>'
const files=new Map([['/embed.html',markup],['/host.css','body{margin:0}iframe{width:100%;height:90vh;display:block;border:0}']])
const server=await local({directory:dir,files,csp:"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'"})
const browser=await launch()
const item={browser:browser.version(),device:'Chromium touch emulation, 390 x 844 CSS px',files:{}}
const digest=b=>createHash('sha256').update(b).digest('hex')
for(const f of ['main.js','studio.js','index.html','parts.css','assets/bay.glb','assets/boat.glb','assets/studio.bin']){
  item.files[f]=digest(await readFile(join(dir,'parts',f)))
}
const sample=async (where,key)=>{
  const b=await where.screenshot({path:join(dest,key+'.png')})
  return digest(b)
}
async function gestures(){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=diagnostics(p)
  await p.goto(server.origin+'/embed.html')
  const frame=await (await p.locator('iframe').elementHandle()).contentFrame()
  await frame.waitForFunction(()=>document.body.dataset.state==='ready')
  const read=()=>frame.evaluate(()=>JSON.parse(document.body.dataset.view))
  assert(await frame.locator('#return').isHidden())
  await frame.locator('#families button').nth(2).tap()
  await frame.waitForFunction(()=>JSON.parse(document.body.dataset.view).selected===2)
  const face=frame.locator('#face')
  await face.tap()
  await frame.waitForFunction(()=>JSON.parse(document.body.dataset.view).yaw===0)
  await face.tap()
  await frame.waitForFunction(()=>JSON.parse(document.body.dataset.view).yaw===Math.PI)
  const before=await read()
  const body=frame.locator('canvas')
  await body.scrollIntoViewIfNeeded()
  const box=await body.boundingBox()
  // Hash the actual backing pixels before Chromium resampling and display compositing.
  const rgba=await body.evaluate(async c=>{
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    const bytes=await crypto.subtle.digest('SHA-256',pixels)
    return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
  })
  const shot=await sample(body,'door')
  const cdp=await p.context().newCDPSession(p)
  const at=(dx,dy,id)=>({x:Math.round(box.x+.5*box.width+dx),y:Math.round(box.y+.5*box.height+dy),id})
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await send('touchStart',at(-35,0,1),at(35,0,2))
  await send('touchMove',at(-45,12,1),at(69,12,2))
  await send('touchEnd')
  await frame.waitForFunction(()=>JSON.parse(document.body.dataset.view).zoom>1.45)
  // Complete the high-density repaint after the 185 ms gesture preview.
  const settled=()=>frame.waitForFunction(([w,h])=>{
    const v=JSON.parse(document.body.dataset.view)
    return v.width===w&&v.height===h
  },[before.width,before.height])
  assert(before.width>box.width*2)
  await settled()
  const pinch=await read()
  assert(pinch.panX<0&&pinch.panY>0)
  await send('touchStart',at(21,12,1))
  await send('touchMove',at(-45,0,1))
  await send('touchEnd')
  await frame.waitForFunction(()=>JSON.parse(document.body.dataset.view).yaw>Math.PI+.4)
  await settled()
  const spin=await read()
  assert.equal(spin.zoom,pinch.zoom)
  await body.press('r')
  await frame.waitForFunction(()=>JSON.parse(document.body.dataset.view).zoom===1)
  await body.press('Escape')
  await frame.waitForFunction(()=>JSON.parse(document.body.dataset.view).selected===null)
  assert.deepEqual(errors,[])
  item.touch={box,before,rgba,shot,pinch,spin,reset:await read(),errors}
  await p.close()
}
async function race(){
  const p=await browser.newPage({viewport:{width:1152,height:760}})
  const errors=diagnostics(p)
  let release,observed
  const gate=new Promise(r=>{release=r}),pending=new Promise(r=>{observed=r})
  await p.route('**/bay.glb',async route=>{observed();await gate;await route.continue()})
  const response=p.waitForResponse(r=>r.url().endsWith('bay.glb'))
  await p.goto(server.origin+'/parts/?study=bay')
  await pending
  await p.locator('[data-id=boat]').click()
  const stable=key=>p.waitForFunction(key=>document.body.dataset.state==='ready'&&JSON.parse(document.body.dataset.view).key===key,key)
  await stable('boat')
  release()
  await (await response).finished()
  await p.locator('#families button').nth(4).click()
  await p.waitForFunction(()=>JSON.parse(document.body.dataset.view).selected===4)
  await stable('boat')
  const current=await p.evaluate(()=>JSON.parse(document.body.dataset.view))
  await p.locator('[data-id=bay]').click()
  await stable('bay')
  assert.deepEqual(errors,[])
  item.late={current,last:await p.evaluate(()=>JSON.parse(document.body.dataset.view)),errors}
  await p.close()
}
async function fallback(){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=diagnostics(p),from=server.requests.length
  await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(name,...rest){return name==='webgl2'?null:get.call(this,name,...rest)}
  })
  await p.goto(server.origin+'/parts/?quality=webgl')
  const posters=[]
  for(const [name,width] of [['joinery',806],['skiff',924]]){
    if(name==='skiff')await p.locator('[data-id=boat]').tap()
    await p.waitForFunction(w=>document.body.dataset.state==='poster'&&document.querySelector('#poster').naturalWidth===w,width)
    assert(await p.locator('#timeline').isDisabled())
    assert(await p.locator('canvas').isHidden())
    posters.push({name,width,sha256:await sample(p,name)})
  }
  const requested=server.requests.slice(from).map(r=>r.path)
  assert(!requested.some(k=>k.endsWith('.glb')||k.endsWith('studio.js')))
  assert.deepEqual(errors,[])
  item.noWebGL={posters,requested,errors}
  await p.close()
}
try{
  for(const test of [gestures,race,fallback]){await test();console.log(test.name)}
  assert(!server.requests.some(r=>r.status===404))
  await writeFile(join(dest,'input.json'),JSON.stringify(item,null,2)+'\n')
}finally{await browser.close();server.close()}
