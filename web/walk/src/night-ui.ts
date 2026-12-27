import {trails,type Trail} from './poem-trail'
import {icon} from './icons'
import {stories} from './stories'
import {responses,thoughts,taps,threshold,closeToLight,type Tap,type Turn,type Memory,type PassageNote} from './night'
import type {Skiff} from './boat'
import type {Walker} from './navigation'
import type {View} from './renderer'

export function inviteNight(paper:boolean,note?:PassageNote){
  if(note)return `<button class="night-invitation" data-do="night-cast">${icon('boat')}<span><b>继续雪夜 · ${stageName(note)}</b><small>接着上一次的进度走</small></span>${icon('down')}</button>`
  return `<button class="night-invitation" data-do="night-cast">${icon('boat')}<span><b>亲历雪夜 · 自己做决定</b><small>${paper?'轻量图行舟':'掌橹过桥'}，上岸找灯，最后再读原典</small></span>${icon('down')}</button>`
}
export function chooseNight(paper:boolean){
  return `<article class="night-question">
    <span>雪夜访戴　·　${paper?'游览图':'虚构借景'}　·　你的决定</span>
    <h2 id="heading">到了门前，你会怎样？</h2>
    <div>${Object.entries(responses).map(([key,v])=>`<button data-turn="${key}"><b>${v.name}</b><small>${v.detail}</small></button>`).join('')}</div>
    <p>先凭心意走一步。你的选择会写进自己的行记。</p>
  </article>`
}
export const ideas=(trail?:Trail)=>trail?trails[trail].ideas:thoughts
export function compareNight(key:Turn,paper:boolean,trail?:Trail,tap?:Tap){
  const tale=stories.boat
  return `<article class="night-comparison">
    <header><div class="prefix">乌篷渡　·　东晋人物轶事</div>
      <h2 id="heading"><span>同一段路，</span><span>两种心意</span></h2></header>
    <div class="night-reading" tabindex="0" role="region" aria-label="选择、原典与随想">
    <section class="night-account" aria-label="我的选择与原典">
    <p class="personal-turn"><b>我的选择　${responses[key].name}</b><small>${paper?'游览图推演':'游戏借景'}，当代想象</small><span>${tap?taps[tap].label+'，':''}${responses[key].detail}。</span></p>
    <h3>书中，王子猷到门便回</h3>
    <p>他乘船一夜去访戴安道，却“造门不前而返”。有人问起缘由。</p>
    <blockquote>${tale.quote}<cite>${tale.book}</cite></blockquote>
    <details><summary>核对原典与场景</summary><p>${tale.note} 书中没有写门内的情形。灯火、门环与四种行动是游戏创作。古籍据 Kanripo 电子本，字形转简，标点为编者所加。</p>
    <a class="plain" href="${tale.links[0]}" target="_blank" rel="noopener noreferrer">对读任诞篇原文 ↗</a></details>
    </section>
    <section class="night-reply">
    <h3>如果一段旅程没有达到最初的目的，它是否仍然有意义？</h3>
    <p>${trail?trails[trail].reflection+' ':''}没有标准答案。点选即记，也可自己写。</p>
    <div class="thought-options">${ideas(trail).map((v,i)=>`<button class="secondary" data-thought="${i}">${v}</button>`).join('')}</div>
    <label for="thought">当代随想 · 24 字内 · 仅存本机</label>
    <input id="thought" type="text" aria-describedby="thought-status" enterkeyhint="done" autocomplete="off" maxlength="24" placeholder="我想把这段路记成……">
    <p id="thought-status" role="status"></p>
    </section>
    </div>
    <div class="story-bottom"><button class="secondary" data-do="night-again">换个决定</button><button class="primary" data-do="night-bind">记下，回船听钟</button></div>
  </article>`
}
// A small phone with a large type preference can lose more than a third
// of the panel to replies. Use a single scroll in that case, including
// when an on-screen keyboard shrinks the viewport or validation appears.
export function arrangeReading(sheet:HTMLElement){
  const text=sheet.querySelector<HTMLElement>('.night-reading')!
  const source=text.querySelector<HTMLElement>('.night-account')!
  const reply=text.querySelector<HTMLElement>('.night-reply')!
  const entry=text.querySelector<HTMLInputElement>('#thought')!
  const status=text.querySelector<HTMLElement>('#thought-status')!
  function layout(){
    if(!text.isConnected)return
    const space=text.clientHeight-reply.offsetHeight
    const room=space>=(text.hasAttribute('data-room')?182:202)
    if(room!==text.hasAttribute('data-room')){
      text.toggleAttribute('data-room',room)
      text.scrollTop=0
      source.scrollTop=0
      if(document.activeElement===entry){
        const anchor=status.textContent?status:entry
        anchor.scrollIntoView({block:'nearest'})
      }
    }
    const scrollable=source.scrollHeight>source.clientHeight+1&&getComputedStyle(source).overflowY==='auto'
    if(scrollable)source.tabIndex=0
    else source.removeAttribute('tabindex')
    text.tabIndex=scrollable?-1:0
  }
  let frame=0
  const observe=new ResizeObserver(()=>{
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;layout()})
  })
  for(const el of [text,reply,source,source.querySelector('details')!])observe.observe(el)
  layout()
  return ()=>{observe.disconnect();cancelAnimationFrame(frame)}
}
export function memoryNote(m:Memory){
  return `<div class="night-imprint">
  <small>我的雪夜　·　${m.paper?'游览图推演':'游戏借景'}</small>
  <p><b>我选了${responses[m.turn].name}</b>　${m.tap?taps[m.tap].label+'。':''}${m.thought}</p>
  <small>${stories.boat.book}所记　王子猷至门而返</small></div>`
}
export const cue=(m:Memory)=>m.tap?taps[m.tap].echo:responses[m.turn].bell
export function stageName(note:PassageNote){
  return {casting:'回渡口登舟',sailing:'继续掌橹',ashore:'走到门前',chosen:'对读原典',read:'写下随想'}[note.stage]
}
export function nightHUD(){
  const byId=(id:string)=>document.getElementById(id)!
  const game=byId('game'),lead=byId('lead'),act=byId('act'),route=byId('route')
  const board=byId('board'),banner=byId('night-hint'),target=byId('door-light')
  const beacons=byId('beacons'),ring=byId('door-ring')
  let running=false
  function set(el:HTMLElement,s:string){if(el.textContent!==s)el.textContent=s}
  function clear(){
    if(!running)return
    running=false
    delete game.dataset.night
    delete game.dataset.turn
    banner.hidden=target.hidden=ring.hidden=true
    lead.hidden=true
    delete lead.dataset.do;delete lead.dataset.label
    act.removeAttribute('data-label');delete act.dataset.night
    beacons.style.visibility=''
  }
  function draw(state:PassageNote,w:Walker,trip:Skiff|undefined,view:View|undefined){
    running=true
    const ashore=state.stage==='ashore'
    const close=ashore&&closeToLight(w)
    const inSky=!!view
    const casting=state.stage==='casting'
    const floating=state.stage==='sailing'
    const door=!!trip?.landed&&trip.landed==='canal'
    const going=!!trip?.auto||!!w.route.length
    const read=state.stage==='read'
    const hint=casting?'从乌篷渡出发，驶向对岸灯火':floating?
      door?'船已靠稳，东岸有盏灯':'前推划船，过桥去东岸 · 可点引航':
      ashore?close?'看清灯下这扇门，再做决定':(inSky?'向东岸的暖灯走几步':'看东岸灯记，点「近前」走过去'):state.tap?taps[state.tap].after:responses[state.turn!].after
    const text=going?'停下':casting?'登舟':floating?door?'上岸':'引航':ashore?close?'观灯':'近前':read?'随想':'对读'
    const flag=going?'close':casting||floating?'boat':ashore?'star':'journal'
    if(game.dataset.night!==state.stage)game.dataset.night=state.stage
    if(state.turn)game.dataset.turn=state.turn
    else delete game.dataset.turn
    if(!trip)game.dataset.near=close?'lamplight':''
    beacons.style.visibility='hidden'
    byId('perform').hidden=board.hidden=true
    if(lead.dataset.do!=='night-pause'){
      lead.dataset.do='night-pause'
      delete lead.dataset.go;delete lead.dataset.home;delete lead.dataset.label
      lead.innerHTML=icon('route')+'<span>雪夜访戴 · 暂歇</span>'
    }
    lead.hidden=false
    if(act.dataset.night!==text||act.dataset.label!==text){
      act.dataset.night=act.dataset.label=text
      act.setAttribute('aria-label',text)
      act.classList.toggle('live',!going)
      act.innerHTML=icon(flag)+'<span>'+text+'</span><kbd>E</kbd>'
    }
    set(banner,hint)
    if(banner.hidden!==!route.hidden)banner.hidden=!route.hidden
    if(ashore&&!close&&inSky&&!going){
      const marker=view.project(threshold.marker,threshold.height)
      const top=byId('head').offsetTop+byId('head').offsetHeight+70
      const height=game.clientHeight
      target.hidden=!marker||height<430||marker.x<18||marker.x>game.clientWidth-18||marker.y<0||marker.y>height-170
      if(!target.hidden&&marker){
        target.style.left=Math.max(46,Math.min(game.clientWidth-46,marker.x))+'px'
        target.style.top=Math.max(top,Math.min(height-222,marker.y))+'px'
      }
    }else target.hidden=true
    // Keep the real hoop and the controls below it uncovered. No paper
    // stand-in. A visitor may simply choose any of the original four paths.
    const mark=close&&!state.paper&&!going&&view?.ringPoint()
    const good=!!mark&&mark.x>=0&&mark.x<=game.clientWidth&&mark.y>116&&mark.y<game.clientHeight-40
    const show=good&&mark.y-55>banner.offsetTop+banner.offsetHeight+24
    ring.hidden=!show
    if(show){
      ring.style.left=Math.max(62,Math.min(game.clientWidth-62,mark.x))+'px'
      ring.style.top=Math.min(game.clientHeight-162,mark.y-55)+'px'
    }
  }
  return {clear,draw}
}
