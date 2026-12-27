import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/crossing')
const width=Number(process.env.WIDTH)||390,height=Number(process.env.HEIGHT)||844
const flat=process.env.PLAY==='map',touch=width<=900
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
try{
  await mkdir(out,{recursive:true})
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(45000)
  const since=Date.now()
  const press=sel=>touch?page.tap(sel):page.click(sel)
  const wait=sel=>page.waitForSelector(sel)
  const shot=async(name)=>{
    await page.screenshot({path:out+'/'+name+'.jpg',quality:91})
    if(name!=='invitation'){
      const issues=await page.evaluate(()=>{
        const all=Array.from(document.querySelectorAll('#stick,.quick button,#head button,.beacon,#voyage,#route'))
          .filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility==='visible')
          .map(b=>({name:b.id||b.title||b.className,box:b.getBoundingClientRect()}))
        const fails=[]
        for(let i=0;i<all.length;i++){
          const {name,box:r}=all[i]
          if(r.left<-.25||r.right>innerWidth+.25||r.top<-.25||r.bottom>innerHeight+.25)fails.push(name+' outside')
          if(name==='stick'&&r.width<Math.min(90,innerWidth*.25))fails.push(name+' squeezed '+r.width)
          for(const other of all.slice(i+1)){
            const s=other.box
            if(Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1&&Math.min(r.right,s.right)-Math.max(r.left,s.left)>1)
              fails.push(name+' overlaps '+other.name)
          }
        }
        return fails
      })
      assert.deepEqual(issues,[],name+' HUD '+issues)
    }
    console.log(width,name,Math.round((Date.now()-since)*.001)+'s')
  }
  const sailing=state=>wait('#game.sailing[data-boat="'+state+'"]')
  await page.goto(server.origin+'/?scene=river'+(flat?'&mode=map':''))
  await wait('#game[data-view="'+(flat?'map':'3d')+'"]')
  await shot('shore')
  await press('#act');await press('[data-choice="1"]')
  await shot('invitation')
  await press('#sheet [data-do=board]')
  await sailing('boat');await shot('aboard')
  await press('#act');await sailing('auto')
  await shot('underway')
  await press('#route')
  await page.waitForSelector('#route',{state:'hidden'})
  if(!flat){
    await press('[data-do=eyes]')
    await wait('[data-do=eyes][aria-pressed=true]')
    await shot('head')
    await press('[data-do=eyes]')
  }
  // On a slow GPU the boat can already be in range when the player stops it.
  if(await page.locator('#act').getAttribute('data-label')!=='听钟')await press('#act')
  await sailing('bridge')
  await page.waitForSelector('#sheet',{state:'hidden'})
  await page.waitForTimeout(1650)
  await shot('bell')
  if(!flat)await press('[data-pin=bell]')
  else await press('#act')
  assert.equal(await page.textContent('#heading'),'钟声过水')
  assert.match(await page.textContent('#sheet .prose'),/橹/)
  await press('#sheet [data-do=listen]')
  await page.locator('.listen.struck').waitFor()
  assert.equal(await page.getAttribute('#head [data-do=sound]','aria-pressed'),'false')
  await shot('poem')
  await press('[data-choice="2"]')
  await press('#sheet [data-do=next]')
  await sailing('canal');await shot('north')
  await press('#act')
  await wait('#game:not(.sailing)[data-near=canal]')
  await press('#act');await press('[data-choice="1"]')
  assert.equal(await page.textContent('#counter'),'3/5')
  await press('#sheet [data-do=board]')
  await sailing('canal')
  await press('#act')
  await sailing('auto')
  await press('#board')
  await page.waitForSelector('#route',{state:'hidden'})
  await page.waitForSelector('#game.sailing')
  await press('[data-do=atlas]')
  await press('#sheet .map-row[data-go=tea]')
  await wait('#game:not(.sailing)[data-near=tea]')
  await shot('back')
  await press('#act')
  assert.equal(await page.textContent('#heading'),'一盏茶的三沸')
  await press('#sheet .close')
  await page.reload();await wait('#game[data-near=tea]')
  assert.equal(await page.textContent('#counter'),'3/5')
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status===404))
  console.log('OK',flat?'map':'3d','sail, stop, bell, disembark, reverse, dock transfer, reload')
}finally{await browser.close();server.close()}
