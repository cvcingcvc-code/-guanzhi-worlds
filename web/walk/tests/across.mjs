import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'

const out=resolve(process.env.OUT||'.artifacts/walk/across')
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const map=process.env.PLAY!=='3d',touch=width<=930
const theme=!process.env.FREE
const first=process.env.FIRST||'canal',last=first==='law'?'canal':'law'
const role=process.env.ROLE||'hands',ask=process.env.ASK||'time'
const ship=process.env.SHIP==='1',road=process.env.ROAD==='1'
const en=!!process.env.EN
const conflict=process.env.PEER,stop=!!process.env.CANCEL
const peers=[]
assert(!en||!theme)
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory}),browser=await launch()
const ctx=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,
  deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
const page=await ctx.newPage()
page.setDefaultTimeout(101000)
const errors=diagnostics(page),shots=[],faults=[]
const wait=s=>page.locator(s).first().waitFor({state:'visible'})
const tap=s=>touch?page.tap(s):page.click(s)
const field=async(s,k)=>page.getAttribute(s,k)
const book=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
const measure=async(label,focus)=>{
  await page.evaluate(()=>document.fonts.ready)
  if(focus)await page.locator(focus).first().evaluate(el=>el.scrollIntoView({block:'center'}))
  const stat=await page.evaluate(()=>{
    const sheet=document.getElementById('sheet'),r=sheet.getBoundingClientRect()
    const trouble=[]
    const art=sheet.querySelector('.tale[data-inquiry] .story-art')
    if(art){
      const close=sheet.querySelector('.close').getBoundingClientRect()
      for(const node of sheet.querySelectorAll('.tale .story-text>*')){
        const t=node.getBoundingClientRect()
        if(t.left<close.right&&t.right>close.left&&t.y<close.bottom&&t.bottom>close.top){
          const body=node.parentElement.getBoundingClientRect()
          if(body.top<close.bottom)trouble.push(['close','covers',node.className])
        }
      }
      if(art.scrollWidth>art.clientWidth+1||sheet.scrollHeight>sheet.clientHeight+1)trouble.push(['frame','overflow'])
    }
    for(const el of sheet.querySelectorAll('button,summary,details[open] a,.across,.across span,.bridge-note,.bridge-account')){
      const b=el.getBoundingClientRect()
      if(!b.width||!b.height||getComputedStyle(el).visibility==='hidden')continue
      const id=el.className||el.dataset?.askLaw||el.dataset?.people||el.tagName
      if(b.left<r.left-1||b.right>r.right+1||el.clientWidth&&el.scrollWidth>el.clientWidth+1)trouble.push([id,'edge'])
      if(!el.matches('button,summary,a'))continue
      if(b.width<43.95||b.height<43.95)trouble.push([id,'small',b.width,b.height])
      const x=b.left+b.width/2,y=b.top+b.height/2
      if(y<=r.top||y>=r.bottom)continue
      const top=document.elementFromPoint(x,y)
      if(!el.contains(top)&&top?.closest('button,a'))trouble.push([id,'covered'])
    }
    return {width:innerWidth,height:innerHeight,overflow:sheet.scrollWidth-sheet.clientWidth,trouble}
  })
  shots.push({label,...stat})
  if(stat.overflow>1||stat.trouble.length)faults.push({label,...stat})
  console.log(label,stat.overflow,stat.trouble)
  await page.screenshot({path:out+'/'+label+'.jpg',quality:94})
}
const visit=async(id)=>{
  await wait('#game[data-near='+id+']')
  await wait('.tale[lang="'+(en?'en':'zh-Hans')+'"] .choices')
  assert.equal(await page.locator('blockquote').count(),0)
  assert(await page.isVisible(id==='law'?'.bridge-entry':'.canal-entry'))
}
const record=async(id,num,carry)=>{
  const law=id==='law'
  const expected=carry?(law?(role==='hands'||role==='both'&&!ship?'below':'road'):(ask==='fear'?'ship':'cut')):''
  const stage='.court[data-model="'+(map?'paper':'3d')+'"]'
  await tap(law?'.bridge-entry':'.canal-entry')
  await wait(stage)
  assert.equal(await field(stage,'data-suggestion'),expected)
  const direction=law?'data-lamp':'data-job'
  assert.equal(await field('.lamp-views button:first-child',direction),expected||(law?'below':'cut'))
  await measure(num+'-bench')
  if(law){
    assert.equal(await field(stage,'data-side'),'')
    const a=road?'road':'below',b=road?'below':'road'
    await tap('[data-lamp='+a+']')
    await tap('[data-moment="2"]')
    await tap('[data-lamp='+b+']')
    await tap('[data-ask-law='+ask+']')
  }else{
    assert.equal(await field(stage,'data-first'),'')
    assert.equal(await field(stage,'data-site'),expected||'cut')
    if(ship)await tap('[data-job=ship]')
    else await tap('[data-job=cut]')
    const boat=async()=>{
      for(const key of ['beam','board','oar'])await tap('[data-timber='+key+']')
    }
    const water=async()=>{for(let i=0;i<3;i++)await tap('[data-flow]')}
    if(ship)await boat();else await water()
    await tap('[data-swap]')
    if(ship)await water();else await boat()
    await tap('[data-people='+role+']')
  }
  if(carry&&conflict==='bench')await rewrite()
  await tap(law?'[data-file-law]':'[data-file-canal]')
  await wait('.tale[lang="'+(en?'en':'zh-Hans')+'"] .bridge-note[data-status=saved]')
  const disk=await book()
  if(law)assert.equal(disk.hearing,(road?'road-':'below-')+ask)
  else assert.equal(disk.labour,(ship?'ship-':'cut-')+role)
  assert.equal(await page.locator('.bridge-note q').count(),2)
  await checkReadingLanguage(id,en)
  assert.equal(await page.locator('.story-text details a').count()>0,true)
}
async function checkReadingLanguage(id,english){
  const text=await page.locator('.story-text p.prose').last().innerText()
  if(english)assert.match(text,id==='law'?/Zhang stood by the fine/:/Yellow River to the Huai/)
  else assert.match(text,/张释之|黄河/)
}
async function sweep(key,center){
  if(!process.env.SWEEP)return
  for(const size of '390x844 360x740 375x812 393x852 430x932 768x1024 1280x800 1440x900 1920x1080 844x390 568x320 320x568'.split(' ')){
    const [width,height]=size.split('x').map(Number)
    await page.setViewportSize({width,height})
    await measure(key+'-'+size,center)
  }
  await page.setViewportSize({width,height})
}
async function inJournal(id){
  await tap('#book')
  const target='[data-journal='+(id==='law'?'snow':'river')+']'
  await wait(target)
  if(await field(target,'aria-pressed')!=='true')await tap(target)
  await tap('[data-review='+id+']')
  await wait('.bridge-note[data-status=review]')
}
async function prepareChange(){
  const peer=await ctx.newPage()
  peers.push(diagnostics(peer))
  const hit=s=>touch?peer.tap(s):peer.click(s)
  await peer.goto(server.origin+'/?story=canal&mode=map')
  await hit('.canal-entry')
  for(let n=0;n<3;n++)await hit('[data-flow]')
  await hit('[data-swap]')
  for(const k of ['board','beam','oar'])await hit('[data-timber='+k+']')
  await hit('[data-people=makers]')
  await hit('[data-file-canal]')
  assert.match(await peer.innerText('[data-file-canal]'),/替换/)
  return async()=>{
    await hit('[data-file-canal]')
    await peer.waitForSelector('.labour-note[data-status=saved]')
    await peer.close()
    await page.bringToFront()
    assert.equal((await book()).labour,'cut-makers')
  }
}
async function rewrite(){await (await prepareChange())()}
async function stale(which){
  await rewrite()
  await page.waitForTimeout(300)
  const warn='[data-old-reading]'
  if(!await page.isVisible(warn))await measure('10-stale','[data-carry],.together,.across')
  await page.locator(warn).waitFor({timeout:4500,state:'visible'})
  await measure('10-updated',warn)
  assert.equal(await page.locator('[data-carry],.together,[data-from],[data-take]').count(),0)
  assert.match(await page.innerText(warn),en?/journal.*changed/i:/行记.*改/)
  if(which!=='next')assert.equal(await page.locator('.bridge-note q').count(),2)
  await tap('#sheet .close')
  await inJournal('canal')
  await wait('.bridge-note[data-labour="cut-makers"] [data-carry=law]')
  await tap('[data-carry=law]')
  await wait('.across[data-from=makers]')
  await measure('11-new-question')
  assert.equal((await book()).labour,'cut-makers')
}
async function changed(where){
  await measure('12-'+where)
  assert.equal(await page.locator('[data-from],.together').count(),0)
  assert.equal((await book()).labour,'cut-makers')
  if(where==='bench'){
    assert.equal((await book()).hearing,'below-time')
    assert.equal(await page.locator('.bridge-note q').count(),2)
  }
  assert.equal(await page.locator('[data-old-reading]').count(),1)
}
async function walk(){
  if(conflict==='travel')await page.clock.install()
  await page.goto(server.origin+'/?'+(theme?'theme=common':'story='+first)+(map?'&mode=map':'')+(en?'&lang=en':''))
  if(theme){
    await wait('.theme-pair')
    await measure('01-theme')
    await tap('[data-story='+first+']')
  }
  await visit(first)
  await measure('02-first')
  const plain=!!process.env.PLAIN
  if(plain)await tap('[data-choice="2"]')
  else await record(first,'03',false)
  await wait('blockquote')
  const original=await book()
  assert.deepEqual(original.found,[first])
  if(process.env.JOURNAL){
    assert(!theme&&!plain)
    await tap('#sheet .close')
    await page.reload()
    await visit(first)
    await tap('#sheet .close')
    await inJournal(first)
  }
  const next=theme?'[data-peer='+last+']':'[data-carry='+last+']'
  assert.equal(await page.locator('.together').count(),0)
  assert.equal(await page.locator('[data-carry]').count(),theme?0:1)
  if(theme){
    assert.equal(await page.locator('[data-peer] [data-take]').count(),plain?0:1)
    assert.equal((await field(next,'aria-label')).startsWith('携问'),!plain)
  }
  await measure('04-ask',next)
  if(conflict==='first')return stale(conflict)
  if(conflict==='travel'){
    const confirm=await prepareChange()
    await page.bringToFront()
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+640))
    await tap(next)
    for(let i=0;i<12&&!await page.isVisible('#route');i++)await page.clock.fastForward(64)
    assert(await page.isVisible('#route'))
    console.log('Holding on the way to',last)
    await confirm()
    assert(await page.isVisible('#route'))
    await page.clock.resume()
    await visit(last)
    return changed('travel')
  }
  await tap(next)
  if(stop){
    await tap('#route')
    await page.waitForSelector('#route',{state:'hidden'})
    await page.waitForTimeout(900)
    assert.equal(await page.locator('#sheet[open]').count(),0)
    assert.deepEqual((await book()).found,[first])
    await page.screenshot({path:out+'/cancel.jpg'})
    await inJournal(first)
    assert.equal(await page.locator('.across').count(),0)
    await tap('#sheet .close')
    return
  }
  await visit(last)
  if(conflict==='next')return stale(conflict)
  await measure('05-next')
  const taken=first==='law'?ask:role
  assert.equal(await page.locator('[data-from]').count(),plain?0:1)
  if(!plain){
    assert.equal(await field('.across','data-from'),taken)
    assert.match(await page.innerText('.across'),en?/Sui.*Han|Han.*Sui/:/西汉.*隋|隋.*西汉/)
    await sweep('05-next','.across')
  }
  await record(last,'06',!plain)
  if(conflict==='bench')return changed('bench')
  const end=await book()
  assert.deepEqual(end.found,[first,last])
  const key=first==='law'?'hearing':'labour'
  assert.equal(original[key],end[key])
  assert.equal(await page.locator('.together').count(),plain?0:1)
  if(!plain){
    assert.equal(await field('.together','data-reading'),role+'-'+ask)
    await measure('07-dialogue','.together')
    if(conflict==='end')return stale(conflict)
    await sweep('07-dialogue','.together')
    await page.evaluate(()=>{
      for(const node of document.querySelectorAll('.story-text :is(b,p,a,em,button,small,q),.across,.together div')){
        node.style.fontSize=parseFloat(getComputedStyle(node).fontSize)*1.5+'px'
      }
    })
    await measure('07-large-type','.together')
    await page.evaluate(()=>{for(const node of document.querySelectorAll('.story-text [style]'))node.style.removeProperty('font-size')})
    await tap('.story-text details summary')
    await measure('07-source','.story-text details a')
    if(!theme){
      await tap('.tale-language')
      await wait('.tale[lang="'+(en?'zh-Hans':'en')+'"] .together')
      await checkReadingLanguage(last,!en)
      await measure('08-switch','.together')
      assert.match(await page.innerText('.together'),en?/今人对读/:/Reading across/)
    }
  }
  if(theme){
    await tap('[data-peer='+first+']')
    await wait('.theme-pair')
    assert.match(await page.innerText('.theme-page header'),/两篇已读/)
    await measure('09-theme')
  }
  await tap('#sheet .close')
  await tap('#act')
  await visitAfter()
  async function visitAfter(){
    await wait('.tale .choices')
    assert.equal(await page.locator('.across').count(),0)
  }
}
try{
  await walk()
  assert.deepEqual(errors,[])
  assert.deepEqual(peers.flat(),[])
  assert.deepEqual(faults,[])
}finally{
  await writeFile(out+'/across.json',JSON.stringify({width,height,theme,first,role,ask,map,en,conflict,stop,shots,faults,errors,peers},null,2)+'\n')
  await browser.close()
  server.close()
}
