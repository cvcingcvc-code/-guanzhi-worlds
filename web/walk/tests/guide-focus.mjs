import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const out=resolve(process.env.OUT||'.artifacts/walk/guide')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),rows=[]
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
const errors=diagnostics(page)
const tap=s=>touch?page.tap(s):page.click(s)
const wait=s=>page.waitForSelector(s)
const capture=async name=>{
  await page.evaluate(async()=>{
    await document.fonts.ready
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  })
  const r=await page.evaluate(()=>{
    const root=document.querySelector('#sheet[open]')||document.documentElement
    const small=[],clipped=[],missed=[],closed=[]
    for(const b of root.querySelectorAll('button,a,select,summary,input,textarea')){
      const {width:w,height:h,x,y}=b.getBoundingClientRect()
      if(!w||!h||getComputedStyle(b).visibility==='hidden')continue
      const key=b.id||b.textContent.trim().slice(0,18)
      const collapsed=b.closest('details:not([open])')
      if(collapsed&&b.tagName!=='SUMMARY'){
        closed.push(key)
        if(y>=0&&y+h<innerHeight&&b.contains(document.elementFromPoint(x+w/2,y+h/2)))missed.push('hidden control active '+key)
        continue
      }
      if(h<43.9||w<43.9)small.push(key)
      if(x<-1||x+w>innerWidth+1||b.clientWidth>0&&b.scrollWidth>b.clientWidth+2)clipped.push(key)
      if(y>=0&&y+h<innerHeight&&!b.disabled&&!b.contains(document.elementFromPoint(x+w/2,y+h/2)))missed.push(key)
    }
    return {width:innerWidth,height:innerHeight,overflow:root.scrollWidth-root.clientWidth,small,clipped,missed,closed:closed.length}
  })
  rows.push({name,...r})
  await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
  if(r.small.length||r.clipped.length||r.missed.length||r.overflow>1)console.log('review',name,JSON.stringify(r))
}
// Changing format after confirmation must not discard the chosen focus.
page.setDefaultTimeout(7500)
const lang=()=>page.getAttribute('html','lang')
const original='长子不肯接手公司，我还应该把事业交给他吗'
const ask=async s=>{await page.fill('#note',s);await tap('#send');await wait('#focus')}
const pageType=()=>page.getAttribute('body','data-page')
const start=()=>page.getAttribute('[data-start]','href')
const direct=()=>page.getAttribute('a.direct','href')
const school=async()=>{
  assert.equal(await pageType(),'result')
  assert.equal(await page.inputValue('#who'),'school')
  assert.equal(await page.innerText('.my'),original)
}
const bad=[]
page.on('request',r=>{
  if(new URL(r.url()).origin!==server.origin||r.method()!=='GET'||/长子|事业|公司|换成|详细|shorter|please/.test(decodeURI(r.url())))bad.push(r.url().split('?')[0])
})
const privateOnly=async()=>{
  assert.deepEqual(bad,[])
  assert.equal(await page.evaluate(()=>/长子|事业交给|换成英文|详细一点|shorter/.test(JSON.stringify([localStorage,sessionStorage,location.href,history.state]))),false)
}
try{
  await mkdir(out,{recursive:true})
  await page.goto(server.origin+'/guide.html?mode=map')
  await ask(original)
  await capture('follow')
  const pick=await page.locator('[data-lens]').first().getAttribute('data-lens')
  await page.selectOption('#who','school')
  await tap('[data-lens=succession]')
  await school()
  await capture('initial')
  await ask('换成英文，短一点')
  await capture('change')
  const mode=await pageType()
  const reading=/library\.html\?leaf=[^#&]+&lang=en$/
  const journey=/route=family&mode=map#lens=succession$/
  const result={pick,mode,lang:await lang()}
  {
    assert.equal(pick,'succession')
    await school()
    assert.equal(await lang(),'en')
    assert.match(await start(),reading)
    assert.match(await direct(),journey)
    assert.match(await page.innerText('body'),/game is in Chinese/)
    assert.match(await page.innerText('body'),/hearsay/)
    const shortTotal=(await page.innerText('body')).length
    await ask('more detail')
    assert((await page.innerText('body')).length>shortTotal)
    await tap('[data-prev]')
    await privateOnly()
    await ask('改用中文，详细一点')
    await school()
    assert.equal(await lang(),'zh-Hans')
    assert.match(await start(),journey)
    assert.match(await direct(),/library\.html\?leaf=[^#&]+$/)
    await capture('long')
    await tap('[data-prev]')
    await school()
    assert.equal(await lang(),'en')
    assert.match(await start(),reading)
    await ask('More detail, please.')
    await school()
    assert.match(await start(),journey)
    await ask('换回中文')
    await school()
    assert.equal(await lang(),'zh-Hans')
    await ask('Shorter, please')
    await school()
    assert.equal(await lang(),'zh-Hans')
    await tap('#lang')
    assert.match(await start(),reading)
    await ask('只想听张继的钟声')
    assert.equal(await pageType(),'question')
    assert.equal(await page.locator('[data-lens]').count(),0)
    await tap('[data-prev]')
    await school()
    await privateOnly()
    await tap('a.direct')
    await wait('.f-route[data-viewpoint=succession]')
    assert.equal(await page.inputValue('#f-lens'),'succession')
    assert.deepEqual(await page.locator('[data-place]').evaluateAll(nodes=>nodes.map(b=>b.dataset.place)),['tea','letter','terrace'])
    assert(!page.url().includes('lens='))
    await page.screenshot({path:out+'/begin.jpg',quality:93})
    await privateOnly()
  }
  await privateOnly()
  assert.deepEqual(errors,[])
  const issues=rows.filter(r=>r.small.length||r.clipped.length||r.missed.length||r.overflow>1)
  await writeFile(out+'/focus.json',JSON.stringify({result,rows,issues}))
  assert.deepEqual(issues,[])
  console.log('OK adjusted language, length, handover, privacy',result)
}catch(e){
  console.log(page.url().split('?')[0],errors)
  await page.screenshot({path:out+'/failure.jpg'})
  throw e
}finally{await browser.close();server.close()}
