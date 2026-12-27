import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/tea-note')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const map=process.env.PLAY==='map',deny=process.env.DENY==='1'
const touch=width<900,race=process.env.PAIR==='1'
const guest=Number(process.env.GUEST||0)
const people=['家人','过客','自己']
const order=[0,1,2,0,1,2]
const browser=await launch(),server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
await mkdir(out,{recursive:true})
const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
if(deny)await ctx.addInitScript(()=>{
  // Simulate blocked persistence. Do not interact with external data.
  Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}})
})
const calls=[]
ctx.on('request',r=>calls.push([r.method(),new URL(r.url()).origin]))
const logs=[],errors=[]
const save='[data-cup=save]'
const url=server.origin+'/?stop=tea'+(map?'&mode=map':'')
const tap=(p,s)=>touch?p.tap(s):p.click(s)
const seat=i=>'[data-seat="'+i+'"]'
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).tea)
async function snap(p,name){
  await p.waitForTimeout(180)
  const q=await p.locator('#sheet').evaluate(el=>({
    excess:el.scrollWidth-el.clientWidth,
    clip:[...el.querySelectorAll('button')].filter(b=>{
      const r=b.getBoundingClientRect(),box=el.getBoundingClientRect()
      return r.width&&(r.left<box.left-.6||r.right>box.right+.6)
    }).map(b=>b.innerText),
    blocked:[...el.querySelectorAll('.serving button')].filter(b=>{
      const r=b.getBoundingClientRect()
      return r.width&&(r.height<44||r.width<44||!b.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))
    }).map(b=>b.textContent)
  }))
  logs.push({name,...q})
  await p.screenshot({path:out+'/'+name+'.jpg',quality:96})
  assert.deepEqual(q,{excess:0,clip:[],blocked:[]},name)
}
async function arrive(){
  const p=await ctx.newPage()
  errors.push(diagnostics(p))
  p.setDefaultTimeout(36000)
  await p.goto(url)
  await p.waitForSelector('#game[data-view="'+(map?'map':'3d')+'"][data-near=tea]')
  return p
}
async function make(p,g){
  const go=s=>tap(p,s)
  await go('#act');await go('[data-choice="0"]');await go('#sheet [data-study=tea]')
  await p.waitForSelector('.studio[data-mode="'+(map?'paper':'3d')+'"]')
  await go('[data-tool=heat]')
  for(let i=0;i<3;i++)await go('[data-tool=scoop]')
  await go('[data-tool=divide]')
  for(const i of order)await go(seat(i))
  assert(!await p.isVisible(save))
  await go(seat(g))
  await p.waitForSelector(save)
  await snap(p,'select-'+g)
}
async function journal(p,who){
  await tap(p,'#book')
  await p.waitForSelector('.sheet-journal .tea-leaf')
  await tap(p,'.tea-leaf summary')
  const label=await p.locator('.tea-leaf').innerText()
  assert(label.includes('先给'+people[who])&&label.includes('5 · 2 · 5')&&label.includes('沫饽均'),label)
  assert.deepEqual(await p.locator('.tea-line b').allInnerTexts(),['3','1','2','2','1','3'])
  await snap(p,'note-'+who)
  await tap(p,'[data-review=tea]')
  await p.waitForSelector('.sheet-story .tea-leaf')
  assert.match(await p.locator('.tea-leaf a').getAttribute('href'),/KR3i0019_003.txt#L29-L36$/)
  await tap(p,'.tea-leaf summary')
  await p.locator('.tea-leaf a').scrollIntoViewIfNeeded()
  await snap(p,'review-'+who)
  await tap(p,'#sheet .close')
}
try{
  const p=await arrive()
  const next=(guest+1)%3
  await make(p,guest)
  if(!deny)assert.equal(await read(p),undefined)
  const q=race?await arrive():null
  if(q)await make(q,next)
  await p.bringToFront()
  await tap(p,save)
  if(!deny)assert.deepEqual(await read(p),{guest,order})
  assert.match(await p.locator('.serving .explain').innerText(),deny?/仅本页/:/已保存/)
  await snap(p,'saved-'+guest)
  if(map)await tap(p,'.serving [data-do=close]')
  else{
    await tap(p,'.serving [data-do=tea-host]')
    await p.waitForSelector('#vista[data-keeper=offer]')
    await p.waitForSelector('#toast',{state:'hidden'})
    for(let n=0;n<3;n++)await p.keyboard.press('Equal')
    await p.waitForTimeout(560)
    await p.screenshot({path:out+'/gift-'+guest+'.jpg',quality:96})
  }
  await journal(p,guest)
  if(q){
    await q.bringToFront()
    await q.locator('.serving .explain').filter({hasText:'另一页更新了茶记'}).waitFor()
    await snap(q,'notice')
    await tap(q,save)
    assert.match(await q.locator('.serving .explain').innerText(),/另一页/)
    assert.deepEqual(await read(q),{guest,order})
    await snap(q,'changed')
    await tap(q,save)
    assert.match(await q.locator(save).innerText(),/确认替换/)
    assert.deepEqual(await read(q),{guest,order})
    await tap(q,seat((guest+2)%3))
    assert.doesNotMatch(await q.locator(save).innerText(),/确认/)
    await tap(q,seat(next))
    await tap(q,save);await tap(q,save)
    assert.deepEqual(await read(q),{guest:next,order})
    await p.bringToFront()
    await journal(p,next)
    await q.close()
  }
  await p.reload()
  await p.waitForSelector('#game[data-near=tea]')
  if(!deny){
    await journal(p,race?next:guest)
    const r=await p.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
    assert.deepEqual(r.found,['tea']);assert.deepEqual(r.studied,['tea'])
  }else{
    await tap(p,'#book')
    assert.equal(await p.locator('.tea-leaf').count(),0)
  }
  assert.deepEqual(errors.flat(),[])
  assert(calls.every(([m,o])=>m==='GET'&&(o===server.origin||o==='null')))
  console.log('OK voluntary note, no autosave, repeated reading, reload, unchanged stamps',width,height,{guest,map,race,deny})
}catch(e){
  for(const [i,p] of ctx.pages().entries())await p.screenshot({path:out+'/failed-'+i+'.jpg'})
  console.error(errors.flat())
  throw e
}finally{
  await writeFile(out+'/tea-note.json',JSON.stringify({guest,width,height,touch,map,race,deny,logs,reads:calls.length})+'\n')
  await browser.close();server.close()
}
