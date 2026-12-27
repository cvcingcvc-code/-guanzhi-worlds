// Start a real night from the home sheet. Do not scroll the commitment
// buttons into view before measuring their positions. Test the original
// source and the editable thought by centre hits after each rotation.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/decision-fit')
await mkdir(out,{recursive:true})
const sizes=(process.env.SIZES||'390x844 360x740 320x568 568x320 844x390x0x21x47 768x1024 1280x800 1440x900 1920x1080 375x812x47x34 430x932x59x34 393x852x59x34 393x690x47x34 390x844').split(' ').map(k=>k.split('x').map(Number))
const mode=process.env.PLAY||'map',scale=Number(process.env.SCALE||1)
const type=process.env.PATH_CHOICE||'wait'
const browser=await launch()
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:+(process.env.DPR||1)})
const cdp=await page.context().newCDPSession(page)
const wait=s=>page.waitForSelector(s),gone=s=>page.waitForSelector(s,{state:'hidden'}),tap=s=>page.tap(s)
const idle=async()=>{await gone('#route');await gone('#passage')}
const shot=key=>page.screenshot({path:out+'/'+key+'.jpg',quality:94})
page.setDefaultTimeout(65000)
const log={type,mode,scale,errors:diagnostics(page),rows:[]}
async function check(state,size){
  const [w,h,top=0,bottom=0,side=0]=size
  if(state==='first'){
    await page.setViewportSize({width:w,height:h})
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom,left:side,right:side}})
  }
  const q=await page.evaluate(async({top,bottom,side})=>{
    await document.fonts.ready
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    const sheet=document.getElementById('sheet')
    const bad=[],buttons={}
    const details=document.querySelector('.night-comparison details')
    const entries=['.close','[data-do=night-again]','[data-do=night-bind]']
    const over=e=>e.scrollWidth>e.clientWidth+1
    const s=sheet.getBoundingClientRect()
    if(over(sheet)||sheet.scrollHeight>sheet.clientHeight+1||s.top<top-.8||s.bottom>innerHeight-bottom+.8||s.left<side-.8||s.right>innerWidth-side+.8)bad.push('sheet')
    const text=document.querySelector('.night-reading')||sheet
    const reading=text.getBoundingClientRect()
    for(const sel of entries){
      const e=sheet.querySelector(sel),r=e.getBoundingClientRect()
      const x=Math.floor(r.x+r.width/2),y=Math.floor(r.y+r.height/2)
      const key=e.dataset.do||'exit'
      if(r.width<43.95||r.height<43.95||r.y<top-.8||r.right>innerWidth-side+.8||r.x<side-.8||r.bottom>innerHeight-bottom+.8||over(e)||e.scrollHeight>e.clientHeight+1||!e.contains(document.elementFromPoint(x,y)))bad.push(key)
      if(text!==sheet&&r.right>reading.left+.5&&r.left<reading.right-.5&&r.top<reading.bottom-.5&&r.bottom>reading.top+.5)bad.push('overlay')
      buttons[key]=[x,y,Math.round(r.width),Math.round(r.height)]
    }
    for(const e of sheet.querySelectorAll('.night-comparison :is(button,section,blockquote,input,a,summary,p,h2,h3)')){
      if(e.clientWidth>0&&over(e)&&!e.matches('input'))bad.push(e.className||e.tagName)
    }
    const pane=document.querySelector('.night-account')
    if(pane&&getComputedStyle(pane).overflowY==='auto'){
      const clip=pane.getBoundingClientRect()
      if(clip.height<132||pane.scrollWidth>pane.clientWidth+1)bad.push('original')
      if(getComputedStyle(text).display==='grid'&&text.scrollHeight>text.clientHeight+1)bad.push('nested')
      for(const key of document.querySelectorAll('.thought-options button,#thought')){
        const r=key.getBoundingClientRect()
        if(!key.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('reply off screen')
      }
    }
    const title=document.querySelector('.night-comparison header')
    if(title){
      if(over(title)||title.scrollHeight>title.clientHeight+1)bad.push('title')
      for(const part of title.querySelectorAll('h2 span')){
        const height=parseFloat(getComputedStyle(part).lineHeight)
        if(part.getBoundingClientRect().height>height+1)bad.push('split phrase')
      }
      for(const e of title.querySelectorAll('h2,.prefix')){
        const r=e.getBoundingClientRect(),mid=document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)
        if(!e.contains(mid))bad.push('heading')
      }
    }
    const quote=document.querySelector('.night-comparison blockquote').getBoundingClientRect()
    const end=Math.min(reading.bottom,pane?.getBoundingClientRect().bottom??reading.bottom)
    const quoteMargin=Math.round(end-quote.bottom)
    const sourceMargin=Math.round(end-details.querySelector('summary').getBoundingClientRect().bottom)
    const visible=reading.height
    if(visible<116)bad.push('reading')
    return {open:details.open,buttons,bad,extra:sheet.scrollHeight-sheet.clientHeight,
      quoteMargin,sourceMargin,scroll:text.scrollHeight-text.clientHeight,visible:Math.round(visible)}
  },{top,bottom,side})
  const label=w+'x'+h+'-'+state
  if(scale===1&&state==='first'&&w>=360&&h-top-bottom>=735&&q.quoteMargin<0)q.bad.push('citation clips')
  if(scale===1&&state==='first'&&w>=360&&h-top-bottom>=735&&q.sourceMargin<0)q.bad.push('source summary clips')
  log.rows.push({w,h,top,bottom,side,state,...q})
  await shot(label)
  if(q.bad.length)console.log(label,q.bad,q.extra)
  return q
}
async function focusTarget(sel){
  const node=page.locator(sel)
  await node.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))
  const mid=await node.evaluate(e=>{
    const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    return {x,y,hit:e.contains(document.elementFromPoint(x,y)),min:Math.min(r.width,r.height)}
  })
  return mid
}
try{
  await page.goto(server.origin+'/?scene=river'+(mode==='map'?'&mode=map':''))
  await wait('#game[data-view="'+mode+'"]')
  await tap('#lead[data-home]')
  await tap('#sheet[open] [data-do=follow]')
  await tap('[data-do=night-cast]')
  await wait('#game[data-night=sailing]');await idle()
  await tap('#act');await wait('#game[data-boat=canal]');await idle()
  await tap('#act');await wait('#game[data-night=ashore]');await idle()
  if(!await page.locator('#game[data-near=lamplight]').count()){
    await tap('#act');await wait('#game[data-near=lamplight]');await idle()
  }
  await tap('#act');await wait('.night-question')
  await tap('button[data-turn="'+type+'"]');await wait('#game[data-night=chosen]');await idle()
  await tap('#act');await wait('.night-comparison')
  assert.match(await page.textContent('blockquote'),/吾本乘兴而行/)
  if(scale!==1)await page.evaluate(k=>{
    const el=[...document.querySelectorAll('.night-comparison :is(h2,h3,p,summary,button,input,a,cite,b,small,label,blockquote)')]
    const pixels=el.map(node=>parseFloat(getComputedStyle(node).fontSize))
    el.forEach((node,i)=>node.style.fontSize=pixels[i]*k+'px')
  },scale)
  let last
  for(const size of sizes){
    await page.evaluate(()=>{for(const e of document.querySelectorAll('#sheet,.night-reading,.night-account'))e.scrollTop=0})
    await check('first',size)
    await tap('summary')
    const opened=await check('expanded',size)
    const link='.night-comparison details[open] a'
    await wait(link)
    assert.match(await page.getAttribute(link,'href'),/KR3l0002_002.txt#L2128-L2133/)
    const mid=await focusTarget(link)
    const source=await check('source',size)
    assert(opened.open&&source.open)
    if(!mid.hit||mid.min<43.95)source.bad.push('source')
    await tap('summary')
    const box=await focusTarget('#thought')
    last=await check('write',size)
    if(!box.hit||box.min<43.95)last.bad.push('input')
  }
  for(let i=0;i<4;i++){
    const slot=await focusTarget('[data-thought="'+i+'"]')
    assert(slot.min>=43.95&&slot.hit,'each phrase can be reached')
  }
  await focusTarget('#thought')
  const failures=log.rows.filter(q=>q.bad.length)
  assert.equal(failures.length,0,'outside view or not safely actionable')
  const point=last.buttons['night-bind']
  const hit=()=>page.touchscreen.tap(point[0],point[1])
  await hit()
  await wait('#thought-status:not(:empty)')
  assert(await page.locator('#thought').evaluate(e=>e===document.activeElement))
  const invalid=await check('invalid',sizes.at(-1))
  assert.deepEqual(invalid.bad,[])
  assert(await page.locator('#thought-status').evaluate(e=>{
    const r=e.getBoundingClientRect()
    return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
  }),'empty message is in view')
  assert.equal(await page.getAttribute('#thought','aria-invalid'),'true')
  await page.fill('#thought','没敲开也值得。')
  assert.equal(await page.getAttribute('#thought','aria-invalid'),null)
  assert.equal(await page.innerText('#thought-status'),'')
  const saved=await check('ready',sizes.at(-1))
  assert.deepEqual(saved.bad,[])
  await page.touchscreen.tap(...saved.buttons['night-bind'].slice(0,2))
  await wait('#game[data-boat=canal]')
  const memory=await page.evaluate(()=>JSON.parse(localStorage['guanzhi.walk.snow-bell.v1']).echo)
  assert.equal(memory.turn,type);assert.equal(memory.thought,'没敲开也值得。')
  assert.deepEqual(log.errors,[])
  assert(!server.requests.some(r=>r.status>=400))
  console.log('OK',log.rows.length,'views, expanded source, input, empty recovery and genuine submission')
}finally{
  await writeFile(out+'/decision.json',JSON.stringify(log,null,2)+'\n')
  await browser.close();server.close()
}
