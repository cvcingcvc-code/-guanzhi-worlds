import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'

const out=resolve(process.env.OUT||'.artifacts/walk/packet')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory})
const browser=await launch()
const site=server.origin+'/packet.html',bad=[],rows=[]
const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320').split(' ')
try{
  const context=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true,acceptDownloads:true,deviceScaleFactor:Number(process.env.DPR||1)})
  const page=await context.newPage(),errors=diagnostics(page)
  page.setDefaultTimeout(15000)
  const tap=s=>page.tap(s),wait=s=>page.locator(s).first().waitFor()
  const shot=s=>page.screenshot({path:out+'/'+s+'.jpg',quality:96})
  const print=async name=>{
    await page.emulateMedia({media:'print'})
    await page.evaluate(()=>document.fonts.ready)
    const heights=await page.locator('.leaf').evaluateAll(leaves=>leaves.map(el=>[el.id,Math.round(el.getBoundingClientRect().height)]))
    await page.pdf({path:out+'/'+name+'.pdf',preferCSSPageSize:true,printBackground:true,tagged:true})
    console.log('print',name,heights)
    await page.emulateMedia({media:'screen'})
  }
  async function check(key){
    const data=await page.evaluate(()=>{
      const raw=[...document.querySelectorAll('#bar button, a')].filter(e=>e.offsetWidth)
      const small=raw.filter(e=>e.offsetWidth<44||e.offsetHeight<44).map(e=>[e.innerText.slice(0,12),e.offsetWidth,e.offsetHeight])
      const spill=[...document.querySelectorAll('article,.leaf,ol,.landscape,a,footer,.responses')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth-e.clientWidth])
      const over=document.documentElement.scrollWidth-innerWidth
      return {width:innerWidth,height:innerHeight,small,spill,over}
    })
    rows.push({key,...data})
    if(data.small.length||data.spill.length||data.over)bad.push({key,...data})
    await shot(key)
  }
  async function download(filename){
    const request=page.waitForEvent('download')
    await tap('#save')
    const file=await request
    assert.equal(file.suggestedFilename(),'wenjing-field-guide.html')
    const path=out+'/'+filename+'.html'
    await file.saveAs(path)
    const html=await readFile(path,'utf8')
    // The equipment sheet names the required browser feature in prose.
    const reviewed=html.replace('支持 ES2022 与 IndexedDB 的现代浏览器','')
    assert(!/<script|<iframe|<link|<object|<embed|href="javascript:| on[a-z]+\s*=|#draft=|#edit=|127\.0\.0\.1|localhost|blob:|localStorage|indexedDB|chatgpt\.site/i.test(reviewed))
    assert(html.includes("default-src 'none'")&&html.includes('data:image/webp;base64,'))
    return path
  }
  try{
    await page.goto(site)
    await wait('#print:enabled')
    await page.locator('img').evaluate(img=>img.decode())
    assert.equal(await page.locator('.leaf').count(),11)
    assert.equal(await page.locator('.references a').count(),4)
    assert.equal(await page.locator('.station').count(),3)
    assert.equal(await page.locator('.station figure svg').count(),3)
    assert.equal(await page.locator('.responses>div').count(),6)
    assert.equal(await page.locator('.student-0 article').count(),3)
    assert.equal(await page.locator('.souvenir').count(),3)
    assert.equal(await page.locator('.permission article').count(),6)
    assert.equal(await page.locator('.accept article').count(),6)
    assert.match(await page.innerText('#stop-0'),/连珠/)
    assert.doesNotMatch(await page.innerText('#student-0'),/甲项|乙项|老师|符合/)
    await print('pilot')
    const html=await download('pilot')
    await page.reload()
    for(const size of sizes){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.evaluate(()=>scrollTo(0,0))
      await check(width+'-cover')
      if([390,1280,568,768,360].includes(width)){
        await tap('.stages a[href="#stop-0"]');await check(width+'-brief')
        assert.equal(page.url(),site)
        await page.locator('.references').evaluate(e=>e.scrollIntoView())
        await check(width+'-sources')
      }
    }
    await page.setViewportSize({width:390,height:844})
    const offline=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false,offline:true})
    const copy=await offline.newPage()
    const outside=[]
    copy.on('request',r=>{if(/^https?:/.test(r.url()))outside.push(r.url())})
    // This browser disallows file: navigation. Load only the downloaded bytes in a detached, offline document.
    await copy.setContent(await readFile(html,'utf8'))
    assert.equal(await copy.locator('.leaf').count(),11)
    assert(await copy.locator('img').evaluate(i=>i.complete&&i.naturalWidth>0))
    assert.deepEqual(outside,[])
    await copy.screenshot({path:out+'/offline.jpg',quality:96})
    await copy.pdf({path:out+'/offline.pdf',preferCSSPageSize:true,printBackground:true})
    await offline.close()
    await tap('#back')
    await wait('#fields [name=title]')
    await page.fill('#fields [name=title]','一页新讲解 & "课堂"')
    await tap('#keep');await page.locator('#status').filter({hasText:'本机第 1 版'}).waitFor()
    const url=page.url()
    await tap('#file');await tap('#body .primary')
    await wait('#print:enabled')
    assert.match(await page.innerText('#stop-0'),/一页新讲解 & "课堂"/)
    await shot('version')
    await tap('.stages a[href="#stop-0"]')
    assert.equal(page.url().split('=')[1],url.split('=')[1])
    await page.reload()
    await wait('#print:enabled')
    const custom=await download('local')
    assert(!(await readFile(custom,'utf8')).includes(url.split('=')[1]))
    await tap('#back');await page.locator('#status').filter({hasText:'已打开'}).waitFor()
    assert.equal(page.url(),url)
    await page.goto(site+'#draft=fake')
    await page.locator('#feedback').filter({hasText:'版本'}).waitFor()
    assert.equal(await page.locator('#packet .leaf').count(),0)
    await page.goto(site)
    await tap('#try');await wait('#sheet[open] [data-stage=route]')
    assert.equal(await page.innerText('#heading'),'在江南，三次读水')
    await shot('trial')
    await tap('[data-tour=begin]');await wait('#game[data-near=tea] #act.live')
    await tap('#act');await wait('[data-stage=look]')
    assert.match(await page.innerText('#sheet'),/壶边/)
    if(process.env.FULL){
      const play=s=>tap('[data-tour="'+s+'"]')
      const arrive=async pin=>{
        await page.locator('#game[data-near='+pin+'] #act.live').waitFor({timeout:48000})
        await page.waitForTimeout(790)
        await shot('arrived-'+pin);await tap('#act')
        await wait('[data-stage=look]')
      }
      await play('observed');await play('a');await play('b')
      await shot('water');await play('advance')
      await arrive('bell');await play('observed');await play('b');await shot('bell')
      await play('advance');await arrive('canal')
      await play('observed');await play('b');await shot('stone');await play('advance')
      await wait('[data-stage=ledger]')
      assert.equal(await page.locator('.tour article').count(),3)
      assert.match(await page.innerText('.tour article:last-of-type'),/照料水路/)
      assert.equal(await page.locator('#game').getAttribute('data-view'),process.env.FULL)
      await shot('walked');await tap('#sheet a.secondary')
    }else{
      await tap('#sheet .close');await tap('#head [data-do=options]');await tap('#sheet a.secondary')
    }
    await page.waitForURL(site);await wait('#print:enabled');assert.equal(page.url(),site)
    assert.deepEqual(errors,[]);assert.deepEqual([...server.missing],[])
    console.log('OK offline, copy, links, three stations, edition, no ID in download, trial walk, bad',bad.length)
    assert.deepEqual(bad,[])
  }catch(e){console.log(errors,bad.slice(0,2));await shot('failed');throw e}
  finally{await writeFile(out+'/packet.json',JSON.stringify({rows,bad,errors}))}
}finally{await browser.close();server.close()}
