// Stress reflow with larger glyphs in Chromium, not an OS text-size setting.
import {chromium} from 'playwright'
import {local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/type-size')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']})
const failures=[]
let n=0
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(16000)
  const errors=diagnostics(page),tap=s=>page.tap(s)
  await page.addInitScript(()=>localStorage.setItem('guanzhi.walk.v1',JSON.stringify({found:['letter'],saved:{}})))
  await page.goto(server.origin+'/?scene=snow&mode=map')
  await page.waitForSelector('#game[data-view=map]')
  await tap('#book');await tap('[data-review=letter]');await tap('[data-object=letter]')
  await tap('[data-angle="1"]')
  async function stress(target,caption){
    for(const [width,height] of [[390,844],[844,390],[568,320],[360,740]]){
      await page.setViewportSize({width,height})
      const issue=await page.evaluate(async target=>{
        const dialog=document.querySelector('#sheet')
        const nodes=[...document.querySelectorAll(target+' :is(p,h2,h3,small,button,summary,.leaf-words)')]
        for(const el of nodes)el.style.removeProperty('font-size')
        const px=nodes.map(el=>parseFloat(getComputedStyle(el).fontSize))
        nodes.forEach((el,i)=>el.style.fontSize=px[i]*1.2+'px')
        dialog.scrollTop=0
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
        const word=document.querySelector('.leaf-words')
        const m={overflow:Math.max(0,dialog.scrollWidth-dialog.clientWidth)}
        if(word){
          const range=document.createRange()
          range.selectNodeContents(word)
          const r=range.getBoundingClientRect(),b=document.querySelector('.roll').getBoundingClientRect()
          m.edge=Math.min(r.top-b.top,b.bottom-r.bottom,r.left-b.left,b.right-r.right)
        }
        return m
      },target)
      n++
      if(issue.overflow||issue.edge<-.5)failures.push({width,caption,...issue})
      if(caption==='desk'||caption==='part1')await page.screenshot({path:out+'/'+caption+'-'+width+'.jpg',quality:93})
    }
  }
  await stress('.object-page','desk')
  await tap('[data-unroll]')
  for(let i=0;i<3;i++){
    await tap('[data-strip="'+i+'"]')
    await stress('.petition','part'+i)
  }
  await tap('[data-advance]')
  await page.waitForSelector('[data-unroll]')
  assert.equal(await page.getAttribute('[data-angle="1"]','aria-pressed'),'true')
  await tap('.object-page .primary')
  await page.waitForSelector('#sheet .tale')
  console.log('Reading at 120 percent',{n,failures})
  assert.deepEqual(failures,[])
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
