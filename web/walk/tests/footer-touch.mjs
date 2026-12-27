// Measure primary actions during an actual run. The scene starts at the
// wharf. Only use real controls to enter a story and return to it.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/footer-touch')
const sizes=(process.env.SIZES||'960x540 877x536 1024x500 1280x521 1024x541 1440x900 1920x1080 1280x800 877x620 876x490 844x390 768x1024 568x320 390x844 360x740 320x568').split(' ').map(s=>s.split('x').map(Number))
const mode=process.env.PLAY||'3d'
const touch=!!process.env.TOUCH
const server=await local({directory:resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))})
const browser=await launch(),faults=[],items=[]
const [width,height]=sizes[0]
const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:process.env.ANIMATE?'no-preference':'reduce'})
const errors=diagnostics(page)
page.setDefaultTimeout(35000)
const hit=sel=>touch?page.tap(sel):page.click(sel)
const capture=key=>page.screenshot({path:out+'/'+key+'.jpg',quality:94})
await mkdir(out,{recursive:true})
async function inspect(step,w,h){
  const name=step+'-'+w+'x'+h
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const view=await page.evaluate(()=>{
    const info=[],problems=[]
    const visible=[]
    for(const b of document.querySelectorAll('#footer button,#stick,#tips')){
      const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!r.width||!r.height||getComputedStyle(b).visibility==='hidden'||!+getComputedStyle(b).opacity)continue
      const key=b.id||b.dataset.do
      if(key!=='tips'){
        if(r.width<43.9||r.height<43.9)problems.push([key,'small'])
        if(!b.contains(document.elementFromPoint(x,y)))problems.push([key,'covered'])
      }
      if(r.x<-.5||r.right>innerWidth+.5||r.y<-.5||r.bottom>innerHeight+.5)problems.push([key,'outside'])
      for(const [k,old] of visible)if(r.left<old.right-.5&&r.right>old.left+.5&&r.top<old.bottom-.5&&r.bottom>old.top+.5)
        problems.push([key,k,'overlap'])
      if(key!=='tips')for(const [k,old] of visible){
        if(k!=='tips'&&Math.max(old.left-r.right,r.left-old.right,old.top-r.bottom,r.top-old.bottom)<3.9)
          problems.push([key,k,'adjacent'])
      }
      visible.push([key,r])
      const span=b.querySelector('span')
      if(span&&['act','board','perform'].includes(key)){
        const range=document.createRange();range.selectNodeContents(span)
        if(range.getClientRects().length>1)problems.push([key,'wrapped',span.textContent])
      }
      info.push([key,...[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10)])
    }
    const act=document.querySelector('#act')
    return {problems,info,action:act.innerText,layout:getComputedStyle(act).flexDirection}
  })
  if(view.problems.length)faults.push({name,problems:view.problems})
  await capture(name)
  items.push({name,...view})
  assert(view.info.some(x=>x[0]==='act'))
}
try{
  await page.goto(server.origin+'/?light=dusk&quality=fine'+(mode==='map'?'&mode=map':''))
  await page.waitForSelector('#game[data-near=boat][data-view="'+mode+'"]')
  for(const [w,h] of sizes){
    await page.setViewportSize({width:w,height:h})
    await inspect('home',w,h)
    await hit('#act')
    await page.waitForSelector('.tale')
    await hit('#sheet .close')
    await page.waitForSelector('#sheet',{state:'hidden'})
  }
  await page.setViewportSize({width,height})
  if(mode==='3d'){
    await hit('[data-do="eyes"]')
    await page.waitForSelector('#footer [data-do=eyes][aria-pressed=true]')
    await hit('[data-do="eyes"]')
    await page.waitForSelector('#footer [data-do=eyes][aria-pressed=false]')
  }
  await hit('#board')
  await page.waitForSelector('#game.sailing[data-boat=boat]')
  await page.waitForSelector('#passage',{state:'hidden'})
  for(const [w,h] of sizes){
    await page.setViewportSize({width:w,height:h})
    await inspect('afloat',w,h)
  }
  if(mode==='3d'){
    await hit('[data-do="eyes"]')
    await page.waitForSelector('#footer [data-do=eyes][aria-pressed=true]')
    await hit('[data-do="eyes"]')
    await page.waitForSelector('#footer [data-do=eyes][aria-pressed=false]')
  }
  await hit('#act')
  await page.waitForSelector('#game[data-boat=auto]')
  await hit('#act')
  await page.waitForSelector('#game.sailing:not([data-boat=auto])')
  console.log(items.length,'measurements',faults.length,'with issues')
  assert.deepEqual(errors,[])
  assert.deepEqual(faults,[])
}finally{
  await writeFile(out+'/actions.json',JSON.stringify({mode,touch,items,faults,errors},null,2)+'\n')
  await browser.close();server.close()
}
