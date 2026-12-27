// Full UI run. No storage fixtures, unlock flags or privileged teleports.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/family')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const map=process.env.PLAY==='map',mode=map?'map':'3d',touch=width<900
const selected=(process.env.PICKS||'211').split('').map(Number)
const rows=[],bad=[]
await mkdir(out,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),acceptDownloads:true,reducedMotion:process.env.ANIMATE?'no-preference':'reduce'})
  if(process.env.PANELS==='1')await (await import('./panel-clock.mjs')).profilePanels(page,out)
  const errors=diagnostics(page)
  page.setDefaultTimeout(49000)
  const tap=s=>touch?page.tap(s):page.click(s),wait=s=>page.waitForSelector(s)
  const stage=s=>wait('#sheet [data-page='+s+']')
  const cmd=name=>tap('[data-family='+name+']')
  const game=land=>wait('#game[data-scene='+land+'][data-view="'+mode+'"]')
  const sweep=process.env.SWEEP==='1'
  const resetScroll=()=>page.locator('#sheet').evaluate(el=>{el.scrollTop=0})
  const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const start=Date.now()
  const capture=async(name,full,width,height)=>{
    await frame()
    const info=await page.evaluate(()=>{
      const sheet=document.querySelector('#sheet'),e=sheet.open?sheet:document.body
      const buttons=sheet.open?[...sheet.querySelectorAll('button,a,input,select,summary')].filter(b=>b.offsetHeight&&b.getBoundingClientRect().height<43.9).map(b=>b.innerText?.slice(0,11)||b.id):[]
      const close=sheet.querySelector('.close')?.getBoundingClientRect()
      for(const b of e.querySelectorAll('button:not(.close),select,input,a,summary')){
        const r=b.getBoundingClientRect()
        if(close&&r.width&&r.right>close.left&&r.left<close.right&&r.bottom>close.top&&r.top<close.bottom)buttons.push('covered '+b.tagName+' '+b.id+' '+b.className)
      }
      return {overflow:Math.max(0,e.scrollWidth-e.clientWidth),scroll:Math.max(0,e.scrollHeight-e.clientHeight),buttons}
    })
    if(!process.env.NO_SHOTS)await page.screenshot({path:out+'/'+name+'.jpg',quality:93})
    if(full&&info.scroll>0){
      await page.locator('#sheet').evaluate(el=>{el.scrollTop=el.scrollHeight})
      await frame();await page.screenshot({path:out+'/'+name+'-more.jpg',quality:93});await resetScroll()
    }
    console.log((Date.now()-start)/1000,name,info.overflow,info.scroll,info.buttons)
    const sample={name,width,height,mode,...info}
    if(info.overflow>1||info.buttons.length)bad.push(sample)
    rows.push(sample)
  }
  const shot=async(name,full=false)=>{
    await capture(name,full,width,height)
    if(sweep&&['00-routes','01-home','tea-choice','letter-choice','terrace-choice','tea-compare','17-work'].includes(name)){
      for(const size of '1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320'.split(' ')){
        const [w,h]=size.split('x').map(Number)
        await page.setViewportSize({width:w,height:h})
        await resetScroll()
        await capture(w+'-'+name,false,w,h)
      }
      await page.setViewportSize({width,height});await resetScroll()
    }
  }

  const subject=process.env.LENS||'succession'
  const orders={succession:['tea','letter','terrace'],effort:['terrace','tea','letter'],freedom:['tea','terrace','letter'],gift:['letter','tea','terrace'],practice:['letter','terrace','tea']}
  const plan=orders[subject]
  const words=['雨册','梅册','舟册']
  const fromGuide=!!process.env.QUESTION,home=fromGuide||process.env.FROM_HOME
  const initial=map?'mode=map':''
  const token=k=>'[data-token="'+k+'"]'
  const turn=k=>'[data-gift="'+k+'"]'
  const hint=()=>page.innerText('.h-result')
  const settled=async()=>{if(process.env.ANIMATE)await page.waitForTimeout(680);await frame()}
  const previous=async()=>{
    await tap('#book')
    await tap('.journal-title .route-link')
    await wait('.route-page')
    await tap('[data-do=family]')
    await stage('home')
  }
  const arrive=async id=>{
    await game(id==='tea'?'river':'snow')
    await wait('#game[data-near="'+id+'"]')
    await page.waitForSelector('#route',{state:'hidden'})
    await wait('#lead[data-do=record-next]')
  }
  await page.goto(server.origin+'/?'+initial+(home?'':'&route=family#lens='+subject))
  if(home){
    await game('river')
    await tap('#lead[data-home]')
    await wait('.route-page')
    await shot('00-routes',true)
    if(fromGuide){
      await tap('.more-routes a[href^="./guide"]')
      await wait('body[data-page=intro]')
      const q={succession:'长子不肯接手公司，我还应该把事业交给他吗',freedom:'孩子不愿接班，我也不愿逼他',gift:'究竟应该给下一代留下什么',effort:'想让儿子理解我这一辈人的辛苦',practice:'家族的传统技艺如何不失传'}
      await page.fill('#note',q[subject])
      await tap('#send')
      const pick='[data-lens='+subject+']'
      await wait(pick)
      await page.screenshot({path:out+'/start.jpg'})
      await tap(pick)
      await wait('[data-start]')
      await page.screenshot({path:out+'/prompt.jpg'})
      assert(!(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,location.href]))).includes(q[subject]))
      await tap('[data-start]')
    }else{
      await tap('[data-do=family]');await stage('home')
      if(subject!=='succession')await page.selectOption('#f-lens',subject)
    }
  }
  await wait('.f-route[data-viewpoint='+subject+']')
  await shot('01-home',true)
  assert(!page.url().includes('lens='))
  assert.deepEqual(await page.locator('[data-place]').evaluateAll(list=>list.map(b=>b.dataset.place)),plan)
  await cmd('begin')
  for(const [i,id] of plan.entries()){
    await arrive(id)
    await settled()
    await shot(id+'-arrive')
    assert.match(await page.textContent('#act'),/理书/)
    await tap(process.env.BEACON&&!map?'.beacon[data-pin='+id+']':'#act')
    await stage('activity')
    await wait('.f-stage[data-mode="'+(map?'paper':'3d')+'"]')
    await wait('.h-object:enabled')
    if(i)assert.match(await page.innerText('.h-echo'),/上一站/)
    await shot(id+'-start',true)
    const direct=!!process.env.HIT&&!map
    const object=async(x,y,n)=>{
      const hit=page.locator('.h-object')
      const rect=await hit.boundingBox()
      const position={x:x*rect.width,y:y*rect.height}
      if(touch)await hit.tap({position})
      else await hit.click({position})
      await frame()
      console.log('touch',id,n,rect.x+position.x,rect.y+position.y,await page.locator('.f-stage').getAttribute('data-look'))
    }
    const interaction=async()=>{
      assert(await page.isDisabled('[data-seal]'))
      if(id==='tea'){
        if(!map){
          const rect=await page.locator('.h-object').boundingBox()
          const x=rect.x+rect.width*.48,y=rect.y+rect.height*.48
          await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-48,y+16,{steps:5});await page.mouse.up()
          assert.equal(await page.inputValue('#f-lid'),'0')
        }
        await tap('.h-object')
        await wait('.f-stage[data-ready=true]')
        await settled()
        await shot('tea-open')
      }else if(id==='letter'){
        const gap=words.findIndex(w=>!clue.includes(w))
        assert(gap>=0)
        if(direct){
          const wrong=(gap+1)%3
          await object(.38,.487+(wrong-1)*.157,wrong)
          assert.equal(Number(await page.locator('.f-stage').getAttribute('data-look')),wrong)
        }else await tap(token((gap+1)%3))
        await wait('.f-stage[data-ready=false]')
        assert.match(await hint(),/已有/)
        await shot('letter-miss')
        if(direct)await object(.38,.487+(gap-1)*.157,gap)
        else await tap(token(gap))
      }else{
        const read=()=>page.locator('[data-token]').allTextContents()
        const slots=['一年','二年','三年']
        for(let n=0;n<3;n++){
          const items=await read(),index=items.indexOf(slots[n])
          if(index===n)continue
          await settled()
          if(direct){
            await object(.5+(index-1)*.222,.5,index)
            assert.equal(Number(await page.locator('.f-stage').getAttribute('data-look')),index)
          }else await tap(token(index))
          await shot('terrace-swap')
          if(direct)await object(.5+(n-1)*.222,.5,n)
          else await tap(token(n))
        }
        assert.deepEqual(await read(),slots)
      }
      await wait('.f-stage[data-ready=true]')
      await settled()
      await tap(turn(selected[i]))
      assert(!await page.isDisabled('[data-seal]'))
    }
    const clue=await hint()
    await interaction()
    await settled()
    const chosen=await page.innerText('.h-note')
    await shot(id+'-choice',true)
    if(process.env.SHORT==='1')await (await import('./compact-stage.mjs')).compactStage(page,id,out)
    await tap('[data-seal]');await stage('compare')
    assert.equal(await page.innerText('.h-my p'),chosen)
    const raw=await page.innerText('.h-quote blockquote')
    assert.match(raw,({tea:/吾聞/,letter:/書目/,terrace:/後來/})[id])
    assert((await page.getAttribute('.h-reference','href')).startsWith('https://github.com/'))
    await shot(id+'-compare',true)
    if(i===0&&process.env.REWRITE){
      await cmd('rewrite');await stage('activity');await wait('.h-object:enabled')
      await interaction()
      await tap(turn((selected[0]+1)%3))
      await tap('[data-seal]');await stage('compare')
      assert.notEqual(await page.innerText('.h-my p'),chosen)
    }
    if(i===1&&process.env.RESUME){
      await cmd('pause')
      await page.reload()
      await wait('#game[data-view="'+mode+'"]')
      if(!new URL(page.url()).searchParams.has('route'))await previous()
      await wait('.f-route[data-viewpoint='+subject+']')
      assert.match(await page.innerText('[data-family=begin]'),/对读/)
      await shot('resume')
      await page.selectOption('#f-lens',subject==='effort'?'gift':'effort')
      await wait('[data-family=switch]')
      await shot('switch')
      await cmd('switch');await wait('.f-route[data-viewpoint='+subject+']')
      await cmd('begin')
      await wait('#game[data-near="'+id+'"]')
      if(!await page.locator('#sheet[open]').count())await tap('#lead[data-do=record-next]')
      await stage('compare')
      assert.equal(await page.innerText('.h-my p'),chosen)
    }
    await cmd('accept')
  }
  await stage('finish');await shot('16-finish')
  await page.fill('.h-line input','<svg onload=alert(1)>')
  await cmd('save')
  assert.match(await page.innerText('#h-help'),/请选/)
  const line='下次一起整理我们的旧照片'
  await page.fill('.h-line input',line)
  await cmd('save');await stage('work')
  assert.equal(await page.innerText('.h-own'),line)
  await shot('17-work',true)
  await cmd('export')
  const img=await wait('#h-art img')
  const [w,h,body]=await img.evaluate(async e=>{await e.decode();return [e.naturalWidth,e.naturalHeight,e.src.split(',')[1]]})
  assert.deepEqual([w,h],[1080,1820])
  await writeFile(out+'/letter.png',Buffer.from(body,'base64'))
  await shot('18-export')
  const [download]=await Promise.all([page.waitForEvent('download'),tap('#h-art a')])
  assert.match(download.suggestedFilename(),/家书\.png$/)
  await tap('#h-art button')
  assert(!await page.locator('#h-art img').count())
  await cmd('again');await stage('home')
  await cmd('begin');await arrive(plan[0])
  assert(!await page.locator('.beacon.done').count())
  await previous();await cmd('saved')
  await wait('[data-page=work]')
  assert.equal(await page.innerText('.h-own'),line)
  assert.equal(await page.locator('.h-refs .h-reference').count(),3)
  await shot('19-archive')
  await writeFile(out+'/family.json',JSON.stringify({rows,bad,selected,subject,plan}))
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[])
  console.log('OK family route',subject,mode,width,height,'three stations, quotations, export and replay')
}catch(e){
  console.log('ERROR',pageInfo())
  const p=browser.contexts()[0]?.pages()[0]
  function pageInfo(){return browser.contexts()[0]?.pages()[0]?.url()}
  if(p){
    console.log((await p.locator('body').innerText()).slice(-300))
    await p.screenshot({path:out+'/failure.jpg'})
  }
  throw e
}finally{await browser.close();server.close()}
