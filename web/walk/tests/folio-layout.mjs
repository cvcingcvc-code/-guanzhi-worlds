import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {launch,local,diagnostics} from '../../tests/serve.mjs'

const out=resolve(process.env.OUT||'.artifacts/walk/folio-layout')
await mkdir(out,{recursive:true})
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=process.env.COMPOSITE?await launch():await chromium.launch({headless:true,executablePath:process.env.CHROMIUM??'/usr/bin/chromium',
  args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']})
const ids=['boat','tea','bell','canal','rice','law','terrace','letter','catkin','drum']
const dims=[[844,390,0,0],[844,390,47,21],[812,375,44,21],[740,360,32,18],[667,375,0,0],[568,320,0,0],[932,430,59,21]]
const failures=[]
let samples=0
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(16000)
  const errors=diagnostics(page),cdp=await page.context().newCDPSession(page)
  await page.addInitScript(found=>localStorage.setItem('guanzhi.walk.v1',JSON.stringify({found,saved:{}})),ids)
  await page.goto(server.origin+'/?mode=map')
  const tap=s=>page.tap(s)
  const resize=async ([width,height,side,bottom])=>{
    await page.setViewportSize({width,height})
    await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom,left:side,right:side}})
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
  }
  await page.waitForSelector('#game[data-view=map]')
  for(const id of process.env.ONLY?.split(',')||ids){
    await resize(dims[0])
    await tap('#book')
    if(ids.indexOf(id)>=5)await tap('[data-journal=snow]')
    await tap('[data-review='+id+']')
    await tap('[data-object='+id+']')
    await page.waitForSelector('.object-page')
    for(let n=0;n<2;n++){
      if(n)await tap('[data-angle="1"]')
      for(const size of dims){
        const [w,h,side,bottom]=size
        await resize(size)
        const key=[id,n,w,side].join('-')
        const issues=await page.evaluate(({side,bottom})=>{
          const d=document.querySelector('#sheet'),b=d.getBoundingClientRect()
          const list=[]
          if(d.scrollWidth>d.clientWidth+1)list.push('horizontal overflow')
          if(b.left<side-1||b.right>innerWidth-side+1||b.bottom>innerHeight-bottom+1)list.push('inset')
          if(d.scrollTop>2)list.push('scrolled')
          for(const item of d.querySelectorAll('.object-page header,.object-image,[data-angle],[data-unroll],[data-plum],[data-timber],.object-page .cue,header [data-return]')){
            const box=item.getBoundingClientRect()
            if(box.top<b.top-1||box.bottom>b.bottom+1)list.push([item.className,Math.ceil(box.bottom-b.bottom)])
            if(item.matches('button')){
              const target=document.elementFromPoint((box.left+box.right)/2,(box.top+box.bottom)/2)
              if(!item.contains(target)||box.height<43.5)list.push(['tap '+item.innerText,box.height,target?.outerHTML.slice(0,86)])
            }
          }
          return list
        },{side,bottom})
        samples++
        if(issues.length)failures.push({key,issues})
        if(n&&['letter','terrace','catkin'].includes(id))await page.screenshot({path:out+'/'+key+'.jpg',quality:93})
        if(n===1&&id==='letter'){
          await tap('[data-unroll]')
          await page.waitForSelector('#letter-title')
          for(let strip=0;strip<3;strip++){
            await tap('[data-strip="'+strip+'"]')
            const cut=await page.locator('#sheet').evaluate(sheet=>{
              const edge=sheet.getBoundingClientRect(),miss=[]
              for(const el of sheet.querySelectorAll('.petition .leaf-words,.petition .roll,.petition nav button,.petition [data-advance],.petition header button')){
                const r=el.getBoundingClientRect()
                if(r.top<edge.top-1||r.bottom>edge.bottom+1||r.left<edge.left-1||r.right>edge.right+1)miss.push([el.className,Math.ceil(r.bottom-edge.bottom)])
              }
              if(sheet.scrollTop>1)miss.push('scrolled')
              return miss
            })
            if(cut.length)failures.push({key,strip,cut})
            if(strip===1)await page.screenshot({path:out+'/unroll-'+w+'-'+side+'.jpg',quality:93})
          }
          await tap('[data-advance]')
          await page.waitForSelector('[data-unroll]')
          assert.equal(await page.locator('[data-angle="1"]').getAttribute('aria-pressed'),'true')
          assert.equal(await page.locator('#sheet').evaluate(s=>s.scrollTop),0)
        }
      }
    }
    await tap('.object-page summary')
    const link=page.locator('.object-page details a').first()
    await link.scrollIntoViewIfNeeded()
    assert(await link.isVisible())
    // The second return control follows the source notes. It should be
    // reachable and untangled from the close button after reading to the end.
    const back=page.locator('.object-page .primary')
    await back.scrollIntoViewIfNeeded()
    assert(await back.evaluate(b=>{
      const {x,y,width,height}=b.getBoundingClientRect()
      return height>=44&&b.contains(document.elementFromPoint(x+width/2,y+height/2))
    }))
    await back.tap()
    await page.waitForSelector('#sheet .tale')
    await tap('#sheet .close')
  }
  assert.deepEqual(errors,[])
  console.log('Observations',{samples,misses:failures.length,first:JSON.stringify(failures[0])})
  assert.equal(failures.length,0)
}finally{
  await writeFile(out+'/report.json',JSON.stringify({samples,failures},null,2))
  await browser.close();server.close()
}
