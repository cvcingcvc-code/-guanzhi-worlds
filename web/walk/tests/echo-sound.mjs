// Read back the synthesizer's channel output inside Chromium. This
// checks the rendered signal only, not speakers or human perception.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/echo-sound')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const files=new Map([['/sample.html','<!DOCTYPE html><meta charset=utf-8><link rel="icon" href="data:,"><style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}div{height:125vh}</style><iframe src="/?scene=river&mode=map"></iframe><div></div>']])
const server=await local({directory,files}),browser=await launch()
const context=await browser.newContext({viewport:{width:1120,height:760},reducedMotion:'reduce'})
const page=await context.newPage(),errors=diagnostics(page)
const output={engine:browser.version(),peaks:{},errors}
try{
  await page.addInitScript(()=>{
    const channels=[]
    const make=AudioContext.prototype.createDynamicsCompressor
    window.state=()=>channels[0]?.context.state
    AudioContext.prototype.createDynamicsCompressor=function(){
      const bus=make.call(this),stereo=this.createChannelSplitter(2)
      bus.connect(stereo)
      for(let i=0;i<2;i++){
        const analyser=this.createAnalyser()
        analyser.fftSize=4096
        stereo.connect(analyser,i);channels.push(analyser)
      }
      return bus
    }
    window.levels=()=>channels.map(a=>{
      const samples=new Float32Array(a.fftSize)
      a.getFloatTimeDomainData(samples)
      return Math.sqrt(samples.reduce((v,x)=>v+x*x,0)/samples.length)
    })
  })
  await page.goto(server.origin+'/sample.html')
  const f=page.frames().find(a=>a!==page.mainFrame())
  page.setDefaultTimeout(38000)
  const wait=s=>f.waitForSelector(s),key=s=>f.locator(s).press('Enter')
  const listen=async()=>{
    await key('#act');await wait('[data-do=audition]')
    await key('[data-do=audition]');await wait('[data-hear=far]')
  }
  await wait('#game[data-view=map][data-near=boat]')
  await key('#board')
  await wait('.sailing[data-boat=boat]')
  await key('#act');await wait('.sailing[data-boat=bridge]')
  await listen()
  await key('[data-hear=far]')
  assert.deepEqual(await f.evaluate(()=>levels()),[])
  await key('[data-sound]')
  let last=0
  for(const at of ['far','crossing','bow']){
    if(at!=='far')await key('[data-hear='+at+']')
    await f.waitForFunction(()=>state()==='running')
    await page.waitForTimeout(210)
    const levels=await f.evaluate(()=>window.levels())
    const [left,right]=output.peaks[at]=levels
    const total=Math.hypot(left,right)
    console.log(at,left,right,total)
    assert(total>last&&total<1)
    assert(at==='crossing'?right>left:left>right)
    last=total
  }
  await key('[data-sound]')
  await page.waitForTimeout(330)
  const muted=output.afterMute=await f.evaluate(()=>levels())
  assert(muted.every(x=>x<.0001))
  await key('[data-sound]')
  await f.waitForFunction(()=>levels()[0]>.001)
  await page.evaluate(()=>scrollTo(0,innerHeight+15))
  await page.waitForFunction(()=>frames[0].state()==='suspended',null,{polling:70})
  console.log('Frame paused')
  await page.waitForTimeout(185)
  await page.evaluate(()=>scrollTo(0,0))
  await page.waitForTimeout(200)
  await key('[data-hear=crossing]')
  await f.waitForFunction(()=>state()==='running'&&levels()[1]>.001)
  console.log('Resumed')
  await page.keyboard.press('Escape')
  await f.waitForSelector('.sheet-listening[open]',{state:'hidden'})
  await page.waitForTimeout(310)
  const closed=output.afterClose=await f.evaluate(()=>levels())
  assert(closed.every(x=>x<.0001))
  await listen()
  await key('[data-hear=far]');await key('[data-hear=crossing]')
  console.log('Closed and reopened')
  const other=await context.newPage()
  await other.goto(server.origin+'/?mode=map&scene=river')
  await other.waitForSelector('#game[data-view=map][data-near=boat]')
  console.log('Other page ready')
  await other.click('#board')
  await other.waitForSelector('.sailing[data-boat=boat]')
  await other.click('#act');await other.waitForSelector('.sailing[data-boat=bridge]')
  await other.click('#act');await other.click('[data-do=audition]')
  await other.click('[data-hear=far]');await other.click('[data-hear=bow]')
  await other.click('[data-keep]');await other.waitForSelector('.echo-saved')
  console.log('Other page saved')
  await page.bringToFront()
  await key('[data-keep]')
  await f.waitForSelector('#sheet[open]',{state:'hidden'})
  const saved=()=>f.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
  assert.equal((await saved()).reach,'bow')
  await page.screenshot({path:out+'/other.jpg',quality:94})
  await listen()
  await key('[data-hear=far]');await key('[data-hear=bow]')
  console.log('Original left stale choice uncommitted')
  await other.click('.close');await other.click('#head [data-do=options]')
  await other.click('[data-do=reset]')
  await other.click('[data-do=confirm]')
  await f.waitForSelector('#sheet[open]',{state:'hidden'})
  assert(!(await saved()).reach)
  await f.waitForFunction(()=>state()==='suspended')
  assert.deepEqual(errors,[])
  assert.deepEqual([...server.missing],[])
  console.log('OK keyboard, stereo, mute, frame pause, escape, concurrent edit and reset')
}catch(error){
  console.log(errors)
  await page.screenshot({path:out+'/failure.jpg'})
  throw error
}finally{
  await writeFile(out+'/signal.json',JSON.stringify(output))
  await browser.close();server.close()
}
