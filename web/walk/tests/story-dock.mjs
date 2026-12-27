// Enter through a story link, rotate with the source open and use the
// displayed coordinates. Browser auto-scroll must not rescue an offscreen
// "next" or "resume" button on landscape.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
const dir=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/walk/story-dock')
await mkdir(out,{recursive:true})
const mode=process.env.PLAY==='3d'?'3d':'map'
const lang=process.env.LANG_EN==='1'?'en':'zh-Hans'
const size=Number(process.env.SCALE||1)
const browser=await launch(),server=await local({directory:dir})
const rows=[],failures=[],errors=[]
const layout=[[852,393,59,21],[812,375,44,21],[568,320,0,0],[477,320,0,0],[667,375,0,0],[844,390,47,21]]
const ids=(process.env.STORIES||'tea catkin drum').split(' ')
const play=async(id,index)=>{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:+(process.env.DPR||1)})
  const js=diagnostics(page)
  page.setDefaultTimeout(mode==='map'?19000:68000)
  const cdp=await page.context().newCDPSession(page)
  try{
    await page.goto(server.origin+'/?story='+id+(mode==='map'?'&mode=map':'')+(lang==='en'?'&lang=en':''))
    await page.waitForSelector('#game[data-view="'+mode+'"][data-near='+id+']')
    await page.tap('.tale[lang="'+lang+'"] [data-choice="2"]')
    await page.waitForSelector('.tale[lang="'+lang+'"] [data-study='+id+']')
    const summary='.story-text details:first-of-type summary'
    await page.tap(summary)
    const source='.story-text details[open] a'
    await page.locator(source).first().scrollIntoViewIfNeeded()
    const href=await page.locator(source).first().getAttribute('href')
    assert.match(href,/^https:\/\//)
    if(size!==1)await page.evaluate(scale=>{
      const list=[...document.querySelectorAll('.tale :is(button,small,b,p,h2,span,cite,a)')]
      const sizes=list.map(e=>parseFloat(getComputedStyle(e).fontSize))
      list.forEach((e,i)=>e.style.fontSize=(sizes[i]*scale)+'px')
    },size)
    for(const [w,h,side,bottom] of layout){
      await page.setViewportSize({width:w,height:h})
      await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom,left:side,right:side}})
      const row=await page.evaluate(async({side,bottom})=>{
        await document.fonts.ready
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
        const actions=[],bad=[]
        const root=document.querySelector('.tale')
        const bounds=root.getBoundingClientRect()
        const used=[]
        for(const e of root.querySelectorAll('.study-entry,.story-bottom button,.tale-language')){
          const r=e.getBoundingClientRect()
          const id=e.dataset.do||e.dataset.study||'lang'
          const x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
          if(r.width<43.99||r.height<43.99||r.left<side-.5||r.top<-.5||r.right>innerWidth-side+.5||r.bottom>innerHeight-bottom+.5||
            r.bottom>bounds.bottom+.5||e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1||!e.contains(document.elementFromPoint(x,y)))bad.push(id)
          const area=[r.left,r.top,r.right,r.bottom].map(Math.round)
          for(const b of used)if(area[0]<b[2]&&area[2]>b[0]&&area[1]<b[3]&&area[3]>b[1])bad.push('collision '+id)
          used.push(area)
          actions.push({id,x,y,area})
        }
        const owner=document.querySelector('dialog[open]')
        if(owner.scrollWidth>owner.clientWidth+1||owner.scrollHeight>owner.clientHeight+1)bad.push('sheet')
        return {actions,bad}
      },{side,bottom})
      const record={id,w,h,side,bottom,...row}
      rows.push(record)
      assert.equal(row.actions.length,4)
      if(row.bad.length)failures.push(record)
      if(row.bad.length||w===568||w===852)await page.screenshot({path:out+'/'+id+'-'+w+'.jpg',quality:94})
      // The last lines, including all references, must be reachable in
      // the independent scroll pane. No external navigation.
      for(const a of await page.locator(source).all()){
        await a.scrollIntoViewIfNeeded()
        const hit=await a.evaluate(n=>{const b=n.getBoundingClientRect()
          return n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))})
        if(!hit)failures.push({id,w,reason:'source'})
      }
    }
    const use=index%2===0?'close':'next'
    if(!rows.at(-1).bad.length){
      const point=rows.at(-1).actions.find(x=>x.id===use)
      await page.touchscreen.tap(point.x,point.y)
      await page.waitForSelector('#sheet[open]',{state:'hidden'})
      if(use==='next')await page.waitForFunction(id=>{
        const game=document.getElementById('game')
        return !document.querySelector('#route').hidden||game.dataset.near&&game.dataset.near!==id
      },id)
      else assert.equal(await page.getAttribute('#game','data-near'),id)
      await page.screenshot({path:out+'/'+id+'-'+use+'.jpg',quality:91})
    }
    console.log(id,use,rows.length,failures.length)
  }finally{errors.push(...js);await page.close()}
}
try{
  for(const [i,id] of ids.entries())await play(id,i)
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
  assert(!server.requests.some(r=>r.status>=400))
}finally{
  await writeFile(out+'/dock.json',JSON.stringify({lang,mode,size,rows,failures,errors},null,2)+'\n')
  await browser.close();server.close()
}
