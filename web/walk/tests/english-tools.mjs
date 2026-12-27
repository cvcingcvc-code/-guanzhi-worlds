// Operate the real tools from a bilingual reading. Do not seed the journal.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/english-tools')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),report=[],faults=[]
const sizes=(process.env.SIZES||'390x844 1280x800 360x740 568x320 844x390').split(' ')
const [width,height]=sizes[0].split('x').map(Number)
const touch=width<900,map=process.env.PLAY!=='3d',deny=process.env.DENY==='1'
const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:Number(process.env.DPR||1),hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
if(deny)await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('off','SecurityError')}}))
page.setDefaultTimeout(map?18000:45000)
const errors=diagnostics(page),calls=[]
page.on('request',req=>{if(req.method()!=='GET'||!req.url().startsWith(server.origin+'/'))calls.push(req.method())})
const tap=s=>touch?page.tap(s):page.click(s)
const text=s=>page.innerText(s),wait=s=>page.waitForSelector(s)
const tool=name=>tap('[data-tool='+name+']'),cup=name=>tap('[data-cup='+name+']'),seat=i=>tap('[data-seat="'+i+'"]')
const snapshot=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:95})
const book=()=>page.evaluate(()=>JSON.parse(localStorage['guanzhi.walk.v1']||'{}'))
const bench='.studio[lang=en][data-mode='+(map?'paper':'"3d"')+']'
async function layout(key,snap=true){
  for(const size of sizes){
    const [x,y]=size.split('x').map(Number)
    await page.setViewportSize({width:x,height:y})
    const row=await page.evaluate(async()=>{
      await document.fonts.ready
      const sheet=document.querySelector('#sheet')
      sheet.scrollTop=0
      await new Promise(go=>requestAnimationFrame(()=>requestAnimationFrame(go)))
      const clipped=[],small=[],blocked=[],overlap=[]
      const tag=e=>e.dataset.tool||e.dataset.cup||e.dataset.do||e.className||e.tagName
      const visible=s=>[...sheet.querySelectorAll(s)].filter(e=>e.offsetHeight>0)
      const box=sheet.getBoundingClientRect()
      const controls=visible('button,a')
      for(const el of visible('button,a,div,h2,p,b,small,#manipulate')){
        const r=el.getBoundingClientRect()
        if(r.left<box.x-1||r.right>box.right+1||el.clientWidth&&el.scrollWidth>el.clientWidth+1)clipped.push([tag(el),el.scrollWidth-el.clientWidth])
        if(!el.matches('button,a'))continue
        if(r.height<43.9||r.width<43.9)small.push([tag(el),Math.round(r.width),Math.round(r.height)])
        const pt=document.elementFromPoint(r.x+.5*r.width,r.y+.5*r.height)
        if(!pt||!el.contains(pt))blocked.push([tag(el),pt?tag(pt):'outside'])
      }
      const headers=controls.concat(visible('.provenance,h2,.credited'))
      for(const [n,a] of headers.entries())for(const b of headers.slice(n+1)){
        const r=a.getBoundingClientRect(),u=b.getBoundingClientRect()
        if(Math.min(r.right,u.right)>Math.max(r.x,u.x)+1&&Math.min(r.bottom,u.bottom)>Math.max(r.y,u.y)+1)overlap.push([tag(a),tag(b)])
      }
      const internal=visible('.lesson').reduce((max,e)=>Math.max(max,e.scrollHeight-e.clientHeight),0)
      return {width:innerWidth,height:innerHeight,internal,x:sheet.scrollWidth-sheet.clientWidth,y:sheet.scrollHeight-sheet.clientHeight,clipped,small,blocked,overlap}
    })
    report.push({key,...row})
    const bad=row.x>1||row.y>1||row.internal>1||[row.clipped,row.small,row.blocked,row.overlap].some(r=>r.length)
    if(bad)faults.push(report.at(-1))
    if(snap||bad&&faults.length<4)await snapshot(key+'-'+size)
  }
  await page.setViewportSize({width,height})
}
async function start(id,reopen=false){
  if(!reopen){
    await page.goto(server.origin+'/?story='+id+'&lang=en'+(map?'&mode=map':''))
    await wait('.tale[lang=en] .choices')
    await tap('[data-choice="2"]')
    await wait('.tale[lang=en] .verdict')
  }
  await tap('[data-study='+id+']')
  await wait(bench)
  assert.equal(await page.getAttribute('.close','aria-label'),'Close')
}
async function tea(){
  await start('tea')
  assert.equal(await text('#heading'),'Three boils')
  assert.match(await text('#manipulate'),map?/Diagram/:/to turn/)
  await layout('start')
  await tool('scoop')
  assert.match(await text('.result'),/Too soon/)
  await tool('heat')
  await tool('heat')
  await tool('scoop')
  assert.match(await text('.result'),/Too late.*腾波鼓浪/)
  await tool('cool')
  await tool('scoop')
  assert.match(await text('.result'),/第二沸.*set one ladle/)
  await layout('scoop',false)
  await tool('scoop')
  assert.match(await text('.result'),/set aside/)
  await tool('scoop')
  assert.match(await text('.result'),/以所出水.*flower/)
  await layout('froth')
  await tool('divide')
  await layout('table')
  await seat(0);await seat(0);await seat(0)
  assert.match(await text('.tea-turn'),/Full/)
  await cup('undo');await cup('clear')
  for(const i of [0,1,2,0,1,2])await seat(i)
  assert.match(await text('.tea-reading'),/令沫饽均.*uneven/)
  await layout('uneven')
  await cup('clear')
  const order=[0,0,1,1,2,2]
  for(const i of order)await seat(i)
  assert.match(await text('.tea-reading'),/equally/)
  assert.equal(await page.getAttribute('.tea-reading a','href')!==null,true)
  await seat(1)
  assert.match(await text('.tea-reading'),/ask this traveler/)
  if(!deny)assert.equal((await book()).tea,undefined)
  await layout('guest')
  await cup('save')
  if(deny){
    assert.match(await text('.serving .explain'),/Only in this tab/)
  }else{
    assert.deepEqual((await book()).tea,{order,guest:1})
    await seat(2);await cup('save')
    assert.equal(await text('[data-cup=save]'),'Replace')
    assert.deepEqual((await book()).tea,{order,guest:1})
    await layout('change')
    await cup('save')
    assert.equal(await text('[data-cup=save]'),'Saved')
    assert.deepEqual((await book()).tea,{order,guest:2})
    assert.deepEqual((await book()).studied,['tea'])
  }
  await cup('back')
  await tap('[data-review=tea]')
  await wait('.tale[lang=en] .tea-leaf')
  await tap('.tea-leaf summary')
  assert.match(await text('.tea-leaf summary'),deny?/for the traveler/:/for myself/)
  assert.match(await text('.tea-leaf .tea-source'),/凡酌置诸碗/)
  assert.match(await text('.tea-leaf .tea-source+p'),deny?/ask this traveler/:/warm bowl/)
  assert.match(await text('.tea-leaf a'),/Chapter 5/)
  const note=await text('.tea-leaf')
  const quote=await text('.tea-leaf .tea-source')
  assert.match(note,/4 · 4 · 4/)
  assert.deepEqual(await page.locator('.tea-line b').allInnerTexts(),['3','1','2','2','1','3'])
  await page.locator('.tea-line').scrollIntoViewIfNeeded()
  await snapshot('note')
  await tap('.tale-language')
  assert.match(await text('.tea-leaf summary'),/我的分盏/)
  assert.equal(await text('.tea-leaf .tea-source'),quote)
  await tap('.tale-language')
  assert.equal(await text('.tea-leaf'),note)
  await start('tea',true)
  await tool('heat')
  for(let i=0;i<3;i++)await tool('scoop')
  await tool('divide')
  for(const i of order)await seat(i)
  await seat(0)
  const finish='.serving [data-do]'
  assert.equal(await text(finish),map?'Explore':'Watch the host')
  await tap(finish)
  await page.waitForSelector('#sheet[open]',{state:'hidden'})
  if(!deny)assert.deepEqual((await book()).tea,{order,guest:2})
  if(!map)await snapshot('host')
  console.log('OK',map?'diagram':'model','early, late, three stages, uneven and even froth, optional record, language, replay, exit',deny?'no storage':'local')
}
async function drum(){
  await start('drum')
  assert.equal(await text('#heading'),'Two records')
  assert.match(await text('.rubbing p'),/令赵王鼓瑟/)
  await tool('hit')
  await layout('strike')
  await tool('zhao')
  assert.equal(await page.isDisabled('[data-tool=zhao]'),true)
  await tool('qin')
  assert.match(await text('.result'),/reversed/)
  await layout('reversed',false)
  await tool('qin')
  await tool('zhao')
  assert.match(await text('.result'),/秦王为赵王击缶。.*Qin played for Zhao/)
  assert.deepEqual(await page.locator('.inscription span').allTextContents(),['Qin','Zhao'])
  await layout('record')
  await tool('again')
  assert.match(await text('.result'),/Strike the earth/)
  await tap('[data-review=drum]')
  await wait('.tale[lang=en]')
  await tap('.tale-language')
  await tap('[data-study=drum]')
  await wait('.studio[lang=zh-Hans]')
  assert.equal(await text('#heading'),'击缶记事')
  assert.equal(await page.getAttribute('.close','aria-label'),'关闭')
  if(!deny)assert.deepEqual((await book()).studied.sort(),['drum','tea'])
  console.log('OK two states, reversed order, correct record, reset and Chinese review')
}
try{
  await tea()
  await drum()
  assert.deepEqual(errors,[])
  assert.deepEqual(calls,[])
  console.log('layouts',report.length,'faults',faults.length)
  assert.deepEqual(faults.slice(0,3),[])
}catch(error){
  await snapshot('failed')
  if(errors.length)console.log(errors.slice(0,2))
  throw error
}finally{
  await writeFile(out+'/bilingual.json',JSON.stringify({report,faults}))
  await browser.close();server.close()
}
