import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/timber')
await mkdir(out,{recursive:true})
const server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
const browser=await launch()
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900,mode=process.env.PLAY||'3d',map=mode==='map'
const medium=map?'paper':'3d',rows=[],hashes=new Set()
const cdpMode=process.env.SAFE
try{
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:Number(process.env.DPR||1),
    hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  page.setDefaultTimeout(30000)
  const errors=diagnostics(page),cdp=cdpMode&&await page.context().newCDPSession(page)
  const wait=sel=>page.waitForSelector(sel)
  const tap=sel=>touch?page.tap(sel):page.click(sel)
  const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:93})
  const current=async id=>{
    await wait('.timber-study[data-member="'+id+'"][data-medium="'+medium+'"] .timber-lens:not([aria-busy]) '+(map?'svg':'canvas'))
    if(!map){
      const data=await page.locator('.timber-scene canvas').evaluate(c=>c.toDataURL())
      hashes.add(createHash('sha256').update(data).digest('hex'))
    }
  }
  const size=async(w,h)=>{
    const side=w>h&&w>=740?47:0
    const edges={top:h>w&&w<=440?47:0,bottom:side?21:h>w&&w<=440?34:0,left:side,right:side}
    await page.setViewportSize({width:w,height:h})
    if(cdp)await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:edges})
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    return cdp?edges:{left:0,right:0,top:0,bottom:0}
  }
  const inspect=async tag=>{
    for(const dims of (process.env.RESIZE||width+'x'+height).split(' ')){
      const [w,h]=dims.split('x').map(Number)
      const inset=await size(w,h)
      const issues=await page.evaluate(edge=>{
        const failures=[],root=document.getElementById('sheet'),b=root.getBoundingClientRect()
        if(root.scrollWidth>root.clientWidth+1)failures.push('horizontal overflow')
        if(b.left<edge.left-1||b.right>innerWidth-edge.right+1||b.bottom>innerHeight-edge.bottom+1||b.top<edge.top-1)failures.push('safe-area')
        const choices=[...root.querySelectorAll('.timber-study button')]
        for(const item of choices){
          const r=item.getBoundingClientRect(),name=item.textContent.trim()
          const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          if(Math.min(r.width,r.height)<43.9||r.top<b.top||r.bottom>b.bottom+1||!item.contains(top))failures.push([name,r.width,r.height,r.top,r.bottom,b.bottom])
          if(item.scrollWidth>item.clientWidth+1)failures.push('clipped '+name)
          for(const other of choices){
            if(item===other)continue
            const q=other.getBoundingClientRect()
            if(Math.min(r.right,q.right)-Math.max(r.left,q.left)>.5&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>.5)failures.push(['overlap',name,other.textContent])
          }
        }
        return failures
      },inset)
      rows.push({tag,dims,issues})
      if(issues.length)console.warn(tag,dims,JSON.stringify(issues))
      await shot(tag+'-'+dims)
    }
    await size(width,height)
  }
  const record=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
  await page.goto(server.origin+'/?story=terrace'+(map?'&mode=map':'')+(process.env.LIGHT?'&light='+process.env.LIGHT:''))
  await wait('#game[data-view="'+mode+'"][data-near=terrace]')
  await tap('[data-choice="0"]')
  await tap('[data-object=terrace]')
  const start=await record()
  if(!map)await wait('.object-image canvas')
  await shot('entry')
  await tap('[data-timber]');await current(-1)
  assert.equal(await page.getAttribute('#sheet','aria-labelledby'),'timber-title')
  assert.match(await page.innerText('.timber-boundary'),/虚构建筑.*并未建成/)
  assert.match(await page.getAttribute('.timber-note a','href'),/KR2a0001_100\.txt#L18493-L18500$/)
  await inspect('wide')
  const names=['朱柱','柱头承托','檐椽']
  for(const i of [2,0,1]){
    const pin='.timber-pins [data-detail="'+i+'"]'
    if(!touch&&i===0){await page.focus(pin);await page.keyboard.press('Enter')}
    else await tap(pin)
    await current(i)
    assert.equal(await page.innerText('.timber-text h3'),names[i])
    if(i===1||process.env.ALL)await inspect('close-'+i)
    else await shot('close-'+i)
    if(i===2)await page.keyboard.press('Escape')
    else await tap('[data-wide]')
    await current(-1)
    assert.equal(await page.getAttribute(pin,'data-seen'),'true')
    assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('data-detail')),String(i))
  }
  assert.equal(await page.locator('.timber-pins [data-seen=true]').count(),3)
  if(!map)assert.equal(hashes.size,4)
  await inspect('read')
  await tap('[data-estimate]');await wait('.timber-note[open]')
  await shot('source')
  assert.match(await page.innerText('.timber-note'),/百金，中民十家之产/)
  await tap('[data-fold-timber]')
  await tap('[data-timber]')
  await wait('.timber-study')
  await page.keyboard.press('Escape')
  await wait('[data-timber]:enabled')
  await page.keyboard.press('Escape')
  assert(await page.locator('#sheet').evaluate(s=>s.open),'second Escape must leave the story open')
  await wait('[data-object=terrace]')
  await page.keyboard.press('Escape')
  await wait('#game[data-near=terrace] #camera:not([hidden]),#game[data-near=terrace][data-view=map]')
  const finish=await record()
  assert.deepEqual(start.found,finish.found)
  assert(start.found.includes('terrace'))
  assert.deepEqual(start.saved.snow,finish.saved.snow)
  assert.deepEqual(errors,[])
  assert(!server.requests.some(r=>r.status===404))
  console.log('OK',mode,width,height,'views',hashes.size,'layouts',rows.length,'issues',rows.filter(r=>r.issues.length).length)
  assert(rows.every(r=>r.issues.length===0),'one or more targets did not fit')
}finally{
  await writeFile(out+'/layouts.json',JSON.stringify(rows,null,2)+'\n')
  await browser.close();server.close()
}
