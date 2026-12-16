/** Structural gallery checks run against the distributable folder, served at a non-root path. */
import {local,launch,diagnostics} from './serve.mjs'
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [folder,out,...args]=process.argv.slice(2)
const gl=args.includes('--gl')
const full=args.includes('--full'),views=args.filter(s=>!s.startsWith('--'))
const dir=resolve(folder),sha=b=>createHash('sha256').update(b).digest('hex')
await mkdir(out,{recursive:true})
const names={desk:[1440,900,'bay'],pocket:[390,844,'boat'],small:[320,640,'bay'],wide:[932,465,'boat'],laptop:[1280,720,'bay']}
const files=new Map()
const manifest={}
for(const file of (await readdir(dir,{recursive:true,withFileTypes:true})).filter(f=>f.isFile())){
  const path=join(file.parentPath,file.name)
  const buf=await readFile(path)
  const name=path.slice(dir.length+1).replaceAll('\\','/')
  files.set('/test/parts/'+name,buf)
  manifest[name]={sha256:sha(buf),bytes:buf.length}
}
const server=await local({files})
const browser=await launch()
const report={browser:browser.version(),manifest,pages:{},full}
const now=()=>performance.now()
async function test(screen){
  const [width,height,key]=names[screen]
  const mobile=['pocket','small','wide'].includes(screen)
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const errors=diagnostics(p),start=server.requests.length
  const begin=now()
  p.on('console',m=>{if(m.type()==='warning')console.log('Warning',m.text().slice(0,420))})
  await p.goto(server.origin+'/test/parts/index.html?study='+key+'&from=folio'+(gl?'&quality=webgl':''))
  await p.waitForFunction(()=>['ready','poster'].includes(document.body.dataset.state))
  const read=()=>p.evaluate(()=>JSON.parse(document.body.dataset.view))
  const first=await read()
  const engine=await p.locator('body').getAttribute('data-engine')
  assert.equal(await p.locator('body').getAttribute('data-state'),'ready')
  assert.equal(engine,gl?'webgl':'cpu')
  assert.equal(first.key,key)
  assert.deepEqual(await p.evaluate(()=>Array.from(document.querySelectorAll('[id]'),el=>el.id).filter((v,i,a)=>a.indexOf(v)!==i)),[])
  assert.equal(first.frame,screen==='pocket'?42:7)
  const data=report.pages[screen]={width,height,key,engine,load_ms:Math.round(now()-begin),first,shots:{}}
  const shot=async tag=>{
    await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
    const box=await p.evaluate(()=>{
      const rect=el=>{const {left,top,width,height}=el.getBoundingClientRect();return [left,top,width,height]}
      const controls=[...document.querySelectorAll('button,a,h1,header,section,p,input')].filter(el=>el.offsetWidth)
      return {page:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],canvas:rect(document.querySelector('canvas')),
        overflow:controls.filter(el=>el.getBoundingClientRect().left<-.4||el.getBoundingClientRect().right>innerWidth+.4||el.scrollWidth>el.clientWidth+2).map(el=>el.outerHTML.slice(0,140))}
    })
    if(box.overflow.length)console.log(screen,'overflow',box.overflow)
    const buf=await p.screenshot({path:join(out,screen+'-'+tag+'.png'),fullPage:true,animations:'disabled'})
    data.shots[tag]={...box,sha256:sha(buf),state:await read()}
    console.log(screen,tag,box.page,Math.round(now()-begin))
    if(full){assert.deepEqual(box.overflow,[]);assert.equal(box.page[0],width)}
  }
  await shot('start')
  data.initial=server.requests.slice(start)
  const models=data.initial.filter(r=>r.path.endsWith('.glb'))
  assert.deepEqual(models.map(r=>r.path),['/test/parts/assets/'+key+'.glb'])
  assert(!data.initial.some(r=>r.path.endsWith('.webp')))
  const ready=async (field,value)=>p.waitForFunction(([field,value])=>{
    const body=document.body.dataset
    return body.state==='ready'&&JSON.parse(body.view)[field]===value
  },[field,value])
  if(full||args.includes('--open')){
    await p.locator('#timeline').press('End')
    await ready('frame',42)
    await p.waitForFunction(()=>document.querySelector('canvas').width>=1.1*document.querySelector('#viewer').clientWidth)
    await shot('open')
    const layer=key==='bay'?4:5
    await p.locator('#families button').nth(layer).click()
    await ready('selected',layer)
    await shot('layer')
    await p.locator('#assembled').click()
    await ready('selected',null)
    await ready('frame',42)
  }
  if(args.includes('--grey')||full){
    await p.locator('[data-finish=clay]').click()
    await ready('mode','clay')
    await p.locator('#face').click()
    await ready('pitch',0)
    await shot('grey')
    assert.equal(await p.locator('#face').getAttribute('aria-label'),'转到背面')
    await p.locator('#face').click()
    await ready('yaw',key==='bay'?Math.PI:Math.PI*1.5)
    assert.equal(await p.locator('#face').getAttribute('aria-label'),'转到正面')
    await p.locator('[data-finish=color]').click()
    await ready('mode','color')
    await p.locator('#reset').click()
    await ready('yaw',first.yaw)
  }
  assert.deepEqual(errors,[])
  data.errors=errors
  await p.close()
}
try{
 for(const screen of (views.length?views:Object.keys(names)))await test(screen)
 await writeFile(join(out,'review.json'),JSON.stringify(report,null,2)+'\n')
}finally{await browser.close();server.close()}
