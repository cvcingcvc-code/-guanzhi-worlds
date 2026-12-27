import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/meet')
const base=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:base}),browser=await launch()
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const snow=process.env.LAND==='snow',first=snow?'drum':'bell',second=snow?'catkin':'tea'
const mode=process.env.PLAY||'3d',touch=width<=900
const report=[]
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:process.env.ANIMATE?'no-preference':'reduce'})
  const errors=diagnostics(page)
  // Delay the render fences, leaving input and the walk clock on their normal ticks.
  // Model a saturated device without replacing either character or their arrival.
  if(process.env.DEFER)await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype,real=proto.clientWaitSync
    const since=new WeakMap()
    window.waitCount=0
    proto.clientWaitSync=function(sync,...rest){
      const now=performance.now()
      if(!since.has(sync))since.set(sync,now)
      if(now-since.get(sync)<1430){window.waitCount++;return this.TIMEOUT_EXPIRED}
      return real.call(this,sync,...rest)
    }
  })
  const tap=selector=>touch?page.tap(selector):page.click(selector)
  const wait=selector=>page.waitForSelector(selector)
  const hidden=selector=>page.waitForSelector(selector,{state:'hidden'})
  page.setDefaultTimeout(68000)
  async function check(key){
    const result=await page.evaluate(()=>{
      const panel=document.querySelector('dialog[open]')||document.getElementById('game')
      const missed=[],small=[]
      for(const el of panel.querySelectorAll('button:enabled')){
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height||getComputedStyle(el).visibility!=='visible')continue
        const x=r.x+r.width/2,y=r.y+r.height/2,id=el.id||el.dataset.do||el.textContent.trim().slice(0,9)
        const at=document.elementFromPoint(x,y)
        if(el.matches('.meet-guide,#street-call,.sheet-chat button')&&(r.width<44||r.height<44))small.push(id)
        if(el.contains(at)||!at||!at.closest('button'))continue
        missed.push([id,at.closest('button').id||at.closest('button').dataset.do])
      }
      return {w:innerWidth,h:innerHeight,missed,small,over:panel.scrollWidth-panel.clientWidth}
    })
    report.push({key,...result})
    console.log(key,result)
    await page.screenshot({path:out+'/'+key+'.jpg',quality:95})
    assert.deepEqual(result.missed,[])
    assert.deepEqual(result.small,[])
    assert(result.over<=1)
  }
  const gesture=async id=>{
    const note=await page.locator('.first-leg').textContent()
    assert.match(note,/^(先向[东西南北]{1,2} · 全程约 [1-9]\d* 米|就在近旁)$/)
    if(mode==='3d')await wait('#game[data-pointing='+id+']')
    else assert.equal(await page.getAttribute('#game','data-pointing'),null)
    assert.equal(await page.locator('#route').isVisible(),false)
    assert.equal(await page.getAttribute('.talk-actions .primary','data-go'),id)
    report.push({key:'directions-'+id,note})
  }
  const locate=async()=>{
    await tap('#head [data-do=atlas]');await wait('.meet-guide')
    await page.locator('.meet-guide').scrollIntoViewIfNeeded()
  }
  try{
    await page.goto(server.origin+'/?scene='+(snow?'snow':'river')+(mode==='map'?'&mode=map':'')+(process.env.DEFER?'&quality=smooth':'')+(process.env.STOP?'&stop='+process.env.STOP:''))
    await wait('#game[data-view="'+mode+'"]')
    if(process.env.STOP)await wait('#game[data-near="'+process.env.STOP+'"]')
    await hidden('#route')
    if(process.env.FIRST){
      await tap('[data-do=eyes]')
      await wait('[data-do=eyes][aria-pressed=true]')
    }
    const scale=()=>page.getAttribute('#vista','data-zoom')
    const zoom=process.env.MAGNIFY
    if(zoom){
      assert.equal(mode,'3d')
      for(let i=0;i<8;i++)await page.keyboard.press('Equal')
      assert.equal(await scale(),'2.300')
    }
    await check('01-start')
    if(mode==='3d'&&process.env.CANCEL){
      await locate()
      await tap('.meet-guide');await wait('#route')
      await tap('#route')
      await hidden('#route')
      assert(!await page.locator('dialog[open]').count())
      assert(!await page.locator('#lead[data-go=street-call]').count())
    }
    await locate();await check('02-map')
    await tap('.meet-guide')
    if(mode==='3d'){
      await wait('.sheet-chat[open]')
      const snapshot=await page.evaluate(()=>({composed:document.getElementById('game').dataset.composed,walking:!document.getElementById('route').hidden,waits:window.waitCount||0}))
      report.push({key:'settled',...snapshot})
      console.log('chat opens',snapshot)
      assert.equal(snapshot.composed,'street-call')
      assert.equal(snapshot.walking,false)
      if(process.env.DEFER)assert(snapshot.waits>0)
      await wait('#game[data-composed=street-call]')
    }
    await wait('.sheet-chat[open]')
    const title=await page.locator('.sheet-chat').textContent()
    assert(title.includes('虚构人物')&&title.includes(snow?'扫雪人':'送伞人'))
    if(mode==='map')assert(title.includes('纸上相逢'))
    await check('03-talk')
    await tap('[data-ask='+first+']')
    await gesture(first)
    await check('04-'+first)
    assert((await page.locator('.said').textContent()).includes(snow?'渑池':'桥'))
    if(process.env.SWEEP){
      for(const size of process.env.SWEEP.split(' ')){
        const [width,height]=size.split('x').map(Number)
        await page.setViewportSize({width,height})
        await check('panel-'+size)
      }
      await page.setViewportSize({width,height})
    }
    await tap('[data-do=chat]')
    await tap('[data-ask='+second+']')
    await gesture(second)
    await check('05-'+second)
    assert((await page.locator('.said').textContent()).includes(snow?'梅':'水'))
    if(mode==='3d'&&process.env.REPEAT){
      await tap('dialog[open] .close')
      await wait('#street-call')
      assert.equal(await page.getAttribute('#game','data-pointing'),null)
      if(zoom){
        assert.equal(await scale(),'2.300')
        assert.equal(await page.getAttribute('[data-do=eyes]','aria-pressed'),process.env.FIRST?'true':'false')
      }
      await check('06-street')
      if(process.env.RECALL)for(const size of process.env.RECALL.split(' ')){
        const [w,h]=size.split('x').map(Number)
        await page.setViewportSize({width:w,height:h})
        await wait('#street-call')
        await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
        await check('call-'+size)
        const action=page.locator('#street-call')
        assert(await action.isVisible())
        assert(await action.evaluate(button=>{
          const r=button.getBoundingClientRect()
          return button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
        }),'ask again '+size)
      }
      await page.setViewportSize({width,height})
      await tap('#street-call')
      await wait('.sheet-chat[open]')
      await wait('#game[data-composed=street-call]')
      await hidden('#route')
      await tap('[data-ask='+second+']')
    }
    const target=process.env.DEST||second
    if(target===first){await tap('[data-do=chat]');await tap('[data-ask='+first+']')}
    await tap('[data-go='+target+'].primary')
    await hidden('#route')
    await wait('#game[data-near='+target+']')
    if(mode==='3d')await wait('#game[data-composed='+target+']')
    assert.equal(await page.getAttribute('#game','data-pointing'),null)
    if(zoom)assert.equal(await scale(),'2.300')
    await check('07-arrive')
    await tap('#act')
    await wait('.sheet-story[open]')
    await check('08-story')
    assert.deepEqual(errors,[])
    console.log('OK directions, independent roles, choice, arrival',mode)
  }catch(e){await page.screenshot({path:out+'/failure.jpg'});console.log(errors);throw e}
  finally{await writeFile(out+'/meet.json',JSON.stringify(report))}
}finally{await browser.close();server.close()}
