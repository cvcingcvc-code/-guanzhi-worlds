// Deterministic completion order for viewfinder controls. Deferred
// promises stand in for a busy GPU here only. Real shots and timing are
// covered separately by shutter, photos, lookbook and snow-bell.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/shutter-state')
await mkdir(out,{recursive:true})
const source=`import {finder} from './finder'
const el=document.getElementById('finder')
const receipts=[],jobs=[],views=[]
let scale=1
let failed=0,instance
const start=()=>{
  instance?.dispose()
  instance=finder(el,{
    photograph:(f,save)=>{
      if(!save){views.push({...f});return}
      return new Promise((resolve,reject)=>jobs.push({f,resolve,reject}))
    },figureVisible:()=>true,busy:()=>false,calm:()=>true,lensScale:v=>{
      scale=v
      document.getElementById('vista').style.scale=v>1?String(v):''
    }
  },'雪落京华',{
    take:frame=>receipts.push(frame),
    exit:()=>instance.dispose(),
    available:()=>!el.hidden,
    fail:()=>failed++
  })
}
start()
window.controls={
  start,pause:paused=>instance.pause(paused),
  deliver:(i,name)=>jobs[i].resolve(name),reject:i=>jobs[i].reject(Error('lost frame')),
  check:()=>({failed,jobs:jobs.length,receipts}),
  state:()=>({views,scale,shot:jobs.at(-1)?.f})
}`
const result=await build({stdin:{contents:source,resolveDir:fileURLToPath(new URL('../src/',import.meta.url))},bundle:true,write:false,format:'esm'})
const files=new Map([['/driver.js',result.outputFiles[0].contents],['/delay.html','<!doctype html><html lang=zh><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><link rel=icon href="data:,"><link rel=stylesheet href="./walk.css"><body><div id="game" data-camera="active"><div id="stage"><canvas id="vista"></canvas></div><div id="finder" tabindex="-1"></div></div><script type=module src="./driver.js"></script>']])
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const errors=diagnostics(page)
  await page.goto(server.origin+'/delay.html')
  const snap='[data-lens=snap]',busy='#finder[aria-busy=true]'
  const shoot=async()=>{
    const initial=(await page.evaluate(()=>window.controls.check())).jobs
    await page.tap(snap)
    await page.waitForSelector(busy,{timeout:5000})
    assert(await page.isDisabled(snap))
    assert(await page.isEnabled('[data-lens=exit]'))
    assert(await page.isVisible('.exposing'))
    await page.waitForFunction(n=>window.controls.check().jobs===n+1,initial)
  }
  const check=()=>page.evaluate(()=>window.controls.check())
  await page.waitForFunction(()=>window.controls.state().views.length>0)
  const immediate=await page.evaluate(()=>{
    const {views}=window.controls.state()
    const count=views.length
    for(let i=0;i<3;i++)document.querySelector('[data-lens=plus]').click()
    document.querySelector('[data-lens=minus]').click()
    const game=document.getElementById('game')
    const zoomed=document.getElementById('vista').getBoundingClientRect()
    return {count,now:window.controls.state(),size:[zoomed.width,zoomed.height],
      overflow:[game.scrollWidth-game.clientWidth,game.scrollHeight-game.clientHeight]}
  })
  assert.equal(immediate.now.views.length,immediate.count)
  assert(Math.abs(immediate.now.scale-1.4)<.001)
  assert(immediate.size[0]>540&&immediate.size[1]>1170)
  assert.deepEqual(immediate.overflow,[0,0],'the scaled preview must not move the game or its controls')
  await page.waitForFunction(n=>window.controls.state().views.length>n,immediate.count)
  const settled=await page.evaluate(()=>window.controls.state())
  assert.equal(settled.scale,1)
  assert.equal(settled.views.length,immediate.count+1)
  assert(Math.abs(settled.views.at(-1).zoom-1.4)<.001)
  await shoot()
  await page.keyboard.press('Space')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowLeft')
  assert.deepEqual(await check(),{failed:0,jobs:1,receipts:[]})
  for(const [width,height] of [[390,844],[844,390],[568,320],[1280,800]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(()=>{
      const r=document.querySelector('.exposing').getBoundingClientRect()
      const f=document.querySelector('.opening').getBoundingClientRect()
      return r.left>=f.left&&r.right<=f.right&&r.top>=f.top&&r.bottom<=f.bottom
    })
    await page.screenshot({path:out+'/pending-'+width+'.jpg',quality:91})
  }
  const frame=await page.evaluate(()=>window.controls.state().shot)
  assert.equal(frame.viewport.width,390)
  assert.equal(frame.viewport.height,844)
  assert(Math.abs(frame.zoom-1.4)<.001)
  await page.tap('[data-lens=exit]')
  assert(await page.isHidden('#finder'))
  await page.evaluate(()=>window.controls.start())
  await shoot()
  await page.evaluate(()=>window.controls.deliver(0,'closed'))
  assert(await page.isDisabled(snap),'the closed frame must not unlock the new session')
  await page.evaluate(()=>window.controls.pause(true))
  await page.evaluate(()=>window.controls.pause(false))
  await shoot()
  await page.evaluate(()=>window.controls.deliver(1,'paused'))
  assert(await page.isDisabled(snap))
  await page.evaluate(()=>window.controls.deliver(2,'visible'))
  assert(await page.isEnabled(snap))
  await shoot()
  await page.evaluate(()=>window.controls.reject(3))
  assert(await page.isEnabled(snap))
  await shoot()
  await page.keyboard.press('Escape')
  await page.evaluate(()=>window.controls.reject(4))
  assert.equal(await page.evaluate(()=>window.controls.state().scale),1)
  assert.deepEqual(await check(),{failed:1,jobs:5,receipts:['visible']})
  assert.deepEqual(errors,[])
  console.log('OK simulated late readbacks, key repeat, exit, pause, rotate, retry')
}finally{await browser.close();server.close()}
