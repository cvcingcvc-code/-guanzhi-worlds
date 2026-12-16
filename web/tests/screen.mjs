/** Rehearse the real presentations with the loopback-only Python host shipped in the portfolio. */
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { launch, diagnostics } from './serve.mjs'

const [input,folder,...options]=process.argv.slice(2)
const screens={desk:[1440,900],small:[320,700],pocket:[390,844],wide:[844,390],thin:[568,320],
  tablet:[768,1024],square:[720,760],low:[412,605]}
assert(input&&folder)
assert(options.every(k=>Object.hasOwn(screens,k)))
const root=resolve(input), host=join(root,'serve.py')
const pageFile=path=>join(root,'screen',path)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const digest=async path=>hash(await readFile(path))
const book=JSON.parse((await readFile(pageFile('book.js'),'utf8')).replace(/^const guanzhiBooks = /,''))
const short=[1,2,4,8,10,11,13,14,15,17,18]
assert.deepEqual(book.short,short)
assert.deepEqual(Object.values(book.books).map(a=>a.slides.length),[18,14])
const facts={trial:book.trial,media:{},files:{},views:{},script:await digest(new URL(import.meta.url))}
for(const key of ['index.html','show.css','show.js','book.js','mark.svg'])facts.files[key]=await digest(pageFile(key))
facts.launcher=await digest(host)
assert.equal(facts.launcher,await digest('scripts/screen_host.py'))
for(const [key,item] of Object.entries(book.media)){
  const film=join(root,'exhibition/films',key+'.mp4')
  assert.equal(item.file,'../exhibition/films/'+key+'.mp4')
  assert.equal(item.sha256,await digest(film))
  facts.media[key]=item.sha256
}
await mkdir(folder,{recursive:true})
const child=spawn('python3',[host,'--port','0'],{cwd:root,stdio:['ignore','pipe','pipe']})
const lines=createInterface({input:child.stdout})
const origin=await Promise.race([once(lines,'line').then(([x])=>new URL(x).origin),
  once(child,'exit').then(()=>{throw Error('Playback server stopped before binding')})])
let browser
try{
  assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
  child.stderr.resume()
  const path='/exhibition/films/reel.mp4'
  assert.equal((await fetch(origin+'/',{method:'HEAD'})).url,origin+'/screen/')
  const file=await readFile(join(root,path))
  const res=await fetch(origin+path,{headers:{Range:'bytes=9537-66000'}})
  assert.equal(res.status,206)
  assert.equal(res.headers.get('content-range'),'bytes 9537-66000/'+file.length)
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),file.subarray(9537,66001))
  const suffix=await fetch(origin+path,{headers:{Range:'bytes=-1024'}})
  assert.deepEqual(Buffer.from(await suffix.arrayBuffer()),file.subarray(-1024))
  assert.equal((await fetch(origin+path,{method:'HEAD',headers:{Range:'bytes='+file.length+'-'}})).status,416)
  assert.equal((await fetch(origin+'/serve.py')).status,404)
  facts.seek='matched two byte ranges, unsatisfiable range returned 416'
  browser=await launch()
  facts.browser=browser.version()
  for(const name of (options.length?options:Object.keys(screens)))facts.views[name]=await test(name)
  await writeFile(join(folder,'screen-check.json'),JSON.stringify(facts,null,2)+'\n')
}finally{
  if(browser)await browser.close()
  lines.close()
  child.kill()
}

