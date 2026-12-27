// Measure the file actually served. Compare the browser's serialized CSSOM
// and the rendered pixels, including cascaded declarations in media queries.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const dist=resolve(process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url)))
const out=resolve(process.env.OUT||'.artifacts/walk/styles')
await mkdir(out,{recursive:true})
const before=await readFile(new URL('../walk.css',import.meta.url))
const after=await readFile(dist+'/walk.css')
const hash=b=>createHash('sha256').update(b).digest('hex')
const sizes=b=>({bytes:b.length,gzip:gzipSync(b).length,sha256:hash(b)})
const profile={before:sizes(before),after:sizes(after),browser:'',rules:0,screens:[],notes:'Playwright, loopback, map mode, reduced motion. Gzip 6 per file, no transport estimate.'}
const dims=process.env.SIZES||'360x740 375x812 390x844 393x852 430x932 768x1024 844x390 1280x800 1440x900 1920x1080 568x320'
const files=new Map()
const server=await local({directory:dist,files})
const browser=await launch()
const problems=[]
try{
  profile.browser=browser.version()
  const checker=await browser.newPage()
  const parse=buf=>checker.evaluate(css=>{
    const sheet=new CSSStyleSheet()
    sheet.replaceSync(css)
    return Array.from(sheet.cssRules,x=>x.cssText)
  },buf.toString())
  const a=await parse(before),b=await parse(after)
  assert.equal(b.length,a.length)
  profile.rules=a.length
  for(const [i,rule] of a.entries())assert.equal(b[i],rule,'CSSOM at '+i)
  profile.cssom=hash(JSON.stringify(a))
  console.log('CSSOM',a.length,profile.before,profile.after)
  assert(after.length<before.length)
  assert(profile.after.gzip<profile.before.gzip)
  await checker.close()
  for(const size of dims.split(' ')){
    const [width,height]=size.split('x').map(Number),touch=width<900
    const captures={}
    for(const kind of ['source','build']){
      const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
      const errors=diagnostics(page)
      page.setDefaultTimeout(65000)
      // Serve both via identical HTTP paths and cache policy. A Playwright
      // route on only one side also changes unrelated image responses.
      if(kind==='source')files.set('/walk.css',before)
      else files.delete('/walk.css')
      const press=sel=>touch?page.tap(sel):page.click(sel)
      const ready=sel=>page.waitForSelector(sel)
      const snap=async key=>{
        await page.evaluate(async()=>{
          await document.fonts.ready
          await Promise.all(Array.from(document.images,x=>x.decode()))
        })
        const dims=await page.evaluate(()=>{
          const panel=document.querySelector('dialog[open]')||document.getElementById('game')
          const r=Array.from(panel.querySelectorAll('button,a,input,h1,h2,p'),x=>{
            const rect=x.getBoundingClientRect()
            return [rect.x,rect.y,rect.width,rect.height]
          })
          return {extra:panel.scrollWidth-panel.clientWidth,layout:r}
        })
        assert(dims.extra<=1,'horizontal overflow in '+key)
        const bytes=await page.screenshot({animations:'disabled',caret:'hide',path:out+'/'+size+'-'+key+'-'+kind+'.png'})
        const sample={pixels:hash(bytes),layout:hash(JSON.stringify(dims)),boxes:dims.layout.length}
        if(kind==='source')captures[key]=sample
        else{
          profile.screens.push({size,key,...sample})
          if(JSON.stringify(sample)!==JSON.stringify(captures[key]))problems.push({size,key,expected:captures[key],sample})
        }
      }
      const resource=page.waitForResponse(res=>res.url().endsWith('/walk.css'))
      await page.goto(server.origin+'/?mode=map')
      assert.equal(hash(await (await resource).body()),kind==='source'?profile.before.sha256:profile.after.sha256)
      await ready('#game[data-view="map"]')
      await snap('river')
      await press('#head [data-do=atlas]')
      await ready('.map-row')
      await snap('atlas')
      await page.goto(server.origin+'/?mode=map&story=law')
      await ready('.tale .choices')
      await snap('tale')
      await press('.bridge-entry')
      await ready('.court[data-model=paper]')
      await press('[data-lamp=road]')
      await press('.bridge-next')
      await snap('bridge')
      assert.deepEqual(errors,[])
      await page.close()
    }
    console.log('Compared',size,'cumulative differences',problems.length)
  }
  assert.deepEqual(problems,[])
}finally{
  await writeFile(out+'/styles.json',JSON.stringify({...profile,problems},null,2)+'\n')
  await browser.close()
  server.close()
}
