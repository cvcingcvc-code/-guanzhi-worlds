import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const out=resolve(process.env.OUT||'.artifacts/walk/echo')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory}),browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<=900,quiet=!!process.env.QUIET,mode=process.env.PLAY||'3d'
const steps=[]
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:quiet?'reduce':'no-preference'})
const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s),wait=s=>page.locator(s).first().waitFor()
page.setDefaultTimeout(52000)
const diary=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')||'{}'))
async function shot(key){
  const data=await page.evaluate(()=>{
    const root=document.querySelector('#sheet[open]')||document.querySelector('#game')
    const items=[...root.querySelectorAll('button')].filter(b=>b.offsetWidth&&getComputedStyle(b).visibility==='visible')
    const boxes=[],occluded=[]
    for(const b of items){
      const r=b.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.5
      const name=b.dataset.hear||b.dataset.do||b.innerText
      if(b.closest('#echo-marks'))boxes.push([name,Math.round(x),Math.round(r.bottom)])
      if(root.matches('.sheet-listening')&&(r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight||!b.contains(document.elementFromPoint(x,y))))occluded.push(name)
    }
    return {boxes,occluded,overflow:root.scrollWidth-root.clientWidth}
  })
  console.log(key,data.boxes,data.overflow)
  await page.screenshot({path:out+'/'+key+'.jpg',quality:96})
  steps.push({key,...data})
  assert(data.overflow<=1)
  assert.deepEqual(data.occluded,[])
}
const button='[data-do=audition]',first='[data-hear=far]',second='[data-hear=crossing]',third='[data-hear=bow]'
const compare=async()=>{
  await tap(button)
  await wait('#ear[data-view='+(mode==='map'?'paper':'river')+'] '+first)
}
try{
  if(process.env.MUTE)await page.addInitScript(()=>Object.defineProperty(window,'AudioContext',{get(){throw Error('Disabled')}}))
  await page.goto(server.origin+'/?scene=river&mode='+mode)
  await wait('#game[data-near=boat][data-view="'+mode+'"]')
  await tap('#board')
  await wait('.sailing[data-boat=boat]')
  await tap('#act')
  await wait('.sailing[data-boat=bridge]')
  await shot('park')
  await tap('#act')
  await wait(button)
  await shot('before')
  await compare()
  await shot('water')
  await tap(first);await tap(first)
  assert(await page.isDisabled('[data-keep]'))
  await tap('[data-back]')
  await wait(button)
  assert(!(await diary()).reach)
  await compare()
  await tap(first)
  await page.waitForTimeout(380)
  await shot('far')
  if(process.env.AUDIO||process.env.MUTE){
    await tap('[data-sound]')
    if(process.env.MUTE)await wait('[data-sound]:disabled')
    else await wait('[data-sound][aria-pressed=true]')
  }
  await tap(second)
  await wait('[data-keep]:enabled')
  await page.waitForTimeout(390)
  await shot('crossing')
  await tap(third)
  await page.waitForTimeout(410)
  await shot('bow')
  if(process.env.GALLERY)for(const size of process.env.GALLERY.split(',')){
    const [w,h]=size.split('x').map(Number)
    await page.setViewportSize({width:w,height:h})
    await page.waitForTimeout(1000)
    await shot('boat-'+size)
  }
  await tap('[data-keep]')
  await wait('.echo-saved')
  assert.equal((await diary()).reach,'bow')
  assert(!(await diary()).found.includes('bell'))
  await shot('chosen')
  await tap('[data-choice="1"]')
  await wait('blockquote')
  assert((await page.textContent('.echo-kept')).includes('船边'))
  await shot('poem')
  await tap('.close')
  await wait('#game.sailing[data-boat=bridge]')
  assert.equal(await page.getAttribute('#head [data-do=sound]','aria-pressed'),'false')
  await page.waitForTimeout(670)
  await shot('return')
  await tap('#book')
  await wait('[data-review=bell]')
  assert.match(await page.textContent('[data-review=bell]'),/听位 · 船边/)
  await shot('book')
  await tap('[data-review=bell]')
  await wait('.echo-kept')
  assert(!await page.locator(button).count())
  assert.deepEqual(errors,[])
  assert.deepEqual([...server.missing],[])
  console.log('OK listening',mode,width,height)
}catch(e){
  console.log(errors,await page.locator('#sheet').innerText())
  await page.screenshot({path:out+'/failure.jpg',quality:95})
  throw e
}finally{
  await writeFile(out+'/listening.json',JSON.stringify({mode,width,height,steps,errors}))
  await browser.close();server.close()
}
