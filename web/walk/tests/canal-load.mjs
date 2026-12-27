// Drop or delay only the canal bench. The ungraded source stays usable.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,readdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/walk/canal-load')
await mkdir(out,{recursive:true})
const all=await readdir(directory)
const search=async text=>{
  const targets=[]
  for(const name of all.filter(x=>x.endsWith('.js'))){
    if((await readFile(resolve(directory,name),'utf8')).includes(text))targets.push(name)
  }
  assert.equal(targets.length,1,text)
  return targets[0]
}
const chapter=await search('works-sketch')
const model=await search('as canalModel')
const server=await local({directory})
const browser=await launch()
const report=[]
const webgl=process.env.TEST_MODEL==='1'
const checks=webgl?['model','model-late']:['error','late','denied','reset']
const url=server.origin+'/?story=canal&lang=en'+(webgl?'':'&mode=map')
const closed='#sheet:not([open])'
try{
  for(const key of checks){
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    const page=await ctx.newPage()
    const go=s=>page.tap(s),wait=s=>page.locator(s).first().waitFor({state:'visible'})
    const shot=label=>page.screenshot({path:out+'/'+label+'.jpg',quality:94})
    const issues=[]
    const full=key==='denied'||key==='reset'
    if(full)issues.push(diagnostics(page))
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    let hits=0,unlock
    const blocked=new Promise(done=>unlock=done)
    const target=webgl?model:chapter
    const late=key.endsWith('late')
    if(!full)await page.route('**/'+target,async r=>{
      hits++
      if(late){await blocked;return r.continue()}
      if(hits===1)return r.fulfill({status:503,body:'temporary failure',contentType:'text/javascript'})
      return r.continue()
    })
    if(key==='denied')await page.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Not available','SecurityError')}})
    })
    await page.goto(url)
    await wait('.tale[lang=en] .canal-entry')
    assert.equal(hits,0)
    const requested=full?null:page.waitForRequest(r=>r.url().endsWith(target))
    await go('.canal-entry')
    if(requested)await requested
    if(late){
      await go('#sheet .close')
      const held=page.waitForResponse(r=>r.url().endsWith(target))
      unlock()
      await held
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      assert.equal(await page.locator(closed).count(),1)
      assert.equal(await page.locator('.court').count(),0)
      await go('#act')
      await wait('.canal-entry')
      await go('.canal-entry')
      await wait('.court[data-model="'+(webgl?'3d':'paper')+'"]')
      await shot(key)
    }else if(key==='error'){
      await wait('.tale[lang=en] .bridge-error')
      await shot(key)
      await go('[data-choice="2"]')
      await wait('.verdict')
      assert.match(await page.innerText('cite'),/隋书/)
      assert.equal(await page.locator('.bridge-note').count(),0)
      await go('#sheet .close')
      await go('#act')
      await wait('.canal-entry')
      await go('.canal-entry')
      await wait('.court[data-model=paper],.bridge-error')
      assert.equal(await page.locator('.bridge-error').count(),0,'fresh request on retry')
      assert.equal(hits,2)
    }else{
      await wait('.court[data-model=paper]')
      await go('[data-job=ship]')
      for(const k of ['oar','board','beam'])await go('[data-timber='+k+']')
      await go('[data-swap]')
      for(let n=0;n<3;n++)await go('[data-flow]')
      await go('[data-people=makers]')
      if(key==='reset'){
        const peer=await page.context().newPage()
        await peer.goto(url)
        await wait('.bridge-decide')
        await peer.evaluate(()=>localStorage.removeItem('guanzhi.walk.v1'))
        await page.waitForSelector('#sheet[open]',{state:'hidden'})
        assert(!await page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1'))?.labour))
        await peer.close()
      }else{
        await go('[data-file-canal]')
        const status=key==='denied'?'session':'saved'
        await wait('.bridge-note[data-labour=ship-makers][data-status='+status+']')
        await page.locator('.bridge-note').scrollIntoViewIfNeeded()
        await shot(key)
      }
    }
    assert.deepEqual(issues.flat(),[])
    assert.deepEqual(errors,[])
    report.push({key,hits,errors})
    console.log('OK',key,'network requests',hits)
    await ctx.close()
  }
}finally{
  await writeFile(out+'/limits.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
  server.close()
}
