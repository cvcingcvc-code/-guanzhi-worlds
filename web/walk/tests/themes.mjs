import assert from 'node:assert/strict'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'

const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/walk/themes')
const server=await local({directory})
const browser=await launch()
const mode=process.env.PLAY||'map'
const sizes=(process.env.SIZES||'390x844 360x740 844x390').split(' ')
const [width,height]=sizes[0].split('x').map(Number)
const touch=width<=900
const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
const errors=diagnostics(page)
const tap=s=>touch?page.tap(s):page.click(s)
const wait=s=>page.waitForSelector(s)
const open=async q=>{
  await page.goto(server.origin+'/?'+q+(mode==='map'?'&mode=map':''))
  await wait('#game[data-view="'+mode+'"]')
}
const issues=[],sheets=[]
const full=!!process.env.COMPLETE
await mkdir(out,{recursive:true})
async function shot(tag,all=false){
  for(const size of all?sizes:sizes.slice(0,1)){
    const [w,h]=size.split('x').map(Number)
    await page.setViewportSize({width:w,height:h})
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    await page.screenshot({path:out+'/'+tag+'-'+size+'.jpg',quality:93})
    const metrics=await page.evaluate(()=>{
      const box=document.querySelector('dialog[open]')||document.getElementById('game')
      const hits=[...box.querySelectorAll('button:enabled')].filter(b=>{
        const r=b.getBoundingClientRect()
        return r.width&&r.height&&getComputedStyle(b).visibility!=='hidden'&&
          !b.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5))
      }).map(el=>el.outerHTML.slice(0,90))
      return [box.scrollWidth-box.clientWidth,box.scrollHeight-box.clientHeight,hits]
    })
    if(full&&all){
      const row=await page.evaluate(()=>{
        const node=document.querySelector('.theme-page')
        const box=node.closest('dialog').getBoundingClientRect(),problems=[]
        for(const button of document.querySelectorAll('dialog[open] :is(button,a)')){
          const r=button.getBoundingClientRect()
          if(!r.width)continue
          const hit=button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
          if(!hit||r.width<43.95||r.height<43.95||r.left<box.left-1||r.right>box.right+1||r.top<box.top-1||r.bottom>box.bottom+1){
            problems.push({button:button.innerText.trim().slice(0,20)||'close',width:r.width,height:r.height,cover:!hit,bottom:r.bottom-box.bottom})
          }
        }
        return {problems,used:box.height}
      })
      sheets.push({tag,size,...row})
      if(row.problems.length)issues.push({tag,size,targets:row.problems})
    }
    if(metrics[0]>1||(['pair','themes','choice','unknown'].includes(tag)&&metrics[2].length))issues.push({tag,size,metrics})
    console.log(tag,size,...metrics)
  }
  await page.setViewportSize({width,height})
}
const journal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
try{
  await open('scene=river')
  await tap('#head [data-do=atlas]')
  await shot('atlas')
  await tap('.theme-link')
  await shot('themes',true)
  const pairs={choice:['boat','terrace'],listening:['bell','drum'],care:['rice','letter'],common:['canal','law'],attention:['tea','catkin']}
  for(const [theme,ids] of Object.entries(pairs)){
    await tap('[data-theme='+theme+']')
    assert.deepEqual(await page.locator('[data-story]').evaluateAll(bs=>bs.map(b=>b.dataset.story)),ids)
    await shot(theme==='attention'?'pair':theme,full||theme==='choice'||theme==='attention')
    if(theme!=='attention')await tap('#sheet [data-do=themes]')
  }
  await tap('[data-story=catkin]')
  await wait('#game[data-scene=snow][data-near=catkin]')
  await wait('#sheet .choices')
  assert.equal(await page.innerText('#heading'),'白雪像什么')
  assert.deepEqual((await journal()).found,[])
  await tap('[data-choice="1"]')
  await shot('next-theme')
  await tap('[data-peer=tea]')
  await wait('#game[data-near=tea]')
  await wait('#sheet .choices')
  assert.equal(await page.innerText('#heading'),'一盏茶的三沸')
  await tap('[data-choice="0"]')
  await tap('[data-peer=catkin]')
  assert.match(await page.innerText('.theme-page header'),/两篇已读/)
  await shot('paired')
  await tap('#sheet .close')
  await wait('#game[data-near=tea]')
  await page.waitForTimeout(550)
  assert.equal(await page.locator('dialog[open]').count(),0)
  await open('story=boat')
  await wait('#game[data-scene=river][data-near=boat]')
  await wait('#sheet .choices')
  assert.equal(await page.innerText('#heading'),'雪夜访戴')
  await shot('story')
  await tap('#sheet .close')
  await open('story=canal')
  await wait('#route:not([hidden])')
  await tap('#route')
  await page.waitForSelector('#route',{state:'hidden'})
  await tap('#head [data-do=atlas]')
  await tap('#sheet [data-go=canal]')
  await wait('#game[data-near=canal]')
  await page.waitForTimeout(700)
  assert.equal(await page.locator('#sheet[open]').count(),0,'stop cancelled pending reading')
  await open('theme=care&story=tea&stop=canal')
  await wait('.theme-pair')
  assert.equal(await page.innerText('#heading'),'如何回应')
  await tap('#sheet .close')
  for(const q of ['route=missing','theme=inheritance','story=unknown','stop=absent']){
    await open(q)
    await wait('.theme-page nav')
    assert.match(await page.innerText('.theme-page'),/尚未收录/)
    if(q.startsWith('theme'))await shot('unknown',true)
  }
  assert.deepEqual((await journal()).found,['catkin','tea'])
  assert.deepEqual(errors,[])
  if(full)await writeFile(out+'/theme.json',JSON.stringify({sheets,issues},null,2)+'\n')
  assert.deepEqual(issues,[])
  console.log('OK · 5 paired readings / 10 real stops / requested tale only once / manual takeover / no invented targets')
}catch(e){
  await page.screenshot({path:out+'/fail.jpg',quality:92}).catch(()=>{})
  console.log(await page.locator('body').innerText().then(v=>v.slice(-320)),errors)
  throw e
}finally{
  await writeFile(out+'/issues.json',JSON.stringify(issues,null,2))
  await browser.close();server.close()
}
