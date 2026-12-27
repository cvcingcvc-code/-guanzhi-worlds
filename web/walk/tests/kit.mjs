import {launch,diagnostics} from '../../tests/serve.mjs'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {mkdir,mkdtemp,readFile,writeFile,rm,rename} from 'node:fs/promises'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
const out=resolve(process.env.OUT||'.artifacts/walk/kit-test')
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const tool=fileURLToPath(new URL('../tools/kit.mjs',import.meta.url))
await mkdir(out,{recursive:true})
const work=await mkdtemp(join(out,'copy-'))
const kit=()=>JSON.parse(execFileSync(process.execPath,[tool],{encoding:'utf8',env:{...process.env,BUILD:directory,OUT:out}}))
const one=kit(),two=kit()
assert.deepEqual(one,two)
const archive=unzipSync(await readFile(one.dest))
const summary={digest:one.id,files:one.files,bytes:one.size,game:one.game,zeroExternal:true,layouts:[],destinations:[],failures:[]}
const start=async(...args)=>{
  const server=spawn(process.execPath,['run.mjs',...args],{cwd:work,stdio:['ignore','pipe','pipe']})
  let log=''
  const stop=once(server,'exit')
  const site=new Promise((ok,fail)=>{
    server.once('error',fail)
    for(const fd of [server.stdout,server.stderr])fd.on('data',buf=>{
      log+=buf
      const url=log.match(/http:\/\/127\.0\.0\.1:\d+\//)
      if(url)ok(url[0])
    })
    stop.then(()=>ok(null))
  })
  return {url:await site,stop,close(){server.kill()},log:()=>log}
}
const fail=async name=>{
  const s=await start('--check')
  assert.equal(s.url,null)
  assert.notEqual((await s.stop)[0],0)
  summary.failures.push(name)
}
for(const [name,buf] of Object.entries(archive)){
  assert(/^[0-9a-zA-Z.\-_/]+$/.test(name)&&!name.includes('..')&&!name.startsWith('/'))
  const file=join(work,name)
  if(name.startsWith('app/'))assert((await readFile(join(directory,name.slice(4)))).equals(buf),name)
  await mkdir(resolve(file,'..'),{recursive:true})
  await writeFile(file,buf,{flag:'wx'})
}
assert.equal(Object.keys(archive).filter(k=>k.startsWith('app/')).length,one.game)
const model=join(work,'app/art/boat.bin'),saved=await readFile(model)
await rename(model,model+'.tmp')
await fail('missing model')
await writeFile(model,Buffer.alloc(saved.length))
await fail('mismatched model')
await rm(model);await rename(model+'.tmp',model)
await writeFile(join(work,'not-in-demo.md'),'test outside the runtime')
const live=await start('--port=0')
assert(live.url,live.log())
const browser=await launch()
const context=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true,reducedMotion:'reduce'})
const ignored=[],bad=[],errors=[]
context.on('page',page=>{
  errors.push(diagnostics(page))
  page.setDefaultTimeout(24000)
})
await context.route('**/*',route=>{
  const u=route.request().url()
  if(u.startsWith(live.url)||u.startsWith(pathToFileURL(work).href+'/'))return route.continue()
  ignored.push(u);return route.abort()
})
context.on('response',r=>{if(r.status()>=400)bad.push([r.url(),r.status()])})
const page=await context.newPage()
const shot=async(name,p=page)=>p.screenshot({path:join(out,name+'.jpg'),quality:92,fullPage:true})
const file=pathToFileURL(join(work,'index.html')).href
try{
  assert.equal((await fetch(live.url+'not-in-demo.md')).status,404)
  assert.equal((await fetch(live.url+'app/',{method:'POST'})).status,405)
  assert.equal((await fetch(live.url+'inventory.json')).status,404)
  assert((await fetch(live.url)).headers.get('content-security-policy').includes("connect-src 'self'"))
  console.log('Exact game copy, deterministic archive, two refused builds, loopback only')
  const records=JSON.parse(await readFile(fileURLToPath(new URL('../field/points.json',import.meta.url)),'utf8'))
  summary.staticVia=process.env.NOFILE?'loopback static view':'file'
  await page.goto(process.env.NOFILE?live.url+'#still':file)
  await page.waitForSelector('#title:not(:empty)')
  assert(await page.isHidden('#ways'))
  await shot('static')
  for(const [name,story] of Object.entries(records.tracks)){
    await page.selectOption('#programme',name)
    for(const [i,step] of story.entries()){
      assert.equal(await page.innerText('#title'),step[1])
      assert.equal(await page.getAttribute('#still','alt'),step[5])
      await page.locator('#still').evaluate(img=>img.decode())
      if(i===story.length-1)await shot('last-'+name)
      await page.click('#next')
    }
    await page.waitForSelector('#finished[open]')
    await page.click('#again')
  }
  console.log(summary.staticVia,'5 scripts, all frames and steps')
  const noScript=await browser.newContext({viewport:{width:1280,height:720},javaScriptEnabled:false})
  await noScript.route('**/*',route=>{
    const url=route.request().url()
    if(url.startsWith(live.url))return route.continue()
    ignored.push(url);return route.abort()
  })
  const paper=await noScript.newPage()
  await paper.goto(live.url+'notes.html')
  await paper.emulateMedia({media:'print'})
  const count=Object.values(records.tracks).flat().length+1
  assert.equal(await paper.locator('.slide').count(),count)
  const overflow=await paper.locator('.slide').evaluateAll(nodes=>nodes.map((s,i)=>{
    const children=[s,...s.querySelectorAll('header,article,aside,figure,footer,.title,nav,.byline')]
    const bad=children.find(x=>x.scrollHeight>x.clientHeight+1||x.scrollWidth>x.clientWidth+1)
    return bad?{page:i+1,tag:bad.tagName,vertical:bad.scrollHeight-bad.clientHeight,horizontal:bad.scrollWidth-bad.clientWidth}:null
  }).filter(Boolean))
  await paper.pdf({path:join(out,'notes.pdf'),printBackground:true,preferCSSPageSize:true,tagged:true,outline:true})
  console.log('Script-free handout',count,'sheets',overflow)
  assert.deepEqual(overflow,[])
  await noScript.close()
  await page.goto(live.url+'?live')
  await page.waitForSelector('#ways')
  await page.click('#zoom')
  await page.locator('#full').evaluate(i=>i.decode())
  await page.keyboard.press('Escape')
  await page.locator('h1').click()
  await page.keyboard.press('ArrowRight')
  assert.match(await page.innerText('#title'),/船/)
  await page.keyboard.press('ArrowLeft')
  await page.click('#tick')
  await page.waitForFunction(()=>document.querySelector('#clock').textContent==='00:01')
  await page.click('#tick')
  await page.waitForTimeout(1100)
  assert.equal(await page.innerText('#clock'),'00:01')
  await page.click('#zero')
  for(const size of (process.env.SIZES||'1920x1080 1440x900 1280x800 768x1024 430x932 393x852 390x844 375x812 360x740 844x390 568x320 320x568').split(' ')){
    const [width,height]=size.split('x').map(Number)
    await page.setViewportSize({width,height})
    const check=async panel=>{
      const data=await page.evaluate(tag=>{
        const root=tag?document.querySelector('dialog[open]'):document
        const targets=[...root.querySelectorAll('button,a,select')].filter(x=>x.offsetWidth)
        const small=targets.filter(x=>x.offsetWidth<44||x.offsetHeight<44||x.scrollWidth>x.clientWidth+1).map(x=>x.id||x.textContent)
        return {over:tag?root.scrollWidth-root.clientWidth:document.documentElement.scrollWidth-innerWidth,small}
      },panel)
      summary.layouts.push({size,panel,...data})
      if(data.over||data.small.length)console.log('layout',size,panel,data)
    }
    await page.evaluate(()=>scrollTo(0,0))
    await check('')
    await shot('start-'+width)
    await page.click('#catalog');await check('catalog')
    if(width<=390||height<=390)await shot('catalog-'+width)
    await page.keyboard.press('Escape')
    await page.click('#help');await check('help')
    await page.keyboard.press('Escape')
  }
  assert.deepEqual(summary.layouts.filter(d=>d.over||d.small.length),[])
  await page.setViewportSize({width:1280,height:800})
  await page.click('#catalog')
  const mode=process.env.PLAY||'3d'
  if(mode==='map')await page.check('#light')
  const tests=['#game[data-view]','.route-page','.h-route','.f-route','body[data-page=intro]','button[data-word="0"]','button[data-axis]','#fields [name=title]','.tour','#print:enabled','#host iframe','form input','#begin']
  const names=Object.keys(records.gateways)
  assert.equal(tests.length,names.length)
  for(const [index,key] of names.entries()){
    const [target]=await Promise.all([context.waitForEvent('page'),page.locator('#links a').nth(index).click()])
    try{
      await target.waitForSelector(tests[index])
      if(key==='query'){
        for(const prompt of ['我儿子不想接班，我还能给他留下什么？','我奋斗了一辈子，公司没人接手。']){
          await target.fill('#note',prompt)
          await target.click('#send')
          await target.waitForSelector('body[data-page=question] [data-lens]')
          await target.locator('[data-lens]').first().click()
          await target.waitForSelector('body[data-page=result]')
          await target.click('details.source summary')
          await target.waitForSelector('.source blockquote')
          await target.click('[data-clear]')
        }
      }
      if(records.gateways[key][2])await target.waitForSelector('#game[data-view="'+mode+'"]')
      if(key==='home'){
        await target.click('#act')
        await target.waitForSelector('.tale')
      }
      if(key==='sample')await target.frameLocator('#host iframe').locator('#game[data-view="'+mode+'"]').waitFor()
      await shot('open-'+key,target)
      summary.destinations.push(key)
      console.log('Opened',key)
    }catch(error){await shot('failed-'+key,target);throw error}
    finally{await target.close()}
  }
  await page.keyboard.press('Escape')
  await page.selectOption('#programme','pilot')
  await page.click('#next')
  assert.equal(await page.getAttribute('#map','href'),'./app/?route=family&mode=map')
  await page.click('#next');await page.click('#next')
  assert(await page.isHidden('#map'))
  if(process.env.PRACTICE){
    const [t]=await Promise.all([context.waitForEvent('page'),(async()=>{
      await page.selectOption('#programme','night')
      await page.click(mode==='3d'?'#open':'#map')
    })()])
    t.setDefaultTimeout(60000)
    const wait=s=>t.waitForSelector(s),click=s=>t.click(s)
    try{
      await wait('#game[data-view="'+mode+'"]')
      await wait('.route-page[data-step=intro]')
      await click('[data-do=follow]');await click('[data-choice="1"]')
      await click('.boarding[data-do=board]')
      await wait('.sailing[data-boat=boat]')
      await click('#act');await wait('.sailing[data-boat=bridge]');await click('#act')
      await click('[data-do=audition]')
      await wait('#ear[data-view='+(mode==='3d'?'river':'paper')+']')
      await click('[data-hear=far]');await click('[data-hear=bow]')
      await shot('offline-bell',t)
      await click('[data-keep]');await click('[data-choice="1"]')
      await click('.story-bottom [data-do=follow]')
      await wait('#game[data-near=catkin]');await t.waitForSelector('#route',{state:'hidden'})
      await click('#act');await click('[data-choice="0"]')
      await click('[data-study=catkin]')
      await wait('.poetry:not([data-mode=loading])')
      for(const cmd of ['salt','tuft','write'])await click('[data-wind='+cmd+']')
      await click('[data-piece="02"]');await click('[data-piece="11"]')
      await click('[data-wind=save]');await click('[data-wind=picture]')
      await wait('.route-page[data-step=finished]')
      await click('[data-do=edition]');await wait('#edition img')
      const alt=await t.getAttribute('#edition img','alt')
      assert(alt.includes('船边')&&alt.includes('张继')&&alt.includes('满天碎玉落满阶'))
      await shot('offline-print',t)
      summary.practice=mode
      console.log('Offline three stops with new hearing position and final print',mode)
    }catch(error){await shot('failed-route',t);throw error}
    finally{await t.close()}
  }
  assert.deepEqual(errors.flat(),[])
  assert.deepEqual(bad,[])
  assert.deepEqual(ignored,[])
  console.log('OK kit',summary.layouts.length,'layouts, no external requests')
}catch(error){
  console.log('runtime',errors.flat().slice(-3),ignored,bad)
  await shot('failed')
  throw error
}finally{
  summary.zeroExternal=!ignored.length
  summary.errors=errors.flat()
  await writeFile(join(out,'kit.json'),JSON.stringify(summary))
  await browser.close()
  live.close();await live.stop
  await rm(work,{recursive:true,force:true})
}
