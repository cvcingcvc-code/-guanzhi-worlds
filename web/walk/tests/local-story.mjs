import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'

const out=resolve(process.env.OUT||'.artifacts/walk/local-story')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory})
const browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
try{
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const page=await context.newPage(),errors=diagnostics(page),base=server.origin
  page.setDefaultTimeout(23000)
  const tap=s=>page.tap(s),action=name=>page.getByRole('button',{name,exact:true}).tap()
  const tab=p=>tap('[data-part='+p+']'),field=k=>page.locator('#fields [name='+k+']')
  const fill=(k,v)=>field(k).fill(v),shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:95})
  const step=k=>tap('[data-tour="'+k+'"]')
  const wait=s=>page.locator(s).first().waitFor({timeout:50000})
  const status=t=>page.locator('#status').filter({hasText:t}).waitFor()
  const phase=s=>wait('#sheet[open] [data-stage='+s+']')
  const game=mode=>wait('#game[data-view="'+mode+'"]')
  const name='钟声走过了多远'
  const lang='Where did the bell reach?'
  try{
    await page.goto(base+'/curate.html')
    await tap('#new');await page.fill('#search','行旅')
    await tap('[data-source=bell]');assert.equal(await page.locator('#list button').count(),1)
    await fill('title',name);await fill('voice','诗人让一声钟从寺院走向客船。如今这座桥上也有一枚小铃，它属于谁的想象？')
    await fill('look','先找出桥栏旁的小铃，再望一望水面。')
    await fill('reflect','哪一种声音会让你停住？')
    await tap('#language');await fill('title',lang);await fill('look','Find the little bell by the railing. Look down at the water.')
    await fill('voice','The poem lets a sound travel from a temple to a boat. Who added the small bell to the bridge?')
    await tab('task');await field('task').selectOption('second')
    for(const [k,v] of Object.entries({question:'Which is named in the last two lines?',a:'This little bell',b:'A boat',replyA:'A prop made for this walk.',replyB:'The sound reaches the boat.'}))await fill(k,v)
    await tap('#language')
    for(const [k,v] of Object.entries({question:'诗的后两句明确提到哪一件？',a:'桥栏上的小铃',b:'水上的客船',replyA:'小铃是借景的线索。',replyB:'原文有“到客船”。'}))await fill(k,v)
    await tab('source');assert.match(await page.innerText('#fields blockquote'),/夜半钟声到客船/)
    await fill('theme','行旅、古诗与声音');await shot('authored')
    await tab('place');await action('东');await action('东');await action('旗 · 标记');await action('北')
    await field('reach').focus();await page.keyboard.press('ArrowLeft')
    await shot('adjusted')
    await tap('#keep');await status('本机第 1 版')
    const edit=page.url(),ref=edit.split('=')[1]
    await tap('#keep')
    await phase('route');await game('3d');await step('begin')
    await wait('#game[data-near=bell] #act.live')
    await wait('#beacons .beacon.near')
    await page.waitForTimeout(820)
    await shot('actual')
    await tap('.beacon.near');await phase('look')
    assert.equal(await page.innerText('#heading'),name)
    await step('lang');assert.equal(await page.innerText('#heading'),lang)
    await step('observed');await phase('task')
    assert.match(await page.innerText('#sheet'),/Which is named/)
    await shot('english')
    await step('b');await wait('.tour[data-allow=true]')
    await step('lang');assert.match(await page.innerText('#sheet'),/原文有“到客船”/)
    await shot('answered')
    const loss=await page.evaluate(()=>{
      const ext=document.querySelector('#vista').getContext('webgl2').getExtension('WEBGL_lose_context')
      if(!ext)return false
      ext.loseContext();return true
    })
    assert(loss)
    await game('map');await wait('#game[data-near=bell]')
    await tap('#act');await phase('compare')
    await wait('.tour[data-allow=true]')
    await shot('recovered')
    await step('advance');await phase('ledger')
    assert.match(await page.innerText('.tour article'),/轻量图/)
    assert.match(await page.innerText('.tour article'),/水上的客船/)
    await step('again');await phase('look');await tap('.close')
    await tap('#lead');await tap('#sheet [data-do=three]');await game('3d')
    await wait('#game[data-near=bell]');await tap('#act');await phase('look')
    await shot('restored')
    await tap('.close');await tap('#head [data-do=options]')
    await tap('.tour a.secondary');await status('已打开')
    assert.equal(await field('title').inputValue(),name)
    await fill('title','改写 · 诗里没有小铃');await tap('#keep');await status('本机第 2 版')
    await tap('#keep');await phase('route');await step('begin');await wait('#game[data-near=bell]')
    await tap('#act');await phase('look');assert.match(await page.innerText('#heading'),/诗里没有小铃/)
    await shot('second')
    const privateUrl=base+'/?preview=local#draft='+ref
    assert(!await page.evaluate(()=>localStorage.length))
    await page.goto(base+'/curate.html')
    await page.evaluate(url=>{
      const child=document.createElement('iframe')
      child.src=url;document.body.append(child)
    },privateUrl)
    const f=page.frameLocator('iframe')
    await f.locator('#entry-retry[data-local]').waitFor()
    assert.match(await f.locator('#entry-retry').innerText(),/独立页面/)
    await page.evaluate(key=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('wenjing.local-curation.v1')
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('revisions','readwrite')
        const r=tx.objectStore('revisions'),q=r.get(key)
        q.onsuccess=()=>{const value=q.result;value.data.stops[0].source.quote='altered';r.put(value,key)}
        tx.oncomplete=()=>{db.close();resolve()};tx.onabort=reject
      }
      req.onerror=reject
    }),ref)
    await page.goto(privateUrl)
    await wait('#entry-retry[data-local]')
    assert.match(await page.innerText('#entry-retry'),/内置引文/)
    await shot('blocked')
    await page.goto(privateUrl.replace(/\.1$/,'.2'))
    await wait('#game[data-preview="2"]')
    await phase('route')
    assert.match(await page.innerText('#sheet'),/诗里没有小铃/)
    assert(!await page.evaluate(()=>localStorage.length))
    assert.deepEqual(errors,[])
    const facts={width,height,createdFrom:'bell',versions:2,play:'3d',loss,retried:true,framed:false,damaged:'refused',journalWrites:0,errors}
    await writeFile(out+'/original.json',JSON.stringify(facts))
    console.log('OK',facts)
  }catch(e){console.log('errors',errors);await shot('failure');throw e}
}finally{await browser.close();server.close()}
