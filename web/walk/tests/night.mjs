import {writeJourney} from './journey-words.mjs'
import {trail,origin,fromQuestion,checkReading} from './trail-checks.mjs'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/night')
const base=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:base}),browser=await launch()
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const mode=process.env.PLAY||'3d'
const touch=width<=900
const record=[]
try{
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:process.env.ANIMATE?'no-preference':'reduce',deviceScaleFactor:Number(process.env.DPR||1)})
  const page=await context.newPage()
  if(process.env.FULL)await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype
    const draw=proto.fillText
    globalThis.printed=[]
    globalThis.typeset=[]
    proto.fillText=function(...args){
      if(this.canvas.width===1080&&this.canvas.height===1536){
        globalThis.printed.push(args[0]);globalThis.typeset.push(args.slice(0,3))
      }
      return draw.apply(this,args)
    }
  })
  const errors=diagnostics(page),tap=id=>touch?page.tap(id):page.click(id)
  page.setDefaultTimeout(50000)
  const wait=id=>page.waitForSelector(id)
  const hidden=id=>page.waitForSelector(id,{state:'hidden'})
  const phase=st=>wait('#game[data-night="'+st+'"]')
  const settle=async()=>{await hidden('#route');await hidden('#passage')}
  const night=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.snow-bell.v1')))
  const capture=async(key)=>{
    const row=await page.evaluate(()=>{
      const active=document.querySelector('dialog[open]')||document.querySelector('#game')
      const bad=[]
      for(const btn of active.querySelectorAll('button:enabled,a[href],input')){
        const r=btn.getBoundingClientRect()
        if(r.width<1||r.height<1||getComputedStyle(btn).visibility!=='visible')continue
        const x=r.x+r.width*.5,y=r.y+r.height*.5
        const el=document.elementFromPoint(x,y)
        if(btn.contains(el))continue
        if(el?.closest('button,a,input'))bad.push(btn.id||btn.dataset.do||btn.textContent.trim().slice(0,9))
      }
      return {width:innerWidth,height:innerHeight,extra:active.scrollWidth-active.clientWidth,scroll:active.scrollHeight-active.clientHeight,bad}
    })
    console.log(key,row.extra,row.scroll,row.bad)
    record.push({key,...row})
    await page.screenshot({path:out+'/'+key+'.jpg',quality:94})
    assert(row.extra<=1,'overflow '+key)
    assert.deepEqual(row.bad,[],'covered '+key)
    assert.deepEqual(errors,[])
  }
  const ready=async()=>wait('#game[data-view="'+mode+'"][data-scene=river]')
  const launch=server.origin+'/?scene=river'+(mode==='map'?'&mode=map':'')
  let other
  const journal=async()=>{await tap('#book');await tap('.journal-title .route-link');await wait('.route-page')}
  const pause=async()=>{
    await tap('#lead[data-do="night-pause"]');await wait('.route-page')
    await tap('[data-do=roam]')
    assert((await night()).paused)
    await hidden('#game[data-night]')
  }
  try{
    await page.goto(launch)
    await ready()
    if(process.env.TABS){
      other=await page.context().newPage()
      await other.goto(launch)
      await other.waitForSelector('#game[data-view="'+mode+'"]')
      await page.bringToFront()
    }
    await tap('#lead[data-home]');await wait('.route-page')
    if(trail)await fromQuestion(page,tap,capture,out)
    assert.doesNotMatch(await page.innerText('.route-page'),/不叩|而返|兴尽|何必见戴/)
    await tap('#sheet[open] [data-do=follow]')
    await wait('[data-do=night-cast]')
    if(trail){
      assert.equal((await night()).trail,trail)
      await checkReading(page,'boat')
      await hidden('.choices')
      await tap('.read-instead summary')
      await wait('.choices [data-choice="0"]')
      await tap('.read-instead summary')
      await hidden('.choices')
    }
    await capture('01-invite')
    await tap('[data-do=night-cast]')
    await phase('sailing');await settle()
    await capture('02-boat')
    if(other){
      await other.bringToFront()
      await other.waitForSelector('#lead[data-label="接续雪夜访戴"]')
      assert(!await other.locator('#game[data-night]').count())
      await other.close();await page.bringToFront()
    }
    if(process.env.INTERRUPT){
      await tap('#act')
      await wait('#game[data-boat=auto]')
      if(touch){
        const input=await page.context().newCDPSession(page)
        const point=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints})
        const {x,y,width:w,height:h}=await page.locator('#stick').boundingBox()
        const base={id:1,x:x+w/2,y:y+h/2}
        await point('touchStart',base)
        await point('touchMove',{...base,x:base.x+15,y:base.y-32})
        await page.waitForTimeout(870)
        await point('touchEnd')
        await input.detach()
      }else{
        await page.keyboard.down('w')
        await page.waitForTimeout(700)
        await page.keyboard.up('w')
      }
      await hidden('#route')
      await page.waitForTimeout(800)
      await capture('03-hand')
      await pause()
      const saved=(await night()).night.wake
      assert(saved.z<11.6&&saved.z>-16.28)
      await page.goto(launch);await ready()
      await journal();await tap('#sheet[open] [data-do=follow]');await phase('sailing')
      assert.equal((await night()).night.wake.z,saved.z)
      await capture('04-resume')
    }
    await tap('#act')
    await wait('#game[data-boat=auto]')
    await wait('#game[data-boat=canal]')
    await settle()
    await capture('05-landed')
    assert.equal(await page.textContent('#counter'),'0/5')
    await tap('#act')
    await phase('ashore');await settle()
    if(mode==='map')await wait('#flat .lamp-mark')
    await capture('06-shore')
    const findDoor=async()=>{
      if(!await page.locator('#game[data-near=lamplight]').count()){
        if(await page.isVisible('#door-light'))await tap('#door-light')
        else await tap('#act')
        await wait('#game[data-near=lamplight]');await settle()
        await page.waitForTimeout(1150)
      }
      const index=record.filter(row=>row.key.startsWith('07-light')).length
      await capture('07-light-'+index)
      if(process.env.DOOR_EYES&&mode==='3d'&&index===0){
        await wait('#game[data-composed=lamplight]')
        const eyes='[data-do=eyes]'
        assert.equal(await page.getAttribute(eyes,'aria-pressed'),'false')
        await tap(eyes)
        await wait(eyes+'[aria-pressed=true]')
        await page.waitForTimeout(840)
        await capture('07-eyes')
        await wait('#game[data-composed=lamplight]')
        await page.waitForSelector('#toast',{state:'hidden'})
        await capture('07-view')
        assert(await page.locator('#night-hint').evaluate(n=>n.getBoundingClientRect().x>innerWidth*.51))
        assert.equal(await page.getAttribute('#game','data-near'),'lamplight')
        await tap(eyes)
        await wait(eyes+'[aria-pressed=false]')
        await page.waitForTimeout(840)
        await capture('07-shoulder')
        assert.equal((await night()).night.stage,'ashore')
        assert.equal((await night()).night.turn,undefined)
      }
      await tap('#act')
      await wait('.night-question')
    }
    await findDoor()
    assert.equal(await page.locator('[data-turn]:is(button)').count(),4)
    assert.doesNotMatch(await page.innerText('#sheet'),/王子猷|兴尽|何必见戴/)
    await capture('08-choices')
    if(process.env.SWEEP){
      for(const size of process.env.SWEEP.split(' ')){
        const [w,h]=size.split('x').map(Number)
        await page.setViewportSize({width:w,height:h})
        await capture('08-choices-'+size)
      }
      await page.setViewportSize({width,height})
    }
    const paths=(process.env.PATHS||'knock,wait,roam,return').split(',')
    const names={knock:'叩门',wait:'静候',roam:'赏景',return:'回船'}
    for(const [index,choice] of paths.entries()){
      if(process.env.RING&&choice==='knock'){
        assert.equal(mode,'3d')
        await tap('#sheet .close')
        await tap('#door-ring')
        await wait('#ring-study[data-lift]')
        assert.equal((await night()).night.stage,'ashore')
        await tap('#tap-ring')
        await wait('#ring-study[data-grip=struck][data-lift="0.000"]')
        assert.equal((await night()).night.tap,'light')
        await tap('#lower-ring')
      }else await tap('button[data-turn="'+choice+'"]')
      await phase('chosen')
      await settle()
      await page.waitForTimeout(950)
      await capture('09-'+choice)
      if(!index)assert.equal(await page.textContent('#counter'),'0/5')
      assert.equal((await night()).night.turn,choice)
      if(process.env.REFRESH&&!index){
        await page.goto(launch)
        await ready();await phase('chosen')
        if((await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')).saved.river.framed))){
          await wait('#game[data-composed="'+({wait:'lamplight',knock:'lamplight',return:'back-to-boat',roam:'snow-bank'})[choice]+'"]')
        }
        await capture('09-reload')
      }
      await tap('#act')
      await wait('#thought')
      if(trail)await checkReading(page,'read')
      assert.match(await page.innerText('.personal-turn'),new RegExp(names[choice]))
      assert.match(await page.textContent('.night-comparison blockquote'),/吾本乘兴而行，兴尽而返，何必见戴/)
      await page.locator('.night-comparison summary').click()
      assert.match(await page.getAttribute('.night-comparison details a','href'),/KR3l0002_002.txt#L2128-L2133/)
      const link=page.locator('.night-comparison details a')
      await link.scrollIntoViewIfNeeded()
      assert(await link.evaluate(el=>{
        const box=el.getBoundingClientRect()
        return box.height>=44&&el.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2))
      }),'source link is reachable')
      if(!index)await capture('10-source')
      await page.locator('.night-comparison summary').click()
      await page.locator('#sheet').evaluate(el=>el.scrollTop=0)
      await capture('10-'+choice)
      assert.equal(await page.textContent('#counter'),'1/5')
      if(index<paths.length-1){
        await tap('[data-do=night-again]')
        if(!await page.isVisible('.night-question')){
          await phase('ashore');await settle()
          await findDoor()
        }
      }
    }
    if(process.env.CUSTOM){
      await page.fill('#thought','<script>')
      await tap('[data-do=night-bind]')
      await wait('#thought-status:not(:empty)')
      await page.fill('#thought','把雪看完，也是抵达。')
      await tap('[data-do=night-bind]')
    }else await tap('[data-thought="2"]')
    await wait('#game.sailing[data-boat=canal]');await settle()
    if(mode==='map')await hidden('#flat .lamp-mark')
    assert.equal((await night()).phase,'bell')
    assert.equal((await night()).echo.turn,paths.at(-1))
    await capture('11-afloat')
    await journal()
    await wait('.night-imprint')
    assert.match(await page.innerText('.night-imprint'),/王子猷至门而返/)
    if(process.env.CUSTOM)assert.match(await page.innerText('.night-imprint'),/把雪看完/)
    await capture('12-log')
    await tap('#sheet[open] [data-do=follow]')
    await wait('#game[data-boat=bridge]')
    await tap('#act')
    await wait('.night-link')
    await capture('13-bell')
    if(process.env.ECHO){
      await tap('[data-do=audition]')
      await wait('#ear[data-view='+(mode==='map'?'paper':'river')+'] [data-hear=far]')
      if(trail){
        await checkReading(page,'ear')
        await capture('13-start')
      }
      await tap(trail?'[data-hear='+origin+']':'[data-hear=far]')
      assert(await page.isDisabled('[data-keep]'))
      await tap('[data-hear=crossing]')
      await capture('13-water')
      await tap('[data-keep]')
      await wait('.echo-saved')
      assert.equal((await night()).reach,'crossing')
      if(trail)assert.equal((await night()).from,origin)
      assert.equal((await night()).heard,'silent')
      assert(!(await page.isDisabled('[data-choice="1"]')))
      await capture('13-picked')
    }else await tap('[data-do=resonance]')
    await tap('[data-choice="1"]')
    await wait('.story-bottom [data-do=follow]')
    assert.equal((await night()).phase,'catkin')
    await page.goto(launch);await ready()
    await journal()
    assert.equal((await night()).echo.turn,paths.at(-1))
    if(process.env.ECHO)assert.match(await page.textContent('.echo-kept'),/水上/)
    await capture('14-reopen')
    if(process.env.FULL){
      const {verifyEdition}=await import('./press.mjs')
      await tap('#sheet[open] [data-do=follow]')
      await wait('#game[data-scene="snow"][data-near=catkin]')
      await settle()
      await tap('#act')
      if(process.env.ECHO){
        await wait('.tale .night-link')
        assert.match(await page.textContent('.tale .night-link'),/水上/)
        if(trail)await checkReading(page,'wind')
        await capture('14-echo')
      }
      await tap('[data-choice="0"]')
      await tap('#sheet .study-entry[data-study=catkin]')
      await wait('.poetry:not([data-mode=loading])')
      await tap('[data-wind=salt]');assert(await page.isDisabled('[data-wind=write]'))
      await tap('[data-wind=tuft]');await tap('[data-wind=write]')
      let written
      if(trail)written=await writeJourney(page,tap,capture,out,paths.at(-1))
      else{await tap('[data-piece="02"]');await tap('[data-piece="11"]')}
      await tap('[data-wind=save]');await wait('.finished')
      await tap('[data-wind=picture]');await wait('.route-page[data-step=finished]')
      assert.equal((await night()).works[0].memory.turn,paths.at(-1))
      if(written){
        assert.equal((await night()).works[0].verse,written.id)
        assert((await page.innerText('.own-line')).includes(written.text))
      }else assert.equal((await night()).works[0].verse,'line21')
      assert.equal(await page.locator('.route-page .passed').count(),3)
      if(trail){
        const work=(await night()).works[0]
        assert.equal(work.trail,trail)
        if(process.env.ECHO){
          assert.equal(work.from,origin)
          await checkReading(page,'end')
        }
      }
      await capture('15-finished')
      const expected=(await night()).works[0].memory
      await tap('[data-do=edition]');await wait('#edition img')
      const printed=await page.evaluate(()=>globalThis.printed.join(''))
      if(written){
        const layout=await page.evaluate(()=>globalThis.typeset)
        const row=y=>layout.find(([,x,v])=>x===540&&v===y)?.[0]
        const column=x=>layout.filter(([,u])=>u===x).sort((a,b)=>a[2]-b[2]).map(r=>r[0]).join('')
        const credit=(process.env.PICK==='ink'?'玩家自题':'玩家选配')+' · 当代拟句'
        if(row(836)){
          assert.equal(row(836),Array.from(written.text).join(' '))
          assert.equal(row(905),credit)
        }else{
          assert.equal(column(904),written.text)
          assert.equal(column(793),credit.replace(' · ',''))
        }
        assert((await page.getAttribute('#edition img','alt')).includes(written.text))
        assert(printed.includes(process.env.PICK==='ink'?'玩家自题':'玩家选配'))
      }
      for(const phrase of [expected.thought,'我选了'+names[expected.turn],'吾本乘兴而行，兴尽而返，何必见戴？','《世说新语·任诞》','乌篷渡','听雨桥','照雪梅','当代拟句'])
        assert(printed.includes(phrase),phrase)
      if(process.env.ECHO){
        assert.equal((await night()).works[0].reach,'crossing')
        assert(printed.includes('听位 · 水上'))
        assert.match(await page.getAttribute('#edition img','alt'),/听位 · 水上/)
      }
      const struck=process.env.RING&&expected.turn==='knock'
      if(struck){
        assert.equal(expected.tap,'light')
        assert(printed.includes('游戏借景 · 轻叩一声'))
        assert.match(await page.getAttribute('#edition img','alt'),/叩门，轻叩一声/)
      }
      const photo=await page.getAttribute('#keep','href')
      await page.evaluate(()=>globalThis.printed.length=0)
      await tap('.share-thought input')
      await wait('#keep[href]')
      assert.notEqual(await page.getAttribute('#keep','href'),photo)
      assert(!(await page.getAttribute('#edition img','alt')).includes(expected.thought))
      assert(!(await page.evaluate(()=>globalThis.printed.join(''))).includes(expected.thought))
      if(struck){
        assert((await page.evaluate(()=>globalThis.printed.join(''))).includes('游戏借景 · 轻叩一声'))
        assert.match(await page.getAttribute('#edition img','alt'),/叩门，轻叩一声/)
      }
      await capture('16-hidden')
      const privatePrint=await page.getAttribute('#keep','href')
      const receive=page.waitForEvent('download')
      await tap('#keep')
      const hiddenBytes=await readFile(await (await receive).path())
      assert.deepEqual(hiddenBytes,Buffer.from(privatePrint.split(',')[1],'base64'))
      await writeFile(out+'/private.jpg',hiddenBytes)
      const retake=mode==='3d'&&!!process.env.RETAKE
      if(retake){
        await tap('[data-do=reframe]');await wait('#finder:not([hidden])')
        await tap('[data-lens=snap]');await wait('#edition img')
        assert(!await page.isChecked('.share-thought input'))
        assert(!(await page.getAttribute('#edition img','alt')).includes(expected.thought))
        await capture('16-retake')
      }
      await tap('.share-thought input')
      await wait('#keep[href]')
      assert((await page.getAttribute('#edition img','alt')).includes(expected.thought))
      if(!retake)assert.equal(await page.getAttribute('#keep','href'),photo)
      await tap('#edition [data-do=journey]')
      await verifyEdition(page,{mode,tap,out,shot:key=>capture('print-'+key)})
      await journal()
      await tap('#sheet[open] [data-do=follow]')
      await wait('#game[data-scene=river]')
      await journal();await wait('#archive')
      assert.equal((await night()).works[0].memory.turn,expected.turn)
      await tap('#sheet[open] [data-do=edition]')
      await wait('#edition img')
      assert((await page.getAttribute('#edition img','alt')).includes(expected.thought))
      if(written)assert((await page.getAttribute('#edition img','alt')).includes(written.text))
      await capture('17-previous')
      if(trail){
        assert.equal((await night()).trail,undefined)
        assert.equal((await night()).works[0].trail,trail)
      }
    }
    console.log('OK night',mode,paths,'separate memory, verified quotation, bridge, resume')
    assert.deepEqual(errors,[])
  }catch(e){
    console.log('FAIL',errors,await page.locator('#game').evaluate(g=>({...g.dataset,view:g.innerText.slice(0,230)})).catch(()=>null))
    await page.screenshot({path:out+'/failed.jpg',quality:95,timeout:12000}).catch(()=>{})
    throw e
  }
}finally{
  await writeFile(out+'/night.json',JSON.stringify(record,null,2))
  await browser.close();server.close()
}
