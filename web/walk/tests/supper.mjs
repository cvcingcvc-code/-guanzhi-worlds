import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/supper')
const directory=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory}),browser=await launch()
await mkdir(out,{recursive:true})
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const mode=process.env.PLAY||'3d',touch=width<=900,en=!!process.env.EN
const trial=process.env.FINAL||'between',log=[]
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:process.env.ACTIVE?'no-preference':'reduce'})
  const errors=diagnostics(page),wait=selector=>page.waitForSelector(selector)
  const tap=selector=>touch?page.tap(selector):page.click(selector)
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')||'null'))
  const client=await page.context().newCDPSession(page)
  const sight=mode==='3d'?'river':'paper'
  page.setDefaultTimeout(66000)
  const ready=key=>wait(`#supper[data-view="${sight}"][data-setting="${key}"]`+(sight==='river'?`[data-painted="${key}"]`:''))
  async function check(name){
    await page.screenshot({path:out+'/'+name+'.jpg',quality:95})
    const r=await page.evaluate(()=>{
      const frame=document.querySelector('dialog[open]'),issues=[]
      for(const node of frame.querySelectorAll('button:enabled,[role=slider]')){
        const b=node.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
        if(!b.width||!b.height||getComputedStyle(node).visibility==='hidden')continue
        const inside=node.contains(document.elementFromPoint(x,y))
        if(b.left<-.5||b.right>innerWidth+.5||frame.matches('.sheet-meal')&&(!inside||b.height<44||b.width<44||b.y<-.5||b.bottom>innerHeight+.5))issues.push([node.id||node.textContent.slice(0,10),b.x,b.y,b.width,b.height,inside])
      }
      return {size:innerWidth+'x'+innerHeight,issues,over:frame.scrollWidth-frame.clientWidth}
    })
    log.push({name,...r});console.log(name,r)
    assert.deepEqual(r.issues,[])
    assert(r.over<=1)
  }
  async function drag(){
    const {x,y,delta}=await page.locator('#rice-slide').evaluate(n=>{
      const r=n.querySelector('span').getBoundingClientRect()
      return {x:r.left+r.width/2,y:parseFloat(n.style.getPropertyValue('--bowl-y')),delta:innerWidth*.44}
    })
    if(touch){
      for(let i=0;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{id:1,x:x-delta*i/8,y}]})
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else{
      await page.mouse.move(x,y);await page.mouse.down()
      await page.mouse.move(x-delta,y,{steps:10});await page.mouse.up()
    }
    await ready('beside')
  }
  try{
    const href=process.env.STOP?'/?stop=rice':'/?story=rice'+(en?'&lang=en':'')
    await page.goto(server.origin+href+(mode==='map'?'&mode=map':''))
    await wait('#game[data-view="'+mode+'"][data-near=rice]')
    if(process.env.STOP)await tap('#act')
    await wait('button[data-do=meal]')
    if(process.env.STOP&&en)await tap('.tale-language')
    if(en)await wait('.tale[lang=en]')
    await check('01-entry')
    assert.equal(await page.locator('blockquote').count(),0)
    await tap('[data-do=meal]')
    await ready('apart');await check('02-open')
    assert(await page.locator('[data-rest]:is(button)').isDisabled())
    await drag();await check('03-moved')
    for(const key of ['beside','between','apart']){
      if(key!=='beside')await tap('[data-shift="1"]')
      await ready(key)
      await tap('button[data-rest]')
      await wait('#supper[data-rest='+key+']')
      if(sight==='river')await wait('#supper[data-painted=set-'+key+']')
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      await check('04-'+key)
      if(process.env.SWEEP&&key==='between'){
        for(const size of process.env.SWEEP.split(' ')){
          const [width,height]=size.split('x').map(Number)
          await page.setViewportSize({width,height})
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
          await check('panel-'+size)
        }
        await page.setViewportSize({width,height})
      }
      await tap('[data-reset]')
    }
    assert(!(await stored())?.found?.includes('rice'))
    if(process.env.BACK){
      await tap('[data-return]')
      await wait('.sheet-story [data-choice="0"]')
      assert.equal(await page.locator('blockquote').count(),0)
      await tap('[data-do=meal]');await ready('apart')
    }
    await page.locator('#rice-slide').focus()
    await page.keyboard.press('Home')
    for(let i=0;i<['beside','between','apart'].indexOf(trial);i++)await page.keyboard.press('ArrowRight')
    await ready(trial);await page.keyboard.press('Enter')
    await wait('#supper[data-rest='+trial+']')
    if(sight==='river')await wait('#supper[data-painted=set-'+trial+']')
    await tap('[data-compare]')
    await wait('.tale[lang='+(en?'en':'zh-Hans')+'] .meal-note[data-setting='+trial+']')
    const quote=await page.locator('blockquote').textContent()
    assert.match(quote,/吾哀王孙而进食，岂望报乎/)
    assert((await stored()).found.includes('rice'))
    assert.equal(await page.locator('.story-text details a').count(),2)
    await check('05-read')
    const text=await page.locator('.meal-note').textContent()
    await tap('.tale-language')
    await wait('.tale[lang='+(en?'zh-Hans':'en')+']')
    assert.notEqual(text,await page.locator('.meal-note').textContent())
    assert.equal(quote,await page.locator('blockquote').textContent())
    await check('06-other')
    await tap('.story-bottom [data-do=close]')
    await page.waitForSelector('dialog[open]',{state:'hidden'})
    await wait('#game[data-near=rice]')
    await checkWalk()
    assert.deepEqual(errors,[])
    console.log('OK riverside setting',width,height,mode,trial)
  }catch(e){await page.screenshot({path:out+'/failure.jpg'});console.log(errors);throw e}
  finally{await writeFile(out+'/supper.json',JSON.stringify(log))}
  async function checkWalk(){
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    await page.screenshot({path:out+'/07-free.jpg',quality:95})
    assert(await page.locator('#act').isVisible())
  }
}finally{await browser.close();server.close()}
