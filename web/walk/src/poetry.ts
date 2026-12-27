import {Breeze} from './breeze'
import {windpaper} from './windpaper'
import {beginnings,endings,palette,type JourneyWords,line,isLine,isInk,isPair,authorship,creditFor} from './verse'
import {studyQuotes} from './practice'
import {icon} from './icons'

export const pavilion=`<div class="studio poetry" data-object="catkin" data-mode="loading" data-verse="observe">
  <div class="tray">
    <div class="provenance">照雪梅　·　《世说新语·言语》</div>
    <button id="weather" type="button" aria-label="横划起风，轻点体验" aria-describedby="wind-tip"><canvas aria-hidden="true"></canvas></button>
    <p id="wind-tip">正在推开月窗…</p>
  </div>
  <div class="bench">
    <div class="practice-head"><h2 id="heading">檐下咏雪</h2><button data-wind="hand" aria-pressed="false" hidden>自己写</button><button class="again" data-wind="reset">${icon('replay')}重来</button></div>
    <div class="experiment">
      <p id="wind-title">纷纷白雪，像什么？</p>
      <p class="observe-words" role="status">撒一把盐，再扬起柳絮。看一看，同一阵风会把它们带到哪里。</p>
      <div class="samples">
        <button class="secondary" data-wind="salt" aria-pressed="false">${icon('catkin')}撒一把盐</button>
        <button class="secondary" data-wind="tuft" aria-pressed="false">${icon('wind')}扬起柳絮</button>
      </div>
      <button class="primary" data-wind="write" disabled>试过两种比喻，再题一句</button>
      <p class="explain">窗景与动势为今人想象，原文见故事出处。</p>
    </div>
    <div class="compose" hidden>
      <div class="manuscript" hidden>
        <label for="my-verse">题一句雪　<span>五言或七言</span></label>
        <input id="my-verse" type="text" maxlength="32" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="写五个或七个汉字" aria-describedby="ink-note">
        <p id="ink-note" role="status">不用标点。落笔后只保存在本机。</p>
      </div>
      <p class="line" aria-live="polite"></p>
      <div class="words">${[beginnings,endings].map((row,i)=>`<div role="group" aria-label="${i?'动作':'意象'}">${row.map((s,j)=>`<button data-piece="${i}${j}" aria-pressed="false">${s}</button>`).join('')}</div>`).join('')}</div>
      <button class="primary" data-wind="save" disabled>落笔入行记</button>
      <p class="explain">每行选一处。${authorship}，不属古籍原文。</p>
    </div>
    <div class="finished" hidden>
      <p class="credited"></p>
      <p class="line"></p>
      <p class="explain">${authorship}　·　照雪梅</p>
      <div class="samples">
        <button class="secondary" data-wind="change">换一句</button>
        <button class="primary" data-wind="picture">${icon('camera')}配景留影</button>
      </div>
    </div>
    <div class="studio-nav">
      <button class="plain" data-review="catkin">${icon('journal')}回看故事</button>
      <button class="secondary" data-do="close">回到游境</button>
    </div>
  </div>
</div>`

