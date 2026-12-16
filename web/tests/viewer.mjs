/** Browser-level contract tests against the built distribution on ephemeral loopback origins only. */
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {local,launch,fixture,base,diagnostics,open} from './serve.mjs'

const [out='../build/interface',...subset]=process.argv.slice(2)
const selected=name=>!subset.length||subset.includes(name)
const digest=async file=>createHash('sha256').update(await readFile(join(base,file))).digest('hex')
const csp="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self'; object-src 'none'; base-uri 'none'"
const files=fixture()
const primary=await local({files})
const library=await local({files:fixture(),origin:primary.origin,csp})
files.set('/foreign.html',fixture(library.origin).get('/probe.html'))
const browser=await launch()
const tests=[]
const signals=async page=>page.evaluate(()=>player.getState())
const ready=async (page,shot)=>page.waitForFunction(wanted=>{
  const state=player.getState()
  return state.phase==='ready'&&state.shot===wanted
},shot)
async function check(name,run,options={}){
  if(!selected(name))return
  const before=primary.requests.length
  const linked=library.requests.length
  const page=await browser.newPage({viewport:{width:710,height:640},...options})
  const errors=diagnostics(page)
  page.setDefaultTimeout(180000)
  let metrics
  try{
    metrics=await run(page,errors)
    assert.deepEqual(errors,[])
    tests.push({name,metrics,requests:primary.requests.slice(before),otherOrigin:library.requests.slice(linked)})
    console.log('OK',name)
    await writeFile(join(out,name+'.json'),JSON.stringify(tests.at(-1),null,2)+'\n')
  }catch(error){
    console.log('FAIL',name,errors)
    await page.screenshot({path:join(out,name+'-failed.png'),timeout:30000}).catch(()=>{})
    throw error
  }finally{await page.close()}
}
async function dispose(page){
  const stats=await page.evaluate(()=>{
    const before=player.getState()
    player.destroy()
    player.destroy()
    let closed=false
    try{player.reset()}catch{closed=true}
    const final=player.getState()
    return {before,final,closed,children:world.childElementCount}
  })
  assert.equal(stats.children,0)
  assert.equal(stats.final.phase,'destroyed')
  assert.equal(stats.final.bytes,0)
  assert.equal(stats.final.geometries,0)
  assert.equal(stats.final.textures,0)
  assert.ok(stats.closed)
  return stats
}
await mkdir(out,{recursive:true})
try{
  const meta={browser:browser.version(),bundle:await digest('index.js'),assets:await digest('manifest.json'),
    controls:await digest('viewer.css'),embed:await digest('embed.js'),selection:subset}
  await check('input',async page=>{
    const mounted=await open(page,primary.origin,{shot:'tea',weather:1.6})
    assert.ok(mounted.ok)
    assert.equal(mounted.weather,1)
    assert.equal(mounted.level,'light')
    assert.equal(mounted.engine,'cpu')
    assert.equal(mounted.paused,true)
    assert.equal(mounted.auto,false)
    const image=page.locator('canvas')
    await image.focus()
    await page.keyboard.press('ArrowRight')
    assert.equal((await signals(page)).pose.x,.12)
    await page.keyboard.press('Shift+ArrowUp')
    await page.keyboard.press('=')
    assert.deepEqual((await signals(page)).pose,{x:.12,y:.32,z:-.12})
    await page.keyboard.press('Home')
    const box=await image.boundingBox()
    await page.mouse.move(box.x+box.width*.6,box.y+box.height*.4)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width*.3,box.y+box.height*.65,{steps:3})
    await page.mouse.up()
    const drag=await signals(page)
    assert.ok(drag.pose.x>.94&&drag.pose.y>.64)
    await page.getByRole('button',{name:'回到机位'}).click()
    await page.getByRole('slider').focus()
    await page.keyboard.press('Home')
    const dry=await signals(page)
    assert.equal(dry.weather,0)
    assert.deepEqual(dry.pose,{x:0,y:0,z:0})
    assert.equal(dry.raster.weatherPixels,0)
    await page.getByRole('button',{name:'自动运镜'}).click()
    await page.waitForFunction(t=>player.getState().time>t+.18,dry.time)
    await page.getByRole('button',{name:'暂停'}).click()
    const moved=await signals(page)
    assert.ok(moved.paused&&moved.auto&&moved.time>dry.time&&moved.pose.z!==0)
    const fs=await page.evaluate(()=>!!document.fullscreenEnabled)
    if(fs){
      await page.getByRole('button',{name:'进入全屏'}).click()
      await page.waitForFunction(()=>!!document.fullscreenElement)
      await page.getByRole('button',{name:'退出全屏'}).click()
      await page.waitForFunction(()=>!document.fullscreenElement)
    }
    const sizes=[]
    for(const width of [680,390,352,320,288]){
      await page.setViewportSize({width,height:690})
      await page.waitForFunction(w=>document.querySelector('.gz-viewer').clientWidth===w,width)
      const extent=await page.evaluate(()=>{
        const el=document.querySelector('.gz-viewer')
        return [el.clientWidth,el.scrollWidth,document.documentElement.scrollWidth]
      })
      assert.ok(extent.every(s=>s===width),'controls overflow at '+extent)
      sizes.push(extent)
    }
    return {mounted,drag,dry,moved,fs,sizes,...await dispose(page)}
  },{reducedMotion:'reduce'})
  await check('switch',async page=>{
    const openState=await open(page,primary.origin,{shot:'gallery',quality:'light',engine:'cpu',paused:true})
    assert.ok(openState.ok)
    const phases=await page.evaluate(async()=>{
      const module=await import('./index.js')
      const steps=[]
      const signal=e=>steps.push([e.detail.phase,e.detail.scene,e.detail.shot,e.detail.bytes])
      world.addEventListener('gz:state',signal)
      const allowed=[]
      for(const f of [()=>module.initialize(world),()=>player.setQuality('empty'),()=>player.setWeather(NaN),
        ()=>player.setPose({x:3,z:0}),()=>player.setShot('unknown'),()=>player.setScene('bad'),
        ()=>module.initialize(next,{shot:'tea',scene:'snow'}),()=>module.initialize(next,{engine:'other'})]){
        try{await f();allowed.push(true)}catch{allowed.push(false)}
      }
      const before=player.getState()
      const race=await Promise.all([player.setShot('axis'),player.setShot('lantern'),player.setShot('tea')])
      const changed=player.getState()
      await player.setQuality('standard')
      const high=player.getState()
      player.setPose({x:20,y:-4,z:1.8})
      const limited=player.getState().pose
      const second=module.initialize(next,{shot:'lantern',engine:'cpu',quality:'light',controls:false,paused:true})
      const secondOK=await second.ready
      const simultaneous=[player.getState().shot,second.getState().shot,document.querySelectorAll('canvas').length,
        document.querySelectorAll('.gz-head').length]
      second.destroy()
      const pending=module.initialize(next,{shot:'axis',paused:true})
      pending.destroy()
      const early=await pending.ready
      world.removeEventListener('gz:state',signal)
      return {allowed,steps,before,race,changed,high,secondOK,simultaneous,early,limited,next:next.childElementCount}
    })
    assert.ok(phases.allowed.every(t=>!t))
    assert.deepEqual(phases.race,[false,false,true])
    assert.ok(phases.secondOK&&!phases.early)
    assert.deepEqual(phases.limited,{x:1,y:-1,z:1})
    assert.deepEqual(phases.simultaneous,['tea','lantern',2,1])
    assert.equal(phases.next,0)
    assert.equal(phases.changed.scene,'river')
    assert.equal(phases.changed.weather,.04)
    assert.equal(phases.high.level,'standard')
    assert.ok(phases.high.bytes>phases.changed.bytes)
    assert.ok(phases.steps.some(t=>t[0]==='loading'&&t[2]==='tea'&&t[3]===0))
    await page.getByRole('button',{name:'雪落京华'}).click()
    await ready(page,'axis')
    await page.locator('button[data-shot="lantern"]').click()
    await ready(page,'lantern')
    await page.getByRole('combobox').selectOption('light')
    await ready(page,'lantern')
    const end=await dispose(page)
    assert.equal(end.before.level,'light')
    return {openState,phases,...end}
  })
  await check('fallback',async(page,errors)=>{
    const file='/assets/river/tea-light.glb'
    primary.missing.add(file)
    let result
    try{
      result=await open(page,primary.origin,{shot:'tea',quality:'light',engine:'cpu',paused:true})
    }finally{primary.missing.delete(file)}
    assert.equal(result.ok,false)
    assert.equal(result.phase,'fallback')
    assert.match(result.errors[0],/HTTP 404/)
    await page.locator('.gz-poster').evaluate(img=>img.decode())
    await page.getByText('三维场景暂不可用，当前为静帧').waitFor()
    assert.ok(await page.locator('.gz-poster').isVisible())
    assert.ok(!await page.locator('canvas').isVisible())
    await page.locator('.gz-viewer').screenshot({path:join(out,'missing.png')})
    await page.getByRole('button',{name:'重试'}).click()
    await ready(page,'tea')
    assert.ok(!await page.locator('.gz-poster').isVisible())
    assert.ok(await page.locator('canvas').isVisible())
    const expected=errors.filter(e=>/\b404\b/.test(e))
    assert.equal(expected.length,1)
    errors.splice(errors.indexOf(expected[0]),1)
    await dispose(page)
    const unsupported=await page.evaluate(async()=>{
      const {initialize}=await import('./index.js')
      // Exercise the public fallback on a browser with WebGL disabled. Do not change any real resource.
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...rest){
        if(type==='webgl2')return null
        return original.apply(this,[type,...rest])
      }
      try{
        window.player=initialize(world,{engine:'webgl',paused:true,shot:'tea'})
        return {ok:await player.ready,state:player.getState(),signal:window.errors.at(-1)}
      }finally{HTMLCanvasElement.prototype.getContext=original}
    })
    assert.equal(unsupported.ok,false)
    assert.match(unsupported.signal,/WebGL 2 unavailable/)
    assert.equal(unsupported.state.phase,'fallback')
    return {result,expected,unsupported,...await dispose(page)}
  })
  await check('touch',async page=>{
    const state=await open(page,primary.origin,{shot:'lantern',paused:true,engine:'cpu'})
    assert.ok(state.ok)
    assert.equal(state.level,'light')
    assert.equal(state.width,560)
    const p=await page.context().newCDPSession(page)
    const canvas=page.locator('canvas')
    const rect=await canvas.boundingBox()
    const point=(type,x,y)=>p.send('Input.dispatchTouchEvent',{type,touchPoints:
      type==='touchEnd'?[]:[{x:rect.x+x*rect.width,y:rect.y+y*rect.height,id:1}]})
    await point('touchStart',.63,.38)
    await point('touchMove',.58,.38)
    await point('touchMove',.41,.67)
    await point('touchEnd')
    const changed=await signals(page)
    assert.ok(changed.pose.x>.6&&changed.pose.y>.71)
    assert.equal(changed.auto,false)
    await page.getByRole('button',{name:'回到机位'}).tap()
    assert.deepEqual((await signals(page)).pose,{x:0,y:0,z:0})
    const pinch=(type,gap)=>p.send('Input.dispatchTouchEvent',{type,touchPoints:
      gap==null?[]:[-1,1].map((dir,i)=>({x:rect.x+(.5+dir*gap)*rect.width,y:rect.y+rect.height*.5,id:i+1}))})
    await pinch('touchStart',.09)
    await pinch('touchMove',.18)
    await pinch('touchMove',.26)
    await pinch('touchEnd')
    const closer=(await signals(page)).pose
    assert.ok(closer.z<-.65&&Math.abs(closer.x)<.035&&Math.abs(closer.y)<.035)
    await pinch('touchStart',.3)
    await pinch('touchMove',.16)
    await pinch('touchMove',.064)
    await pinch('touchEnd')
    const farther=(await signals(page)).pose
    assert.ok(farther.z>.15&&Math.abs(farther.x)<.035&&Math.abs(farther.y)<.035)
    await page.getByRole('button',{name:'回到机位'}).tap()
    assert.deepEqual((await signals(page)).pose,{x:0,y:0,z:0})
    await page.getByRole('button',{name:'风雪长廊'}).tap()
    await ready(page,'gallery')
    await page.locator('.gz-viewer').screenshot({path:join(out,'touch.png')})
    return {simulated:true,dpr:await page.evaluate(()=>devicePixelRatio),state,changed,closer,farther,...await dispose(page)}
  },{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  await check('foreign',async page=>{
    await page.goto(primary.origin+'/foreign.html')
    const start=library.requests.length
    const result=await page.evaluate(async host=>{
      const mod=await import(host+'/index.js')
      const viewer=window.player=mod.initialize(world,{assets:host+'/assets',shot:'stern',paused:true,engine:'cpu',quality:'light'})
      const ok=await viewer.ready
      const old=viewer.getState()
      const moved=await viewer.setScene('snow')
      const back=await viewer.setScene('river')
      return {ok,moved,back,old}
    },library.origin)
    assert.ok(result.ok&&result.moved&&result.back)
    assert.equal(result.old.shot,'stern')
    const req=library.requests.slice(start)
    const assets=req.filter(d=>d.path.endsWith('.glb'))
    assert.equal(assets.length,2)
    assert.ok(assets.every(d=>d.cross))
    assert.ok(req.find(d=>d.path==='/index.js').cross)
    const finish=await dispose(page)
    assert.equal(finish.before.shot,'stern')
    return {...result,suppliedCORS:true,cacheReuse:assets.map(d=>d.path),...finish}
  })
  await check('embed',async page=>{
    await page.goto(primary.origin+'/probe.html')
    const mounted=await page.evaluate(async origin=>{
      window.messages=[]
      const frame=document.createElement('iframe')
      frame.id='liveFrame'
      frame.title='子页面'
      frame.width=560
      frame.height=470
      frame.allow='fullscreen'
      const path=new URL('/embed.html',origin)
      path.search=new URLSearchParams({shot:'tea',weather:'.29',quality:'light',paused:'1',parent:location.origin})
      let next=0
      const read=new Map()
      const started=new Promise(resolve=>read.set('ready',resolve))
      window.send=(action,value)=>new Promise(resolve=>{
        const requestId=++next
        read.set(requestId,resolve)
        frame.contentWindow.postMessage({channel:'guanzhi/1',action,value,requestId},origin)
      })
      window.addEventListener('message',e=>{
        if(e.source!==frame.contentWindow||e.origin!==origin||e.data?.channel!=='guanzhi/1')return
        const msg=e.data
        messages.push([msg.event,msg.requestId??null,msg.height??null])
        if(msg.event==='height'&&Number.isFinite(msg.height))frame.height=String(msg.height)
        const id=msg.event==='ready'?'ready':msg.requestId
        read.get(id)?.(msg)
        read.delete(id)
      })
      frame.src=path.href
      world.append(frame)
      return started
    },library.origin)
    assert.ok(mounted.ok)
    assert.equal(mounted.state.shot,'tea')
    assert.equal(mounted.state.weather,.29)
    assert.equal(mounted.state.level,'light')
    const result=await page.evaluate(async()=>{
      const refuse=await send('setShot','other')
      const invalid=await send('setWeather',null)
      const old=await send('getState')
      const village=await send('setShot','stern')
      const snow=await send('setScene','snow')
      const moved=await send('setPose',{x:.05,y:.12,z:.14})
      const level=await send('setWeather',.65)
      const auto=await send('setAuto',true)
      const pause=await send('pause')
      const seek=await send('seek',9)
      const again=await send('seek',9)
      const rejected=await send('seek',-1)
      const home=await send('reset')
      const final=await send('destroy')
      return {refuse,invalid,old,village,snow,moved,level,auto,pause,seek,again,rejected,home,final,messages}
    })
    assert.equal(result.refuse.ok,false)
    assert.equal(result.invalid.ok,false)
    assert.equal(result.old.state.shot,'tea')
    assert.equal(result.village.state.shot,'stern')
    assert.equal(result.snow.state.shot,'axis')
    assert.ok(result.village.ok&&result.snow.ok&&result.home.ok&&result.final.ok)
    assert.equal(result.moved.state.pose.y,.12)
    assert.equal(result.level.state.weather,.65)
    assert.ok(result.auto.state.auto&&result.pause.state.paused)
    assert.ok(result.seek.ok&&result.seek.state.paused&&result.seek.state.time===9)
    assert.deepEqual(result.seek.state.pose,result.again.state.pose)
    assert.ok(!result.rejected.ok&&result.rejected.state.time===9)
    assert.deepEqual(result.home.state.pose,{x:0,y:0,z:0})
    assert.equal(result.final.state.phase,'destroyed')
    assert.ok(result.messages.some(([key,,size])=>key==='height'&&size>300))
    return {csp,distinctOrigins:true,mounted,...result}
  })
  await check('example',async page=>{
    await page.goto(primary.origin+'/example.html')
    const local=page.locator('#component'),embedded=page.frameLocator('iframe')
    const press=(prefix,control)=>page.locator('[data-'+prefix+'="'+control+'"]').click()
    const at=async(el,shot)=>{
      const root=el.locator('.gz-viewer[data-phase=ready]')
      await root.locator('[data-shot="'+shot+'"][aria-pressed=true]').waitFor()
      return root.evaluate(e=>({shot:e.querySelector('[data-shot][aria-pressed=true]').dataset.shot,
        level:e.dataset.level,paused:!!e.querySelector('[aria-label="播放"]'),
        width:e.clientWidth,scroll:e.scrollWidth,height:e.clientHeight}))
    }
    const viewport=await page.evaluate(()=>[window.innerWidth,document.documentElement.scrollWidth])
    assert.equal(viewport[0],viewport[1])
    const initial=[await at(local,'axis'),await at(embedded,'stern')]
    await page.locator('#component').scrollIntoViewIfNeeded()
    await page.screenshot({path:join(out,'example-js.png')})
    await press('command','setShot')
    const change=[await at(local,'lantern'),await at(embedded,'stern')]
    await press('frame','setShot')
    const independent=[await at(local,'lantern'),await at(embedded,'arch')]
    await press('command','resume')
    await local.locator('button[aria-label="暂停"]').waitFor()
    await press('command','pause')
    await local.locator('button[aria-label="播放"]').waitFor()
    await press('frame','resume')
    await embedded.locator('button[aria-label="暂停"]').waitFor()
    await press('frame','pause')
    await embedded.locator('button[aria-label="播放"]').waitFor()
    await page.locator('iframe').scrollIntoViewIfNeeded()
    await page.screenshot({path:join(out,'example-frame.png')})
    const height=await page.locator('iframe').evaluate(el=>el.clientHeight)
    assert.ok(Math.abs(height-independent[1].height)<4)
    await press('command','destroy')
    await local.locator('canvas').waitFor({state:'detached'})
    await press('command','setScene')
    assert.equal(await page.locator('#js-status').innerText(),'请先重新挂载组件')
    await at(embedded,'arch')
    await press('frame','destroy')
    await embedded.locator('canvas').waitFor({state:'detached'})
    await page.waitForFunction(()=>document.querySelector('#frame-status').textContent.includes('已销毁'))
    const removed=await page.locator('iframe').evaluate(el=>el.offsetHeight)
    assert.equal(removed,0)
    await press('frame','setScene')
    assert.equal(await page.locator('#frame-status').innerText(),'请先重新挂载子页')
    await page.screenshot({path:join(out,'example-empty.png')})
    await press('frame','mount')
    await press('command','mount')
    const restored=[await at(local,'axis'),await at(embedded,'stern')]
    for(const set of [initial,change,independent,restored])for(const s of set)assert.ok(s.scroll<=s.width+1)
    await press('command','destroy')
    await press('frame','destroy')
    return {viewport,initial,change,independent,height,removed,restored}
  },{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await check('visibility',async page=>{
    const start=await open(page,primary.origin,{shot:'tea',quality:'light',engine:'cpu',paused:false,auto:true})
    assert.ok(start.ok)
    await page.waitForFunction(()=>player.getState().time>.1)
    await page.evaluate(()=>world.style.marginTop='1600px')
    await page.waitForFunction(()=>!player.getState().visible)
    const a=await signals(page)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))))
    const b=await signals(page)
    assert.equal(a.frames,b.frames)
    assert.equal(a.time,b.time)
    await page.evaluate(()=>world.style.marginTop='0px')
    await page.waitForFunction(f=>player.getState().frames>f+1,a.frames)
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForFunction(()=>player.getState().paused&&!player.getState().auto)
    return {start,away:a,stillAway:b,...await dispose(page)}
  })
  await check('release',async page=>{
    const client=await page.context().newCDPSession(page)
    const inspect=async()=>{
      await client.send('HeapProfiler.collectGarbage')
      const heap=await client.send('Runtime.getHeapUsage')
      const nodes=await client.send('Memory.getDOMCounters')
      return {heap,nodes,player:await signals(page)}
    }
    const visits=[]
    await page.goto(primary.origin+'/probe.html')
    await page.evaluate(async()=>{
      const module=await import('./index.js')
      window.player=module.initialize(world,{shot:'tea',paused:true,auto:false,engine:'webgl',quality:'light'})
    })
    assert.ok(await page.evaluate(()=>player.ready))
    visits.push(await inspect())
    for(const shot of ['gallery','tea','axis','tea','stern','arch','tea','arch','tea']){
      const ok=await page.evaluate(key=>player.setShot(key),shot)
      assert.ok(ok)
      const row=await inspect()
      assert.equal(row.player.shot,shot)
      assert.ok(row.player.geometries>0&&row.player.textures>0)
      visits.push(row)
    }
    const tea=visits.filter(v=>v.player.shot==='tea')
    const groups=tea.map(({player})=>[player.geometries,player.textures,player.programs])
    assert.ok(groups.every(row=>row.every((n,k)=>n===groups[0][k])),JSON.stringify(groups))
    const finish=await dispose(page)
    const freed=await inspect()
    assert.equal(freed.player.triangles,0)
    assert.equal(freed.nodes.jsEventListeners,0)
    assert.ok(freed.nodes.nodes<visits[0].nodes.nodes,'Detached controls still retained')
    return {visits,freed,...finish}
  },{viewport:{width:520,height:550}})
  if(!tests.length)throw Error('No matching contract tests')
  await writeFile(join(out,'viewer.json'),JSON.stringify({...meta,tests:tests.map(t=>t.name)},null,2)+'\n')
}finally{await browser.close();primary.close();library.close()}
