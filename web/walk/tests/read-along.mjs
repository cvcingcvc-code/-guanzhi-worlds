import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/read-along')
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const dir=fileURLToPath(new URL('../src/',import.meta.url))
const code=await build({stdin:{contents:'export * from "./stories";export * from "./archive/game-texts";export * from "./archive/story-questions"',resolveDir:dir},bundle:true,format:'esm',write:false})
const {stories,gameTexts,questions}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))
const solution={boat:1,tea:0,bell:1,canal:0,rice:1,law:0,drum:1,terrace:0,letter:1,catkin:0}
const labels={boat:'turned around',tea:'string of pearls',bell:'reaches',canal:'Huai',rice:'nothing in return',law:'under the law',drum:'record the strike',terrace:'ten households',letter:'whole again',catkin:'Willow fluff'}
for(const [k,item] of Object.entries(stories)){
  assert.equal(item.key,solution[k])
  assert(questions[k].answers[item.key].includes(labels[k]))
  assert(!questions[k].scene.includes(labels[k]))
}
const chunks=(await readdir(directory)).filter(name=>/^chunk-.+\.js$/.test(name))
const needed=[]
for(const file of chunks)if((await readFile(resolve(directory,file),'utf8')).includes('Tiying followed'))needed.push('/'+file)
assert.equal(needed.length,1)
const chapter=needed[0]
const server=await local({directory}),browser=await launch(),report=[],faults=[],external=[]
const sizes=(process.env.SIZES||'390x844 1280x800 360x740 568x320 844x390').split(' ')
const [width,height]=sizes[0].split('x').map(Number)
const touch=width<900,flat=process.env.PLAY!=='3d'
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
const errors=diagnostics(page),tap=s=>touch?page.tap(s):page.click(s)
const origin=server.origin
const url=(id,lang='&lang=en')=>origin+'/?story='+id+(flat?'&mode=map':'')+lang
const shot=s=>page.screenshot({path:out+'/'+s+'.jpg',quality:94})
const text=s=>page.innerText(s)
const found=()=>page.evaluate(()=>JSON.parse(localStorage['guanzhi.walk.v1']||'{}').found||[])
const wait=s=>page.waitForSelector(s)
const change=()=>tap('.tale-language')
const choice=i=>tap('[data-choice="'+i+'"]')
page.setDefaultTimeout(flat?14000:48000)
page.on('request',req=>{if(!req.url().startsWith(origin+'/'))external.push(req.url())})
await mkdir(out,{recursive:true})
async function measure(key,save){
  for(const size of sizes){
    const [w,h]=size.split('x').map(Number)
    await page.setViewportSize({width:w,height:h})
    const row=await page.evaluate(async()=>{
      await document.fonts.ready
      const sheet=document.querySelector('#sheet')
      sheet.scrollTop=document.querySelector('.story-text').scrollTop=0
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
      const clipped=[],small=[],blocked=[],overlap=[]
      const seen=s=>Array.from(sheet.querySelectorAll(s)).filter(v=>v.offsetHeight&&getComputedStyle(v).visibility!=='hidden'&&(!v.closest('details:not([open])')||v.matches('summary')))
      const tag=e=>e.id||e.className||e.textContent.trim().slice(0,9)
      for(const v of seen('a,button,summary,.story-text,.story-art,.art-place,.story-tools,h2,h3,.tag,.choices,.prose,.verdict,blockquote,.tale')){
        const b=v.getBoundingClientRect()
        if(v.clientWidth&&v.scrollWidth>v.clientWidth+1||b.x<-1||b.right>innerWidth+1)clipped.push([tag(v),Math.round(v.scrollWidth-v.clientWidth)])
        if(!v.matches('button,a,summary'))continue
        if(b.width<43.9||b.height<43.9)small.push([tag(v),b.width,b.height])
        const x=b.left+b.width/2,y=b.top+b.height/2
        const top=document.elementFromPoint(x,y)
        if(top&&!v.contains(top)&&top.closest('button,a,summary'))blocked.push([tag(v),tag(top)])
      }
      // Padding counts towards the block, so check actual lines against the dismiss target.
      const close=sheet.querySelector('.close').getBoundingClientRect()
      for(const first of seen('.story-text .prose:first-child')){
        const text=document.createRange()
        text.selectNodeContents(first)
        for(const line of text.getClientRects()){
          if(line.top<close.bottom&&line.bottom>close.top&&line.right>close.x-4&&line.x<close.right)overlap.push(['line','close',Math.round(close.x-line.right)])
        }
      }
      const targets=seen('.close,.story-tools .art-place,.tale-language,.tag,h2,.study-entry,.story-art .tag,.verdict,.night-invitation')
      for(const [index,v] of targets.entries())for(const t of targets.slice(index+1)){
        const b=v.getBoundingClientRect(),c=t.getBoundingClientRect()
        if(Math.min(b.bottom,c.bottom)>Math.max(b.top,c.top)+1&&Math.min(b.right,c.right)>Math.max(b.x,c.x)+1)overlap.push([tag(v),tag(t)])
      }
      return {width:innerWidth,height:innerHeight,delta:sheet.scrollWidth-sheet.clientWidth,clipped,small,blocked,overlap}
    })
    report.push({key,...row})
    const bad=row.delta>1||[row.clipped,row.small,row.blocked,row.overlap].some(r=>r.length)
    if(bad)faults.push(report.at(-1))
    if(save||bad&&faults.length<9)await shot(key+'-'+size)
  }
  await page.setViewportSize({width,height})
}
async function loop(){
  const cases=(process.env.STORIES||Object.keys(solution).join(' ')).split(' ')
  for(const id of cases){
    const source=stories[id],answer=questions[id]
    const key=process.env.ALT?1-source.key:source.key
    const save=['tea','drum','boat','catkin'].includes(id)
    await page.goto(url(id))
    await wait('#game[data-view="'+(flat?'map':'3d')+'"][data-near="'+id+'"]')
    await wait('.tale[lang=en] [data-choice]')
    assert.equal(await text('#heading'),gameTexts[id].title)
    assert.equal(await text('.story-text h3'),answer.question)
    assert.equal(await text('.story-text .prose'),answer.scene)
    assert.equal(await page.locator('blockquote,.verdict').count(),0)
    assert.equal(await page.locator('[data-choice]').count(),3)
    assert.deepEqual(await page.locator('.choices button span').allTextContents(),answer.answers)
    assert.equal(await page.getAttribute('#sheet .close','aria-label'),'Close')
    await measure(id+'-ask',save)
    const before=await found()
    if(id==='drum')await tap('.listen')
    await change()
    assert.equal(await text('#heading'),source.title)
    assert.deepEqual(await page.locator('.choices button span').allTextContents(),source.answers)
    if(save)await measure(id+'-cn',id==='tea')
    await change()
    assert.deepEqual(await found(),before)
    if(id==='drum')await page.waitForFunction(()=>document.querySelector('.listen small')?.textContent==='Listen again')
    await choice(key)
    await wait('.tale[lang=en] .verdict')
    assert.equal(await text('.verdict span'),key===source.key?'Your choice matches the text':'The text tells it differently')
    assert.equal(await text('.verdict + .prose'),answer.reading)
    const quote=()=>page.locator('.story-text blockquote').evaluate(b=>b.childNodes[0].textContent.trim())
    assert.equal(await quote(),source.quote)
    assert.equal(await text('cite'),source.book)
    assert.equal(await page.getAttribute('.story-text details a','href'),source.links[0])
    assert.deepEqual(await page.locator('.story-text details:first-of-type a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),source.links)
    await measure(id+'-done',save)
    await tap('.story-text details:first-of-type summary')
    await wait('.story-text details[open]')
    assert.equal(await text('.story-text details p'),gameTexts[id].point)
    await change()
    assert.equal(await text('.story-text details[open] p'),source.note)
    assert.equal(await quote(),source.quote)
    if(save)await measure(id+'-zh-reveal',id==='tea')
    await change()
    assert.equal(await quote(),source.quote)
    assert.equal(await page.locator('.story-text details[open]').count(),1)
    const after=await found()
    assert.deepEqual(after.slice().sort(),Array.from(new Set([...before,id])).sort())
    assert(!JSON.stringify(await page.evaluate(()=>[localStorage,sessionStorage])).includes(answer.scene))
    console.log('OK',id,flat?'map':'3d',key===source.key?'match':'other',after.length)
  }
  assert.deepEqual(external,[])
  assert.deepEqual(errors,[])
}
async function recovery(){
  // A failed optional file may only affect reading support.
  const probe=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  const faults=[]
  probe.on('pageerror',e=>faults.push(e.message))
  let hits=0
  await probe.route('**'+chapter,r=>{hits++;return r.fulfill({status:503,body:'temporarily unavailable',contentType:'text/javascript'})})
  await probe.goto(url('tea',''))
  await probe.waitForSelector('.choices')
  assert.equal(hits,0)
  await probe.click('.tale-language')
  await probe.waitForSelector('.reading-error')
  assert.equal(hits,1)
  assert.equal(await probe.innerText('#heading'),stories.tea.title)
  await probe.click('[data-choice="1"]')
  await probe.waitForSelector('.verdict')
  assert.equal(await probe.innerText('cite'),stories.tea.book)
  await probe.goto(url('tea'))
  await probe.waitForSelector('.reading-error')
  assert.equal(hits,2)
  await probe.screenshot({path:out+'/unavailable.jpg',quality:94})
  await probe.click('[data-choice="2"]')
  await probe.waitForSelector('.verdict')
  assert.match(await probe.innerText('.verdict'),/书中所记/)
  assert.deepEqual(faults,[])
  await probe.close()
  const late=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  late.on('pageerror',e=>faults.push(e.message))
  let release
  const held=new Promise(resolve=>release=resolve)
  await late.route('**'+chapter,async r=>{hits++;await held;return r.continue()})
  await late.goto(url('tea'),{waitUntil:'commit'})
  await late.waitForSelector('.tale-language:disabled')
  const loaded=late.waitForResponse(r=>r.url().endsWith(chapter))
  await late.click('.close')
  await late.waitForSelector('#sheet[open]',{state:'hidden'})
  release()
  await loaded
  await late.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  assert.equal(await late.locator('#sheet[open]').count(),0)
  await late.click('#act')
  await late.waitForSelector('.tale[lang=en]')
  assert.equal(await late.innerText('#heading'),gameTexts.tea.title)
  assert.deepEqual(faults,[])
  assert.equal(hits,3)
  await late.close()
  console.log('OK Chinese load without chunk, optional 503 on request and entry, stale completion after close')
}
try{
  if(process.env.RECOVERY)await recovery()
  await loop()
  console.log('layouts',report.length,'faults',faults.length)
  assert.deepEqual(faults.slice(0,4),[])
}catch(e){
  await shot('failed')
  if(errors.length)console.log(errors.slice(0,3))
  throw e
}finally{
  await writeFile(out+'/reading.json',JSON.stringify({report,faults}))
  await browser.close();server.close()
}
