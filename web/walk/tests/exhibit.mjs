import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'

const out=resolve(process.env.OUT||'.artifacts/walk/exhibit')
await mkdir(out,{recursive:true})
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory})
const browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const mode=process.env.PLAY||'3d',cross=!!process.env.CROSS
const rows=[],bad=[],start=Date.now()
try{
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:process.env.MOTION?'no-preference':'reduce',deviceScaleFactor:Number(process.env.DPR||1)})
  const page=await ctx.newPage(),issues=diagnostics(page)
  page.setDefaultTimeout(16000)
  const tap=s=>page.tap(s),wait=s=>page.locator(s).first().waitFor({timeout:45000})
  const stage=s=>wait('#sheet[open] [data-stage="'+s+'"]')
  const tour=k=>tap('[data-tour="'+k+'"]')
  const shot=key=>page.screenshot({path:out+'/'+key+'.jpg',quality:94})
  const field=(k,root='#fields')=>page.locator(root+' [name="'+k+'"]')
  const fill=(k,v,root)=>field(k,root).fill(v)
  const waitStatus=s=>page.locator('#status').filter({hasText:s}).waitFor()
  const game=(land,m=mode)=>wait('#game[data-scene='+land+'][data-view="'+m+'"]')
  const inspect=async(key,take=true)=>{
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    const row=await page.evaluate(()=>{
      const panel=document.querySelector('#sheet[open]')
      const root=panel??document.querySelector('#entry-retry[data-local]')??document.querySelector('#game')
      const els=[...root.querySelectorAll('button,a,summary')].filter(e=>e.offsetWidth&&e.offsetHeight&&getComputedStyle(e).visibility!=='hidden')
      const crop=[],small=[],collision=[]
      const name=e=>e.id||e.dataset.do||e.dataset.tour||e.dataset.pin||e.dataset.go||e.innerText.slice(0,6)
      const rects=[]
      for(const e of els){
        const r=e.getBoundingClientRect()
        if(r.left<-.15||r.right>innerWidth+.15||!panel&&(r.top<-.2||r.bottom>innerHeight+.2))crop.push(name(e))
        if(r.width<43.9||r.height<43.9)small.push([name(e),+r.width.toFixed(1),+r.height.toFixed(1)])
        for(const [a,t] of rects){
          if(e.contains(a)||a.contains(e))continue
          if(Math.min(r.right,t.right)>Math.max(r.left,t.left)+2&&Math.min(r.bottom,t.bottom)>Math.max(r.top,t.top)+2)collision.push([name(a),name(e)])
        }
        rects.push([e,r])
      }
      return {width:innerWidth,height:innerHeight,over:root.scrollWidth-root.clientWidth,scroll:root.scrollHeight-root.clientHeight,crop,small,collision}
    })
    const {crop,small,over,collision,scroll}=row
    rows.push({key,...row})
    if(crop.length||small.length||over>0||collision.length)bad.push({key,...row})
    console.log((Date.now()-start)/1000,key,over,scroll,crop,small,collision)
    if(take)await shot(key)
  }
  async function sweep(key){
    await inspect(key)
    if(!process.env.SWEEP)return
    const sizes=(process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320').split(' ')
    for(const size of sizes){
      const [w,h]=size.split('x').map(Number)
      await page.setViewportSize({width:w,height:h});await inspect(w+'-'+key)
    }
    await page.setViewportSize({width,height})
  }
  const journal=()=>page.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort())))
  try{
    const api=server.origin
    await page.goto(api+'/curate.html')
    await field('title').waitFor()
    await page.evaluate(()=>{
      localStorage.setItem('guanzhi.walk.v1',JSON.stringify({land:'snow',pier:'canal',found:['bell','boat','tea'],studied:['tea'],saved:{snow:{x:1,z:10,yaw:0,face:0,pitch:.1,eyes:true}}}))
      localStorage.setItem('guanzhi.walk.paths.family.v1','original draft')
    })
    const before=await journal()
    await fill('title','我来候一盏茶')
    await fill('look','看茶壶提梁，在心里数三声。')
    await tap('[data-part=place]')
    const key=q=>page.getByRole('button',{name:q,exact:true}).first().tap()
    await key('东');await key('南')
    await key('旗 · 标记');await key('东');await key('东')
    await field('reach').focus();await page.keyboard.press('ArrowRight')
    assert.match(await page.innerText('#fields output'),/-10.98，3.41/)
    assert.match(await page.innerText('#fields output'),/-12.78，3.15/)
    if(cross){
      await tap('#add');await tap('[data-source=letter]')
      await fill('title','西廊，我想问一问')
    }
    await tap('#keep');await waitStatus('本机第 1 版')
    await shot('editor')
    const ref=page.url().split('#edit=')[1]
    if(mode==='map')await page.goto(api+'/?mode=map&preview=local#draft='+ref)
    else await tap('#keep')
    await stage('route');await game('river')
    assert.equal(await page.locator('.tour-order li').count(),cross?4:3)
    assert((await page.innerText('#sheet')).includes('我来候一盏茶'))
    await sweep('01-route')
    await tour('lang');await stage('route')
    assert.match(await page.innerText('#heading'),/reading water/)
    await inspect('02-en');await tour('lang')
    await tour('begin');await wait('#route:not([hidden])')
    // Interrupt while the route is active. A slow full-screen readback
    // before the key used to let the walker enter the interaction radius.
    await page.evaluate(()=>{
      window.addEventListener('keydown',e=>{
        if(e.code==='KeyD')window.stopState={
          stopped:document.querySelector('#route').hidden,
          text:document.querySelector('#act span').textContent,
          near:document.querySelector('#game').dataset.near
        }
      },{once:true})
    })
    await page.keyboard.down('d');await page.waitForTimeout(165);await page.keyboard.up('d')
    const stopped=await page.evaluate(()=>window.stopState)
    console.log('At manual takeover',stopped)
    assert.deepEqual(stopped,{stopped:true,text:'引路',near:''})
    await page.waitForSelector('#route',{state:'hidden'});assert(!await page.isVisible('#sheet'))
    await inspect('03-takeover')
    assert.equal(await page.getAttribute('#game','data-near'),'')
    assert.equal(await page.innerText('#act span'),'引路')
    await tap('#act');await wait('#route:not([hidden])')
    await inspect('03-going')
    const reach=async(id,n)=>{
      await wait('#game[data-near='+id+'] #act.live')
      await page.waitForSelector('#route',{state:'hidden'})
      if(mode==='3d')await wait('#beacons [data-pin='+id+']:not([hidden])')
      else assert.equal(await page.locator('.atlas-pin').count(),1)
      await page.waitForTimeout(mode==='3d'?1000:120)
      if(id==='tea')await sweep(n+'-arrival')
      else await inspect(n+'-arrival')
      if(id==='tea'&&mode==='map'){
        const coords=await page.evaluate(()=>{
          const q=document.querySelector('.walker')
          return [parseFloat(q.style.left),parseFloat(q.style.top)]
        })
        assert(Math.abs(coords[0]-28.04)<.01&&Math.abs(coords[1]-56.82)<.01)
      }
      await tap(mode==='3d'?'[data-pin='+id+']':'[data-go='+id+']')
      await stage('look')
    }
    await reach('tea','04')
    assert.equal(await page.innerText('#heading'),'我来候一盏茶')
    assert.match(await page.innerText('#sheet'),/在心里数三声/)
    await inspect('05-look')
    await tour('look-back');await tap('#act');await stage('look')
    await tour('observed');await stage('task')
    await tour('b');await sweep('06-sort');await tour('a')
    await stage('compare');await wait('.tour[data-allow=false]')
    assert.equal(await page.locator('[data-tour=advance]').count(),0)
    await inspect('07-retry')
    await tour('retry');await tour('a');await tour('b')
    await wait('.tour[data-allow=true]')
    await tap('.tour summary');await wait('.tour details a')
    assert.match(await page.locator('.tour details a').first().getAttribute('href'),/kanripo/)
    await inspect('08-source');await tour('advance')
    await reach('bell','09')
    await tour('observed');await tour('a');await wait('.tour[data-allow=false]')
    await tour('retry');await tour('b');await stage('compare');await wait('.tour[data-allow=true]')
    await sweep('10-poem');await tour('advance')
    await reach('canal','11')
    await tour('observed');await inspect('12-choice')
    await tour('b');await wait('.tour[data-allow=true]')
    await tour('advance')
    if(cross){
      await game('snow');await reach('letter','13')
      await tour('observed');await tour('a');await wait('.tour[data-allow=true]');await tour('advance')
    }
    await stage('ledger')
    assert.equal(await page.locator('.tour article').count(),cross?4:3)
    assert.match(await page.innerText('#sheet'),/先问谁在照料水路/)
    assert.equal(await journal(),before)
    await sweep('14-record')
    await tap('.tour a.secondary')
    await waitStatus('已打开本机稿')
    assert.equal(await field('title').inputValue(),'我来候一盏茶')
    await fill('title','改稿 · 一沸还是二沸')
    await tap('#keep');await waitStatus('本机第 2 版')
    if(mode==='map')await page.goto(api+'/?preview=local&mode=map#draft='+ref.replace(/\.1$/,'.2'))
    else await tap('#keep')
    await stage('route');await tour('begin');await game('river')
    await reach('tea','15');assert.equal(await page.innerText('#heading'),'改稿 · 一沸还是二沸')
    await inspect('16-revised')
    assert.equal(await journal(),before)
    await page.goto(api+'/?preview=local&mode=map#draft='+ref)
    await wait('#game[data-preview="1"]');await stage('route');assert.match(await page.innerText('#sheet'),/我来候一盏茶/)
    await tap('#sheet .close');await tap('#head [data-do=options]')
    await stage('exit');await tour('stay')
    await page.goto(api+'/?preview=local#draft=broken')
    await wait('#entry-retry a[href="./curate.html"]')
    await inspect('17-rejected')
    assert.equal(await journal(),before)
    assert.deepEqual(issues,[]);assert.deepEqual([...server.missing],[])
    console.log('OK',mode,'live trigger, session, retry, source, receipt, revise, isolation',bad.length)
    assert.deepEqual(bad,[])
  }catch(e){console.log('errors',issues);await shot('failure');throw e}
  finally{await writeFile(out+'/exhibit.json',JSON.stringify({mode,rows,bad,issues}))}
}finally{await browser.close();server.close()}
