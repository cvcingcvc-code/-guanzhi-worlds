import {icon} from './icons'
import {studyQuotes,type ModelViewer} from './practice'
import {stories} from './stories'
import {teaKey,type TeaBook,type TeaNote,addScoop,even,foam,isSeat,portion,positions,ready,reflection,seats,type Draw,type Seat,type TableFrame} from './tea-table'

function illustration({order,offer,focus}:TableFrame){
  const bowls=seats.map((_,i)=>{
    const {water,flower}=portion(order,i as Seat)
    const shade=['#7db7a2','#ebdbb5','#5785a1'][i]
    const active=(offer??focus)===i
    const y=water===1?11:4
    return `<g transform="translate(${90+135*i} ${offer===i?78:144})">
      <ellipse cy="52" rx="54" ry="18" fill="#382320" stroke="${active?'#ffde85':'#a38258'}" stroke-width="${active?4:1}"/>
      <path d="M-49 0Q-40 53 -20 48V53Q0 63 20 53V48Q42 48 49 0Z" fill="${shade}" stroke="#d1a960" stroke-width="2"/>
      <ellipse rx="49" ry="22" fill="${shade}" stroke="#ecd096" stroke-width="3"/>
      <ellipse rx="43" ry="18" fill="#163132" opacity=".28"/>
      ${water?`<ellipse cy="${y}" rx="${water===2?43:34}" ry="${water===2?16:11}" fill="#864219"/>`:''}
      ${Array.from({length:flower},(_,j)=>`<circle cx="${(j-(flower-1)*.5)*11}" cy="${y+(j%2)*4}" r="4.2" fill="#ffe1a3"/>`).join('')}
    </g>`
  }).join('')
  const left=focus===null?225:90+135*focus
  const spoon=ready(order)?'':`<g transform="translate(${left} 59) scale(${focus===2?-1:1} 1)">
    <path d="M26 1L111 -39" stroke="#d99e55" stroke-width="11" stroke-linecap="round"/>
    <path d="M-33 0Q0 46 33 0Z" fill="#8d4727"/>
    <ellipse rx="34" ry="14" fill="#894613" stroke="#dcaf6d" stroke-width="4"/>
    ${Array.from({length:foam[order.length]},(_,i)=>`<circle cx="${i*12-6*(foam[order.length]-1)}" r="4.2" fill="#fff0bd"/>`).join('')}
  </g>`
  return `<svg viewBox="0 0 450 252" aria-hidden="true"><rect x="13" y="102" width="424" height="127" rx="60" fill="#5d2b1f" stroke="#d89a42" stroke-width="3"/>${bowls}${spoon}</svg>`
}

