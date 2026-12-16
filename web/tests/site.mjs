/** Exercise the optional exhibition via loopback, with scripts, font and H.264 from this build only. */
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {local,launch,diagnostics} from './serve.mjs'
import assert from 'node:assert/strict'
const argv=process.argv.slice(2)
const study=argv.includes('--study')
const option=argv.find(x=>x.startsWith('--directory='))
const [dest='../build/exhibition',...subset]=argv.filter(x=>x!=='--study'&&x!==option)
assert(subset.every(s=>['desk','pocket','small','wide'].includes(s)),'Unknown layout')
if(option)assert(option.length>'--directory='.length)
const base=option?resolve(option.slice('--directory='.length)):fileURLToPath(new URL(study?'../study':'../exhibition',import.meta.url))
// Read data only. An unpacked catalogue never needs to execute inside the test runner.
const editions={}
for(const line of (await readFile(join(base,'catalogue.js'),'utf8')).trim().split('\n')){
  const match=/^export const (artwork|lenses|sizes|films|studies)=(.+)$/.exec(line)
  assert(match&&!Object.hasOwn(editions,match[1]),'Unexpected catalogue entry')
  editions[match[1]]=JSON.parse(match[2])
}
assert.equal(Object.keys(editions.artwork).length,11)
assert.deepEqual(Object.keys(editions.films),study?['reel']:['reel','axis','gallery','lantern','tea','arch','stern'])
assert.deepEqual(Object.keys(editions.studies),['joinery','skiff','process'])
assert.deepEqual(editions.studies.process.chapters.map(item=>item.second),[0,4,8,12,16,20])
const server=await local({directory:base,csp:"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'"})
const browser=await launch()
const results={}
await mkdir(dest,{recursive:true})
async function portrait(name,width,height,touch=false){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce',locale:'zh-CN'})
  page.setDefaultTimeout(120000)
  const errors=diagnostics(page)
  const count=server.requests.length
  const $=id=>page.locator(id)
  const click=async id=>touch?$(id).tap():$(id).click()
  const shot=async id=>page.screenshot({path:join(dest,name+'-'+id+'.png'),animations:'disabled'})
  const settle=async id=>$(id).evaluate(e=>e.decode())
  const verify=async(tag,selector='body')=>{
    const [w,content,height,scroll]=await $(selector).evaluate(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight])
    assert.ok(content<=w+1,tag+' width '+content+' > '+w)
    return {w,content,height,scroll}
  }
  const jump=async id=>$(id).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}))
  const close=async()=>{await click('#exit');await page.waitForSelector('.reader',{state:'hidden'})}
  const report={width,height,touch}
  try{
    await page.goto(server.origin+'/')
    await page.evaluate(async()=>{await document.fonts.ready;await document.querySelector('#land').decode()})
    report.font=await page.evaluate(()=>Array.from(document.fonts).some(f=>f.family==='Guanzhi'&&f.status==='loaded'))
    assert.ok(report.font)
    report.page=await verify('page')
    await shot('snow')
    await click('#other')
    assert.equal(await $('#scene-name').textContent(),'烟雨江南')
    await settle('#land')
    await shot('river')
    const initial=server.requests.slice(count)
    assert.ok(initial.every(x=>!x.path.endsWith('.glb')&&!x.path.endsWith('.mp4')&&!x.path.endsWith('/index.js')))
    report.entry=initial
    if(touch&&width<=760){
      await click('.menu')
      assert.equal(await $('.menu').getAttribute('aria-expanded'),'true')
      await click('#links a[href="#gallery"]')
      assert.equal(await $('.menu').getAttribute('aria-expanded'),'false')
    }
    assert.equal(await $('.picture').count(),11)
    await jump('#gallery')
    await settle('.picture:first-child img')
    await settle('.picture:nth-child(2) img')
    await shot('art')
    await click('[data-group="river"]')
    assert.equal(await $('.picture').count(),5)
    await click('.picture:first-child')
    await settle('#content img')
    assert.equal(await $('#page-title').textContent(),'东廊听雨')
    await click('#following')
    assert.equal(await $('#page-title').textContent(),'桨声过拱')
    await page.keyboard.press('ArrowRight')
    assert.equal(await $('#page-title').textContent(),'隔水问茶')
    await settle('#content img')
    report.plate=await verify('plate','.reader')
    await shot('plate')
    report.river=[]
    for(const [id,label] of [['bend','水巷回望'],['landing','一橹近岸']]){
      await click('#following')
      assert.equal(await $('#page-title').textContent(),label)
      assert.ok(await $('#see').isHidden())
      await settle('#content img')
      const metrics=await $('#content img').evaluate(img=>{
        const {naturalWidth:w,naturalHeight:h,clientWidth:boxW,clientHeight:boxH}=img
        const scale=Math.min(boxW/w,boxH/h)
        return {file:img.getAttribute('src'),size:[w,h],box:[boxW,boxH],fit:getComputedStyle(img).objectFit,
          visible:[w*scale,h*scale]}
      })
      assert.equal(metrics.file,'./plates/'+id+'.webp')
      assert.deepEqual(metrics.size,[1600,900])
      assert.equal(metrics.fit,'contain')
      assert.ok(metrics.visible[0]>250&&metrics.visible[1]>140)
      report.river.push({id,metrics,...await verify(id,'.reader')})
      await shot(id)
    }
    await click('#following')
    assert.equal(await $('#page-title').textContent(),'东廊听雨')
    assert.ok(await $('#see').isVisible())
    await page.keyboard.press('ArrowLeft')
    assert.equal(await $('#page-title').textContent(),'一橹近岸')
    await page.keyboard.press('Escape')
    await $('.reader').waitFor({state:'hidden'})
    await jump('[data-print="landing"]')
    await settle('[data-print="landing"] img')
    await shot('landing-grid')
    await click('[data-group="snow"]')
    assert.equal(await $('.picture').count(),6)
    await click('.picture:last-child')
    assert.ok(await $('#see').isHidden())
    await close()
    await click('[data-group="all"]')
    await jump('#making')
    await settle('#clay')
    await settle('#art')
    await shot('study')
    await click('[data-study="stern"]')
    await click('[data-step="model"]')
    await settle('#clay')
    assert.match(await $('#clay').getAttribute('src'),/canal-model/)
    assert.equal(await $('#lens').textContent(),'31.07 mm')
    await $('#divider').focus()
    await page.keyboard.press('End')
    assert.equal(await $('#divider').inputValue(),'100')
    await page.keyboard.press('Home')
    assert.equal(await $('#divider').inputValue(),'0')
    const bounds=await $('#divider').boundingBox()
    const x=bounds.x+bounds.width*.65,y=bounds.y+bounds.height*.5
    if(touch)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
    const value=Number(await $('#divider').inputValue())
    assert.ok(value>60&&value<70)
    report.split=value
    await jump('.compare')
    await shot('slider')
    assert.ok(!server.requests.slice(count).some(req=>req.path==='/films/process.mp4'))
    await click('#process')
    await page.waitForFunction(()=>document.querySelector('.screening video')?.currentTime>.05)
    await click('.screen-controls button:first-child')
    await page.waitForFunction(()=>document.querySelector('.screening video').paused)
    await click('[data-seek="16"]')
    await page.waitForFunction(()=>{
      const film=document.querySelector('.screening video')
      return film.paused&&!film.seeking&&film.readyState>1&&film.currentTime===16
    })
    const label=await $('.film-index [aria-current]').innerText()
    assert.ok(label.includes('乌篷构件'))
    const player=await verify('process','.reader')
    assert.ok(player.scroll<=player.height+1)
    assert.equal(await $('.screen-controls input').inputValue(),'384')
    report.process={label,player,sha256:editions.studies.process.sha256}
    await shot('process')
    await close()
    await $('#content video').waitFor({state:'detached'})
    assert.equal(await $('#divider').inputValue(),String(value))
    for(const id of ['joinery','snow-surface','skiff','river-surface']){
      await click('[data-study-image="'+id+'"]')
      await settle('#content img')
      assert.equal(await $('.reader').getAttribute('data-kind'),'detail')
      if(id==='skiff')await shot('skiff')
      if(editions.studies[id]){
        const meta=editions.studies[id]
        const bar=$('.assembly input')
        const seek=async key=>{
          await bar.focus()
          await page.keyboard.press(key)
          await page.waitForFunction(()=>{
            const v=document.querySelector('.assembly video')
            const index=Number(document.querySelector('.assembly input').value)
            return v.readyState>1&&!v.seeking&&v.paused&&Math.floor(v.currentTime*24)===index
          })
          return bar.inputValue()
        }
        assert.equal(await bar.inputValue(),'47')
        assert.equal(await $('.assembly video').getAttribute('src'),null)
        assert.equal(await seek('Home'),'0')
        assert.equal(await seek('ArrowRight'),'1')
        const reading=await $('.assembly video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration])
        assert.deepEqual(reading,[meta.width,meta.height,2])
        // Drag to an intermediate position without relying on real-time playback speed.
        await bar.evaluate(e=>{e.value='23';e.dispatchEvent(new Event('input',{bubbles:true}))})
        await page.waitForFunction(()=>{
          const v=document.querySelector('.assembly video')
          return !v.seeking&&v.readyState>1&&Math.floor(v.currentTime*24)===23
        })
        await shot(id+'-half')
        await click('.assembly-controls button')
        await page.waitForFunction(()=>{
          const v=document.querySelector('.assembly video')
          return v.ended&&v.hidden&&Number(document.querySelector('.assembly input').value)===47
        })
        const position=await $('.reader').evaluate(el=>{
          el.scrollTop=el.scrollHeight
          return {distance:el.scrollTop,close:document.querySelector('#exit').getBoundingClientRect().top}
        })
        assert.ok(position.close>=0&&position.close<height-20)
        await jump('.assembly')
        await click('.assembly-controls button')
        await page.waitForFunction(()=>{const v=document.querySelector('.assembly video');return !v.paused&&!v.hidden})
        ;(report.studies??=[]).push({id,reading,position})
      }
      await close()
      await $('#content video').waitFor({state:'detached'})
    }
    await jump('.exploded')
    await shot('breakdown')
    await jump('#workshop')
    await shot('access')
    await jump('#film')
    await settle('#screen img')
    await shot('chapters')
    report.clips=[]
    for(const [key,movie] of Object.entries(editions.films)){
      await click(key==='reel'?'#screen':'#chapters [data-film="'+key+'"]')
      await page.waitForFunction(()=>{const v=document.querySelector('video');return v&&(v.currentTime>.05||v.error)})
      const facts=await page.evaluate(()=>{
        const v=document.querySelector('video')
        return [v.videoWidth,v.videoHeight,v.duration,v.error?.code??0,v.muted,document.querySelector('#context').textContent]
      })
      assert.deepEqual(facts.slice(0,5),[movie.width,movie.height,movie.seconds,0,!movie.audio])
      assert.ok(facts[5].endsWith(movie.audio?'立体声':'无声'))
      if(key==='reel')await shot('film')
      await close()
      report.clips.push({key,facts})
    }
    await jump('#start')
    await click('[data-open="current"]')
    await $('.gz-viewer[data-phase=ready]').waitFor()
    assert.match(await $('#page-title').textContent(),/东廊听雨/)
    report.viewer=await verify('viewer','.reader')
    await shot('viewer')
    await click('[data-scene="snow"].gz-text')
    await $('.gz-viewer[data-phase=ready]').waitFor()
    assert.match(await $('#page-title').textContent(),/万重宫阙/)
    await close()
    await $('canvas').waitFor({state:'detached'})
    assert.equal(await $('#content > *').count(),0)
    await click('.picture:nth-child(3)')
    await click('#see')
    await $('.gz-viewer[data-phase=ready]').waitFor()
    assert.match(await $('#page-title').textContent(),/风雪长廊/)
    await close()
    assert.deepEqual(errors,[])
    report.paths=server.requests.slice(count).map(x=>x.path)
    results[name]=report
    console.log('OK',name,report.clips.length,'videos',report.viewer)
    await writeFile(join(dest,name+'.json'),JSON.stringify(report,null,2)+'\n')
  }catch(err){
    await shot('error')
    console.error(name,errors,server.requests.slice(-5))
    throw err
  }finally{await page.close()}
}
try{
  for(const [name,w,h,touch] of [['desk',1440,900,false],['pocket',390,844,true],['small',320,700,true],['wide',844,390,true]]){
    if(!subset.length||subset.includes(name))await portrait(name,w,h,touch)
  }
  const versions={}
  for(const file of ['index.html','folio.js','catalogue.js','folio.css','index.js','viewer.css','mark.svg','plates/title.woff']){
    const buf=await readFile(join(base,file))
    versions[file]=createHash('sha256').update(buf).digest('hex')
  }
  const summary={browser:browser.version(),versions,screens:Object.keys(results),requests:server.requests.length}
  await writeFile(join(dest,'check.json'),JSON.stringify(summary,null,2)+'\n')
}finally{server.close();await browser.close()}
