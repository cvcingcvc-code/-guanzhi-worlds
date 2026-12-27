// Hold a real subresource while typing. The input must survive the first
// pageshow, but navigation away must not expose it to the next reader.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/guide-load')
const root=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const browser=await launch(),rows=[]
await mkdir(out,{recursive:true})
const test=async(width,height,resource)=>{
  const streams=new Map(),gates=[]
  const slow=await local({directory:root,streams})
  const touch=width<900
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
  const tap=s=>touch?page.tap(s):page.click(s)
  const errors=diagnostics(page)
  const token='我想听桥下的钟声，Q739'
  const suffix=resource==='/seal.svg'?'seal':'module'
  const key=width+'-'+suffix
  const shot=name=>page.screenshot({path:out+'/'+key+'-'+name+'.jpg',quality:94})
  page.setDefaultTimeout(15000)
  page.on('request',r=>{
    if(new URL(r.url()).origin!==slow.origin||r.method()!=='GET'||/Q739|桥下的钟声/.test(decodeURI(r.url())))errors.push('unexpected outbound request')
  })
  await page.addInitScript(()=>addEventListener('pageshow',()=>document.documentElement.dataset.shown='yes',{once:true}))
  const resume=()=>{
    streams.clear()
    for(const gate of gates.splice(0))gate()
  }
  try{
    streams.set(resource,(body,res)=>{
      res.setHeader('Content-Type',suffix==='seal'?'image/svg+xml':'text/javascript')
      res.setHeader('Content-Length',body.length)
      res.write(body.subarray(0,5))
      gates.push(()=>res.end(body.subarray(5)))
    })
    await page.goto(slow.origin+'/guide.html?mode=map',{waitUntil:'commit'})
    await page.waitForSelector(suffix==='seal'?'body[data-page=intro]':'#note')
    await page.fill('#note',token)
    assert.equal(await page.inputValue('#note'),token)
    assert.equal(await page.locator('html[data-shown=yes]').count(),0)
    assert(gates.length>0)
    await shot('typing')
    resume()
    await page.waitForSelector('html[data-shown=yes]')
    await page.waitForSelector('body[data-page=intro]')
    const pass=await page.inputValue('#note')===token&&await page.isEnabled('#send')
    rows.push({width,height,resource,pass})
    await shot('loaded')
    if(!pass)return
    assert.match(await page.innerText('#length'),new RegExp('^'+token.length+' / 240$'))
    await tap('#send')
    await page.waitForSelector('body[data-page=question]')
    assert.equal(await page.innerText('.my'),token)
    await tap('[data-confirm]')
    await page.waitForSelector('body[data-page=result]')
    await page.fill('#note','Q739 补充草稿')
    await tap('#catalog')
    await page.waitForURL(/graph\.html/)
    await page.goBack()
    await page.waitForSelector('body[data-page=intro]')
    await page.waitForLoadState('load')
    assert.equal(await page.inputValue('#note'),'')
    assert.equal(await page.locator('.my').count(),0)
    assert(await page.isDisabled('#send'))
    await shot('back')
    await page.fill('#note','Q739')
    await page.reload()
    assert.equal(await page.inputValue('#note'),'')
    assert(await page.isDisabled('#send'))
    assert(!await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,location.href,history.state]).includes('Q739')))
    assert.deepEqual(errors,[])
  }finally{resume();await page.close();slow.close()}
}
const recover=async(width,height)=>{
  const failures=new Map([['/guide.js',(_,res)=>{res.writeHead(503,{'Content-Type':'text/javascript'});res.end()}]])
  const failed=await local({directory:root,streams:failures})
  const touch=width<900
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const url=failed.origin+'/guide.html?mode=map&lang=en'
  const bad=[],statuses=[],faults=[]
  page.setDefaultTimeout(14000)
  page.on('request',r=>{
    if(r.method()!=='GET'||new URL(r.url()).origin!==failed.origin||r.url().includes('Q739'))bad.push('unexpected request')
  })
  page.on('response',r=>{
    if(new URL(r.url()).pathname==='/guide.js')statuses.push(r.status())
    else if(r.status()>=400)bad.push('unrelated error')
  })
  page.on('pageerror',e=>faults.push(e.message))
  try{
    await page.goto(url)
    await page.waitForSelector('#retry')
    assert(await page.isDisabled('#lang'))
    await page.fill('#note','Q739 重新载入')
    assert(await page.isDisabled('#send'))
    assert.match(await page.innerText('.opening'),/会清空/)
    assert.match(await page.innerText('.opening'),/clears your draft/)
    assert((await page.locator('#retry').boundingBox()).height>=44)
    await page.screenshot({path:out+'/'+width+'-503.jpg',quality:94})
    failures.clear()
    if(touch)await page.tap('#retry')
    else await page.click('#retry')
    await page.waitForSelector('body[data-page=intro]')
    assert.equal(page.url(),url)
    assert.equal(await page.getAttribute('html','lang'),'en')
    assert.equal(await page.inputValue('#note'),'')
    assert.equal(await page.locator('#retry').count(),0)
    assert(await page.isEnabled('#lang'))
    await page.fill('#note','Who was Lu Yu?')
    await page.click('#send')
    await page.waitForSelector('body[data-page=question]')
    assert.deepEqual(statuses,[503,200])
    assert.deepEqual(bad,[])
    assert.deepEqual(faults,[])
    rows.push({width,height,resource:'guide.js',statuses,pass:true})
    console.log('Recovered guide',width,statuses)
  }finally{await page.close();failed.close()}
}
try{
  for(const [w,h] of [[390,844],[1280,800]])for(const resource of ['/seal.svg','/guide.js']){
    await test(w,h,resource)
  }
  console.log('Guide input retained',rows.filter(r=>r.pass).length,'/',rows.length)
  assert.equal(rows.length,4)
  assert(rows.every(r=>r.pass),'Draft cleared before submit')
  for(const [w,h] of [[360,740],[1280,800]])await recover(w,h)
}finally{
  await writeFile(out+'/typing.json',JSON.stringify(rows,null,2))
  await browser.close()
}