async function test(name){
  const [width,height]=screens[name]
  const touch=name!=='desk'
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
      reducedMotion:'reduce',locale:'zh-CN'})
  const errors=diagnostics(page),requests=[]
  const visit={width,height,touch,shots:{},movies:{},decoded:[],layout:{}}
  const at=key=>page.locator(key)
  const press=key=>page.keyboard.press(key)
  const hit=sel=>touch?at(sel).tap():at(sel).click()
  const go=async route=>{
    const link=origin+'/screen/index.html#'+route
    const dest=route.split('/'),i=Number(dest[1])-1
    const deck=dest[0]==='short'?'defense':dest[0]
    const row=book.books[deck].slides[dest[0]==='short'?short[i]-1:i]
    await page.goto(link)
    await page.waitForFunction(src=>document.querySelector('#page')?.getAttribute('src')==='./'+src,row.image)
    await at('#page').evaluate(el=>el.decode())
  }
  const shot=async tag=>{
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].filter(im=>im.clientWidth&&im.src).map(im=>im.decode()))
    })
    visit.shots[tag]=hash(await page.screenshot({path:join(folder,name+'-'+tag+'.png'),animations:'disabled'}))
  }
  const check=async tag=>{
    const state=await page.evaluate(()=>{
      const layout={}
      for(const key of ['body','main','#page','#turn','#play','#notes','aside section','#reading','#menu','nav','#contents','#list']){
        const e=document.querySelector(key),b=e.getBoundingClientRect()
        if(e.hidden||!b.width||!b.height)continue
        layout[key]=[b.left,b.top,b.right,b.bottom,e.scrollWidth-e.clientWidth].map(Math.round)
      }
      return layout
    })
    for(const [id,[x,y,r,b,overflow]] of Object.entries(state))
      assert(x>=-1&&y>=-1&&r<=width+1&&b<=height+1&&overflow<=1,name+' '+tag+' '+id+' '+state[id])
    if(tag==='notes')assert(state['aside section'][3]-state['aside section'][1]>=84,'insufficient note area')
    visit.layout[tag]=state
  }
  const decode=async row=>{
    const found=await at('#page').evaluate(async img=>{
      await img.decode()
      const c=document.createElement('canvas')
      c.width=img.naturalWidth
      c.height=img.naturalHeight
      const ctx=c.getContext('2d')
      ctx.drawImage(img,0,0)
      const pix=ctx.getImageData(0,0,c.width,c.height).data
      const rgb=new Uint8Array(c.width*c.height*3)
      for(let i=0,j=0;i<pix.length;i+=4){
        rgb[j++]=pix[i]
        rgb[j++]=pix[i+1]
        rgb[j++]=pix[i+2]
      }
      const digest=await crypto.subtle.digest('SHA-256',rgb)
      return [c.width,c.height,Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')]
    })
    assert.deepEqual(found,[1920,1080,row.rgb])
    assert.equal(await at('#speech').textContent(),row.notes)
    visit.decoded.push(row.image)
  }
  page.on('request',req=>requests.push(req.url()))
  try{
    await go('defense/13')
    await shot('launch')
    await check('launch')
    await hit('#outline')
    await check('notes')
    await shot('notes')
    await hit('#timer')
    await page.waitForFunction(()=>document.querySelector('time').textContent!=='00:00')
    await hit('#timer')
    assert.equal(await at('#timer').textContent(),'继续计时')
    await hit('#reset')
    assert.equal(await at('time').textContent(),'00:00')
    await hit('#menu')
    await shot('contents')
    await check('contents')
    await hit('[data-name="short"]')
    assert.equal(await at('#list button').count(),11)
    await hit('#list li:nth-child(7) button')
    assert.equal(new URL(page.url()).hash,'#short/7')
    await decode(book.books.defense.slides[12])
    await hit('#dismiss')
    await hit('#next')
    await check('next')
    assert.equal(await at('#title').textContent(),book.books.defense.slides[13].title)
    assert.deepEqual(visit.layout.next['#turn'],visit.layout.launch['#turn'],'next button moved')
    await hit('#prev')
    await press('Home')
    assert.equal(await at('#prev').isDisabled(),true)
    await press('End')
    assert.equal(await at('#next').isDisabled(),true)
    await press('PageUp')
    assert.equal(await at('#title').textContent(),book.books.defense.slides[16].title)
    await press('PageDown')
    assert.equal(await at('#next').isDisabled(),true)
    await press('m')
    await hit('[data-name="portfolio"]')
    await hit('#list li:first-child button')
    assert.equal(new URL(page.url()).hash,'#portfolio/1')
    await decode(book.books.portfolio.slides[0])
    if(!touch){
      for(const [kind,edition] of Object.entries(book.books)){
        await go(kind+'/1')
        for(const row of edition.slides){
          if(row.page>1)await press('ArrowRight')
          await decode(row)
        }
      }
    }
    assert(!requests.some(url=>url.endsWith('.mp4')))
    const samples={}
    for(const [kind,edition] of Object.entries(book.books)){
      for(const row of edition.slides)if(row.movie)samples[row.movie]=kind+'/'+row.page
    }
    assert.deepEqual(Object.keys(samples).sort(),Object.keys(book.media).sort())
    samples.reel='defense/13'
    for(const id of touch?['reel']:Object.keys(samples)){
      const route=samples[id]
      await go(route)
      const cue=book.media[id]
      await at('video').evaluate(el=>el.addEventListener('playing',()=>el.pause(),{once:true}))
      if(touch)await hit('#play')
      else await press('v')
      await page.waitForFunction(()=>{
        const v=document.querySelector('video')
        return v.readyState>=2&&v.paused&&v.currentSrc
      })
      const actual=await at('video').evaluate(async v=>{
        const seek=new Promise(done=>v.addEventListener('seeked',done,{once:true}))
        v.currentTime=v.duration*.5
        await seek
        return {width:v.videoWidth,height:v.videoHeight,seconds:v.duration,src:new URL(v.currentSrc).pathname,
            sound:!v.muted,seek:v.currentTime}
      })
      assert.deepEqual([actual.src,actual.seconds,actual.sound],['/exhibition/films/'+id+'.mp4',cue.seconds,cue.sound])
      assert.equal(actual.seek,cue.seconds*.5)
      visit.movies[id]=actual
      if(id==='reel'){
        await shot('movie')
        await at('video').evaluate(async v=>{v.currentTime=v.duration-.3;await v.play()})
      }else await hit('#back')
      await at('#cinema').waitFor({state:'hidden'})
      assert.equal(await at('video').getAttribute('src'),null)
      assert.equal(new URL(page.url()).hash,'#'+route)
    }
    assert(!requests.some(url=>url.endsWith('.glb')))
    const route=touch?'portfolio/13':'defense/14'
    await go(route)
    if(touch)await hit('#play')
    else await press('g')
    const canvas=at('#model .gz-viewer[data-phase=ready] canvas')
    await canvas.waitFor({state:'visible'})
    assert(await at('#model [data-shot="stern"][aria-pressed=true]').isVisible())
    await canvas.focus()
    const before=hash(await canvas.screenshot())
    await press('ArrowRight')
    const after=hash(await canvas.screenshot())
    assert.notEqual(after,before)
    assert.equal(new URL(page.url()).hash,'#'+route)
    if(!touch){
      const c=await canvas.boundingBox()
      await page.mouse.move(c.x+c.width*.35,c.y+c.height*.45)
      await page.mouse.down()
      await page.mouse.move(c.x+c.width*.63,c.y+c.height*.49,{steps:6})
      await page.mouse.up()
      visit.dragged=hash(await canvas.screenshot())
      assert.notEqual(visit.dragged,after)
    }
    await shot('viewer')
    const visible=await at('#model').evaluate(el=>{
      const c=el.querySelector('canvas')
      const rect=c.getBoundingClientRect()
      return {level:el.querySelector('.gz-viewer').dataset.level,
        overflow:[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight],
        buffer:[c.width,c.height],projected:[rect.width,rect.height]}
    })
    visit.live={route,before,after,...visible}
    assert(visible.overflow.every(n=>n<=1),'viewer clipped '+visible.overflow)
    if(!touch){
      await hit('#model [data-shot="tea"]')
      await at('#model .gz-viewer[data-phase=ready] [data-shot="tea"][aria-pressed=true]').waitFor()
      await press('g')
    }else await hit('#leave-model')
    assert(!await at('#model').isVisible())
    assert.equal(await at('#mount canvas').count(),0)
    assert.equal(new URL(page.url()).hash,'#'+route)
    assert(requests.some(url=>url.endsWith('.glb')))
    if(!touch){
      await go('short/9')
      await press('g')
      await at('#model .gz-viewer[data-phase=ready] [data-shot="axis"][aria-pressed=true]').waitFor()
      await shot('snow')
      await press('Escape')
      await at('#model').waitFor({state:'hidden'})
      assert.equal(await at('#mount canvas').count(),0)
      assert.equal(new URL(page.url()).hash,'#short/9')
      visit.live.secondRoute='short/9'
    }
    await go('defense/13')
    await hit('#outline')
    await hit('#full')
    await page.waitForFunction(()=>document.fullscreenElement===document.documentElement)
    assert(await at('#notes').isHidden())
    await page.waitForFunction(()=>document.body.classList.contains('still'),null,{timeout:15000})
    await shot('full')
    await press('f')
    await page.waitForFunction(()=>!document.fullscreenElement)
    assert(!requests.some(s=>new URL(s).origin!==origin))
    assert.deepEqual(errors,[])
    visit.externalRequests=0
    visit.errors=errors
    console.log('OK',name,visit.decoded.length,'RGB checks',Object.keys(visit.movies))
    return visit
  }catch(e){
    console.error(name,page.url(),errors)
    await page.screenshot({path:join(folder,name+'-failed.png')})
    throw e
  }finally{await page.close()}
}
