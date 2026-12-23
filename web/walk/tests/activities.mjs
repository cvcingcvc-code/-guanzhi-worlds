import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/activities')
const sizes=(process.env.SIZES||'390x844').split(' ')
const flat=process.env.PLAY==='map'
const server=await local({directory:fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
await mkdir(out,{recursive:true})
const failures=[]
try{
  const mobile=process.env.MOBILE!=='0'
  const [width,height]=sizes[0].split('x').map(Number)
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  const errors=diagnostics(page),tap=s=>mobile?page.tap(s):page.click(s)
  const ready=s=>page.waitForSelector(s)
  const frame=async stage=>{
    for(const size of sizes){
      const [width,height]=size.split('x').map(Number)
      await page.setViewportSize({width,height})
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      await page.screenshot({path:out+'/'+size+'-'+stage+'.jpg',quality:92})
      const wrong=await page.evaluate(()=>{
        const sheet=document.querySelector('dialog')
        const buttons=[...document.querySelectorAll(sheet.open?'dialog button':'#head button,.quick button,#stick,.beacon')].filter(b=>b.offsetWidth)
        const errors=[]
        for(const [i,b] of buttons.entries()){
          const r=b.getBoundingClientRect(),name=b.getAttribute('aria-label')||b.textContent
          if(!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)errors.push(name+' missed')
          for(const other of buttons.slice(i+1)){
            const s=other.getBoundingClientRect()
            if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)
              errors.push(name+' overlap '+other.textContent.trim())
          }
        }
        if(sheet.open&&(sheet.scrollWidth-sheet.clientWidth>1||sheet.scrollHeight-sheet.clientHeight>1))errors.push('scroll '+(sheet.scrollHeight-sheet.clientHeight))
        return errors
      })
      if(wrong.length)failures.push({stage,size,wrong})
      console.log(size,stage,wrong)
    }
    await page.setViewportSize({width,height})
  }
  await page.goto(server.origin+'/?scene=river'+(flat?'&mode=map':''))
  await ready('#game[data-near=boat]')
  await frame('home')
  await tap('.world-select')
  await frame('choose')
  assert.equal(await page.locator('.activities button').count(),4)
  if(!process.env.LAYOUT){
    // The first stop is already in reach at spawn. A second tap must never act on a stale “读故事”.
    await page.evaluate(()=>{
      window.addEventListener('click',e=>{
        if(e.target.closest('.activities [data-go=boat]')){
          window.firstStep=[document.querySelector('#game').dataset.near,document.querySelector('#route').hidden,document.querySelector('#act').getAttribute('aria-label')]
        }
      })
    })
    for(const id of ['boat','catkin','drum','tea']){
      if(id!=='boat')await tap('.world-select')
      await tap('.activities [data-go='+id+']')
      if(id==='boat')assert.deepEqual(await page.evaluate(()=>window.firstStep),['',false,'停步'])
      await ready('#game[data-near='+id+']')
      await page.waitForSelector('#route',{state:'hidden'})
      if(!flat)await tap('#beacons [data-pin='+id+'].near')
      else await tap('#act')
      await tap('#sheet [data-choice="2"]')
      if(id==='boat'){
        await tap('#sheet [data-do=board]')
        await ready('.sailing[data-boat=boat]')
      }else{
        await tap('#sheet [data-study='+id+']')
        await ready('.studio[data-object='+id+']')
        await tap('#sheet .close')
        await ready('#perform[data-study='+id+']')
      }
      console.log('Reached',id)
    }
    assert.equal(await page.textContent('#counter'),'2/5')
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
  console.log('OK activity menu',sizes.length)
}finally{await browser.close();server.close()}
