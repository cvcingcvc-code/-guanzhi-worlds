import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/links')
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const catalogue=await build({entryPoints:[dir+'archive/knowledge.ts'],bundle:true,format:'esm',write:false})
const {knowledge}=await import('data:text/javascript;base64,'+Buffer.from(catalogue.outputFiles[0].contents).toString('base64'))
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),report=[],faults=[],external=[]
const sizes=(process.env.SIZES||'390x844 1280x800 360x740 568x320 768x1024').split(' ')
const [width,height]=sizes[0].split('x').map(Number)
const touch=width<900
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
const origin=server.origin,go=code=>page.goto(origin+'/graph.html?entry='+code+'&lang=en&mode=map')
const shot=s=>page.screenshot({path:out+'/'+s+'.jpg',quality:94})
const lang=()=>page.getAttribute('html','lang')
const value=s=>page.innerText(s)
page.setDefaultTimeout(12000)
page.on('request',req=>{if(!req.url().startsWith(origin+'/'))external.push(req.url())})
await mkdir(out,{recursive:true})
async function inspect(label,capture=false){
  await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  })
  const r=await page.evaluate(()=>{
    const active=document.querySelector('dialog[open]')||document
    const seen=q=>Array.from(active.querySelectorAll(q)).filter(e=>e.offsetHeight&&getComputedStyle(e).visibility!=='hidden')
    const clipped=[],small=[],blocked=[],collisions=[]
    const key=e=>e.id||e.dataset.axis||e.textContent.trim().slice(0,14)
    for(const v of seen('#graph,.pivot,button,summary,input,a,select,h1,h2,h3,.task,.action,.top,.record,dialog[open],.inner')){
      const b=v.getBoundingClientRect()
      if(b.left<-1||b.right>innerWidth+1||(v.clientWidth&&v.scrollWidth>v.clientWidth+1))clipped.push([key(v),v.scrollWidth-v.clientWidth])
      if(v instanceof HTMLInputElement&&!v.value&&v.placeholder){
        const metric=document.createElement('canvas').getContext('2d'),style=getComputedStyle(v,'::placeholder')
        metric.font=style.font||style.fontSize+' '+style.fontFamily
        const pad=getComputedStyle(v),usable=v.clientWidth-parseFloat(pad.paddingLeft)-parseFloat(pad.paddingRight)
        if(metric.measureText(v.placeholder).width>usable)clipped.push(['placeholder',Math.floor(usable)])
      }
      if(!v.matches('button,a,summary,input,select'))continue
      if(b.width<43.9||b.height<43.9)small.push(key(v))
      if(b.top>=0&&b.bottom<=innerHeight&&!v.closest('#results')){
        const target=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)
        if(!v.contains(target))blocked.push([key(v),target?.tagName])
      }
    }
    const blocks=seen('.node,.pivot,#search,.top h1,#stats')
    for(const [i,v] of blocks.entries())for(const w of blocks.slice(i+1)){
      const a=v.getBoundingClientRect(),b=w.getBoundingClientRect()
      if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)
        collisions.push([key(v),key(w)])
    }
    return {width:innerWidth,height:innerHeight,wide:document.documentElement.scrollWidth>innerWidth+1,
      clipped,small,blocked,collisions}
  })
  report.push({label,...r})
  const bad=r.wide||[r.clipped,r.small,r.blocked,r.collisions].some(a=>a.length)
  if(bad)faults.push(report.at(-1))
  if(capture||bad&&faults.length<5)await shot(label+'-'+r.width+'x'+r.height)
}
try{
  const secret='An English guide to tea for international guests'
  await page.goto(origin+'/guide.html?lang=en&mode=map')
  await page.fill('#note',secret)
  await tap('#send');await tap('[data-confirm]')
  await tap('.source summary')
  const quote=await page.textContent('blockquote')
  const ref=await page.getAttribute('.source a','href')
  await tap('.source a:last-child')
  await page.waitForSelector('#graph .node')
  assert.equal(await lang(),'en')
  assert.equal(await value('#graph h2'),'The three boils of tea')
  assert.equal(await page.textContent('blockquote'),quote)
  assert.equal(await page.getAttribute('.refs a','href'),ref)
  assert.equal(await page.getAttribute('.action .primary','href'),'./?story=tea&lang=en&mode=map')
  assert(!decodeURIComponent(page.url()).includes(secret))
  await inspect('from-tea',true)
  await tap('[data-axis=theme]')
  assert.match(await value('.chips'),/Noticing details/)
  assert.match(await value('.explanation'),/readers today/)
  await tap('#lang');assert.equal(await lang(),'zh-Hans')
  assert.match(await value('.chips'),/看见细微/)
  await tap('#lang');assert.equal(await lang(),'en')
  await tap('#search')
  await page.selectOption('select','object')
  await page.fill('input','Kettle')
  assert.equal(await value('#total'),'1 match · Choose a text to see links')
  await inspect('lookup',true)
  await page.keyboard.press('Enter')
  await page.waitForSelector('.node[data-axis=object][aria-pressed=true]')
  assert.match(await value('.chips [aria-pressed=true]'),/Kettle/)
  await tap('#search')
  await page.selectOption('select','place')
  await page.fill('input','Wenyuan Ge')
  assert.equal(await page.locator('#results button').count(),2)
  await inspect('wenyuan',true)
  await page.fill('input','Wenyuan Ge (源)')
  await tap('#results [data-item="fan.wenyuan"]')
  assert.match(await value('.chips [aria-pressed=true]'),/源/)
  await page.locator('.chips button').filter({hasText:'淵'}).click()
  assert.match(await value('.lonely'),/Only this text/)
  assert((await page.getAttribute('.action .primary','href')).endsWith('lang=en'))
  await inspect('names',true)
  await page.goBack()
  await page.waitForSelector('.node[data-axis=object][aria-pressed=true]')
  assert.equal(await lang(),'en')
  assert.match(await value('.chips [aria-pressed=true]'),/Kettle/)
  await page.goForward()
  assert.match(await value('.chips [aria-pressed=true]'),/淵/)
  await tap('#search')
  await page.fill('input','<script>alert(1)</script>')
  assert.match(await value('#total'),/No matches/)
  assert.equal(await page.locator('#results *').count(),0)
  await page.keyboard.press('Escape')
  await go('not-in-source')
  await page.waitForSelector('.node')
  assert.match(await value('#message'),/unavailable/)
  await tap('#lang');assert.equal(await lang(),'zh-Hans')
  await tap('#lang')
  for(const item of knowledge){
    await go(item.id)
    await page.waitForSelector('#graph .node')
    assert.equal(await value('#graph h2'),item.en.name)
    assert.equal(await page.locator('#graph .node').count(),6)
    assert.equal(await page.textContent('blockquote'),item.source.quote)
    assert.equal(await page.getAttribute('.refs a','href'),item.source.links[0])
    assert.equal(await page.getAttribute('#home','href'),'./?mode=map')
    assert.match(await value('.task'),/Fictional setting/)
    for(const size of sizes){
      const [w,h]=size.split('x').map(Number)
      await page.setViewportSize({width:w,height:h})
      await inspect(item.id,['fan.gossip','tea'].includes(item.id))
    }
    if(item.id==='fan.gossip'||item.id==='fan.wenyuan'){
      await page.addStyleTag({content:':root{font-size:150%!important}'})
      await page.setViewportSize({width:360,height:740})
      await inspect(item.id+'-large',true)
      await tap('#search')
      await inspect(item.id+'-dialog',true)
      await tap('#cancel')
    }
  }
  await page.setViewportSize({width,height})
  await go('tea')
  await tap(touch?'#quick .primary':'.action .primary')
  await page.waitForSelector('#game[data-view=map][data-near=tea]')
  await page.waitForSelector('.tale[lang=en] .choices')
  assert.equal(await value('#heading'),'The three boils of tea')
  await tap('[data-choice="0"]')
  await page.waitForSelector('.tale[lang=en] .verdict')
  assert.equal(await page.getAttribute('#sheet details a','href'),ref)
  await shot('arrived')
  assert.deepEqual(external,[])
  assert.deepEqual(errors,[])
  console.log('Checked',report.length,'layouts for',knowledge.length,'entries, search, language, history, original reference in game')
  assert.deepEqual(faults.slice(0,3),[])
}catch(error){
  await shot('failed')
  throw error
}finally{
  await writeFile(out+'/links.json',JSON.stringify({report,faults}))
  await browser.close();server.close()
}
