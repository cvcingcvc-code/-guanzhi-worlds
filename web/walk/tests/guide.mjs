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
const take=async name=>{
  if(process.env.SWEEP&&['open','follow','answer','en','boundary'].includes(name)){
    for(const pair of '1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320'.split(' ')){
      const [w,h]=pair.split('x').map(Number)
      await page.setViewportSize({width:w,height:h})
      await page.evaluate(()=>scrollTo(0,0))
      await capture(w+'-'+name)
    }
    await page.setViewportSize({width,height})
  }
  await capture(name)
}
const send=async q=>{
  await page.fill('#note',q)
  await tap('#send')
  await wait('[data-page=question] #focus')
  assert.equal(await page.innerText('.my'),q)
}
const bad=[]
page.on('request',r=>{
  if(new URL(r.url()).origin!==server.origin||r.method()!=='GET'||/WH6|梦想|老房子/.test(decodeURI(r.url())))bad.push(r.url().split('?')[0])
})
try{
  await mkdir(out,{recursive:true})
  const home=!!process.env.FROM_HOME
  if(home){
    await page.goto(server.origin+'/?mode=map')
    await tap('#lead[data-home]')
    await wait('.more-routes')
    await take('routes')
    await tap('.more-routes a[href^="./guide"]')
  }else await page.goto(server.origin+'/guide.html')
  await wait('body[data-page=intro]')
  await take('open')
  if(process.env.LARGE)await page.evaluate(()=>{document.documentElement.style.fontSize='150%'})
  const original='女儿有自己的梦想，不愿接手厂子'
  await send(original)
  assert.equal(await page.locator('[data-lens]').first().getAttribute('data-lens'),'freedom')
  await take('follow')
  await tap('[data-lens=freedom]')
  await wait('body[data-page=result]')
  await take('answer')
  await page.selectOption('#who','school')
  assert.match(await page.innerText('.brief'),/两人/)
  await tap('details.source summary')
  assert.match(await page.innerText('.source blockquote'),/聞|闻/)
  await page.locator('details.source').scrollIntoViewIfNeeded()
  await take('evidence')
  assert.equal(await page.locator('details.source[open] a:visible').count(),2)
  for(const link of await page.locator('details.source[open] a').all())await link.click({trial:true})
  assert((await page.getAttribute('.source a','href')).startsWith('https://github.com/'))
  await tap('[data-prev]')
  await tap('[data-lens=practice]')
  assert.match(await page.innerText('.reply'),/手艺/)
  await tap('[data-clear]')
  assert.equal(await page.locator('.my').count(),0)
  await send('来个有趣的故事')
  assert(await page.locator('.topics button').count()>2)
  await take('unsure')
  await tap('[data-choice=craft]')
  await tap('[data-confirm]')
  await send('不想看煮茶了，只去看老房子的木构')
  await tap('[data-confirm]')
  assert((await page.getAttribute('[data-start]','href')).includes('story=terrace'))
  await take('turn')
  await send('能帮我买门票吗')
  assert.equal(await page.locator('[data-start]').count(),0)
  await take('boundary')
  await tap('.topics-more summary')
  assert(await page.locator('.topics-more[open] button:visible').count()>=10)
  await page.locator('.topics-more').scrollIntoViewIfNeeded()
  await take('expanded')
  for(const one of await page.locator('.topics-more[open] button').all())await one.click({trial:true})
  await tap('.topics-more summary')
  await tap('.primary[data-choice=architecture]')
  await tap('[data-confirm]')
  await tap('[data-clear]')
  await send('WH6 <img src=x> 亲子去研学')
  assert.equal(await page.locator('.my img').count(),0)
  await tap('[data-clear]')
  await send('An English guide to tea for international guests')
  await tap('[data-confirm]')
  assert.match(await page.innerText('.brief'),/companion/)
  assert.match(await page.innerText('.where'),/Teahouse\s+临水茶寮/)
  assert.match(await page.innerText('.linked small'),/Linked by Noticing details/)
  assert.equal(await page.locator('.where [lang=zh-Hans]').count(),1)
  await take('en')
  await tap('details.source summary')
  assert.match(await page.innerText('.source'),/awaiting review/)
  assert.match(await page.getAttribute('.source a:last-child','href'),/entry=tea&lang=en/)
  await tap('details.source summary')
  assert.equal(await page.evaluate(()=>/WH6|梦想|老房子/.test(JSON.stringify([localStorage,sessionStorage,history.state,location.href]))),false)
  assert.deepEqual(bad,[])
  await tap('#lang')
  await tap('[data-clear]')
  await send('创业失败了，还能重新开始吗')
  await tap('[data-confirm]')
  assert((await page.getAttribute('[data-start]','href')).includes('route=snow-bell'))
  await take('setback')
  await tap('[data-clear]')
  await send('渑池两方都写了哪些事？')
  await tap('[data-confirm]')
  assert((await page.getAttribute('[data-start]','href')).includes('route=history'))
  await take('history')
  if(home||process.env.GAME){
    await tap('[data-start]')
    await wait('#sheet .h-route')
    await take('joined')
    await tap('[data-path=start]')
    await wait('#game[data-near=drum]')
    await tap('#act')
    await wait('.h-stage[data-site="0"]')
    await wait('.h-object:enabled')
    await take('act')
  }
  assert.deepEqual(bad,[])
  assert.deepEqual(errors,[])
  const issues=rows.filter(r=>r.small.length||r.clipped.length||r.missed.length||r.overflow>1)
  await writeFile(out+'/guide.json',JSON.stringify({rows,issues}))
  assert.deepEqual(issues,[])
  console.log('OK',rows.length,'guide windows, questions, alternate lens, source, scope, bilingual, privacy, route')
}catch(e){
  console.log(page.url().split('?')[0],errors)
  await page.screenshot({path:out+'/failure.jpg'})
  throw e
}finally{await browser.close();server.close()}
