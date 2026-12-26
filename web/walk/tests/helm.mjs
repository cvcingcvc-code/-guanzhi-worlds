import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/helm')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const flat=process.env.PLAY==='map'
const mode=flat?'map':'3d'
// The game is controlled through visible inputs. Read position only from the public map.
async function run(touch){
  const width=touch?390:1000,height=touch?844:660
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const errors=diagnostics(page)
  page.setDefaultTimeout(55000)
  const press=s=>touch?page.tap(s):page.click(s)
  const act=(id,key)=>touch?press(id):page.keyboard.press(key)
  const wait=s=>page.waitForSelector(s)
  const snapshot=async name=>page.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:94})
  const pose=async()=>{
    await act('#head [data-do=atlas]','m')
    await wait('#sheet .map-boat')
    const pos=await page.locator('#sheet .map-boat').getAttribute('transform')
    const yaw=await page.locator('#sheet .walker').evaluate(el=>el.style.transform)
    const parts=pos.match(/translate\(([\d.]+) ([\d.]+)\)/)
    await press('#sheet .close')
    return {x:Number(parts[1]),z:Number(parts[2]),yaw:Number(yaw.match(/rotate\(([-.\d]+)rad/)[1])}
  }
  const session=await page.context().newCDPSession(page)
  const point=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function row(ms,right,look=false){
    if(touch){
      const {x,y,width,height}=await page.locator('#stick').boundingBox()
      const a={id:1,x:x+width/2,y:y+height/2}
      const b={...a,x:a.x+right*17,y:a.y-30}
      const c={id:2,x:310,y:488}
      await point('touchStart',a)
      await point('touchMove',b)
      if(look&&!flat){
        await point('touchStart',b,c)
        await point('touchMove',b,{...c,x:232,y:507})
      }
      await page.waitForTimeout(ms)
      await point('touchEnd')
    }else{
      const keys=['w',...right?['d']:[],...look&&!flat?['r']:[]]
      for(const k of keys)await page.keyboard.down(k)
      await page.waitForTimeout(ms)
      for(const k of keys.reverse())await page.keyboard.up(k)
    }
  }
  try{
    await page.goto(server.origin+'/?scene=river'+(flat?'&mode=map':''))
    await wait('#game[data-view="'+mode+'"][data-near=boat]')
    await act('#board','b')
    await wait('.sailing[data-boat=boat]')
    const landing=await pose()
    await row(1170,1,true)
    await wait('.sailing[data-boat=afloat],.sailing[data-boat=bridge]')
    await page.waitForTimeout(750)
    const advanced=await pose()
    console.log(width,'move',landing,advanced)
    assert(advanced.z<landing.z-3)
    assert(advanced.x>landing.x+1)
    if(!flat)assert(Math.abs(advanced.yaw)>.23)
    await snapshot('steer')
    await act('#board','b')
    await row(630,0)
    await page.waitForTimeout(720)
    const turned=await pose()
    console.log(width,'turn',turned)
    assert(turned.z>advanced.z+1)
    // Start a fresh outward crossing. Switch view and interrupt with manual input.
    await press('#head [data-do=options]');await press('#sheet [data-do=home]')
    await wait('#game:not(.sailing)[data-near=boat]')
    await act('#board','b');await wait('.sailing[data-boat=boat]')
    if(!flat){await act('#footer [data-do=eyes]','v');await wait('#footer [aria-pressed=true]')}
    await act('#act','e');await wait('.sailing[data-boat=auto]')
    await page.evaluate(touch=>{
      const name=touch?'pointermove':'keydown'
      const observe=e=>{
        if(touch&&!e.target.closest('#stick'))return
        window.removeEventListener(name,observe)
        window.stopState={
          hidden:document.querySelector('#route').hidden,
          automatic:document.querySelector('#game').dataset.boat==='auto',
          text:document.querySelector('#act span').textContent
        }
      }
      window.addEventListener(name,observe)
    },touch)
    await row(680,-1)
    const state=await page.evaluate(()=>window.stopState)
    console.log(width,'input edge',state)
    assert(state?.hidden&&!state.automatic&&state.text!=='停舟')
    await page.waitForSelector('#route',{state:'hidden'})
    await wait('.sailing[data-boat=afloat],.sailing[data-boat=bridge]')
    if(flat){
      await press('#flat [data-go=boat]')
      await wait('#game:not(.sailing)[data-near=boat]')
      await page.waitForSelector('#sheet',{state:'hidden'})
      await act('#board','b')
    }else{
      await press('#head [data-do=options]')
      await press('#sheet [data-do=flat]')
      await wait('#game.sailing[data-view=map]')
      await press('#head [data-do=options]')
      await press('#sheet [data-do=three]')
      await wait('#game.sailing[data-view="3d"]')
      await wait('#footer [aria-pressed=true]')
    }
    await press('#head [data-do=worlds]');await press('[data-land=snow]')
    await wait('#game:not(.sailing)[data-view="'+mode+'"][data-near=law]')
    await act('#head [data-do=atlas]','m')
    await press('#sheet .map-row[data-go=drum]')
    await wait('#game[data-near=drum]')
    await act('#act','e')
    await wait('#sheet .listen')
    assert.match(await page.textContent('#heading'),/一声缶/)
    await snapshot('vessel')
    await press('#sheet .listen')
    await page.waitForFunction(()=>document.querySelector('#sheet .listen small')?.textContent==='再听一次')
    assert.equal(await page.getAttribute('#head [data-do=sound]','aria-pressed'),'false')
    await press('[data-choice="1"]');await press('#sheet .close')
    await press('#head [data-do=worlds]');await press('[data-land=river]')
    await wait('#game:not(.sailing)[data-view="'+mode+'"][data-near=boat]')
    assert.equal(await page.textContent('#counter'),'0/5')
    assert.deepEqual(errors,[])
    assert(!server.requests.some(r=>r.status===404))
    console.log('OK',mode,width,flat?'row, reverse, interrupt, transfer, one-shot, return':'row, look, reverse, interrupt, transfer, one-shot, return')
  }finally{await page.close()}
}
try{
  if(process.env.TOUCH!=='0')await run(true)
  if(process.env.TOUCH!=='1')await run(false)
}finally{await browser.close();server.close()}
