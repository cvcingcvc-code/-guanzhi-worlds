// Last step of a resident rendezvous. Drive real pointers, holding them
// across frames. Use controlled time only to reproduce the boundary, not FPS.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const out=resolve(process.env.OUT||'.artifacts/walk/meet-stop')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const [width,height]=(process.env.SIZE||'360x740').split('x').map(Number)
const land=process.env.LAND||'river',touch=width<900
const ordinary=process.env.PIN
const opera=process.env.BY||'upper',first=process.env.FIRST!=='0'
const hold=Number(process.env.HOLD||4)
assert(Number.isInteger(hold)&&hold>=4&&hold<=21)
const browser=await launch()
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
const dev=await page.context().newCDPSession(page)
const errors=diagnostics(page)
const clock=page.clock,seen=[]
const file=name=>out+'/'+name+'.jpg'
const snap=name=>page.screenshot({path:file(name),quality:94,timeout:80000})
const states=async(label='')=>{
  const state=await page.evaluate(()=>{
    const upper=document.querySelector('#route'),action=document.querySelector('#act')
    const bounds=b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height].map(Math.round)}
    const [x,y]=bounds(upper)
    const at=document.elementFromPoint(x,y)
    return {
      now:Math.round(performance.now()),visible:!upper.hidden,
      route:upper.textContent.trim(),distance:upper.hidden?null:parseInt(upper.querySelector('strong')?.textContent)||null,
      action:action.innerText.split('\n')[0],composed:document.querySelector('#game')?.dataset.composed,near:document.querySelector('#game')?.dataset.near,
      chat:!!document.querySelector('dialog.sheet-chat[open]'),dialog:document.querySelector('dialog[open]')?.className||null,
      hit:!!at&&upper.contains(at),upper:bounds(upper),lower:bounds(action)
    }
  })
  seen.push({label,...state})
  return state
}
const frame=async(ms=132)=>{
  await clock.fastForward(ms)
  // Drain queued GL work where the renderer would otherwise throttle draws.
  await page.screenshot({type:'jpeg',quality:30,timeout:80000})
}
const ready=async sel=>{
  for(let i=0;i<150;i++){
    if(await page.isVisible(sel))return
    if(errors.length)throw Error(errors[0])
    await clock.fastForward(74)
  }
  throw Error('missing '+sel)
}
const press=async sel=>{
  await ready(sel)
  const [x,y]=await page.locator(sel).first().evaluate(node=>{
    node.scrollIntoView({block:'center',behavior:'instant'})
    const r=node.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5
    if(!node.contains(document.elementFromPoint(x,y)))throw Error('hidden target '+node.className)
    return [Math.round(x),Math.round(y)]
  })
  if(touch)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
}
const contact=async(x,y,which)=>{
  if(touch){
    const type={start:'touchStart',end:'touchEnd',cancel:'touchCancel'}[which]
    await dev.send('Input.dispatchTouchEvent',{type,touchPoints:which==='start'?[{x,y,id:7}]:[]})
  }else if(which==='start'){
    await page.mouse.move(x,y)
    await page.mouse.down()
  }else{
    if(which==='cancel')await page.mouse.move(7,Math.floor(height/2))
    await page.mouse.up()
  }
}
const check=async()=>{
  const time=new Date('2026-02-22T18:11:00Z')
  await clock.install({time})
  await clock.pauseAt(new Date(time.getTime()+14000))
  await page.goto(server.origin+'/?quality=smooth&scene='+land)
  await ready('#game[data-view="3d"]')
  if(first)await press('[data-do=eyes]')
  await press('#head [data-do=atlas]')
  await press(ordinary?'#sheet .map-row[data-go='+ordinary+']':'.meet-guide')
  await ready('#route')
  let state=await states('start')
  for(let j=0;j<60&&state.visible&&state.distance>1;j++){
    await frame(119)
    state=await states()
  }
  assert(state.visible&&state.hit,'route must provide a hit target in the final metre')
  assert.equal(state.distance,1)
  const [x,y]=opera==='lower'?state.lower:state.upper
  await snap('01-last')
  const held=opera==='upper'||opera==='lower'||opera==='abort'
  if(held)await contact(x,y,'start')
  await states('down')
  for(let i=0;i<hold;i++){
    await frame()
    state=await states('hold')
  }
  await snap('02-stopping')
  if(held)await contact(x,y,opera==='abort'?'cancel':'end')
  if(opera==='key')await page.keyboard.press('Escape')
  if(opera==='walk')await page.keyboard.down('w')
  state=await states('release')
  for(let i=0;i<7&&!state.chat;i++){
    await frame(235)
    if(i===0&&opera==='walk')await page.keyboard.up('w')
    state=await states('after')
  }
  await snap('03-settled')
  console.log(JSON.stringify({width,height,land,first,opera,final:state,hiddenDuringHold:seen.filter(x=>x.label==='hold'&&!x.visible).length}))
  // Only a rendezvous opens chat. The atlas routes to an ordinary pin
  // leave the player free to press Read when they arrive.
  if(ordinary){
    assert.equal(state.chat,false,'ordinary destinations never summon a resident')
    if(opera==='abort'||opera==='nothing'){
      assert.equal(state.near,ordinary,'aborting the stop must finish the original trip')
      assert.equal(state.action,'读故事','the player can open the story after arrival')
    }
  }else assert.equal(state.chat,opera==='abort'||opera==='nothing','only a released cancel is a stop')
  if(!state.chat)assert.equal(state.dialog,null,'releasing Stop must never open a story')
  assert.equal(state.visible,false,'retire the route after interruption or a settled conversation')
  assert(!await page.isVisible('#lead[data-go=street-call]'))
  if(held){
    const samples=seen.filter(x=>x.label==='hold')
    for(const b of samples){
      assert(b.visible&&b.hit&&!b.chat,'let the user finish pressing stop')
      assert(b.action.includes('停步'))
      const box=opera==='lower'?b.lower:b.upper
      assert(Math.abs(box[0]-x)<=1&&Math.abs(box[1]-y)<=1,'stop moved under finger')
      assert(Math.min(box[2],box[3])>=44,'small stop target')
    }
  }
  assert.deepEqual(errors,[])
}
try{
  await check()
}finally{
  await writeFile(out+'/stop.json',JSON.stringify({width,height,land,first,opera,hold,ordinary,errors,seen},null,2)+'\n')
  await browser.close()
  server.close()
}
