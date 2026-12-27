// A local cut of the working build. Drive public controls with Playwright.
// The virtual clock only paces frame capture. This is NOT a performance test.
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {local,launch,diagnostics} from '../../tests/serve.mjs'
const base=process.env.BUILD||fileURLToPath(new URL('../../walk-dist',import.meta.url))
const out=resolve(process.env.OUT||'.artifacts/film')
const [width,height]=(process.env.SIZE||'1280x720').split('x').map(Number)
const touch=width<900
const server=await local({directory:base}),browser=await launch()
const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:Number(process.env.DPR||1),reducedMotion:'no-preference'})
const errors=diagnostics(page)
const marks=[],inputs=[]
const map=process.env.PLAY==='map',dry=process.env.DRY==='1'
const wanted=process.env.SHOTS?.split(',')
const choose=name=>!wanted||wanted.includes(name)
const view='#game[data-view="'+(map?'map':'3d')+'"]'
const shotbook={mode:map?'map':'3d',size:[width,height],fps:25,dry,errors,marks,inputs}
const remember=()=>writeFile(out+'/reel.json',JSON.stringify(shotbook,null,2)+'\n')
page.on('request',r=>{if(!r.url().startsWith(server.origin+'/')&&/^https?:/.test(r.url()))errors.push('External request')})
const clock=page.clock
const shot=async(key)=>{
  const bytes=await page.screenshot({path:out+'/'+key+'.jpg',quality:97,timeout:120000})
  const digest=createHash('sha256').update(bytes).digest('hex')
  return digest
}
const has=async(sel)=>page.isVisible(sel)
const go=path=>page.goto(server.origin+path)
let afterStep=0
const frame=async t=>{
  await clock.fastForward(t)
  // Do not let unrecorded approach frames queue up on a software GPU.
  // No waits here are input-performance measurements.
  if(!map&&t>40&&++afterStep%5===0&&await page.isVisible('#vista')&&!await page.isVisible('#sheet[open]'))
    await page.screenshot({type:'jpeg',quality:36,timeout:120000})
}
const wait=async(sel,limit=340,hidden=false)=>{
  for(let i=0;i<limit;i++){
    if(await has(sel)!==hidden)return
    if(i%15===14&&errors.length)throw Error(errors.at(-1))
    await frame(104)
  }
  throw Error((hidden?'Still visible ':'Did not find ')+sel)
}
const gone=sel=>wait(sel,150,true)
const settle=async()=>{await gone('#route');await gone('#passage')}
const press=async(sel)=>{
  await wait(sel)
  const a=page.locator(sel).first()
  await a.evaluate(el=>{
    const r=el.getBoundingClientRect()
    if(r.bottom>innerHeight||r.y<0||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
      el.scrollIntoView({block:'center',behavior:'instant'})
  })
  const {x,y}=await a.evaluate(el=>{
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    if(el.matches(':disabled')||!el.contains(document.elementFromPoint(x,y)))throw Error('Blocked '+el.innerText)
    return {x,y}
  })
  if(touch)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
  inputs.push({sel,x,y,after:marks.at(-1)?.name})
}
const state=()=>page.evaluate(()=>({
  t:Math.round(performance.now()),s:document.querySelector('#game')?.dataset.scene,
  view:document.querySelector('#game')?.dataset.view,
  heading:document.querySelector('#sheet[open] h2')?.textContent,
  action:document.querySelector('#act')?.innerText,
  move:document.querySelector('#game')?.dataset.moving,
  at:document.querySelector('#game')?.dataset.near
}))
const take=async(name,count=1,move)=>{
  const stamp=Date.now(),hash=[],start=await state()
  const record=choose(name)
  if(record)await mkdir(out+'/'+name,{recursive:false})
  const step=record&&!dry?1:4
  for(let i=0;i<count;i+=step){
    if(move)await move(i,count)
    await frame(40*Math.min(step,count-i))
    if(record&&(!dry||i===0||i+step>=count))
      hash.push(await shot(name+'/'+String(i).padStart(4,'0')))
  }
  const mark={name,count,start,end:await state(),hash,unique:new Set(hash).size}
  marks.push(mark)
  await remember()
  console.log(name,mark.unique+'/'+hash.length,(Date.now()-stamp)/1000,'seconds',mark.end.heading||mark.end.action||'')
  assert.deepEqual(errors,[])
}
async function wander(){
  await go('/?quality=fine&light=dusk'+(map?'&mode=map':''))
  await wait(view)
  for(let i=0;i<6;i++)await frame(98)
  await take('wharf',6)
  await page.keyboard.down('w')
  await take('walk',48)
  await page.keyboard.up('w')
  await take('glance',18)
  if(!map){
    await press('#footer [data-do="eyes"]')
    await take('eyes',32)
    await press('#footer [data-do="eyes"]')
    await take('turn',14)
  }
}
async function words(sel,text,name){
  await press(sel)
  const sequence=Array.from(text)
  await take(name,sequence.length*3,async(i)=>{
    const n=Math.ceil((i+(dry||!choose(name)?4:1))/3)
    const end=sequence.slice(0,n).join('')
    const prev=await page.inputValue(sel)
    if(prev!==end)await page.keyboard.insertText(end.slice(prev.length))
  })
  assert.equal(await page.inputValue(sel),text)
}
async function poem(){
  await go('/?light=dusk'+(map?'&mode=map':''))
  await wait(view)
  if(!map&&!dry){
    await press('nav [data-do=options]')
    await press('[data-quality=fine]')
    await wait('#vista[data-quality=fine]')
    await press('#sheet .close')
  }
  await press('#lead[data-home]')
  await wait('.route-page')
  await take('routes',3)
  await press('.more-routes a[href^="./guide"]')
  await wait('#note')
  await words('#note','没有达到目的，走这一趟还有意义吗','question')
  await press('#send')
  await wait('[data-confirm]')
  await take('angle',4)
  await press('[data-confirm]')
  await wait('[data-start]')
  assert.match(await page.innerText('body'),/三站读法 · 何为抵达/)
  await take('answer',4)
  await press('[data-start]')
  await wait('.overture')
  await wait(view)
  if(!map&&!dry)await wait('#vista[data-quality=fine]')
  assert.equal(await page.inputValue('#poem-trail'),'distance')
  await take('plan',4)
  await press('#sheet[open] [data-do=follow]')
  await wait('[data-do=night-cast]')
  await take('cast',4)
  await press('[data-do=night-cast]')
  await wait('#game[data-night=sailing]')
  await take('board',39)
  await settle()
  await page.keyboard.down('w')
  await take('oar',66)
  await page.keyboard.up('w')
  await press('#act')
  await wait('#game[data-boat=auto]')
  await take('canal',113)
  await wait('#game[data-boat=canal]')
  await settle()
  await take('quay',18)
  await press('#act')
  await wait('#game[data-night=ashore]');await settle()
  if(!await has('#game[data-near=lamplight]')){
    await press(await has('#door-light')?'#door-light':'#act')
    await take('land',42)
    await wait('#game[data-near=lamplight]');await settle()
  }
  await take('door',46)
  await press('#act');await wait('.night-question')
  assert.doesNotMatch(await page.innerText('#sheet'),/王子猷|兴尽|何必见戴/)
  assert.equal(await page.locator('button[data-turn]').count(),4)
  await take('choices',4)
  await press('button[data-turn=wait]')
  await wait('#game[data-night=chosen]');await settle()
  await take('waiting',63)
  await press('#act')
  await wait('#thought')
  assert.match(await page.innerText('.personal-turn'),/静候/)
  assert.match(await page.innerText('.night-comparison blockquote'),/吾本乘兴而行，兴尽而返，何必见戴/)
  await take('ancient',5)
  await press('.night-comparison summary')
  await wait('.night-comparison details a')
  await page.locator('.night-comparison details a').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await take('reference',4)
  await press('.night-comparison summary')
  await words('#thought','把雪看完，也是抵达。','echo')
  await press('[data-do=night-bind]')
  await wait('#game.sailing[data-boat=canal]');await settle()
  await take('afloat',35)
  await press('#book')
  await press('.journal-title .route-link')
  await wait('.night-imprint')
  await take('log',4)
  await press('#sheet[open] [data-do=follow]')
  await take('approach',66)
  await wait('#game[data-boat=bridge]')
  await take('bell',36)
  await press('#act');await wait('.night-link')
  await press('[data-do=audition]')
  await wait('#ear [data-hear=far]')
  await press('[data-hear=far]')
  await take('far',30)
  await press('[data-hear=crossing]')
  await take('listen',63)
  await press('[data-keep]')
  await wait('.echo-saved')
  await take('heard',3)
  await press('[data-choice="1"]')
  await wait('.story-bottom [data-do=follow]')
  await take('poetry',4)
  await press('.story-bottom [data-do=follow]')
  await wait('#game[data-scene=snow][data-near=catkin]');await settle()
  await take('snow',41)
  await press('#act');await wait('.tale .night-link')
  await take('simile',3)
  await press('[data-choice="0"]')
  await press('#sheet .study-entry[data-study=catkin]')
  await wait('.poetry:not([data-mode=loading])')
  await press('[data-wind=salt]');await take('salt',43)
  await press('[data-wind=tuft]');await take('willow',57)
  await press('[data-wind=write]')
  await press('[data-piece="00"]');await press('[data-piece="10"]')
  await take('pair',3)
  assert.match(await page.innerText('.compose .line'),/灯下微雪落清波/)
  await press('[data-wind=hand]')
  await words('#my-verse','隔水一舟听暮钟','line')
  await press('[data-wind=save]');await wait('.finished')
  await press('[data-wind=picture]');await wait('.route-page[data-step=finished]')
  await take('review',3)
  await press('[data-do=edition]')
  await wait('#edition img')
  await take('edition',3)
  const card=await page.getAttribute('#keep','href')
  assert(card?.startsWith('data:image/jpeg'))
  await writeFile(out+'/edition.jpg',Buffer.from(card.split(',')[1],'base64'))
  await press('.share-thought input')
  await wait('#keep[href]')
  await take('hide',3)
  const changed=await page.getAttribute('#keep','href')
  assert(changed&&changed!==card)
  await writeFile(out+'/hidden.jpg',Buffer.from(changed.split(',')[1],'base64'))
  if(!map){
    await press('[data-do=reframe]')
    await wait('#finder:not([hidden])')
    await take('find',17)
    await press('[data-lens=snap]')
    await wait('#edition img')
    await take('own',4)
    const retake=await page.getAttribute('#keep','href')
    assert(retake&&retake!==changed)
    assert(!await page.isChecked('.share-thought input'))
    assert(!String(await page.getAttribute('#edition img','alt')).includes('把雪看完'))
    await writeFile(out+'/own.jpg',Buffer.from(retake.split(',')[1],'base64'))
  }
}

async function pathStory(family){
  const subject=family?'family':'history'
  const step=which=>press('[data-'+(family?'family':'path')+'='+which+']')
  const state=which=>wait('#sheet [data-page='+which+']')
  const enter=()=>wait('.h-stage[data-mode="'+(map?'paper':'3d')+'"]')
  const route=family?['tea','letter','terrace']:['drum','letter','terrace']
  const token=k=>'[data-token="'+k+'"]'
  const answer=[2,1,1]
  if(family){
    const original='我儿子不愿意接班，我该怎么办'
    await go('/guide.html'+(map?'?mode=map':''))
    await wait('#note')
    await take('opening',3)
    await words('#note',original,'input')
    await press('#send')
    await wait('[data-lens=succession]')
    await take('fork',3)
    await press('[data-lens=succession]')
    await wait('[data-start]')
    await take('plan',4)
    assert(!await page.evaluate(q=>JSON.stringify([sessionStorage,localStorage,location.href]).includes(q),original))
    await press('[data-start]')
    await wait('.f-route[data-viewpoint=succession]')
    assert.deepEqual(await page.locator('[data-place]').evaluateAll(list=>list.map(b=>b.dataset.place)),route)
  }else await go('/?route='+subject+(map?'&mode=map':''))
  await state('home')
  await wait(view)
  await take('entry',4)
  await step(family?'begin':'start')
  for(const [i,id] of route.entries()){
    await wait('#game[data-near="'+id+'"]')
    await settle()
    await wait('#lead[data-do=record-next]')
    await take('arrive-'+id,i===0?16:7)
    await press('#act')
    await state('activity')
    await enter();await wait('.h-object:enabled')
    await take('hold-'+id,5)
    if(family){
      if(i===0){
        await press('.h-object')
        await take('lid',26)
      }else if(i===1){
        const clue=await page.innerText('.h-result')
        const gap=['雨册','梅册','舟册'].findIndex(w=>!clue.includes(w))
        assert(gap!==-1)
        await press(token(gap))
        await take('title',12)
      }else{
        const slots=['一年','二年','三年']
        for(let k=0;k<3;k++){
          const a=await page.locator('[data-token]').allTextContents()
          const j=a.indexOf(slots[k])
          assert(j!==-1)
          if(k!==j){
            await press(token(j));await take('pick-'+k,4)
            await press(token(k));await take('switch-'+k,19)
          }
        }
        assert.deepEqual(await page.locator('[data-token]').allTextContents(),slots)
      }
    }else if(i===0){
      await press('.h-object')
      await take('strike',28)
    }else if(i===1){
      await press('[data-play]');await take('turn',22)
      await press('[data-play]');await take('last',19)
    }else{
      await press('.h-object')
      await page.focus('.h-tools input')
      for(let k=1;k<=9;k++){
        await page.keyboard.press('ArrowRight')
        await take('coin-'+k,6)
      }
    }
    await wait('.h-stage[data-ready=true]')
    await press('[data-'+(family?'gift':'voice')+'="'+answer[i]+'"]')
    await take('voice-'+id,4)
    const my=await page.innerText('.h-note')
    await press(family?'[data-seal]':'[data-ink]')
    await state('compare')
    assert.equal(await page.innerText('.h-my p'),my)
    await take('book-'+id,4)
    if(family){
      const quote=await page.innerText('.h-quote blockquote')
      assert.match(quote,[/吾聞/,/書目/,/後來/][i])
    }
    await step(family?'accept':'keep')
  }
  await state('finish')
  const line=family?'下次一起整理我们的旧照片':'谁还没有开口'
  await words('.h-line input',line,'seal')
  await step(family?'save':'sign')
  await state('work')
  assert.equal(await page.innerText('.h-own'),line)
  await take('work',4)
  await step('export')
  await wait('#h-art img')
  await take('card',4)
  const img=await page.locator('#h-art img').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight,img.src.split(',')[1]]})
  assert.deepEqual(img.slice(0,2),[1080,1820])
  await writeFile(out+'/'+subject+'.png',Buffer.from(img[2],'base64'))
}

