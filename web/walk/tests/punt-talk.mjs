// Place the bowl, reach the boatman without teleporting, and let the
// player's setting follow them to the tea house. No test-only scene hooks.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.env.OUT||'.artifacts/walk/punt-talk')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const key=process.env.MEAL||'between',en=process.env.EN==='1'
assert(['beside','between','apart'].includes(key))
const touch=width<=900,map=process.env.PLAY==='map',deny=process.env.DENY==='1'
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch(),calls=[],rows=[]
await mkdir(out,{recursive:true})
const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
  reducedMotion:process.env.MOTION?'no-preference':'reduce',deviceScaleFactor:Number(process.env.DPR||1)})
if(deny)await ctx.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}}))
ctx.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==server.origin)calls.push(r.method())})
const p=await ctx.newPage(),errors=diagnostics(p)
p.setDefaultTimeout(62000)
const tap=s=>touch?p.tap(s):p.click(s)
const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
const ready=s=>p.waitForSelector(s)
const shot=async(name,s)=>{
  const target=p.locator(s)
  await target.scrollIntoViewIfNeeded()
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const stats=await target.evaluate(b=>{
    const r=b.getBoundingClientRect()
    const game=document.querySelector('#game'),dlg=document.querySelector('dialog[open]')
    const collisions=[]
    if(b.id==='punt-call'){
      for(const item of game.querySelectorAll('.beacon,#head,#act,#stick,#route,#lead,#street-call,#tips:not(.quiet)')){
        if(item.hidden||!item.offsetWidth)continue
        const box=item.getBoundingClientRect()
        if(box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top)collisions.push(item.id||item.dataset.pin)
      }
    }
    return {x:r.x,y:r.y,w:r.width,h:r.height,visible:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      collisions,excess:Math.max(game.scrollWidth-game.clientWidth,dlg?dlg.scrollWidth-dlg.clientWidth:0)}
  })
  rows.push({name,...stats})
  console.log(name,stats)
  await p.screenshot({path:out+'/'+name+'.jpg',quality:95})
  assert(stats.w>=44&&stats.h>=44&&stats.visible)
  assert.deepEqual(stats.collisions,[])
  assert(stats.excess<2)
}
async function readAtSizes(lang){
  const targets=(process.env.PANELS||'').split(' ').filter(Boolean)
  if(!targets.length)return
  targets.push(width+'x'+height)
  const again='.punt-source summary'
  for(const [id,size] of targets.entries()){
    const [w,h]=size.split('x').map(Number)
    await p.setViewportSize({width:w,height:h})
    for(const text of [false,true]){
      const label=lang+'-'+id+'-'+size+(text?'-source':'-invite')
      if(text)await tap(again)
      else await p.locator('.punt-body').evaluate(n=>n.scrollTop=0)
      await shot(label,text?'.punt-source a':'[data-do=punt-next]')
      const audit=await p.evaluate(()=>{
        const hit=el=>{
          const r=el.getBoundingClientRect()
          return r.width>=44&&r.height>=44&&r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
            el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }
        const body=document.querySelector('.punt-body')
        return {shown:[...document.querySelectorAll('.sheet-boatman button')].every(hit),
          space:body.clientHeight,overflow:body.scrollWidth-body.clientWidth,
          heading:document.querySelector('#heading').getBoundingClientRect().right<document.querySelector('.sheet-boatman .close').getBoundingClientRect().left}
      })
      console.log('layout',label,audit)
      assert(audit.shown&&audit.heading&&audit.space>=69&&audit.overflow<2)
      if(text)await tap(again)
    }
  }
}
const saved=deny?'session':'saved'
const root='.boat-talk[data-reply='+key+']'
const english=()=>p.isVisible('.tale[lang=en]')
const lang=en?'en':'zh-Hans'
try{
  const start='/?stop=rice'+(map?'&mode=map':'')
  await p.goto(server.origin+start)
  await ready('#game[data-near=rice]')
  await p.waitForSelector('#route',{state:'hidden'})
  assert(!await p.isVisible('#punt-call'))
  await tap('#act')
  if(en)await tap('.tale-language')
  await ready('.tale[lang='+lang+']')
  await tap('[data-do=meal]')
  await ready('#supper[data-view='+(map?'paper':'river')+']')
  await p.locator('#rice-slide').focus()
  await p.keyboard.press(key==='apart'?'End':'Home')
  if(key==='between')await p.keyboard.press('ArrowRight')
  await tap('button[data-rest]')
  await ready('#supper[data-rest='+key+']'+(map?'':'[data-painted=set-'+key+']'))
  await tap('[data-compare]')
  await ready('.meal-save[data-state=offer]')
  assert.equal(await p.locator('.visit-punt').count(),0)
  await shot('01-offer','.meal-save button')
  await tap('.meal-save button')
  await ready('.meal-save[data-state='+saved+']')
  assert.equal(await p.locator('.meal-note').getAttribute('data-setting'),key)
  if(en)assert.doesNotMatch(await p.locator('.visit-punt').innerText(),/[一-龥]/)
  await shot('02-saved','.visit-punt')
  const meal=deny?null:(await read()).meal
  if(process.env.OTHER){
    assert(map&&!deny)
    const q=await ctx.newPage()
    q.setDefaultTimeout(62000)
    await q.goto(server.origin+start)
    await q.waitForSelector('#game[data-near=rice]')
    for(const button of ['#act','[data-do=meal]'])await q.click(button)
    await q.locator('#rice-slide').focus()
    await q.keyboard.press(key==='apart'?'Home':'End')
    for(const button of ['button[data-rest]','[data-compare]','.meal-save button'])await q.click(button)
    await q.waitForSelector('.meal-save[data-state=confirm]')
    await q.click('.meal-save button')
    await q.waitForSelector('.meal-save[data-state=saved]')
    const changed=(await read()).meal
    assert.notEqual(changed,meal)
    await tap('.visit-punt')
    await ready('.meal-save[data-state=changed]')
    assert(!await p.isVisible('.visit-punt'))
    await shot('03-conflict','.meal-save button')
    await tap('.meal-save button')
    await tap('.meal-leaf summary')
    await tap('[data-review=rice]')
    await ready('.visit-punt')
    await tap('.visit-punt')
    await ready('.boat-talk.on-paper[data-reply='+(key==='apart'?'beside':'apart')+']')
    assert.equal((await read()).meal,changed)
    assert.deepEqual([...errors,...calls,...server.missing],[])
    console.log('OK no stale reply or write')
  }else{
    await tap('.visit-punt')
    if(!map){
      if(process.env.STOP){
        await ready('#route')
        if(touch){
          const r=await p.locator('#stick').boundingBox()
          await p.touchscreen.tap(r.x+r.width*.31,r.y+r.height*.5)
        }else await p.keyboard.press('a')
        await ready('#lead[data-go=punt-call]')
        assert(!await p.isVisible('#route'))
        await shot('02-resume','#lead')
        await tap('#lead')
      }
      await ready('#punt-call')
      await ready('#game[data-composed=punt-call]')
      assert(!await p.isVisible('dialog[open]'))
      assert.equal(await p.locator('#footer [data-do=eyes]').getAttribute('aria-pressed'),'true')
      assert.equal(await p.locator('#punt-call').getAttribute('lang'),lang)
      await shot('03-invite','#punt-call')
      await tap('#punt-call')
    }else assert(!await p.isVisible('#punt-call'))
    await ready(root+'[lang='+lang+']')
    assert.equal(await p.isVisible('.boat-talk.on-paper'),map)
    const said=await p.innerText('.boat-talk .said')
    assert.match(said,({
      beside:/篓边|basket/,between:/两双筷子|Two pairs/,apart:/一个人|on my own/
    })[key])
    assert.match(await p.innerText('.boat-talk .eyebrow'),/虚构|Fictional/)
    await shot('04-reply','[data-do=punt-next]')
    await readAtSizes(lang)
    if(process.env.RECALL&&!map){
      // Reframe an open conversation, then let go of it and contact the
      // boatman again. Both representations must follow each resize.
      const list=process.env.RECALL.split(' ').concat([width+'x'+height])
      for(const [k,size] of list.entries()){
        const [w,h]=size.split('x').map(Number)
        await p.setViewportSize({width:w,height:h})
        await ready(root+'[lang='+lang+']')
        await shot('view-'+k+'-'+size,'[data-do=punt-next]')
        await tap('.boat-talk [data-do=close]')
        await ready('#punt-call')
        await shot('open-'+k+'-'+size,'#punt-call')
        await tap('#punt-call')
        await ready(root+'[lang='+lang+']')
      }
    }
    await tap('.punt-source summary')
    assert.equal(await p.innerText('.punt-source q'),'吾哀王孙而进食，岂望报乎！')
    assert.match(await p.getAttribute('.punt-source a','href'),/^https:\/\/github.com\/kanripo\/KR2a0001\/blob\/[a-f0-9]{40}\/KR2a0001_500.txt#L23717-L23731$/)
    await shot('05-source','.punt-source a')
    await tap('.punt-lang')
    await ready(root+'[lang='+(en?'zh-Hans':'en')+']')
    await readAtSizes(en?'zh-Hans':'en')
    await tap('.punt-lang')
    await ready(root+'[lang='+lang+']')
    if(!map){
      await tap('.boat-talk [data-do=close]')
      await ready('#punt-call')
      await tap('#punt-call')
      await ready(root)
      if(!deny){
        const {saved:{river:{x,z}}}=await read()
        assert(Math.hypot(x-6.27,z-14.12)<.12)
      }
    }
    assert.equal(await p.textContent('#counter'),'1/5')
    if(!deny)assert.equal((await read()).meal,meal)
    await tap('[data-do=punt-next]')
    await ready('.tale[lang='+lang+'] .meal-thread[data-link='+key+']')
    assert.equal(await english(),en)
    await shot('06-tea','.tale-language')
    assert.equal(await p.textContent('#counter'),'1/5')
    assert.deepEqual(errors,[]);assert.deepEqual([...server.missing],[]);assert.deepEqual(calls,[])
    console.log('OK',key,lang,map?'paper':'bank',saved)
  }
}finally{
  await p.screenshot({path:out+'/exit.jpg',quality:90}).catch(()=>{})
  await writeFile(out+'/talk.json',JSON.stringify({width,height,key,lang,map,saved,rows,errors,calls},null,2)+'\n')
  await browser.close()
  server.close()
}
