// Play in the real sheet with native input. Do not initialise saves from tests.
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import assert from 'node:assert/strict'
import {teaMeter} from './tea-meter.mjs'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const out=resolve(process.env.OUT||'.artifacts/walk/share-tea')
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const map=process.env.PLAY==='map',motion=process.env.MOTION==='1',loss=process.env.LOSS==='1'
const touch=width<900
const browser=await launch(),server=await local({directory:process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))})
await mkdir(out,{recursive:true})
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:+(process.env.DPR||1),reducedMotion:motion?'no-preference':'reduce'})
const errors=diagnostics(page)
const cycles=+(process.env.CYCLES||0)
const meter=cycles&&!loss&&!motion&&!map?await teaMeter(page,out):null
assert(!cycles||meter)
page.setDefaultTimeout(28500)
const tap=s=>touch?page.tap(s):page.click(s)
const l=s=>page.locator(s)
const wait=s=>l(s).waitFor()
const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:96})
const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guanzhi.walk.v1')))
const bench='.studio .serving'
const action=name=>tap('[data-cup='+name+']')
const seat=i=>tap('[data-seat="'+i+'"]')
const logs=[]
const sizes=process.env.SIZES?.split(' ')||[]
async function state(n,stage='pour'){
  const counts=await l(bench).evaluate(p=>({pours:p.dataset.pours,stage:p.closest('.studio').dataset.serving}))
  assert.deepEqual(counts,{pours:String(n),stage})
}
async function inspect(key,settle=motion?980:115){
  if(settle)await page.waitForTimeout(settle)
  const r=await l('#sheet').evaluate(el=>{
    const bad=[],wrong=[],occluded=[],area=el.getBoundingClientRect()
    for(const b of el.querySelectorAll('button')){
      const box=b.getBoundingClientRect()
      if(!box.width)continue
      if(box.left<area.left-.75||box.right>area.right+.75)bad.push(b.textContent)
      if(b.closest('.serving')&&(box.width<43.97||box.height<43.97))wrong.push([b.textContent,box.width,box.height])
      if(!b.disabled&&!b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))occluded.push(b.textContent)
    }
    return {overflow:el.scrollWidth-el.clientWidth,extra:el.scrollHeight-el.clientHeight,bad,wrong,occluded}
  })
  logs.push({key,...r})
  console.log(key,r)
  await shot(key)
  if(process.env.PLATE==='1'&&!map&&!motion&&!loss){
    const clip=await l('.artifact').boundingBox()
    await page.screenshot({path:out+'/'+key+'.png',clip})
  }
}
async function gesture(finish=false){
  const box=await l('.artifact').boundingBox()
  const x=box.x+box.width*.5,y=box.y+box.height*.22
  const path=Array.from({length:7},(_,i)=>({x:x+box.width*.277*i/6,y:y+box.height*.354*i/6}))
  if(touch){
    const cdp=await page.context().newCDPSession(page)
    for(const [i,p] of path.entries())await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[p]})
    await cdp.send('Input.dispatchTouchEvent',{type:finish?'touchEnd':'touchCancel',touchPoints:[]})
    await cdp.detach()
  }else{
    await page.mouse.move(x,y);await page.mouse.down()
    await page.mouse.move(path.at(-1).x,path.at(-1).y,{steps:7})
    if(!finish)await page.mouse.move(0,0)
    await page.mouse.up()
  }
}
try{
  await page.goto(server.origin+'/?stop=tea'+(map?'&mode=map':''))
  await wait('#game[data-view="'+(map?'map':'3d')+'"][data-near=tea]')
  await tap('#act');await tap('[data-choice="0"]')
  await tap('#sheet [data-study=tea]')
  await wait('.studio[data-mode="'+(map?'paper':'3d')+'"]')
  const divide='[data-tool=divide]'
  assert(!await l(divide).isVisible())
  await tap('[data-tool=heat]')
  for(let i=0;i<3;i++){
    assert(!await l(divide).isVisible())
    await tap('[data-tool=scoop]')
  }
  await wait('.studio[data-brew=froth]')
  await inspect('froth')
  await meter?.sample('kettle')
  const stamp=(await save()).studied
  assert.deepEqual(stamp,['tea'])
  await tap(divide);await state(0)
  assert.equal(await l('#heading').count(),1)
  await inspect('empty')
  await meter?.sample('empty')
  assert(!await l('.tea-reading a').isVisible())
  await gesture(false);await state(0)
  await gesture(true);await state(1)
  assert.match(await l('[data-seat="2"] small').textContent(),/3/)
  if(motion){await page.waitForTimeout(283);await shot('pouring')}
  await inspect('first')
  await action('undo');await state(0)
  await l('.artifact').focus()
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter');await state(1)
  assert.match(await l('[data-seat="0"] small').textContent(),/3/)
  await seat(0);await state(2);await seat(0);await state(2)
  assert.match(await l('.tea-turn').textContent(),/已满/)
  await action('clear');await state(0)
  await action('back')
  await wait('.studio[data-brew=froth]')
  assert.equal(await l(bench).count(),0)
  await tap(divide);await state(0)
  for(const i of [0,1,2,0,1,2])await seat(i)
  await state(6,'read')
  assert.equal(await l(bench).getAttribute('data-even'),'false')
  assert.match(await l('.tea-reading').innerText(),/凡酌置诸碗，令沫饽均/)
  assert.match(await l('.tea-reading a').getAttribute('href'),/KR3i0019_[0-9]+.txt#L29-L36$/)
  await inspect('uneven')
  const words=[]
  for(const i of [0,1,2]){
    await seat(i);await state(6,'offer')
    words.push(await l('.tea-reading').innerText())
    assert.equal(await l('[data-seat="'+i+'"]').getAttribute('aria-pressed'),'true')
    await action('undo');await state(6,'read')
  }
  assert.equal(new Set(words).size,3)
  await action('clear')
  for(const i of [0,1,2])await seat(i)
  await inspect('half')
  if(loss&&!map){
    await l('.artifact canvas').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await wait('.studio[data-mode=paper]')
    await state(3)
    await inspect('lost')
  }
  for(const i of [2,0,1])await seat(i)
  await state(6,'read')
  assert.equal(await l(bench).getAttribute('data-even'),'true')
  assert.match(await l('.tea-reading').innerText(),/分匀/)
  await inspect('even')
  // Keep the same game, including the user's move history, as the shape changes.
  for(const size of sizes){
    const [x,y]=size.split('x').map(Number)
    await page.setViewportSize({width:x,height:y})
    await state(6,'read')
    await inspect('read-'+size,450)
    await seat(0)
    await state(6,'offer')
    await inspect('left-'+size,motion?870:240)
    await action('undo')
    await state(6,'read')
  }
  if(sizes.length)await page.setViewportSize({width,height})
  await seat(1)
  assert.equal(await l(bench).getAttribute('data-guest'),'过客')
  await inspect('guest')
  await meter?.repeat(cycles,action,seat,state)
  const finish=map?'close':'tea-host'
  await tap('.serving [data-do='+finish+']')
  await wait('#game[data-near=tea] #act')
  if(!map)await wait('#vista[data-keeper=offer]')
  await meter?.closed()
  assert.deepEqual((await save()).studied,stamp)
  assert.deepEqual(errors,[])
  console.log('OK',width,height,map?'paper':'3d',motion?'motion':'reduced',loss?'loss test':'intact')
  for(const v of logs){
    assert.deepEqual(v.bad,[],v.key)
    assert.deepEqual(v.wrong,[],v.key)
    assert.deepEqual(v.occluded,[],v.key)
    assert.equal(v.overflow,0,v.key)
    assert(v.extra<=1,v.key)
  }
}catch(e){
  await shot('failed')
  console.error(errors)
  throw e
}finally{
  await writeFile(out+'/layout.json',JSON.stringify({width,height,touch,motion,map,loss,logs})+'\n')
  await browser.close();server.close()
}
