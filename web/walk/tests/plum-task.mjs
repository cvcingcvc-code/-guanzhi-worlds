// Enter through the public story link. Exercise one touch drag, native
// range input, keyboard control, retaking and the real local photo album.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
const out=resolve(process.env.OUT||'.artifacts/walk/plum')
await mkdir(out,{recursive:true})
const dir=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:dir}),browser=await launch()
const map=process.env.PLAY==='map',probe=process.env.RESIZE
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<=900
const results=[]
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:+(process.env.DPR||1),reducedMotion:process.env.ANIMATE?'no-preference':'reduce'})
  const errors=diagnostics(page)
  const tap=s=>touch?page.tap(s):page.click(s),wait=s=>page.waitForSelector(s)
  const shot=id=>page.screenshot({path:out+'/'+id+'.jpg',quality:94})
  const record=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
  const safe=process.env.SAFE?await page.context().newCDPSession(page):undefined
  const resize=async(w,h)=>{
    const side=w>h&&w>=740?47:0
    const edge={top:h>w&&w<=440?47:0,bottom:side?21:h>w&&w<=440?34:0,left:side,right:side}
    await page.setViewportSize({width:w,height:h})
    if(safe)await safe.send('Emulation.setSafeAreaInsetsOverride',{insets:edge})
    return safe?edge:null
  }
  const snapshot=async label=>{
    if(!probe){await shot(label);return}
    for(const size of probe.split(' ')){
      const [w,h]=size.split('x').map(Number)
      const edge=await resize(w,h)
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      await shot(label+'-'+size)
      const metrics=await page.evaluate(edge=>{
        const sheet=document.getElementById('sheet'),s=sheet.getBoundingClientRect()
        const root=sheet.querySelector('.plum-study')
        const failures=[]
        if(edge&&(s.top<edge.top-1||s.bottom>innerHeight-edge.bottom+1||s.x<edge.left-1||s.right>innerWidth-edge.right+1))failures.push('safe area')
        for(const b of root.querySelectorAll('button,summary,input,a[data-keep-pair]')){
          const r=b.getBoundingClientRect()
          if(!r.width||!r.height)continue
          const p=b.textContent||b.getAttribute('aria-label')
          if(r.height<43.5)failures.push(p+' small')
          if(r.left<s.x-1||r.right>s.right+1||r.top<s.y-1||r.bottom>s.bottom+1)failures.push(p+' bounds')
          if(!b.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)))failures.push(p+' hit')
        }
        return {dx:sheet.scrollWidth-sheet.clientWidth,dy:sheet.scrollHeight-sheet.clientHeight,failures}
      },edge)
      results.push({label,size,edge,...metrics})
    }
    await resize(width,height)
  }
  await page.goto(server.origin+'/?story=catkin'+(map?'&mode=map':'')+(process.env.LIGHT?'&light='+process.env.LIGHT:''))
  await wait('#game[data-view="'+(map?'map':'3d')+'"][data-near=catkin]')
  await tap('[data-choice="0"]')
  await tap('[data-object=catkin]')
  await wait('[data-plum]')
  const before=await record()
  assert(before.found.includes('catkin'))
  if(!map)await wait('.object-image canvas')
  await shot('entry')
  await tap('[data-plum]')
  await wait('#plum-title')
  assert.equal(await page.getAttribute('#sheet','aria-labelledby'),'plum-title')
  const forward='[data-shift="1"]',reverse='[data-shift="-1"]',shutter='[data-place-plum]'
  const frame=i=>wait('.plum-lens[aria-busy=false] canvas[data-step="'+i+'"]')
  const link=page.locator('.plum-notes a').first()
  assert.match(await link.getAttribute('href'),/KR3h0018_000\.txt#L166-L172$/)
  if(map){
    await wait('.plum-study[data-phase=paper]')
    assert.equal(await page.locator('.plum-lens, [data-save-pair]').count(),0)
    await shot('reading')
    await tap('[data-fold-plum]')
  }else{
    await frame(12)
    assert(await page.isDisabled(shutter))
    await shot('start')
    await tap(reverse);await frame(11)
    if(process.env.EDGE){
      const input=page.locator('.plum-shift input')
      await input.focus()
      for(let i=11;i>7;i--)await page.keyboard.press('ArrowLeft')
      await frame(7)
      assert(await page.isEnabled(shutter),'even a single flower can be framed')
      await tap(shutter)
      await frame(7)
      assert(await page.isDisabled(shutter))
      await tap(forward);await frame(8)
      assert(await page.isEnabled(shutter),'an empty centre can follow the single flower')
      await tap('[data-undo-plum]')
      await frame(7)
      for(let i=7;i<11;i++)await page.keyboard.press('ArrowRight')
      await frame(11)
      console.log('OK single blossom, clear window, retake after key repeat')
    }
    const drag=async(dir=1)=>{
      const r=await page.locator('.plum-lens').boundingBox()
      const x=r.x+r.width*(dir>0?.16:.84),y=r.y+r.height/2,to=x+dir*r.width*.605
      if(touch){
        const s=await page.context().newCDPSession(page)
        const send=(type,x)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:2}]:[]})
        await send('touchStart',x)
        for(let i=1;i<=4;i++)await send('touchMove',x+(to-x)*i/4)
        await send('touchEnd')
        await s.detach()
      }else{
        await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(to,y,{steps:5});await page.mouse.up()
      }
    }
    await drag(-1)
    await frame(2)
    assert(!await page.isDisabled(shutter))
    await snapshot('bloom')
    console.log('First frame ready',width)
    await tap(shutter)
    await wait('[data-phase=space]')
    assert(await page.isDisabled(shutter))
    await tap(forward);await frame(3)
    await tap('[data-undo-plum]')
    await frame(2)
    await tap(shutter)
    await drag()
    await frame(11)
    assert(!await page.isDisabled(shutter))
    await snapshot('space')
    await page.locator('.plum-copy input').focus()
    await page.keyboard.press('ArrowLeft');await frame(10)
    await tap(shutter)
    await wait('.plum-study[data-phase=done]')
    await page.locator('.plum-page img').evaluate(p=>p.decode())
    await snapshot('pair')
    const photo=await page.getAttribute('[data-keep-pair]','href')
    const bytes=Buffer.from(photo.split(',')[1],'base64')
    assert(bytes.length>85000)
    await writeFile(out+'/print.jpg',bytes)
    const download=page.waitForEvent('download')
    await tap('[data-keep-pair]')
    assert.deepEqual(await readFile(await (await download).path()),bytes)
    await tap('[data-save-pair]')
    await wait('[data-save-pair]:text("已存入行记")')
    assert(await page.isDisabled('[data-save-pair]'))
    await tap('[data-new-pair]')
    await frame(12)
    assert(await page.locator('.plum-shift input:focus').count())
    await tap('.plum-notes summary')
    await link.scrollIntoViewIfNeeded()
    await shot('source')
    await page.keyboard.press('Escape')
    await wait('.object-page:not([hidden])')
    await page.keyboard.press('Escape')
    await wait('.tale:not([hidden])')
    await tap('#sheet .close')
    await wait('#head #book')
    assert.deepEqual((await record()).saved.snow,before.saved.snow)
    await page.goto(server.origin+'/?scene=snow')
    await wait('#game[data-view="3d"][data-near=catkin]')
    await tap('#book')
    await tap('[data-do=album]')
    await wait('button[data-photo]')
    assert.equal(await page.locator('button[data-photo]').count(),1)
    await tap('button[data-photo]')
    await wait('#album-entry #keep')
    assert.equal(await page.getAttribute('#album-entry #keep','href'),photo)
    await shot('album')
    await tap('#sheet .close')
    await wait('#head #book')
    await tap('#act')
    // Visiting a stamped location in person offers the original choice again.
    await tap('[data-choice="2"]')
    await tap('[data-object=catkin]')
    if(process.env.LIMIT){
      await tap('[data-plum]')
      await frame(12)
      const input=page.locator('.plum-shift input')
      // Actual native slider press across the track. After a tap or release
      // the sharp frame, not the low-resolution preview, must be available.
      const rect=await input.boundingBox()
      const press=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y)
      await press(rect.x+4,rect.y+rect.height*.5)
      await frame(0)
      await tap(shutter)
      await press(rect.x+rect.width-4,rect.y+rect.height*.5)
      await frame(12)
      await tap(shutter)
      await wait('[data-new-pair]')
      const second=await page.getAttribute('[data-keep-pair]','href')
      assert.notEqual(second,photo)
      await page.evaluate(async()=>{
        const db=await new Promise((ok,fail)=>{
          const req=indexedDB.open('guanzhi.walk.photos.v1',1)
          req.onsuccess=()=>ok(req.result)
          req.onerror=()=>fail(req.error)
        })
        const tx=db.transaction(['index','images'],'readwrite')
        const first=tx.objectStore('index').get(1)
        first.onsuccess=()=>{
          for(let id=2;id<=12;id++){
            tx.objectStore('index').add({...first.result,id})
            tx.objectStore('images').add(first.result.thumb,id)
          }
        }
        await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=fail})
        db.close()
      })
      await tap('[data-save-pair]')
      await wait('.plum-copy [role=status]:text("相册已满")')
      await shot('full')
      assert(await page.isEnabled('[data-save-pair]'))
      const saved=await page.evaluate(async()=>{
        const db=await new Promise((ok,fail)=>{
          const req=indexedDB.open('guanzhi.walk.photos.v1',1)
          req.onsuccess=()=>ok(req.result)
          req.onerror=()=>fail(req.error)
        })
        const tx=db.transaction(['index','images'],'readonly')
        const first=tx.objectStore('images').get(1),count=tx.objectStore('index').count()
        await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=fail})
        db.close()
        Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('Denied','SecurityError')}})
        return [count.result,first.result]
      })
      assert.deepEqual(saved,[12,photo])
      await tap('[data-save-pair]')
      await wait('.plum-copy [role=status]:text("未能存入")')
      await shot('blocked')
      assert(await page.isEnabled('[data-save-pair]'))
      assert.equal(await page.getAttribute('[data-keep-pair]','href'),second)
      await tap('[data-fold-plum]')
      console.log('OK second print, album full, original intact, blocked storage, download still available')
    }
  }
  await wait('.object-page:not([hidden])')
  await tap('[data-return]')
  await tap('#sheet .close')
  await wait('#game[data-near=catkin] #act')
  assert.deepEqual(errors,[])
  for(const row of results)assert(row.dx<=1&&!row.failures.length,JSON.stringify(row))
  console.log('OK',width,height,map?'paper reading':'two angles, drag, reset, keyboard, print, saved and reopened',results.length)
}finally{
  await writeFile(out+'/checks.json',JSON.stringify(results,null,2)+'\n')
  await browser.close();server.close()
}
