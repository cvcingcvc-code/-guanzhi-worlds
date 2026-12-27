// From an unsaved gesture to two earned entries, with a round trip on foot.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/one-table')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const [en,deny,race]=['EN','DENY','PAIR'].map(k=>process.env[k]==='1')
const touch=width<=900,map=process.env.PLAY==='map',guest=Number(process.env.GUEST||0)
const mode=map?'map':'3d',sight=map?'paper':'river'
const browser=await launch(),server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
await mkdir(out,{recursive:true})
const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
if(deny)await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}}))
const errors=[],calls=[],rows=[],order=[0,1,2,0,1,2]
ctx.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==server.origin)calls.push(r.method())})
const url=server.origin+'/?stop=rice'+(map?'&mode=map':'')
const tap=(p,s)=>touch?p.tap(s):p.click(s)
const saved=async p=>p.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
const near=id=>'#game[data-view="'+mode+'"][data-near="'+id+'"]'
const button='.meal-save button'
const state=(p,s)=>p.waitForSelector('.meal-save[data-state='+s+']')
async function snap(p,name,target){
  const box=p.locator(target)
  await box.scrollIntoViewIfNeeded()
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const check=await box.evaluate(n=>{
    const el=document.querySelector('dialog[open]'),r=n.getBoundingClientRect()
    const close=el.querySelector('.close')?.getBoundingClientRect()
    const article=el.querySelector('.story-text')
    if(article&&close&&getComputedStyle(article).overflowY==='auto'){
      const range=document.createRange()
      for(const node of article.querySelectorAll('p,em,blockquote,summary,.meal-thread')){
        range.selectNodeContents(node)
        for(const b of range.getClientRects())if(b.height&&b.width&&b.bottom>close.y&&b.y<close.bottom&&b.x<close.right&&b.right>close.x){
          throw Error('dismiss covers '+node.nodeName)
        }
      }
    }
    return {excess:el.scrollWidth-el.clientWidth,target:r.width>=44&&r.height>=44&&n.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))}
  })
  rows.push({name,...check});console.log(name,check)
  await p.screenshot({path:out+'/'+name+'.jpg',quality:95})
  assert.deepEqual(check,{excess:0,target:true})
}
async function arrive(){
  const p=await ctx.newPage()
  p.setDefaultTimeout(62000)
  errors.push(diagnostics(p))
  await p.goto(url);await p.waitForSelector(near('rice'))
  await tap(p,'#act')
  if(en)await tap(p,'.tale-language')
  await p.waitForSelector('.tale[lang='+(en?'en':'zh-Hans')+']')
  await tap(p,'[data-do=meal]');await p.waitForSelector('#supper[data-view='+sight+']')
  return p
}
async function position(p,far=false){
  const which=far?'apart':'beside'
  await p.locator('#rice-slide').focus()
  await p.keyboard.press(far?'End':'Home')
  await tap(p,'button[data-rest]')
  await p.waitForSelector('#supper[data-rest='+which+']'+(map?'':'[data-painted=set-'+which+']'))
  await tap(p,'[data-compare]')
  await state(p,'offer')
  assert.equal(await p.locator('.meal-note').getAttribute('data-setting'),which)
  assert.match(await p.locator('blockquote').textContent(),/吾哀王孙而进食，岂望报乎/)
}
async function leaf(p){
  await tap(p,'#book');await tap(p,'.meal-leaf summary')
  return p.locator('.meal-leaf').innerText()
}
async function travel(p,id){
  await p.waitForSelector(near(id))
  await p.waitForSelector('#act:enabled')
  await tap(p,'#act')
}
try{
  const p=await arrive()
  await position(p)
  assert.match(await p.locator(button).innerText(),en?/Save my setting/:/记下这次摆法/)
  await snap(p,'01-offer',button)
  if(!deny)assert.equal((await saved(p)).meal,undefined)
  const q=race?await arrive():null
  if(q)await position(q,true)
  await p.bringToFront();await tap(p,button)
  await state(p,deny?'session':'saved')
  if(!deny)assert.equal((await saved(p)).meal,0)
  else{await tap(p,button);await state(p,'session')}
  if(q){
    await q.bringToFront()
    await tap(q,button);await state(q,'changed')
    await snap(q,'02-stale',button)
    assert.equal((await saved(q)).meal,0)
    await tap(q,button)
    assert.match(await q.locator('.meal-leaf').textContent(),/推到空碗旁/)
    await q.close();await p.bringToFront()
  }
  await tap(p,'#sheet .close')
  if(!deny){await p.reload();await p.waitForSelector(near('rice'))}
  assert.match(await leaf(p),/空碗旁/)
  await snap(p,'03-river','.meal-leaf [data-go=tea]')
  await tap(p,'.meal-leaf [data-go=tea]')
  await travel(p,'tea')
  await p.waitForSelector('.meal-thread[data-link=beside]')
  if(!await p.isVisible('.tale[lang=en]'))await tap(p,'.tale-language')
  await p.waitForSelector('.tale[lang=en]')
  assert.doesNotMatch(await p.locator('.meal-thread').innerText(),/[\u4e00-\u9fff]/)
  await snap(p,'04-meet','.meal-thread')
  await tap(p,'[data-choice="0"]')
  await tap(p,'[data-study=tea]')
  await tap(p,'[data-tool=heat]')
  for(let i=0;i<3;i++)await tap(p,'[data-tool=scoop]')
  await tap(p,'[data-tool=divide]')
  for(const i of [...order,guest])await tap(p,'[data-seat="'+i+'"]')
  await tap(p,'[data-cup=save]')
  await tap(p,'.serving [data-do]')
  const link=await leaf(p)
  assert(link.includes('第一盏给'+['家人','过客','自己'][guest]),link)
  await snap(p,'05-both','.meal-leaf')
  await tap(p,'[data-review=rice]')
  await p.waitForSelector('.meal-note .meal-thread')
  if(!await p.isVisible('.tale[lang=en]'))await tap(p,'.tale-language')
  await p.waitForSelector('.tale[lang=en]')
  assert.doesNotMatch(await p.locator('.meal-note').innerText(),/[\u4e00-\u9fff]/)
  assert.match(await p.locator('.meal-thread').innerText(),/My first cup was for/)
  await snap(p,'06-review','.meal-note .meal-thread')
  await tap(p,'.tale-language')
  await p.waitForSelector('.tale[lang=zh-Hans]')
  assert((await p.locator('.meal-thread').innerText()).includes(link.split('\n').at(-1)))
  await tap(p,'.story-bottom [data-go=rice]')
  await travel(p,'rice')
  await tap(p,'[data-do=meal]')
  await p.waitForSelector('#supper[data-view='+sight+'][data-setting=beside]')
  assert.equal(await p.locator('#rice-slide').getAttribute('aria-valuenow'),'0')
  await snap(p,'07-previous','[data-return]')
  await position(p,true)
  await tap(p,button);await state(p,'confirm')
  if(!deny)assert.equal((await saved(p)).meal,0)
  await snap(p,'08-replace',button)
  await tap(p,button);await state(p,deny?'session':'saved')
  if(!deny){
    const now=await saved(p)
    assert.equal(now.meal,1)
    assert.deepEqual(now.tea,{order,guest})
  }
  await tap(p,'#sheet .close')
  assert.match(await leaf(p),/加了盖/)
  await snap(p,'09-new','.meal-leaf')
  if(process.env.EXPORT){
    await tap(p,'[data-do=meal-print]')
    await p.waitForSelector('#meal-copy[data-page=zh-Hans]')
    await snap(p,'10-ready','#meal-copy a[download]')
    assert.equal(await p.getAttribute('#meal-copy','data-source'),map?'diagram':'render')
    assert.match(await p.locator('#meal-copy img').getAttribute('alt'),/加了盖/)
    await tap(p,'[data-language]')
    await p.waitForSelector('#meal-copy[data-page=en]')
    const reading=await p.locator('#meal-copy img').getAttribute('alt')
    assert.match(reading,/covered the rice/)
    const [download]=await Promise.all([p.waitForEvent('download'),tap(p,'#meal-copy a[download]')])
    await download.saveAs(out+'/English.jpg')
    await snap(p,'11-other','#meal-copy img')
    await tap(p,'[data-do=meal-book]')
    await p.waitForSelector('.meal-leaf[open]')
    assert.match(await p.locator('.meal-leaf').innerText(),/加了盖/)
    if(!deny)assert.equal((await saved(p)).meal,1)
  }
  assert.deepEqual(errors.flat(),[]);assert.deepEqual(calls,[])
  console.log('OK two actions, saved only on request, both languages, optional storage, replay and confirmed replacement')
}finally{
  for(const p of ctx.pages())await p.screenshot({path:out+'/last'+ctx.pages().indexOf(p)+'.jpg'})
  await writeFile(out+'/results.json',JSON.stringify({width,height,mode,en,deny,race,guest,rows,errors,calls}))
  await browser.close();server.close()
}