type Hooks={words?:JourneyWords;record:(key:string)=>boolean;picture?:()=>void;verse?:string;journey?:()=>void}
export function playSnow(parent:HTMLElement,flat:boolean,hooks:Hooks){
  const controller=new AbortController(),{signal}=controller
  const panel=parent.querySelector<HTMLElement>('.poetry')!
  const get=<T extends HTMLElement=HTMLElement>(sel:string)=>panel.querySelector<T>(sel)!
  const action=(key:string)=>get<HTMLButtonElement>(`[data-wind="${key}"]`)
  const ink=get<HTMLInputElement>('#my-verse'),hintInk=get('#ink-note')
  let writing=false,composing=false
  const scene=get('#weather'),hint=get('#wind-tip'),status=get('.observe-words')
  let canvas=get<HTMLCanvasElement>('canvas')
  const model=new Breeze(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const seen=new Set<'salt'|'tuft'>()
  let view:ReturnType<typeof windpaper>|undefined
  let pause=false,last=0,raf=0,current:'salt'|'tuft'|undefined
  const classic=palette()
  const trip=palette(hooks.words,hooks.verse)
  const hasJourney=trip!==classic
  let words=trip,alternate=['','']
  let parts=['',''],moved=false,drag:number|undefined,origin=0,ax=0,ay=0
  function tick(t:number){
    raf=0
    if(!view||pause||signal.aborted)return
    const delta=last?(t-last)*.001:0
    if(!last||delta>.034){
      if(!reduced.matches)model.advance(Math.min(delta,.1))
      last=t;view.paint(model)
    }
    if(!reduced.matches)raf=requestAnimationFrame(tick)
  }
  function draw(){
    last=0
    if(!pause&&view&&!raf)raf=requestAnimationFrame(tick)
  }
  function label(){
    hint.textContent=(panel.dataset.mode==='paper'?'轻量窗景 · ':'')+
      (matchMedia('(pointer:coarse)').matches?'左右划动起风 · 轻点再试':'拖动或按左右键起风 · 轻点再试')
  }
  function page(name:'observe'|'compose'|'finished'){
    panel.dataset.verse=name
    get('.experiment').hidden=name!=='observe'
    get('.compose').hidden=action('hand').hidden=name!=='compose'
    if(name!=='compose'){ink.blur();delete panel.dataset.entry;panel.removeAttribute('data-keyboard')}
    get('.finished').hidden=name!=='finished'
    draw()
  }
  const phrase=()=>writing?'ink:'+ink.value.trim():words.id+parts.join('')
  const attribution=get('.compose .explain')
  const swap=document.createElement('button')
  swap.type='button';swap.dataset.wind='words'
  const wordsNote=document.createElement('span')
  function pickWords(){
    for(const button of panel.querySelectorAll<HTMLElement>('[data-piece]')){
      const [i,j]=button.dataset.piece!
      button.textContent=(i==='0'?words.beginnings:words.endings)[+j]
    }
    attribution.classList.toggle('from-trip',hasJourney&&!writing)
    if(writing){
      attribution.textContent='玩家自题 · 当代拟句，请勿填写个人信息。'
    }else if(hasJourney){
      wordsNote.textContent=(words===trip?'左列记下'+trip.origin+'。\n':'')+'每行选一词，写当代拟句。'
      swap.textContent=words===trip?'换咏雪词':'用沿途词'
      attribution.replaceChildren(wordsNote,swap)
    }else attribution.textContent='每行选一处。'+authorship+'，不属古籍原文。'
  }
  function entry(hand:boolean,focus:boolean){
    writing=hand
    panel.dataset.entry=hand?'hand':'pair'
    if(!hand)panel.removeAttribute('data-keyboard')
    action('hand').textContent=hand?'选词':'自己写'
    action('hand').setAttribute('aria-pressed',String(hand))
    get('.compose .words').hidden=get('.compose .line').hidden=hand
    get('.manuscript').hidden=!hand
    pickWords()
    select()
    if(focus)(hand?ink:get('[data-piece]')).focus({preventScroll:true})
  }
  function select(){
    const key=phrase()
    if(writing){
      const length=Array.from(ink.value.trim()).length
      const ok=isInk(key)
      ink.setAttribute('aria-invalid',String(length>0&&!ok&&!composing))
      action('save').disabled=!ok||composing
      hintInk.textContent=(length&&!composing?`已写 ${length} 字。`:'')+
        (composing?'选好字再落笔。':ok?'可落笔入行记，仅保存在本机。':
          length?'请用五个或七个汉字，不加标点。':'不用标点。落笔后只保存在本机。')
      return
    }
    get('.compose .line').textContent=(words.beginnings[+parts[0]]&&parts[0]!==''?words.beginnings[+parts[0]]:'□□□□')+
      (words.endings[+parts[1]]&&parts[1]!==''?words.endings[+parts[1]]:'□□□')
    for(const b of panel.querySelectorAll<HTMLElement>('[data-piece]')){
      const [i,j]=b.dataset.piece!
      b.setAttribute('aria-pressed',String(parts[+i]===j))
    }
    action('save').disabled=!isLine(key)
  }
  ink.addEventListener('compositionstart',()=>{composing=true;select()},{signal})
  ink.addEventListener('compositionend',()=>{composing=false;select()},{signal})
  ink.addEventListener('input',select,{signal})
  ink.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&!composing){e.preventDefault();ink.blur();action('save').focus({preventScroll:true})}
  },{signal})
  // A software keyboard can shrink just the visual viewport. Keep the editor
  // above it and restore the full moon window as soon as editing ends.
  function keyboard(){
    if(signal.aborted)return
    const viewport=window.visualViewport
    const editing=writing&&panel.dataset.verse==='compose'&&viewport&&innerHeight-viewport.height>85
    panel.toggleAttribute('data-keyboard',!!editing)
    if(editing){
      parent.style.setProperty('--ink-height',Math.max(155,viewport.height-25)+'px')
      parent.style.setProperty('--ink-top',viewport.offsetTop+10+'px')
    }
  }
  window.visualViewport?.addEventListener('resize',keyboard,{signal})
  window.visualViewport?.addEventListener('scroll',keyboard,{signal})
  ink.addEventListener('focus',keyboard,{signal})
  ink.addEventListener('blur',keyboard,{signal})
  function play(kind:'salt'|'tuft',direction=1){
    current=kind;model.scatter(kind,direction)
    if(reduced.matches)model.advance(kind==='salt'?.34:.52)
    if(panel.dataset.verse==='observe'){
      seen.add(kind)
      action(kind).setAttribute('aria-pressed','true')
      const salt=kind==='salt'
      get('#wind-title').textContent='“'+studyQuotes.catkin[salt?0:1]+'”'
      status.textContent=salt?'谢朗把白雪比作盐。细小的白粒一闪，很快落回地面。':'谢家侄女想到柳絮。一阵风过去，轻絮还在半空打转。'
      action('write').disabled=seen.size<2
      action('write').textContent=seen.size===2?'轮到我，题一句雪':salt?'再试一试柳絮':'再试一试撒盐'
    }
    draw()
  }
  function reset(){
    alternate=['',''];words=trip;parts=['',''];ink.value='';writing=composing=false;seen.clear();current=undefined;model.clear()
    get('#wind-title').textContent='纷纷白雪，像什么？'
    status.textContent='撒一把盐，再扬起柳絮。看一看，同一阵风会把它们带到哪里。'
    for(const kind of ['salt','tuft'])action(kind).setAttribute('aria-pressed','false')
    action('write').disabled=true
    action('write').textContent='试过两种比喻，再题一句'
    page('observe')
  }
  // A fling on the canvas can suppress the browser's next synthesized click.
  // Handle this button on touch release. Cancel compatibility clicks: after
  // the layout changes their target can be Save, especially on a replay.
  const write=action('write')
  let armed:{x:number;y:number;t:number;id:number}|undefined
  let consume=false
  panel.addEventListener('pointerdown',e=>{
    consume=false
    if(!e.isPrimary)armed=undefined
  },{capture:true,signal})
  write.addEventListener('touchend',e=>{
    if(consume&&e.cancelable)e.preventDefault()
  },{passive:false,signal})
  panel.addEventListener('click',e=>{
    if(consume&&e.detail>0){
      e.preventDefault();e.stopImmediatePropagation()
      consume=false
    }
  },{capture:true,signal})
  write.addEventListener('pointerdown',e=>{
    armed=e.pointerType==='touch'&&e.isPrimary&&!write.disabled?
      {x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}:undefined
  },{signal})
  write.addEventListener('pointermove',e=>{
    if(armed&&Math.hypot(e.clientX-armed.x,e.clientY-armed.y)>8)armed=undefined
  },{signal})
  write.addEventListener('pointercancel',()=>{armed=undefined},{signal})
  write.addEventListener('pointerup',e=>{
    const start=armed;armed=undefined
    if(!start||e.pointerId!==start.id||e.timeStamp-start.t>560||
      Math.hypot(e.clientX-start.x,e.clientY-start.y)>8||
      !write.contains(document.elementFromPoint(e.clientX,e.clientY)))return
    if(!pause&&!write.disabled&&panel.dataset.verse==='observe'){
      consume=true;respond('write')
    }
  },{signal})
  function respond(key:string){
    if(pause)return
    if(key==='salt'||key==='tuft'){play(key);return}
    if(key==='reset'){reset();return}
    if((key==='write'&&panel.dataset.verse==='observe'||key==='change'&&panel.dataset.verse==='finished')&&seen.size===2){
      if(key==='write'){
        if(isPair(hooks.verse)){
          words=hooks.verse.startsWith('line')?classic:trip
          parts=hooks.verse.slice(-2).split('')
        }
        if(isInk(hooks.verse)){ink.value=line(hooks.verse);writing=true}
      }
      page('compose');entry(writing,true)
    }
    if(key==='hand'&&panel.dataset.verse==='compose')entry(!writing,true)
    if(key==='words'&&hasJourney&&!writing&&panel.dataset.verse==='compose'){
      const previous=parts
      parts=alternate;alternate=previous
      words=words===trip?classic:trip
      pickWords();select()
      swap.focus({preventScroll:true})
    }
    const text=phrase()
    if(key==='save'&&panel.dataset.verse==='compose'&&!composing&&seen.size===2&&isLine(text)){
      hooks.verse=text
      const saved=hooks.record(text)
      page('finished')
      get('.finished .line').textContent=line(text)
      get('.finished .explain').textContent=creditFor(text)+'　·　照雪梅'
      get('.credited').textContent=saved?'题句已收入行记':'题句仅在本页有效'
      action('picture').hidden=!hooks.picture&&!hooks.journey
      if(hooks.journey)action('picture').innerHTML=icon('journal')+'看三站行记'
      play('tuft')
    }
    if(key==='picture'&&panel.dataset.verse==='finished')(hooks.journey||hooks.picture)?.()
  }
  panel.addEventListener('click',e=>{
    if(pause||!(e.target instanceof Element))return
    const d=e.target.closest('button')?.dataset
    if(d?.wind)respond(d.wind)
    if(d?.piece){parts[Number(d.piece[0])]=d.piece[1];select()}
  },{signal})
  function gust(x:number,y:number){
    if(!current||!model.grains.some(g=>g.kind!=='snow'&&g.age<g.life))play(current||'tuft',Math.sign(x)||1)
    model.blow(x,y)
    if(reduced.matches)model.advance(.18)
    draw()
  }
  scene.addEventListener('pointerdown',e=>{
    if(pause||drag!==undefined||e.button!==0)return
    drag=e.pointerId;origin=ax=e.clientX;ay=e.clientY;moved=false
    scene.setPointerCapture(drag)
  },{signal})
  scene.addEventListener('pointermove',e=>{
    if(pause||drag!==e.pointerId||Math.abs(e.clientX-origin)<6&&!moved)return
    moved=true;gust((e.clientX-ax)*.26,(ay-e.clientY)*.085)
    ax=e.clientX;ay=e.clientY
  },{signal})
  const release=(e:PointerEvent)=>{if(drag===e.pointerId)drag=undefined}
  scene.addEventListener('pointerup',release,{signal})
  scene.addEventListener('pointercancel',release,{signal})
  scene.addEventListener('lostpointercapture',release,{signal})
  scene.addEventListener('click',e=>{if(!pause&&(!moved||!e.detail))play(current||'salt')},{signal})
  scene.addEventListener('keydown',e=>{
    if(pause||!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    gust(e.key==='ArrowLeft'?-3.7:3.7,.4)
  },{signal})
  const observer=new ResizeObserver(draw)
  observer.observe(scene)
  reduced.addEventListener('change',draw,{signal})
  function paper(){
    if(signal.aborted||panel.dataset.mode==='paper')return
    panel.dataset.mode='paper'
    view?.dispose()
    const replacement=canvas.cloneNode(false) as HTMLCanvasElement
    canvas.replaceWith(replacement);canvas=replacement
    view=windpaper(canvas);label();draw()
  }
  if(flat)paper()
  else void import('./windstage').then(({windstage})=>{
    if(signal.aborted)return
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paper()},{once:true,signal})
    view=windstage(canvas);panel.dataset.mode='3d';label();draw()
  }).catch(paper)
  return {
    pause(flag:boolean){pause=flag;drag=undefined;armed=undefined;if(!flag)draw()},
    dispose(){controller.abort();parent.style.removeProperty('--ink-height');parent.style.removeProperty('--ink-top');cancelAnimationFrame(raf);observer.disconnect();view?.dispose();view=undefined}
  }
}