type Options={book:TeaBook;board:HTMLElement;getView:()=>ModelViewer|undefined;atCounter:()=>boolean;signal:AbortSignal;back:()=>void}
export function pourTea({book,board,getView,atCounter,signal:owner,back}:Options){
  const ctrl=new AbortController(),{signal}=ctrl
  const abort=()=>ctrl.abort()
  owner.addEventListener('abort',abort,{once:true})
  const surface=board.querySelector<HTMLButtonElement>('.artifact')!
  const paper=surface.querySelector('span')!
  const hint=board.querySelector<HTMLElement>('#manipulate')!
  const fire=board.querySelector<HTMLElement>('.bench')!
  const title=fire.querySelector('h2')!
  const room=board.closest('dialog')
  let order:Draw=[],offer:Seat|null=null,focus:Seat|null=null,paused=false
  const selection=():TeaNote|undefined=>offer===null?undefined:{order,guest:offer}
  let known=teaKey(book.current()),confirm=''
  const panel=document.createElement('div')
  title.id='fire-heading';fire.hidden=true
  panel.className='bench serving'
  panel.innerHTML=`<div class="practice-head">
      <h2 id="heading">分三盏</h2>
      <button data-cup="undo" class="again">退一勺</button>
      <button data-cup="clear" class="again">重分</button>
    </div>
    <p class="tea-turn" role="status"></p>
    <div class="cup-list">${seats.map((seat,i)=>`<button data-seat="${i}"><b>${seat}</b><span></span><small></small></button>`).join('')}</div>
    <div class="tea-reading">
      <p aria-live="polite"></p>
      <a target="_blank" rel="noopener noreferrer" href="${stories.tea.links[0]}">《茶经》五之煮 ↗</a>
    </div>
    <p class="explain" aria-live="polite">三盏、六勺、汤花份数及席上人物为游戏设定。</p>
    <div class="studio-nav"><button data-cup="back" class="plain">${icon('tea')}回到锅边</button>
      <button class="primary" data-cup="save" hidden>记入行记</button>
      <button class="secondary" data-do="close">回到游境</button></div>`
  board.append(panel)
  const undo=panel.querySelector<HTMLButtonElement>('[data-cup=undo]')!
  const clear=panel.querySelector<HTMLButtonElement>('[data-cup=clear]')!
  const save=panel.querySelector<HTMLButtonElement>('[data-cup=save]')!
  const noteLine=panel.querySelector<HTMLElement>('.explain')!
  const explanation=noteLine.textContent
  const exit=panel.querySelector<HTMLButtonElement>('[data-do]')!
  const buttons=Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-seat]'))
  const step=panel.querySelector<HTMLElement>('.tea-turn')!
  const reading=panel.querySelector<HTMLElement>('.tea-reading p')!
  const link=panel.querySelector('a')!
  function draw(){
    const frame={order,offer,focus}
    if(board.dataset.mode==='paper')paper.innerHTML=illustration(frame)
    else getView()?.table?.(frame)
    const i=focus??1
    surface.setAttribute('aria-label','三只茶碗，方向键换盏，按回车'+(ready(order)?'递给':'舀给')+seats[i])
    surface.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Enter Space')
    const map=board.dataset.mode==='paper'
    hint.textContent=(map?'轻量图 · ':'')+(offer!==null?'再点一盏可改选，或放回重分':ready(order)?'点一盏，选先递给谁':matchMedia('(pointer:coarse)').matches?'轻点茶盏，或把茶勺拖到盏上':'点茶盏或拖勺入盏 · 方向键选，回车倒')
  }
  function saveLine(){
    const note=selection()
    save.hidden=!note
    confirm=''
    const exists=!!note&&teaKey(note)===teaKey(book.current())
    save.disabled=exists&&book.local()
    save.textContent=save.disabled?'已记下':exists?'再试保存':known?'更新茶记':'记入行记'
    noteLine.textContent=!note?explanation:exists?
      book.local()?'本机行记已保存分盏次序和首盏去向。':'仅本页有效，关闭后可能丢失。':
      known?'可更新本机茶记。按下后需确认替换。':'自愿记下本次分盏与首盏去向，仅存本机。'
  }
  function refresh(){
    // A storage event may arrive before the player sees the other tea
    // note. Don't disturb the ladle, replace a draft, or confirm for them.
    if(known===teaKey(book.current()))return
    saveLine()
    if(selection())noteLine.textContent='另一页更新了茶记。本席尚未写入。'
  }
  function remember(){
    const note=selection()
    if(!note)return
    const stamp=teaKey(note)
    if(known&&confirm!==stamp){
      confirm=stamp;save.textContent='确认替换'
      noteLine.textContent='行记只保留最近一席。再按一次替换旧记。'
      return
    }
    const state=book.write(note,known)
    known=teaKey(book.current())
    saveLine()
    if(state==='changed'){
      noteLine.textContent='另一页更新了茶记，已保留新记录。'
    }else if(state==='invalid'){
      save.disabled=true;save.textContent='暂未保存'
      noteLine.textContent='行记已变更。请回到游境，重新走到茶寮。'
    }
  }
  function paint(note=''){
    const done=ready(order)
    const stage=offer!==null?'offer':done?'read':'pour'
    board.dataset.serving=stage
    panel.dataset.pours=String(order.length)
    panel.dataset.even=String(even(order))
    panel.dataset.guest=offer===null?'':seats[offer]
    undo.disabled=clear.disabled=!order.length
    undo.textContent=offer===null?'退一勺':'放回'
    const line=!done?'第 '+(order.length+1)+' / 6 勺　汤花 '+foam[order.length]+' 份':offer===null?'茶已分好，先递给谁？':'先递给'+seats[offer]+'的那盏茶'
    step.textContent=note?note+' · 汤花 '+foam[order.length]+' 份':line
    const phrase='陆羽写道“'+studyQuotes.tea[3]+'”'
    reading.textContent=!done?'每盏两勺。勺里汤花有多有少，你想怎么分？':
      offer===null?phrase+(even(order)?'你把汤和浮沫都分匀了。':'每盏茶一样多，浮沫却不同。'):
      reflection[offer]
    link.hidden=!done||offer!==null
    buttons.forEach((button,index)=>{
      const i=index as Seat
      const {water,flower}=portion(order,i)
      button.querySelector('span')!.textContent=water===2?'已满':water===1?'一勺':'空盏'
      button.querySelector('small')!.textContent='汤花 '+flower
      button.setAttribute('aria-label',positions[i]+'盏，'+seats[i]+'，'+water+'勺，汤花'+flower+'份'+(!done&&water===2?'，已满，请换盏':''))
      button.dataset.full=String(!done&&water===2)
      if(done)button.setAttribute('aria-pressed',String(offer===i))
      else button.removeAttribute('aria-pressed')
    })
    const host=offer!==null&&atCounter()
    exit.dataset.do=host?'tea-host':'close'
    exit.textContent=host?'近看奉茶':'回到游境'
    saveLine()
    draw()
  }
  function pick(i:Seat){
    if(paused)return
    focus=i
    if(ready(order))offer=i
    else{
      const next=addScoop(order,i)
      if(order===next){paint(seats[i]+'这盏已满');return}
      order=next
    }
    paint()
  }
  function aim(i:Seat|null){
    if(i===focus)return
    focus=i;draw()
  }
  function leave(){
    ctrl.abort();owner.removeEventListener('abort',abort)
    panel.remove()
    title.id='heading';fire.hidden=false
    delete board.dataset.serving
    surface.removeAttribute('aria-keyshortcuts')
    getView()?.table?.(null)
    back()
    if(room)room.scrollTop=0
    fire.querySelector<HTMLButtonElement>('[data-tool=divide]')!.focus({preventScroll:true})
  }
  panel.addEventListener('click',e=>{
    if(paused||!(e.target instanceof Element))return
    const b=e.target.closest('button')
    if(!b||b.disabled)return
    const seat=Number(b.dataset.seat)
    if(isSeat(seat))pick(seat)
    else if(b.dataset.cup==='save')remember()
    else if(b.dataset.cup==='back')leave()
    else if(b.dataset.cup==='undo'||b.dataset.cup==='clear'){
      if(b.dataset.cup==='clear')order=[]
      else if(offer===null)order=order.slice(0,-1)
      offer=focus=null
      paint()
    }
  },{signal})
  let held:number|undefined
  const target=(e:PointerEvent)=>{
    const box=surface.getBoundingClientRect()
    const x=e.clientX-box.left,y=e.clientY-box.top
    // Treat the surface below the handle as three generous lanes.
    // Project to the active tabletop, including pillarbox space on wide screens.
    if(x<0||x>box.width||y<box.height*.34||y>box.height)return null
    const width=Math.min(box.width,box.height*1.59)
    const u=.5+(x-.5*box.width)/width
    return u<0||u>1?null:u<.35?0:u>.65?2:1
  }
  const cancel=()=>{held=undefined;aim(null)}
  surface.addEventListener('pointerdown',e=>{
    if(paused||e.button!==0||held!==undefined)return
    held=e.pointerId;surface.setPointerCapture(held)
    aim(target(e))
  },{signal})
  // Own the ladle drag. Some touch browsers start a fling gesture on a
  // fast swipe even over a non-scrolling surface and eat the next tap.
  surface.addEventListener('touchmove',e=>{
    if(held!==undefined&&e.cancelable)e.preventDefault()
  },{passive:false,signal})
  surface.addEventListener('pointermove',e=>{
    if(!paused&&held===e.pointerId)aim(target(e))
  },{signal})
  surface.addEventListener('pointerup',e=>{
    if(paused||held!==e.pointerId)return
    const i=target(e)
    held=undefined
    if(i===null)aim(null)
    else pick(i)
  },{signal})
  for(const type of ['lostpointercapture','pointercancel'] as const)
    surface.addEventListener(type,e=>{if(held===e.pointerId)cancel()},{signal})
  surface.addEventListener('keydown',e=>{
    if(paused)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      aim(((focus??1)+(e.key==='ArrowLeft'?2:1))%3 as Seat)
      step.textContent=positions[focus!]+'盏 · '+seats[focus!]+'，汤花 '+portion(order,focus!).flower+' 份'
    }
  },{signal})
  surface.addEventListener('click',e=>{if(e.detail===0)pick(focus??1)},{signal})
  paint()
  if(room)room.scrollTop=0
  surface.focus({preventScroll:true})
  return {selection,refresh,pause(value:boolean){paused=value;if(value)cancel()},redraw:draw}
}
