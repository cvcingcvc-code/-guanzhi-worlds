// Interrupt a single optional resource, then serve the unmodified build.
// No artificial progress, user data or network services.
import {launch,local} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/reopen')
const directory=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
await mkdir(out,{recursive:true})
const files=new Map()
for(const name of (await readdir(directory)).filter(k=>/^chunk-.*\.js$/.test(k))){
  files.set(name,await readFile(resolve(directory,name),'utf8'))
}
function file(word){
  const matching=[...files].filter(([,code])=>code.includes(word))
  assert.equal(matching.length,1,word)
  return matching[0][0]
}
const chapter={family:file(' as familyRoute'),history:file(' as historyRoute'),css:'paths.css',tea:file('Tiying followed'),brief:file(' as briefPage')}
const before=process.env.BEFORE==='1'
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const gl=process.env.PLAY==='3d',mode=gl?'3d':'map',touch=width<900
const browser=await launch(),server=await local({directory})
const rows=[]
async function check(name,late=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
  const faults=[],external=[],statuses=[]
  let requests=0,release
  const held=new Promise(resolve=>release=resolve)
  const target=chapter[name]
  const test=name+(late?'-late':'')
  const frame=name==='brief'?page.frameLocator('iframe'):page
  const l=s=>frame.locator(s)
  const wait=s=>l(s).first().waitFor()
  const press=async b=>touch?b.tap():b.click()
  const click=s=>press(l(s))
  const shot=key=>page.screenshot({path:out+'/'+test+'-'+key+'.jpg',quality:95})
  page.setDefaultTimeout(gl?50000:16000)
  page.on('pageerror',e=>faults.push(e.message))
  page.on('response',r=>{if(r.status()>=400)statuses.push(new URL(r.url()).pathname.slice(1))})
  page.on('request',r=>{if(!r.url().startsWith(server.origin+'/')||r.method()!=='GET')external.push(r.method())})
  await page.route('**/'+target,async r=>{
    if(name==='brief'&&r.request().frame()===page.mainFrame())return r.continue()
    if(++requests===1){
      if(late){await held;return r.continue()}
      return r.fulfill({status:503,body:'unavailable',contentType:name==='css'?'text/css':'text/javascript'})
    }
    return r.continue()
  })
  const base=server.origin+'/?mode='+mode+'&'
  const relative=name==='tea'?'story=tea&lang=en':name==='history'?'route=history':'route=family#lens=freedom'
  try{
    let preview=''
    if(name==='brief'){
      await page.addInitScript(()=>{
        if(window===top){
          window.storyEvents=[]
          addEventListener('message',e=>{if(e.data?.ns==='guanzhi.walk.v1')storyEvents.push(e.data.type)})
        }
      })
      await page.goto(server.origin+'/embed.html?mode='+mode)
      await wait('#game[data-view="'+mode+'"]')
      if(await page.isVisible('#choose')&&!await page.isVisible('#chooser'))await press(page.locator('#choose'))
      await press(page.locator('#tailor'))
      await page.waitForSelector('#present:enabled')
      await page.selectOption('#language','en')
      await page.selectOption('#lens','freedom')
      preview=await page.innerText('#plan-title')
      await press(page.locator('#present'))
    }else{
      await page.goto(base+relative,{waitUntil:'commit'})
      await wait('#game[data-view="'+mode+'"]')
    }
    if(late){
      await wait(name==='brief'?'#loading-guide':'#open-records')
      const finished=page.waitForResponse(r=>r.url().endsWith('/'+target))
      await click('#sheet .close')
      await l('#sheet').waitFor({state:'hidden'})
      await click('#book')
      await wait('#sheet.sheet-journal')
      release()
      await finished
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await wait('#sheet.sheet-journal')
      assert.equal(requests,1)
      await shot('journal')
    }else{
      const message=name==='tea'?'.reading-error':name==='brief'?'#loading-guide':'#open-records'
      await l(message).filter({hasText:/load|unavailable|暂未|连接|取到|重试|try again/i}).first().waitFor()
      await shot('failed')
      const button=l(name==='tea'?'.tale-language':'[data-retry-reading]')
      const direct=await button.count()===1&&await button.isEnabled()
      const row={test,width,height,mode,requests,direct}
      rows.push(row)
      if(before){
        assert(!direct)
        if(name==='tea'){
          await click('[data-choice="0"]')
          await wait('.verdict')
          await click('.tale-language')
          await wait('.reading-error')
          assert.equal(requests,1)
          row.reopenedButNoNewRequest=true
          await shot('stuck')
        }
        console.log('Reproduced',test,requests,direct)
        return
      }
      assert(direct)
      const beforeURL=page.url()
      const proof=await button.evaluate(b=>{
        const r=b.getBoundingClientRect()
        return {w:r.width,h:r.height,reachable:b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}
      })
      assert(proof.w>=44&&proof.h>=44&&proof.reachable,JSON.stringify(proof))
      row.control=proof
      await press(button)
      if(name==='tea'){
        await wait('.tale[lang=en] .choices')
        assert.equal(await l('.reading-error').count(),0)
        await click('[data-choice="0"]')
        await wait('.tale[lang=en] .verdict')
        assert.match(await l('.verdict').innerText(),/matches/)
        assert.match(await l('cite').innerText(),/茶经/)
      }else{
        if(name==='brief'){
          await wait('.host-brief[lang=en]')
          assert.equal(await l('#heading').innerText(),preview)
          assert(!await page.isChecked('#report')&&!await page.isChecked('#complete-only'))
          await click('[data-enter]')
        }
        const history=name==='history'
        await wait(history?'[data-path=start]':'.f-route[data-viewpoint=freedom]')
        if(!history)assert.deepEqual(await l('[data-place]').evaluateAll(v=>v.map(b=>b.dataset.place)),['tea','terrace','letter'])
        if(name==='brief')assert((await page.evaluate(()=>storyEvents)).every(v=>['available','capabilities'].includes(v)))
        assert.equal(await l('[data-retry-reading]').count(),0)
      }
      await shot('ok')
      assert.equal(requests,2)
      assert.equal(page.url(),beforeURL)
      assert.equal(await frame.locator('#sheet').evaluate(s=>s.scrollWidth-s.clientWidth),0)
      assert.equal(await page.evaluate(()=>performance.getEntriesByType('navigation').length),1)
      row.recovered=requests
      assert.deepEqual(statuses,[target])
    }
    assert.deepEqual(faults,[])
    assert.deepEqual(external,[])
    console.log('OK',test,width,mode,'requests',requests)
  }catch(e){console.log(test,requests,faults,statuses);await shot('error');throw e}
  finally{release();await page.close()}
}
// The host has its own import. A failed host request must never cause
// the preview to send an offer automatically on reconnection.
async function host(){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'reduce'})
  const frame=page.frameLocator('iframe')
  const external=[],errors=[]
  let attempt=0
  page.setDefaultTimeout(gl?45000:18000)
  const press=s=>touch?page.tap(s):page.click(s)
  const snap=s=>page.screenshot({path:out+'/parent-'+s+'.jpg',quality:96})
  await page.addInitScript(()=>{
    if(window!==top){
      window.offers=[]
      addEventListener('message',e=>{if(e.data?.ns==='guanzhi.walk.v1'&&e.data.type==='present')offers.push(e.data.type)})
    }
  })
  const offers=()=>frame.locator('#game').evaluate(()=>window.offers.length)
  page.on('request',r=>{if(!r.url().startsWith(server.origin+'/')||r.method()!=='GET')external.push(r.method())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/'+chapter.brief,r=>{
    if(r.request().frame()===page.mainFrame()&&++attempt<=2)return r.fulfill({status:503,body:'unavailable',contentType:'text/javascript'})
    return r.continue()
  })
  try{
    await page.goto(server.origin+'/embed.html?mode='+mode)
    await frame.locator('#game[data-view="'+mode+'"]').waitFor()
    if(await page.isVisible('#choose')&&!await page.isVisible('#chooser'))await press('#choose')
    await press('#tailor')
    await page.waitForSelector('#plan-error:not([hidden])')
    await page.selectOption('#language','en')
    await page.selectOption('#lens','freedom')
    await page.selectOption('#audience','school')
    assert(await page.isDisabled('#present'))
    const direct=await page.isVisible('#retry-plan')
    const row={test:'parent',width,height,mode,direct,requests:attempt}
    rows.push(row)
    assert.equal(await offers(),0)
    await snap('failed')
    if(before){assert(!direct);return}
    assert(direct)
    if(width>height&&height<=550){
      const bounds=await page.locator('#plan-error').evaluate(p=>{
        const box=p.getBoundingClientRect(),d=p.closest('dialog').getBoundingClientRect()
        return {gap:d.bottom-box.bottom,covered:!!p.querySelector('*')||document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)!==p}
      })
      assert(!bounds.covered&&bounds.gap>=0,JSON.stringify(bounds))
      row.errorGap=bounds.gap
    }
    for(let i=1;i<=2;i++){
      await page.locator('#retry-plan').scrollIntoViewIfNeeded()
      const size=await page.locator('#retry-plan').boundingBox()
      assert(size.height>=44&&size.width>=44)
      await press('#retry-plan')
      if(i===1){
        await page.waitForSelector('#retry-plan:visible')
        assert(await page.isDisabled('#present'))
      }
      assert.equal(await offers(),0)
    }
    await page.waitForSelector('#present:enabled')
    assert.equal(await page.inputValue('#language'),'en')
    assert.equal(await page.inputValue('#lens'),'freedom')
    assert.equal(await page.inputValue('#audience'),'school')
    assert.equal(await page.innerText('#plan-path'),'Teahouse → Main hall → West gallery')
    assert.equal(await page.isVisible('#plan-error'),false)
    assert.equal(attempt,3)
    assert.equal(await offers(),0)
    assert.equal(await page.evaluate(()=>document.querySelector('#tailoring').scrollWidth-document.querySelector('#tailoring').clientWidth),0)
    await snap('ok')
    await press('#present')
    await frame.locator('#sheet .host-brief[lang=en]').waitFor()
    assert.equal(await offers(),1)
    assert.equal(await page.isChecked('#report'),false)
    assert.equal(await page.isChecked('#complete-only'),false)
    assert.deepEqual(errors,[]);assert.deepEqual(external,[])
    row.recovered=attempt
    console.log('OK host',width,'two failed, third ready, held until manual confirmation')
  }catch(e){console.log('Host',attempt,errors);await snap('error');throw e}
  finally{await page.close()}
}
try{
  for(const k of (process.env.CHAPTERS||'tea family history css brief parent').split(' '))if(k==='parent')await host();else await check(k)
  if(!before&&process.env.LATE==='1')for(const k of ['family','css','brief'])await check(k,true)
}finally{
  await writeFile(out+'/reopen.json',JSON.stringify({before,rows})+'\n')
  await browser.close();server.close()
}
