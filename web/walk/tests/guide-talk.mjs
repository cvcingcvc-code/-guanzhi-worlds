import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/guide-talk')
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const before=process.env.BEFORE==='1',touch=width<900
const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
const errors=diagnostics(page),report=[],leaks=[]
const tap=s=>touch?page.tap(s):page.click(s)
const store=async key=>{
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
  const row=await page.evaluate(()=>{
    const misses=[]
    for(const b of document.querySelectorAll('button,a,select,textarea,summary')){
      if(b.closest('details:not([open])')&&b.tagName!=='SUMMARY')continue
      const {x,y,width:w,height:h}=b.getBoundingClientRect()
      if(!w||!h||getComputedStyle(b).visibility==='hidden')continue
      if(w<43.9||h<43.9||x< -1||x+w>innerWidth+1||y>=0&&y+h<=innerHeight&&!b.disabled&&!b.contains(document.elementFromPoint(x+w/2,y+h/2)))misses.push(b.id||b.textContent.trim().slice(0,16))
    }
    return {w:innerWidth,h:innerHeight,heading:document.getElementById('focus').innerText,topic:document.querySelector('.cue')?.textContent,overflow:document.documentElement.scrollWidth-innerWidth,misses}
  })
  report.push({key,...row})
  await page.screenshot({path:out+'/'+key+'.jpg',quality:93})
  assert(row.overflow<=1)
  assert.deepEqual(row.misses,[])
}
const send=async line=>{
  await page.fill('#note',line)
  await tap('#send')
  await page.waitForSelector('#focus')
  assert.equal(await page.innerText('.my'),line)
}
const begin=async()=>{await page.goto(server.origin+'/guide.html');await page.waitForSelector('#note')}
page.on('request',r=>{
  if(new URL(r.url()).origin!==server.origin||r.method()!=='GET'||/老铺|买车票|打烊|left my|lost my|Luggage|家乡/.test(decodeURI(r.url())))leaks.push(r.url().split('?')[0])
})
try{
  await mkdir(out,{recursive:true})
  await begin()
  await send('我家老铺没了接班人')
  await send('儿子想离开家乡自己闯闯')
  await store('01-follow')
  if(!before){
    assert.equal(await page.locator('[data-lens]').count(),5)
    assert.equal(await page.locator('[data-lens]').first().getAttribute('data-lens'),'freedom')
  }
  await send('短一点，用英文')
  await store('02-english')
  if(!before){
    await tap('[data-lens=freedom]')
    await store('03-entry')
    // A short request reads the source first. The longer route stays optional.
    assert.match(await page.getAttribute('[data-start]','href'),/library\.html/)
    assert.match(await page.getAttribute('.direct','href'),/family#lens=freedom/)
  }
  await begin()
  await send('Where can I store my luggage at Tianyi Pavilion?')
  await store('04-limit')
  if(!before){
    assert.match(await page.innerText('#focus'),/Outside/)
    assert.match(await page.innerText('.reply'),/luggage storage/)
    assert.equal(await page.locator('.source').count(),0)
    assert.equal(await page.locator('[data-confirm], [data-start]').count(),0)
  }
  await begin()
  await send('我到了老友门前，又转身回去了，这一趟值得吗')
  await store('05-arrival')
  if(!before){
    assert.match(await page.innerText('.cue'),/去与留/)
    await tap('[data-confirm]')
    await store('06-plan')
    const href=await page.getAttribute('[data-start]','href')
    assert.match(href,/story=boat|route=snow-bell/)
    assert(!/门前|值得/.test(decodeURI(href)))
  }
  await begin()
  await send('My bookshop went bankrupt. How do I start over?')
  await store('07-business')
  if(!before)assert.match(await page.innerText('.cue'),/setback/i)
  await begin()
  await send('我想听雨桥边的钟声，还想买车票')
  await store('08-part')
  if(!before){
    assert.match(await page.innerText('.cue'),/故乡/)
    assert.match(await page.innerText('#step'),/超出读本/)
    await send('不听钟了，改去茶寮煮水')
    await tap('[data-confirm]')
    await store('09-changed')
    assert.match(await page.getAttribute('[data-start]','href'),/story=tea/)
    await tap('#lang')
    await page.fill('#note','短一点，两分钟')
    await tap('#send')
    await page.waitForSelector('body[data-page=result] [data-start]')
    assert.equal(await page.getAttribute('html','lang'),'en')
    assert.match(await page.getAttribute('[data-start]','href'),/story=tea.*lang=en/)
    await tap('#lang')
    await page.fill('#note','make it shorter please')
    await tap('#send')
    await page.waitForSelector('body[data-page=result] [data-start]')
    assert.match(await page.getAttribute('html','lang'),/^zh/)
    assert.match(await page.getAttribute('[data-start]','href'),/story=tea/)
    assert(!/lang=en/.test(await page.getAttribute('[data-start]','href')))
    await store('10-explicit')
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(leaks,[])
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0])
  console.log('OK guide transfer',width,report.length,before?'observed legacy':'verified')
}finally{
  await writeFile(out+'/walk.json',JSON.stringify(report))
  await browser.close();await server.close()
}
