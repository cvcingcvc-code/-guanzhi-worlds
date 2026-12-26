import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/graph')
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320').split(' ').map(s=>s.split('x').map(Number))
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),results=[],bad=[],external=[]
await mkdir(out,{recursive:true})
try{
  for(const [width,height] of sizes){
    const touch=width<=900
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
    const fn=touch?'tap':'click',tap=s=>page.locator(s)[fn]()
    const errors=diagnostics(page)
    page.setDefaultTimeout(12000)
    page.on('request',r=>{if(!r.url().startsWith(server.origin+'/'))external.push(r.url())})
    async function capture(state,shot=true){
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(done)))
      const record=await page.evaluate(()=>{
        const visible=s=>[...document.querySelectorAll(s)].filter(b=>b.offsetHeight)
        const nodes=visible('.pivot,.node').map(b=>b.getBoundingClientRect())
        let overlap=0
        for(const [i,a] of nodes.entries())for(const b of nodes.slice(i+1)){
          if(Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top))overlap++
        }
        const short=visible('a,button,summary,select,input').filter(b=>b.getBoundingClientRect().height<43.9).map(b=>b.id||b.tagName+' '+b.textContent.trim().slice(0,12))
        return {wide:document.documentElement.scrollWidth>innerWidth+1,clips:visible('body,article,button,details[open],dialog[open],.pivot,.top,#graph,.record,#entry,main').filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.className||b.tagName),short,overlap}
      })
      if(shot)await page.screenshot({path:out+'/'+width+'-'+state+'.jpg',quality:93})
      const item={width,height,state,...record}
      results.push(item)
      if(record.wide||record.clips.length||record.short.length||record.overlap)bad.push(item)
    }
    await page.goto(server.origin+'/graph.html')
    await page.waitForSelector('button[data-axis]')
    await capture('open')
    await tap('[data-axis="person"]')
    assert.match(await page.locator('.lonely').innerText(),/只连/)
    await page.getByRole('button',{name:/汉文帝/})[fn]()
    assert.equal(await page.locator('.rows button').count(),2)
    await capture('people')
    await tap('[data-item="law"]')
    await tap('#search')
    await page.selectOption('select','person')
    await page.fill('input','范钦')
    await capture('search')
    await tap('[data-item="fan.letter"]')
    assert.match(await page.locator('.chips button[aria-pressed=true]').innerText(),/范钦/)
    await tap('[data-axis="object"]')
    await page.getByRole('button',{name:/回信/})[fn]()
    assert.equal(await page.locator('.rows button').count(),1)
    await capture('letter')
    await tap('[data-item="fan.link"]')
    if(touch)await tap('#view')
    await tap('#en')
    assert.match(await page.locator('.action .primary').getAttribute('href'),/fan.link.*lang=en/)
    await capture('english')
    await tap('.action .primary')
    await page.waitForSelector('#question')
    assert.equal(await page.locator('html').getAttribute('lang'),'en')
    await page.goBack()
    await page.waitForSelector('#search')
    await page.goBack()
    await page.waitForSelector('button[data-axis="object"][aria-pressed=true]')
    assert.match(await page.locator('.chips button[aria-pressed=true]').innerText(),/回信/)
    await tap('#search')
    await page.selectOption('select','place')
    await page.fill('input','<svg onload=alert(1)>')
    assert.match(await page.locator('#total').innerText(),/没有/)
    await page.fill('input','渑池')
    await page.keyboard.press('Enter')
    await page.waitForSelector('#graph h2:has-text("一声缶")')
    await page.addStyleTag({content:':root{font-size:150% !important}'})
    await capture('large',width===360||width===1280)
    await tap('#search')
    await capture('large-search',false)
    await tap('#cancel')
    assert.deepEqual(errors,[])
    await page.close()
    console.log('OK graph person, object, sources, back, search and controls',width)
  }
  assert.deepEqual(external,[])
  await writeFile(out+'/graph.json',JSON.stringify({results,bad}))
  if(bad.length)console.log('Layout issues',bad.slice(0,8))
  assert.equal(bad.length,0)
}finally{await browser.close();server.close()}
