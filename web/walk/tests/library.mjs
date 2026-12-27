import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/library')
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320').split(' ').map(s=>s.split('x').map(Number))
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),results=[],bad=[],external=[]
await mkdir(out,{recursive:true})
try{
  for(const [width,height] of sizes){
    const touch=width<900
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
    const fn=touch?'tap':'click',tap=s=>page.locator(s)[fn]()
    const errors=diagnostics(page)
    page.setDefaultTimeout(12000)
    page.on('request',r=>{if(!r.url().startsWith(server.origin+'/'))external.push(r.url())})
    async function capture(state,shot=true){
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(done)))
      const record=await page.evaluate(()=>{
        const targets=[...document.querySelectorAll('button,summary,input,a')].filter(b=>b.offsetHeight&&b.getBoundingClientRect().height<43.9)
        return {wide:document.documentElement.scrollWidth>innerWidth+1,clips:[...document.querySelectorAll('body,article,button,details[open],dialog[open],.group,footer,main')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.className||b.tagName),
          short:targets.map(b=>b.id||b.tagName+' '+b.textContent.trim().slice(0,12)),arrows:[...document.querySelectorAll('footer .arrow svg')].filter(b=>b.getBoundingClientRect().width>0).length}
      })
      if(shot)await page.screenshot({path:out+'/'+width+'-'+state+'.jpg',quality:93})
      const item={width,height,state,...record}
      results.push(item)
      if(record.wide||record.clips.length||record.short.length||record.arrows!==2)bad.push(item)
    }
    await page.goto(server.origin+'/library.html')
    await page.waitForSelector('button[data-word="0"]')
    await capture('open')
    await tap('button[data-word="2"]')
    assert.match(await page.locator('#response').textContent(),/再看/)
    await tap('button[data-word="0"]')
    await page.waitForSelector('#explain[open]')
    await capture('circle')
    await page.locator('.peer').scrollIntoViewIfNeeded()
    await capture('compare')
    await tap('.open-peer')
    assert.match(page.url(),/fan.rubbings/)
    await tap('#lang')
    await capture('english')
    if(touch)await tap('#all')
    await page.fill('input','王世贞')
    await capture('search')
    await tap('button[data-page="5"]')
    await tap('button[data-word="3"]')
    await page.waitForSelector('#explain[open]')
    await tap('.open-peer')
    assert.match(page.url(),/fan.link/)
    await page.reload()
    await page.waitForSelector('#question')
    assert.equal(await page.locator('html').getAttribute('lang'),'en')
    await tap('#lang')
    await page.addStyleTag({content:':root{font-size:150% !important}'})
    await capture('large',width===360||width===1280)
    await tap('footer button:last-child')
    await capture('next',false)
    await tap('footer button:first-child')
    assert.match(page.url(),/fan.link/)
    assert.deepEqual(errors,[])
    await page.close()
    console.log('OK point, compare, search, cross-check, language, reload, large text',width)
  }
  assert.deepEqual(external,[])
  await writeFile(out+'/library.json',JSON.stringify({results,bad}))
  if(bad.length)console.log('Layout issues',bad.slice(0,8))
  assert.equal(bad.length,0)
}finally{await browser.close();server.close()}
