/** Interact with an unpacked structure module as a visitor. */
import {local,launch,diagnostics} from './serve.mjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [src,output,choice='auto']=process.argv.slice(2)
const dir=resolve(src)
const server=await local({directory:dir})
await mkdir(output,{recursive:true})
const browser=await launch()
const report={browser:browser.version(),source:{},choice}
const digest=b=>createHash('sha256').update(b).digest('hex')
for(const path of ['main.js','studio.js','index.html','parts.css','assets/studio.bin','assets/boat.glb','assets/bay.glb']){
  report.source[path]=digest(await readFile(join(dir,path)))
}
async function run(){
  const page=await browser.newPage({viewport:{width:1024,height:736},hasTouch:true})
  const errors=diagnostics(page)
  const get=()=>page.evaluate(()=>JSON.parse(document.body.dataset.view))
  const has=(prop,value)=>page.waitForFunction(([prop,value])=>{
    const data=document.body.dataset
    return data.state==='ready'&&JSON.parse(data.view)[prop]===value
  },[prop,value])
  const screen=async name=>{
    const path=join(output,name+'.png')
    const buffer=await page.screenshot({path,fullPage:true})
    report[name]={view:await get(),sha256:digest(buffer)}
  }
  const button=key=>page.locator(key).click()
  await page.goto(server.origin+'/index.html?study=bay&quality='+choice)
  await has('key','bay')
  const engine=await page.locator('body').getAttribute('data-engine')
  assert.equal(engine,choice==='webgl'?'webgl':'cpu')
  report.engine=engine
  const first=await get()
  assert(await page.locator('#return').isHidden())
  const canvas=page.locator('canvas')
  await button('#plus')
  await has('zoom',1.25)
  await button('#minus')
  await has('zoom',1)
  const area=await canvas.boundingBox()
  const x=area.x+area.width*.48,y=area.y+area.height*.52
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+Math.min(364,area.width*.49),y+63)
  await page.mouse.up()
  await page.waitForFunction(a=>Math.abs(JSON.parse(document.body.dataset.view).yaw-a)>1.7,first.yaw)
  await canvas.press('Shift+ArrowRight')
  await page.waitForFunction(()=>JSON.parse(document.body.dataset.view).panX<0)
  await page.mouse.wheel(0,-240)
  await page.waitForFunction(()=>JSON.parse(document.body.dataset.view).zoom>1.1)
  await page.waitForFunction(()=>JSON.parse(document.body.dataset.view).width>document.querySelector('#viewer').clientWidth)
  await screen('reverse')
  await canvas.press('r')
  await has('yaw',first.yaw)
  await has('panX',0)
  await has('zoom',1)
  await button('#playback')
  await page.waitForFunction(()=>{const d=JSON.parse(document.body.dataset.view);return d.moving>0&&d.frame>8})
  await button('#playback')
  await has('moving',0)
  const paused=await get()
  assert(paused.frame>7&&paused.frame<42)
  report.pause=paused
  await button('#playback')
  await has('frame',42)
  await has('moving',0)
  await button('#playback')
  await has('frame',7)
  await has('moving',0)
  assert.equal((await page.locator('#playback span').textContent()),'拆开')
  await button('[data-id=boat]')
  await has('key','boat')
  assert.equal(await page.locator('#families button').count(),7)
  assert.equal(new URL(page.url()).searchParams.get('study'),'boat')
  report.loaded=server.requests.map(r=>r.path)
  assert.equal(report.loaded.filter(k=>k.endsWith('boat.glb')).length,1)
  await button('#families li:nth-child(2) button')
  await has('selected',1)
  await button('#plus')
  await has('zoom',1.25)
  await screen('ribs')
  await button('#together')
  await has('selected',null)
  await button('#face')
  await has('yaw',Math.PI/2)
  await button('[data-finish=clay]')
  await has('mode','clay')
  await screen('grey')
  assert.deepEqual(errors,[])
  report.errors=errors
  await page.close()
}
try{
  await run()
  await writeFile(join(output,'drive.json'),JSON.stringify(report,null,2)+'\n')
  console.log(choice,report.engine,'transport, layers, view, input and navigation passed')
}finally{await browser.close();server.close()}
