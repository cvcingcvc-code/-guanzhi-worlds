// Follow the presenter's actual cue sheet on the loopback game. No clock
// injection, game hooks, progress fixtures or synthetic model loads.
// The stopwatch starts on the preloaded introduction, as in the script.
// The separate navigation time is always retained. Input is automated.
import {fileURLToPath} from 'node:url'
import {launch,local,diagnostics} from '../../tests/serve.mjs'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const out=resolve(process.env.OUT||'.artifacts/walk/stage-clock')
await mkdir(out,{recursive:true})
const {gateways,tracks}=JSON.parse(await readFile(new URL('../field/points.json',import.meta.url),'utf8'))
const track=process.env.TRACK||'walk'
assert(['walk','night'].includes(track))
const script=tracks[track],short=track==='night',goal=short?90:180
assert.equal(script.at(-1)[0],goal)
const paper=process.env.PLAY==='map',mode=paper?'map':'3d'
const [width,height]=(process.env.SIZE||'390x844').split('x').map(Number)
const touch=width<900,pace=process.env.PACED==='1',capture=process.env.PHOTOS==='1'
const turn=process.env.TURN||(short?'knock':'roam')
assert(['knock','wait','roam','return'].includes(turn))
const base=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const server=await local({directory:base}),browser=await launch()
const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:process.env.STILL?'reduce':'no-preference'})
const errors=diagnostics(page)
const lines=[],taps=[],pauses=[]
const report={engine:browser.version(),method:'Local cold navigation, then preloaded introduction. Actual monotonic clock. Automated gestures. Two animation frames at milestones, not measured display latency. No speakers or participants.',track,mode,touch,width,height,turn,pace,capture,goal,lines,taps,pauses,errors}
page.setDefaultTimeout(90000)
const wait=s=>page.waitForSelector(s)
const gone=s=>page.waitForSelector(s,{state:'hidden'})
const show=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
let t=performance.now()
const raw=()=>performance.now()-t,now=()=>Math.round(raw())/1000
const settle=async()=>{await gone('#route');await gone('#passage')}
const tap=async s=>{
 const a={s,at:now()}
 taps.push(a)
 if(touch)await page.tap(s)
 else await page.click(s)
 a.accepted=now()
}
async function beat(name,ms){
 if(ms<1)return
 const start=now()
 await page.waitForTimeout(ms)
 pauses.push({name,start,end:now()})
}
const photo=async key=>{
 if(capture)await page.screenshot({path:resolve(out,key+'.jpg'),quality:91})
}
async function cue(key){
 await show()
 const [budget,section]=script[lines.length]
 const end=now()
 lines.push({key,section,budget,end,spare:+(budget-end).toFixed(3)})
 console.log(key,end,budget)
 await photo(key)
 if(pace&&lines.length<script.length)await beat('speaking',budget*1000-raw())
}
async function row(){
 const at=now()
 if(touch){
  const dev=await page.context().newCDPSession(page)
  const {x,y,width,height}=await page.locator('#stick').boundingBox()
  const from={id:1,x:x+width/2,y:y+height/2}
  const point=(type,...touchPoints)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints})
  await point('touchStart',from)
  try{
   await point('touchMove',{...from,y:from.y-31})
   await beat('rowing',830)
  }finally{await point('touchEnd');await dev.detach()}
 }else{
  await page.keyboard.down('w')
  try{await beat('rowing',830)}finally{await page.keyboard.up('w')}
 }
 report.manual={at,end:now()}
}
try{
 await page.goto(server.origin+'/'+gateways.night[1]+(paper?'&mode=map':''),{waitUntil:'domcontentloaded'})
 await wait('#game[data-scene=river][data-view="'+mode+'"]')
 await wait('.route-page[data-step=intro]')
 await show()
 report.load=now()
 await photo('ready')
 t=performance.now()
 await tap('#sheet [data-do=follow]')
 await wait('[data-do=night-cast]')
 assert.doesNotMatch(await page.innerText('#sheet'),/造门不前|何必见戴/)
 await tap('[data-do=night-cast]')
 await wait('#game[data-night=sailing]');await settle()
 await cue('aboard')
 await row()
 await tap('#act')
 await wait('#game[data-boat=auto]')
 await wait('#game[data-boat=canal]')
 await settle()
 await tap('#act')
 await wait('#game[data-night=ashore]');await settle()
 if(!await page.locator('#game[data-near=lamplight]').count()){
  await tap(await page.isVisible('#door-light')?'#door-light':'#act')
  await wait('#game[data-near=lamplight]');await settle()
 }
 await cue('door')
 await tap('#act');await wait('.night-question')
 assert.equal(await page.locator('button[data-turn]').count(),4)
 assert.doesNotMatch(await page.innerText('#sheet'),/王子猷|何必见戴/)
 await photo('choices')
 await beat('choice',pace?4500:900)
 await tap('button[data-turn="'+turn+'"]')
 await wait('#game[data-night=chosen]');await settle()
 if(short)await cue('decision')
 else await beat('response',pace?2300:800)
 await tap('#act');await wait('.night-comparison')
 assert.match(await page.innerText('.personal-turn'),new RegExp(({roam:'赏景',knock:'叩门',wait:'静候',return:'回船'})[turn]))
 assert.match(await page.textContent('.night-comparison blockquote'),/吾本乘兴而行，兴尽而返，何必见戴/)
 await tap('.night-comparison details summary')
 await wait('.night-comparison details[open] a')
 assert.match(await page.getAttribute('.night-comparison details a','href'),/KR3l0002_002.txt#L2128-L2133/)
 if(!short)await cue('source')
 else await beat('read',pace?2700:750)
 await tap('[data-thought="2"]')
 await wait('#game.sailing[data-boat=canal]');await settle()
 await tap('#book');await tap('.journal-title .route-link')
 await wait('.night-imprint')
 assert.match(await page.innerText('.night-imprint'),/王子猷至门而返/)
 if(short)await cue('source')
 else await photo('journal')
 await tap('#sheet [data-do=follow]');await wait('#game[data-boat=bridge]')
 if(!short)await cue('at-bell')
 await tap('#act');await wait('.night-link')
 await tap('[data-do=audition]')
 await wait('#ear[data-view='+(paper?'paper':'river')+'] [data-hear=far]')
 if(short)await cue('bridge')
 else{
  await tap('[data-hear=far]')
  assert(await page.isDisabled('[data-keep]'))
  await beat('listen',pace?2600:1100)
  await tap('[data-hear=crossing]')
  await beat('compare',pace?2600:1100)
  await tap('[data-keep]');await wait('.echo-saved')
  await tap('[data-choice="1"]')
  await wait('.story-bottom [data-do=follow]')
  await tap('.story-bottom [data-do=follow]')
  await wait('#game[data-scene=snow]');await cue('cross')
  await wait('#game[data-scene=snow][data-near=catkin]')
  await settle()
  await tap('#act');await wait('.tale .night-link')
  assert.match(await page.innerText('.tale .night-link'),/水上/)
  await tap('[data-choice="0"]')
  await tap('#sheet .study-entry[data-study=catkin]')
  await wait('.poetry:not([data-mode=loading])')
  await tap('[data-wind=salt]')
  assert(await page.isDisabled('[data-wind=write]'))
  await beat('salt',pace?2100:650)
  await tap('[data-wind=tuft]');await beat('willow',pace?2100:650)
  await tap('[data-wind=write]')
  await tap('[data-piece="02"]');await tap('[data-piece="11"]')
  await tap('[data-wind=save]');await wait('.finished')
  await tap('[data-wind=picture]');await wait('.route-page[data-step=finished]')
  assert.equal(await page.locator('.route-page .passed').count(),3)
  await cue('verse')
  await tap('[data-do=edition]');await wait('#edition img')
  const before=await page.getAttribute('#keep','href')
  assert.match(await page.getAttribute('#edition img','alt'),/听位 · 水上/)
  await tap('.share-thought input')
  await wait('#keep[href]')
  assert.notEqual(await page.getAttribute('#keep','href'),before)
  const download=page.waitForEvent('download')
  await tap('#keep')
  const file=await download
  assert.equal(await file.failure(),null)
  await file.saveAs(resolve(out,'souvenir.jpg'))
  await cue('print')
 }
 assert.equal(lines.length,script.length)
 report.within=lines.at(-1).end<=goal
 assert.deepEqual(errors,[])
 assert(!server.requests.some(r=>r.status>=400))
 console.log('Complete',mode,track,'load',report.load,'final',lines.at(-1).end,'within',report.within)
 assert(report.within,'exceeded live script')
}catch(e){
 console.log(taps.at(-1),now())
 await page.screenshot({path:out+'/failure.jpg',quality:91}).catch(()=>{})
 report.error=String(e).split('\n')[0]
 throw e
}finally{
 await writeFile(out+'/rehearsal.json',JSON.stringify(report,null,2)+'\n')
 await browser.close();server.close()
}
