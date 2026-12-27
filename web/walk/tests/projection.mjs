// Exercise actual media on loopback. Never bind a general file server.
import {launch} from '../../tests/serve.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/film-view')
await mkdir(out,{recursive:true})
const kit=process.env.KIT||fileURLToPath(new URL('../../../showcase/wenjing/film',import.meta.url))
const browser=await launch()
const server=spawn('python3',[resolve(kit,'serve.py'),resolve(process.env.MEDIA||kit)],{stdio:['ignore','pipe','inherit']})
const log=[],issues=[],errors=[],played=[]
try{
 const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Could not start the viewer')})])
 const home=line.toString().trim()
 assert.match(home,/^http:\/\/127\.0\.0\.1:\d+\/$/)
 for(const [file,range,code,bytes] of [['WenJing-090s.mp4','bytes=16-127',206,112],['WenJing-300s.srt','bytes=-6',206,6],['WenJing-030s.mp4','bytes=99-0',416,0],['serve.py',null,404,0]]){
  const r=await fetch(home+file,{headers:range?{Range:range}:{}})
  assert.equal(r.status,code)
  assert.equal((await r.arrayBuffer()).byteLength,bytes)
 }
 assert(['0','1',undefined].includes(process.env.DESK),'DESK must be 0 (touch) or 1 (mouse)')
 const touch=process.env.DESK!=='1'
 const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1440,height:900}})
 page.setDefaultTimeout(42000)
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('request',req=>{if(!req.url().startsWith(home))errors.push('external')})
 const tap=s=>touch?page.tap(s):page.click(s)
 const video=page.locator('video')
 const ready=()=>page.waitForFunction(()=>document.querySelector('video').readyState>=2)
 const scan=async(label)=>{
  const data=await page.evaluate(()=>{
   const bugs=[]
   if(document.documentElement.scrollWidth>innerWidth+1)bugs.push('document')
   for(const node of document.querySelectorAll('button,a,h2,header,video,footer')){
    const b=node.getBoundingClientRect()
    if(!b.width)continue
    if(b.left< -1||b.right>innerWidth+1||node.scrollWidth>node.clientWidth+1)bugs.push(node.className||node.nodeName)
    if(node.matches('button,a')&&(b.height<44||b.width<44))bugs.push('small '+node.textContent)
   }
   return {width:innerWidth,height:innerHeight,bugs}
  })
  log.push({label,...data})
  if(data.bugs.length)issues.push({label,...data})
  await page.screenshot({path:resolve(out,label+'.jpg'),quality:93,fullPage:true})
 }
 await page.goto(home)
 await ready()
 assert.equal(await video.evaluate(v=>v.duration),90)
 await scan('01-open')
 const shown=await page.isVisible('#quote')
 if(shown)await tap('#big')
 assert(await page.isHidden('#quote'))
 await tap('#big')
 assert(await page.isVisible('#quote'))
 for(const [index,length,chapters] of [[1,30,5],[2,90,6],[3,180,5],[4,300,7]]){
   await tap('nav button:nth-child('+index+')')
   await ready()
   const file='WenJing-'+String(length).padStart(3,'0')+'s'
   assert.equal(await page.getAttribute('#film','href'),file+'.mp4')
   assert.equal(await page.getAttribute('#text','href'),file+'.srt')
   assert.equal(await video.evaluate(v=>v.duration),length)
   assert.equal(await page.locator('#steps button').count(),chapters)
   assert.equal(await video.evaluate(v=>v.paused),true)
   await scan('02-'+length)
   for(let j=chapters;j>0;j--){
     const sel='#steps button:nth-child('+j+')'
     if(touch&&j===chapters)await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
     await tap(sel)
     await video.evaluate(v=>new Promise((ok,fail)=>{
       const t=setTimeout(()=>fail(Error('No decoded frame')),25000)
       v.requestVideoFrameCallback((_,f)=>{v.pause();clearTimeout(t);ok(f.mediaTime)})
     }))
     await page.waitForFunction(s=>document.querySelector(s).hasAttribute('aria-current')&&!document.querySelector('video').seeking,sel)
     const rect=await video.boundingBox()
     assert(rect.y>=-1&&rect.y+rect.height<=page.viewportSize().height+1)
     const t=await video.evaluate(v=>v.currentTime)
     const [m,s]=(await page.innerText(sel+' time')).split(':').map(Number)
     assert(t>=m*60+s-.05&&t<m*60+s+4,'Bad seek '+t)
     const caption=await page.innerText('#quote')
     assert(caption.length>=4)
     const bounds=await page.locator('#quote').boundingBox()
     assert(bounds.width>240&&bounds.height>20)
     played.push({seconds:length,chapter:j,time:t,caption})
     if(j===chapters||length===300&&j===6)await scan('03-'+length+'-'+j)
   }
   await tap('#begin')
   await page.waitForFunction(()=>{const v=document.querySelector('video');return !v.paused&&v.currentTime>.04})
   await video.evaluate(v=>v.pause())
   console.log(length,chapters,'OK')
 }
 await tap('#steps button:nth-child(6)')
 await page.waitForFunction(()=>document.querySelector('video').currentTime>=219)
 await video.evaluate(v=>v.pause())
 assert.match(await page.innerText('#quote'),/实录取自/)
 await page.evaluate(()=>scrollTo(0,0))
 for(const size of (process.env.SIZES||'320x568 360x740 375x812 390x844 393x852 430x932 568x320 844x390 768x1024 1024x768 1280x800 1440x900 1920x1080').split(' ')){
   const [width,height]=size.split('x').map(Number)
   await page.setViewportSize({width,height})
   if(size==='568x320'||size==='360x740'){
      await tap('#steps button:last-child')
      await page.waitForFunction(()=>{const v=document.querySelector('video');return v.currentTime>=262&&!v.seeking})
      await video.evaluate(v=>v.pause())
      assert.match(await page.innerText('#quote'),/最后一条路/)
      const b=await video.boundingBox()
      assert(b.y>=-1&&b.y+b.height<=height+1)
   }
   await scan('04-'+size)
 }
 await page.setViewportSize(touch?{width:360,height:740}:{width:1280,height:800})
 await page.route('**/WenJing-030s.mp4',route=>route.fulfill({status:404,body:''}))
 await tap('nav button')
 await page.waitForSelector('#broken button')
 await scan('05-error')
 await page.unroute('**/WenJing-030s.mp4')
 await tap('#broken button')
 await ready()
 assert(await page.isHidden('#broken'))
 await scan('06-return')
 // Navigate to a different document on the same origin. Running the event
 // handler in place would not prove it receives real lifecycle events.
 await tap('#begin')
 await page.waitForFunction(()=>{const v=document.querySelector('video');return !v.paused&&v.currentTime>.04})
 await page.evaluate(()=>{
    document.addEventListener('visibilitychange',e=>{
      if(document.hidden)sessionStorage.setItem('viewer-exit',JSON.stringify([e.isTrusted,document.querySelector('video').paused]))
    })
 })
 await page.goto(home+'?next=layout')
 await ready()
 const hidden=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('viewer-exit')))
 assert.deepEqual(hidden,[true,true])
 assert(await video.evaluate(v=>v.paused))
 console.log('trusted hidden event on navigation, paused and returned idle')
 assert.deepEqual(errors,[])
 assert.deepEqual(issues,[])
}finally{
 await writeFile(resolve(out,'player.json'),JSON.stringify({log,issues,errors,played},null,2)+'\n')
 await browser.close()
 server.kill()
}
