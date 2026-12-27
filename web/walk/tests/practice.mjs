// Start in the actual world. Only native readouts and the public save are inspected.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'

const touch=process.env.MOBILE!=='0',map=process.env.PLAY==='map',moving=!!process.env.MOTION
const width=+(process.env.WIDTH||390),height=+(process.env.HEIGHT||844)
const out=resolve(process.env.OUT||'.artifacts/walk/practice')
const type=map?'paper':'3d'
await mkdir(out,{recursive:true})
// Capture the transient on the audio thread. Slow software rendering can skip
// the entire attack between two requestAnimationFrame callbacks.
const files=new Map([['/meter.js',`
  class Meter extends AudioWorkletProcessor {
    process(inputs) {
      let peak=0
      for(const channel of inputs[0])for(const v of channel)peak=Math.max(peak,Math.abs(v))
      if(peak>(this.high||0)){
        this.high=peak
        this.port.postMessage(peak)
      }
      return true
    }
  }
  registerProcessor('meter',Meter)
`]])
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url)),files})
const browser=await launch()
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
  deviceScaleFactor:+(process.env.DPR||1),reducedMotion:moving?'no-preference':'reduce'})
if(process.env.PANELS==='1')await (await import('./panel-clock.mjs')).profilePanels(page,out)
const errors=diagnostics(page)
page.setDefaultTimeout(40000)
const l=s=>page.locator(s)
const wait=s=>l(s).waitFor()
const press=s=>touch?l(s).tap():l(s).click()
const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:94})
const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
const tool=id=>press('[data-tool='+id+']')
const state=async s=>assert.equal(await l('.studio').getAttribute('data-result'),s)
const studio='.studio[data-mode="'+type+'"]'
const bounds=async(id,strict=true)=>{
  const layout=await l('#sheet').evaluate(s=>{
    const a=s.getBoundingClientRect()
    const bad=[...s.querySelectorAll('button')].filter(e=>{
      const r=e.getBoundingClientRect()
      return r.width&&(r.left<a.left-1||r.right>a.right+1)
    }).map(e=>e.outerHTML.slice(0,85))
    return {extra:s.scrollHeight-s.clientHeight,excess:s.scrollWidth-s.clientWidth,bad}
  })
  console.log(id,width,height,layout)
  assert.equal(layout.excess,0)
  assert.deepEqual(layout.bad,[])
  if(strict)assert(layout.extra<=1,id+' does not fit')
}
const drag=async()=>{
  const pos=await l('.artifact').boundingBox(),x=Math.round(pos.x+pos.width*.29),y=Math.round(pos.y+pos.height*.39)
  if(touch){
    const cdp=await page.context().newCDPSession(page)
    const move=(type,dx,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y:y+dy}]})
    await move('touchStart',0,0)
    for(let i=1;i<=5;i++)await move('touchMove',13*i,9*i)
    await move('touchEnd')
    await cdp.detach()
  }else{
    await page.mouse.move(x,y);await page.mouse.down()
    await page.mouse.move(x+87,y+43,{steps:6});await page.mouse.up()
  }
  await page.waitForTimeout(300)
}
try{
  // Measure a real, one-off Web Audio signal after a direct gesture.
  await page.addInitScript(()=>{
    const create=AudioContext.prototype.createDynamicsCompressor
    const resume=AudioContext.prototype.resume
    const ready=new WeakMap()
    AudioContext.prototype.createDynamicsCompressor=function(){
      const output=create.call(this)
      window.peak=0
      ready.set(this,this.audioWorklet.addModule('/meter.js').then(()=>{
        const meter=new AudioWorkletNode(this,'meter')
        meter.port.onmessage=e=>{window.peak=Math.max(window.peak,e.data)}
        output.connect(meter)
        // The second, monitoring branch emits only zeros. The original graph remains intact.
        meter.connect(this.destination)
      }))
      return output
    }
    AudioContext.prototype.resume=async function(){
      const running=resume.call(this)
      await Promise.all([running,ready.get(this)])
    }
  })
  for(const id of ['tea','drum']){
    await page.goto(server.origin+'/?stop='+id+(map?'&mode=map':''))
    await wait('#game[data-view="'+(map?'map':'3d')+'"][data-near='+id+']')
    assert(!await l('#perform').isVisible())
    await press(map?'#act':'[data-pin='+id+'].near')
    await press('[data-choice="0"]')
    await wait('#sheet .study-entry')
    await shot(id+'-offer')
    await bounds(id+' story',height>=667&&width>=360)
    await press('#sheet [data-study='+id+']')
    await wait(studio)
    await page.waitForTimeout(moving?520:80)
    await bounds(id)
    await shot(id)
    const before=await l('.artifact').screenshot()
    if(!map){
      await drag()
      assert(!(await l('.artifact').screenshot()).equals(before),'object should turn')
      await state('play')
      if(id==='drum')assert(!await l('[data-tool=zhao]').isVisible())
      await shot(id+'-turned')
      await l('.artifact').focus()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('ArrowLeft')
    }
    if(id==='tea'){
      await press('.artifact')
      await state('retry')
      assert.match(await l('.result').textContent(),/还早/)
      assert.deepEqual((await save()).studied,[])
      await tool('heat');await tool('heat')
      await wait('.studio[data-level="3"]')
      await tool('scoop')
      await state('retry')
      assert.match(await l('.result').textContent(),/迟了/)
      await shot('late')
      await tool('again')
      await wait('.studio[data-level="1"]')
      await tool('heat')
      await wait('.studio[data-level="2"]')
      await shot('two')
      await tool('heat');await tool('cool')
      await tool('scoop')
      if(moving)await page.waitForTimeout(860)
      await state('solved')
      assert.match(await l('.result').textContent(),/第二沸，出水一瓢/)
    }else{
      await press('.artifact')
      await wait('[data-tool=qin]')
      await page.waitForFunction(()=>window.peak>.004,null,{timeout:8000})
      const peak=await page.evaluate(()=>window.peak)
      assert(peak>.004&&peak<=1.001)
      console.log('Drum peak',peak)
      assert.equal(await l('#head [data-do=sound]').getAttribute('aria-pressed'),'false')
      await shot('hit')
      await tool('zhao');await tool('qin')
      await state('retry')
      await bounds('drum correction')
      assert.deepEqual((await save()).studied,['tea'])
      await shot('reversed')
      await tool('qin');await tool('zhao')
      await state('solved')
      assert.match(await l('.inscription').textContent(),/秦王为赵王击缶/)
    }
    await shot(id+'-solved');await bounds(id+' solved')
    assert.match(await l('.credited').textContent(),/已记入行记/)
    if(id==='tea'){
      await tool('scoop')
      await wait('.studio[data-brew=tea]')
      await shot('boiling-tea')
      await press('.artifact')
      await wait('.studio[data-brew=froth]')
      if(moving){
        await page.waitForTimeout(750)
        await shot('pour')
        await page.waitForTimeout(1390)
      }
      await state('solved')
      assert.match(await l('.result').textContent(),/以所出水止之，而育其华也/)
      await shot('froth')
      await bounds('tea froth')
      await tool('scoop')
      await state('play')
      assert.equal(await l('.studio').getAttribute('data-brew'),'water')
    }
    assert.equal(await l('#counter').textContent(),'1/5')
    assert.deepEqual((await save()).studied,id==='tea'?['tea']:['tea','drum'])
    await press('.studio [data-review]')
    assert.equal(await l('#sheet .artifact').count(),0)
    assert.match(await l('.study-entry small').textContent(),/再试一次/)
    await press('#sheet .close')
    await wait('#perform')
    await shot(id+'-return')
    await press('#perform')
    await wait(studio)
    await state('play')
    if(!map&&id==='tea'){
      // Recovery after loss of this object's context should preserve the flame level.
      await tool('heat')
      await l('.artifact canvas').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
      await wait('.studio[data-mode=paper][data-level="2"]')
      await shot('paper')
      await tool('scoop')
      await state('solved')
    }
    await press('.studio [data-do=close]')
    await page.reload();await wait('#game[data-near='+id+']')
    await press('#book')
    assert.match(await l('#sheet [data-review='+id+']').textContent(),id==='tea'?/已辨二沸/:/已记缶声/)
    await shot(id+'-record')
    await press('[data-review='+id+']')
    await press('#sheet [data-study='+id+']')
    await wait(studio)
    await page.keyboard.press('Escape')
    await l('#sheet').waitFor({state:'hidden'})
    console.log('OK',type,id,'replay, saved, close')
  }
  const end=await save()
  assert.deepEqual(end.found,['tea','drum'])
  assert.deepEqual(end.studied,['tea','drum'])
  await press('#head [data-do=options]');await press('[data-do=reset]');await press('[data-do=confirm]')
  await wait('#game[data-scene=river][data-near=boat]')
  assert.deepEqual((await save()).studied,[])
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status===404))
  console.log('OK',type,width,height,touch?'touch':'mouse',moving?'motion':'reduced','two tasks, two stamps, reset')
}catch(e){
  await shot('error')
  if(errors.length)console.error(errors)
  throw e
}finally{await browser.close();server.close()}
