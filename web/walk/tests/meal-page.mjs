// Render arbitrary earned snapshots independently of the live earning
// path in one-table.mjs. No traces from an existing browser profile.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readdir,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/meal-page')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const scene=process.env.SCENE||'river',map=process.env.PLAY==='map',touch=width<=900
const fail=process.env.FAIL,both=process.env.ALL,race=process.env.REPLACE
const server=await local({directory}),browser=await launch()
const shots=[],records=[],faults=[],modes=new Map(),requests=[]
const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
const page=await ctx.newPage(),errors=diagnostics(page)
const go=s=>touch?page.tap(s):page.click(s)
const tap='.one-table',pic='#meal-copy img',flip='#meal-copy [data-language]'
const back='[data-do=meal-book]',large='#meal-large',read='.meal-read'
const status=lang=>page.waitForSelector('#meal-copy[data-page="'+lang+'"]')
const snap=s=>page.screenshot({path:out+'/'+s+'.jpg',quality:95})
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const show=async()=>{
  await go('#book')
  if(scene==='snow')await go('[data-journal=river]')
  assert(!await page.isVisible(tap))
  await go('.meal-leaf summary')
  await go(tap)
}
const old=async p=>p.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
page.on('request',r=>{if(!r.url().startsWith(server.origin+'/')||r.method()!=='GET')requests.push(r.method())})
async function check(label,reading=false){
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const state=await page.locator('#meal-copy').evaluate(n=>{
    const sheet=n.closest('dialog'),image=n.querySelector('img'),b=image.getBoundingClientRect()
    const text=n.querySelector('#meal-large'),r=text.getBoundingClientRect()
    const issue=[]
    for(const control of sheet.querySelectorAll('a,button')){
      const r=control.getBoundingClientRect()
      if(!r.width||r.width<43.9||r.height<43.9||r.x<0||r.y<0||r.bottom>innerHeight||r.right>innerWidth||
        !control.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issue.push([control.innerText,r.x,r.y,r.width,r.height])
    }
    if(!text.hidden){
      if(!image.hidden||r.y<0||r.bottom>innerHeight||r.height<125||text.scrollWidth>text.clientWidth+1||
        !text.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issue.push(['text',r.y,r.height,text.scrollWidth,text.clientWidth])
    }else if(b.y<0||b.bottom>innerHeight||b.height<125||image.naturalWidth!==1080||image.naturalHeight!==1820)issue.push(['image',b.y,b.height])
    if(sheet.scrollWidth>sheet.clientWidth+1)issue.push('width')
    return {size:innerWidth+'x'+innerHeight,issue,large:!text.hidden}
  })
  assert.equal(state.large,reading)
  shots.push({label,...state})
  if(state.issue.length)faults.push({label,...state})
  await snap(label+'-'+state.size)
}
async function extract(key,lang){
  await status(lang)
  const a=page.locator('#meal-copy a[download]')
  const result=await page.locator(pic).evaluate(img=>({alt:img.alt,src:img.src}))
  assert.equal(await a.getAttribute('href'),result.src)
  assert(result.src.startsWith('data:image/jpeg;base64,'))
  const bytes=Buffer.from(result.src.split(',')[1],'base64')
  await writeFile(out+'/page-'+key+'-'+lang+'.jpg',bytes)
  const digest=hash(bytes)
  let set=modes.get(lang)
  if(!set){set=new Set();modes.set(lang,set)}
  assert(!set.has(digest));set.add(digest)
  const source=await page.getAttribute('#meal-copy','data-source')
  assert.equal(source,map||scene==='snow'||fail==='table'?'diagram':'render')
  const alt=result.alt
  assert(alt.includes('凡酌置诸碗，令沫饽均。')&&alt.includes('吾哀王孙而进食，岂望报乎！'))
  assert(alt.includes('淮阴侯')&&alt.includes('陆羽'))
  assert(!/sample-private|<script>/.test(alt))
  const english=lang==='en'
  assert(alt.includes('3 · 3 · 6')&&alt.includes(english?'Lu Yu calls':'陆羽说'))
  assert(alt.includes(english?['my family first','a traveler first','myself first'][key%3]:'我先递给'+['家人','过客','自己'][key%3]))
  assert(alt.includes(english?['empty bowl','two pairs','covered the rice'][Math.floor(key/3)]:['推到','添了','加了盖'][Math.floor(key/3)]))
  records.push({key,lang,digest,source,alt})
  if(records.length<=2){
    const [download]=await Promise.all([page.waitForEvent('download'),go('#meal-copy a[download]')])
    assert.equal(hash(await readFile(await download.path())),digest)
    if(process.env.SWEEP){
      for(const size of process.env.SWEEP.split(' ')){
        const [width,height]=size.split('x').map(Number)
        await page.setViewportSize({width,height})
        await check('sweep-'+lang)
        await go(read)
        await check('large-'+lang,true)
        assert((await page.innerText(large)).includes(english?'out of pity':'怜他挨饿'))
        await page.locator(large+' small:last-child').scrollIntoViewIfNeeded()
        await page.locator(large+' small:last-child').waitFor()
        await go(read)
      }
      await page.setViewportSize({width,height})
    }
  }
}
try{
  if(fail){
    const symbol=fail==='table'?'setOut':'pressTable'
    const files=[]
    for(const name of await readdir(directory))if(name.endsWith('.js')&&(await readFile(resolve(directory,name),'utf8')).includes(' as '+symbol))files.push(name)
    assert.equal(files.length,1)
    await page.route(server.origin+'/'+files[0],r=>r.fulfill({status:503,body:'unavailable',contentType:'text/javascript'}),{times:1})
  }
  await page.addInitScript(()=>{
    const key='guanzhi.walk.v1'
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
      land:'river',found:['rice','tea'],studied:['tea'],pier:'boat',
      tea:{order:[2,0,1,0,1,2],guest:0},meal:0,line:'sample-private'
    }))
  })
  await page.goto(server.origin+'/?scene='+scene+(map?'&mode=map':''))
  await page.waitForSelector('#game[data-view="'+(map?'map':'3d')+'"]')
  for(let i=0;i<(both?9:1);i++){
    if(i){
      await page.evaluate(i=>{
        const key='guanzhi.walk.v1'
        const book=JSON.parse(localStorage.getItem(key))
        book.tea.guest=i%3;book.meal=[0,.46,.916][Math.floor(i/3)]
        localStorage.setItem(key,JSON.stringify(book))
      },i)
      await page.reload()
      await page.waitForSelector('#game[data-view="'+(map?'map':'3d')+'"]')
    }
    const baseline=await old(page)
    await show()
    if(fail==='print'){
      await page.locator('#meal-copy .caption').filter({hasText:'制笺暂时不可用'}).waitFor()
      await snap('missing')
      await go(back)
      await go(tap)
    }
    await extract(i,'zh-Hans');await check('zh-'+i)
    await go(flip);await extract(i,'en');await check('en-'+i)
    await go(read)
    await page.locator(large+' small:last-child').scrollIntoViewIfNeeded()
    await check('end-'+i,true)
    await go(flip);await status('zh-Hans')
    assert(await page.isVisible(large))
    assert.equal(await page.locator(large).evaluate(n=>n.scrollTop),0)
    await go(read)
    assert.equal((await old(page)).meal,baseline.meal)
    assert.deepEqual((await old(page)).tea,baseline.tea)
    if(race){
      const peer=await ctx.newPage()
      await peer.goto(server.origin+'/?mode=map')
      await peer.waitForSelector('#game[data-view=map]')
      await peer.evaluate(()=>{
        const key='guanzhi.walk.v1'
        const b=JSON.parse(localStorage.getItem(key))
        b.meal=1
        localStorage.setItem(key,JSON.stringify(b))
      })
      await page.bringToFront()
      await page.waitForSelector('.meal-leaf[open]')
      assert.match(await page.innerText('.meal-leaf'),/加了盖/)
      assert(!await page.locator(pic).count())
      await peer.close()
    }else{
      await go(back)
      await page.waitForSelector('.meal-leaf[open]')
    }
    await go('#sheet .close')
  }
  assert.deepEqual(requests,[])
  if(!fail)assert.deepEqual(errors,[])
  else assert(errors.every(e=>e.includes('503')||e.includes('fetch')),errors.join('/'))
  console.log({records:records.length,shots:shots.length,faults})
  assert.deepEqual(faults,[])
}finally{
  if(!shots.length||faults.length)await snap('final')
  await writeFile(out+'/page.json',JSON.stringify({records,shots,errors,requests,faults},null,2)+'\n')
  await browser.close();server.close()
}
