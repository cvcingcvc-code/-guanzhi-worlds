// The default path starts at home. SNAPSHOT stores only the two test
// saves from a genuine walk to the door. A REPLAY run skips the boat
// journey and is kept separate from end-to-end coverage.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
const out=resolve(process.env.OUT||'.artifacts/walk/ring-touch')
await mkdir(out,{recursive:true})
const builtin=fileURLToPath(new URL('../../walk-dist',import.meta.url))
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const map=process.env.PLAY==='map',mode=map?'map':'3d'
const small=width<900,touch=small&&process.env.MOUSE!=='1'
const motion=process.env.ANIMATE==='1'
const browser=await launch(),server=await local({directory:process.env.BUILD||builtin})
const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:motion?'no-preference':'reduce'})
const page=await context.newPage()
const dev=await page.context().newCDPSession(page)
const url=server.origin+'/?scene=river'+(map?'&mode=map':'')
const walk='guanzhi.walk.v1',book='guanzhi.walk.snow-bell.v1'
const data={mode,width,height,touch,motion,from:process.env.REPLAY?'saved doorway':'home',checks:[],errors:diagnostics(page)}
page.setDefaultTimeout(66000)
const tap=s=>touch?page.tap(s):page.click(s),wait=s=>page.waitForSelector(s)
const gone=s=>page.waitForSelector(s,{state:'hidden'})
const memory=()=>page.evaluate(k=>JSON.parse(localStorage[k]),book)
const settle=async()=>{await gone('#route');await gone('#passage')}
const picture=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:95})
async function inspect(key){
  const current=await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    const root=document.querySelector('dialog[open]')??document.getElementById('game')
    const rect=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}
    const rects=[],bad=[]
    for(const n of root.querySelectorAll('#door-ring,#lift-ring,#ring-study button,.close,#act,#lead,[data-do=eyes],#stick,#night-hint')){
      const r=n.getBoundingClientRect()
      if(!r.width||!r.height||getComputedStyle(n).visibility!=='visible')continue
      const name=n.id||n.dataset.do||n.className,area=rect(n)
      const x=r.left+r.width/2,y=r.top+r.height/2
      if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)bad.push(name+' bounds')
      if(n.matches('#door-ring,#lift-ring,#ring-study button')){
        if(r.height<43.95||r.width<43.95)bad.push(name+' size')
        if(!n.contains(document.elementFromPoint(x,y)))bad.push(name+' hit')
      }
      for(const a of rects){
        if(![name,a.name].some(s=>s==='lift-ring'||s==='door-ring'))continue
        const b=a.area
        if(Math.min(area[2],b[2])-Math.max(area[0],b[0])>1&&Math.min(area[3],b[3])-Math.max(area[1],b[1])>1)
          bad.push(name+' overlaps '+a.name)
      }
      rects.push({name,area})
    }
    const game=document.getElementById('game'),study=document.getElementById('ring-study')
    return {width:innerWidth,height:innerHeight,bad,rects,phase:game.dataset.night,lift:study?.dataset.lift,grip:study?.dataset.grip,
      extra:root.scrollWidth-root.clientWidth,over:root.scrollHeight-root.clientHeight}
  })
  data.checks.push({key,...current})
  console.log(key,current.phase,current.grip,current.lift,current.bad)
  await picture(key)
  assert.deepEqual(current.bad,[])
  assert(current.extra<=1)
  if(current.grip)assert(current.over<2)
}
async function initial(){
  if(process.env.REPLAY){
    const state=JSON.parse(await readFile(process.env.REPLAY,'utf8'))
    assert.equal(JSON.parse(state[book])?.night?.stage,'ashore')
    await page.addInitScript(({state,walk,book})=>{
      if(window.top===window&&!localStorage.getItem(book)){
        for(const k of [walk,book])localStorage.setItem(k,state[k])
      }
    },{state,walk,book})
  }
  await page.goto(url)
  await wait('#game[data-view="'+mode+'"]')
  if(!process.env.REPLAY){
    await tap('#lead[data-home]')
    await tap('#sheet[open] [data-do=follow]')
    await tap('[data-do=night-cast]')
    await wait('#game[data-night="sailing"]')
    await settle()
    await tap('#act')
    await wait('#game[data-boat=canal]')
    await settle()
    await tap('#act')
    await wait('#game[data-night=ashore]')
    await settle()
  }
  if(!await page.isVisible('#game[data-near=lamplight]')){
    await tap('#act')
    await wait('#game[data-near=lamplight]')
    await settle()
  }
  if(!map)await wait('#game[data-composed=lamplight]')
  if(process.env.SNAPSHOT){
    const state=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage[k]])),[walk,book])
    await writeFile(out+'/threshold.json',JSON.stringify(state))
  }
  await inspect('01-arrived')
  if(map){
    assert(!await page.isVisible('#door-ring'))
    await tap('#act')
    await wait('.night-question')
    assert.equal(await page.locator('button[data-turn]').count(),4)
    return false
  }
  assert(await page.isVisible('#door-ring'),'ring access on arrival')
  if(process.env.EYES){
    await tap('[data-do=eyes]')
    await wait('[data-do=eyes][aria-pressed=true]')
    await gone('#toast')
    await inspect('02-eyes')
  }
  return true
}
const ring='#ring-study',handle='#lift-ring'
async function open(){
  await tap('#door-ring')
  await wait(ring+'[data-lift]')
  await wait(handle)
  assert.doesNotMatch(await page.innerText(ring),/王子猷|何必见戴|兴尽/)
  assert.equal((await memory()).night.stage,'ashore')
}
async function raise(percent=.32){
  const box=await page.locator(handle).boundingBox()
  const x=box.x+box.width*.5,y=box.y+box.height*.75
  const dst=y-box.height*percent
  const move=async v=>{
    if(touch)await dev.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:2,x,y:v}]})
    else await page.mouse.move(x,v,{steps:3})
  }
  if(touch)await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:2,x,y}]})
  else{await page.mouse.move(x,y);await page.mouse.down()}
  await move(dst)
  await page.waitForFunction(()=>+document.getElementById('ring-study').dataset.lift>.205)
  return {
    async place(){await move(y)},
    async second(){await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:2,x,y:dst},{id:3,x:x+37,y}]})},
    async end(cancel=false){
      if(touch)await dev.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
      else await page.mouse.up()
    }
  }
}
async function test(){
  if(!await initial())return
  const recover=async key=>{
    await gone(ring+':visible')
    assert.equal((await memory()).night.stage,'ashore')
    assert.equal((await memory()).night.tap,undefined)
    assert.equal(await page.textContent('#counter'),'0/5')
    await inspect('03-'+key)
    await tap('#act')
    await wait('.night-question')
    assert.equal(await page.locator('button[data-turn]').count(),4)
    await picture('04-'+key+'-choices')
    await tap('button[data-turn=wait]')
    await wait('#game[data-night=chosen]')
    assert.equal((await memory()).night.turn,'wait')
    assert.equal((await memory()).night.tap,undefined)
    await tap('#act')
    await wait('.personal-turn')
    assert.match(await page.innerText('.personal-turn'),/静候/)
    assert.equal(await page.textContent('#counter'),'1/5')
    await picture('05-'+key+'-read')
    console.log('OK',key,'no knock, four answers, chose wait, one stamp')
  }
  if(process.env.MODULE){
    const folder=process.env.BUILD||builtin
    const modules=[]
    for(const name of await readdir(folder)){
      if(name.endsWith('.js')&&(await readFile(resolve(folder,name),'utf8')).includes('id="lift-ring"'))modules.push(name)
    }
    assert.equal(modules.length,1,'separate interaction chunk')
    let broken=0
    await page.route('**/'+modules[0],route=>{
      broken++
      return route.fulfill({contentType:'text/javascript',body:'throw Error("test module failed to initialise")'})
    })
    await tap('#door-ring')
    await wait('#toast:has-text("近景暂时打不开")')
    assert.equal(broken,1)
    return recover('module')
  }
  await open()
  await inspect('03-close')
  if(process.env.LOSS){
    const hand=await raise(.34)
    await page.locator('#vista').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await wait('#game[data-view=map]')
    await hand.end()
    assert(!await page.isVisible('#door-ring'))
    return recover('lost-context')
  }
  if(process.env.OTHER){
    const other=await context.newPage()
    const issues=diagnostics(other)
    await other.goto(url+'&mode=map')
    await other.waitForSelector('#game[data-view=map][data-near=lamplight]')
    await other.click('#act')
    await other.click('button[data-turn=return]')
    await other.waitForSelector('#game[data-night=chosen]')
    await gone(ring+':visible')
    await other.close()
    await page.bringToFront()
    assert.deepEqual(issues,[])
    assert.equal((await memory()).night.turn,'return')
    assert.equal((await memory()).night.tap,undefined)
    await picture('04-other')
    await page.reload();await wait('#game[data-night=chosen]')
    await tap('#act');await wait('.personal-turn')
    assert.match(await page.innerText('.personal-turn'),/回船/)
    await picture('05-other-read')
    console.log('OK second tab chose return, no stale knock')
    return
  }
  if(process.env.ROTATE){
    for(const key of process.env.ROTATE.split(' ')){
      const [width,height]=key.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.waitForTimeout(220)
      await inspect('04-'+key)
    }
    await page.setViewportSize({width,height})
  }
  if(process.env.INTERRUPT){
    for(const kind of ['focus','rotate','close']){
      const hand=await raise(.375)
      if(kind==='focus'){
        const next=await page.context().newPage()
        await next.bringToFront()
        // In headless single-tab environments a window switch can
        // be coalesced. Also dispatch the standard blur notification.
        await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
        await next.close();await page.bringToFront()
      }else if(kind==='rotate')await page.setViewportSize({width:height,height:width})
      else await page.keyboard.press('Escape')
      if(kind==='close')await gone(ring+':visible')
      else await wait(ring+'[data-grip=rest]')
      await hand.end()
      if(kind==='close')await open()
      if(kind==='rotate'){
        await page.setViewportSize({width,height})
        await page.waitForTimeout(220)
      }
      assert.equal((await memory()).night.stage,'ashore')
      assert.equal(await page.textContent('#counter'),'0/5')
      await inspect('05-interrupt-'+kind)
    }
  }
  if(process.env.CANCEL){
    let hold=await raise(.36)
    await inspect('05-high')
    await hold.place()
    await hold.end()
    await wait(ring+'[data-grip=rest]')
    if(touch){
      hold=await raise(.33);await hold.end(true)
      await wait(ring+'[data-grip=rest]')
      hold=await raise(.29);await hold.second();await hold.end()
      await wait(ring+'[data-grip=rest]')
    }
    await tap('#lower-ring')
    await gone(ring+':visible')
    assert.equal((await memory()).night.stage,'ashore')
    assert.equal(await page.textContent('#counter'),'0/5')
    await tap('#act')
    await wait('.night-question')
    assert.equal(await page.locator('button[data-turn]').count(),4)
    await tap('#sheet .close')
    await open()
  }
  const expected=process.env.LIGHT?'light':'full'
  if(process.env.KEYS){
    await page.focus(handle)
    await page.keyboard.press(expected==='light'?'ArrowUp':'End')
    await wait(ring+'[data-grip='+expected+']')
    await page.keyboard.down('Enter')
    if(process.env.REPEAT){
      await page.waitForTimeout(420)
      for(let k=0;k<3;k++)await page.keyboard.down('Enter')
    }
    await page.keyboard.up('Enter')
  }else if(process.env.SINGLE)await tap('#tap-ring')
  else{
    const hand=await raise(expected==='light'?.185:.38)
    await inspect('06-held')
    assert.equal((await memory()).night.stage,'ashore')
    await hand.end()
  }
  await wait(ring+'[data-grip=struck][data-tap='+expected+'][data-lift="0.000"]')
  assert.equal((await memory()).night.tap,expected)
  assert.equal(await page.textContent('#counter'),'0/5')
  await inspect('07-struck')
  if(process.env.REFRESH){
    await page.reload()
    await wait('#game[data-night=chosen]')
    assert.equal((await memory()).night.tap,expected)
    await tap('#act')
  }else{
    await wait('#tap-ring:not([aria-disabled])')
    await tap('#tap-ring')
  }
  await wait('.personal-turn')
  const word=expected==='light'?'轻叩一声':'高提再叩'
  assert((await page.innerText('.personal-turn')).includes(word))
  assert.match(await page.innerText('.night-comparison blockquote'),/吾本乘兴而行，兴尽而返，何必见戴/)
  assert.equal(await page.textContent('#counter'),'1/5')
  await picture('08-reading')
  await tap('[data-thought="2"]')
  await wait('#game.sailing[data-boat=canal]')
  await settle()
  assert.equal((await memory()).echo.tap,expected)
  await tap('#book');await tap('.journal-title .route-link')
  await wait('.night-imprint')
  assert((await page.innerText('.night-imprint')).includes(word))
  await picture('09-memory')
  await tap('#sheet[open] [data-do=follow]')
  await wait('#game[data-boat=bridge]')
  await tap('#act')
  await wait('.night-link')
  assert.match(await page.innerText('.night-link'),expected==='light'?/那一声很轻/:/传进了屋/)
  await picture('10-echo')
  console.log('OK real hand, text, journal and next scene',expected)
}
try{
  await test()
  data.missing=server.requests.filter(r=>r.status>=400)
  assert.deepEqual(data.missing,[])
  assert.deepEqual(data.errors,[])
  assert(!server.requests.some(r=>r.status>=400))
}catch(error){
  await picture('failed').catch(()=>{})
  throw error
}finally{
  await writeFile(out+'/hand.json',JSON.stringify(data,null,2)+'\n')
  await browser.close();server.close()
}