async function present(){
  const field=k=>'#fields [name='+k+']'
  const choose=(s,k)=>page.selectOption(s,k)
  await go('/graph.html')
  await wait('[data-axis=person]')
  await take('graph',3)
  await press('[data-axis=person]')
  await press('.chips button:has-text("汉文帝")')
  assert.equal(await page.locator('.rows button').count(),2)
  await press('[data-item=law]')
  await take('two-places',3)
  await press('#search')
  await choose('select','person')
  await words('input','范钦','catalogue')
  await press('[data-item="fan.letter"]')
  await take('fan',3)
  await press('[data-axis=object]')
  await press('.chips button:has-text("回信")')
  await press('[data-item="fan.link"]')
  await press('#en')
  await take('link',3)
  await press('.action .primary')
  await wait('#question')
  assert.equal(await page.getAttribute('html','lang'),'en')
  await take('letter',4)
  await go('/curate.html')
  await wait(field('title'))
  await take('desk',3)
  await press(field('title'));await page.keyboard.press('Control+a')
  await page.keyboard.press('Backspace')
  await words(field('title'),'壶边，先听还是先看','retell')
  await press('#language')
  await take('english',3)
  await press('#language')
  await press('[data-part=source]')
  await take('source',4)
  await press('[data-part=task]')
  await take('task',3)
  await press('[data-part=place]')
  await take('location',3)
  await press('#audit')
  await choose('#body [name=state]','check')
  const apply='#body button:has-text("检查格式并应用")'
  await press(apply)
  await wait('#alert')
  assert.match(await page.innerText('#alert'),/说明/)
  await take('missing',3)
  await words('#body [name=note]','原句对读完成，英文待审','comment')
  await press(apply)
  await press('#keep')
  await wait('#status:has-text("本机第 1 版")')
  await take('revision',4)
  await press('#sample')
  assert.equal(await page.locator('#body .reading').count(),3)
  await take('reads',4)
  await press('#close')
  await press('#shelf')
  await wait('#body [data-revision="1"]')
  await take('shelf',3)
  await press('#close')
  await press('#file')
  await take('files',3)
  await press('#body button.primary')
  await wait('#print:enabled')
  assert.equal(await page.locator('.leaf').count(),11)
  assert.match(await page.innerText('#stop-0'),/先听还是先看/)
  await take('pilot',3)
  for(const [sel,name] of [['#stop-0','teacher'],['#student-0','pupil'],['.references','source-list'],['.permission','rights'],['.accept','delivery']]){
    await page.locator(sel).first().evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}))
    await take(name,3)
  }
  if(process.env.NO_TOUR)return
  await press('#try')
  await wait('[data-stage=route]')
  await wait(view)
  await take('route',5)
  await press('[data-tour=begin]')
  for(const [i,pin] of ['tea','bell','canal'].entries()){
    await wait('#game[data-near='+pin+'] #act.live')
    await take('reach-'+pin,10)
    await press('#act');await wait('[data-stage=look]')
    if(!i)assert.match(await page.innerText('#sheet'),/先听还是先看/)
    await take('observe-'+pin,4)
    await press('[data-tour=observed]')
    if(!i)await press('[data-tour=a]')
    await press('[data-tour=b]')
    await take('answered-'+pin,4)
    await press('[data-tour=advance]')
  }
  await wait('[data-stage=ledger]')
  assert.equal(await page.locator('.tour article').count(),3)
  await take('receipt',5)
}
async function frameView(){
  await go('/embed.html'+(map?'?mode=map':''))
  const child=page.frameLocator('iframe')
  async function find(sel){
    for(let i=0;i<540;i++){
      if(await child.locator(sel).first().isVisible())return
      await frame(124)
      if(errors.length)throw Error(errors.at(-1))
    }
    throw Error('No '+sel)
  }
  const privateByDefault=async()=>assert(!await page.isChecked('#report')&&!await page.isChecked('#complete-only'))
  await find(view);await privateByDefault()
  await take('frame',4)
  await press('#pause')
  await find('#game[inert]')
  await take('pause',4)
  await press('#continue')
  await find('#game:not([inert])')
  await take('resume',5)
  if(await has('#choose'))await press('#choose')
  await press('#tailor')
  await wait('#present:enabled')
  await take('host',4)
  await page.selectOption('#language','en')
  await page.selectOption('#lens','freedom')
  const expected=await page.innerText('#plan-title')
  assert.match(expected,/family pass on/)
  await take('language',4)
  await press('#handoff summary')
  await page.locator('#offer').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const offer=await page.innerText('#offer')
  assert.match(offer,/player.present/);assert.match(offer,/freedom/);assert.match(offer,/school/)
  await take('contract',5)
  await press('#handoff summary')
  await press('#present')
  await find('#sheet:not([inert]) .host-brief[lang=en]')
  assert.equal(await child.locator('#heading').innerText(),expected)
  await privateByDefault()
  await take('offered',6)
  await go('/diagnostics.html')
  await wait('[name=measure]')
  await page.selectOption('[name=measure]','simulation')
  await take('diagnose',3)
}

try{
  await mkdir(out,{recursive:true})
  const time=new Date('2026-01-06T05:00:00Z')
  await clock.install({time})
  await clock.pauseAt(new Date(time.getTime()+12000))
  const stories={poem,wander,present,frameView,family:()=>pathStory(true),history:()=>pathStory(false)}
  await stories[process.env.TAKE||'poem']()
  assert.deepEqual(errors,[])
} catch(e){
  await shot('failure').catch(()=>{})
  console.log(String(e),errors)
  throw e
}finally{
  await remember()
  await browser.close();server.close()
}
