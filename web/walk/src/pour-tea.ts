import {icon} from './icons'
import type {ModelViewer} from './practice'
import type {PracticeWords} from './practice-language'
import {stories} from './stories'
import {teaKey,type TeaBook,type TeaNote,addScoop,even,foam,isSeat,portion,ready,seats,type Draw,type Seat,type TableFrame} from './tea-table'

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

type Options={w:PracticeWords;book:TeaBook;board:HTMLElement;getView:()=>ModelViewer|undefined;atCounter:()=>boolean;signal:AbortSignal;back:()=>void}
export function pourTea({w,book,board,getView,atCounter,signal:owner,back}:Options){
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
  panel.innerHTML=`<div class="lesson"><div class="practice-head">
      <h2 id="heading">${w.divide}</h2>
      <button data-cup="undo" class="again">${w.undo}</button>
      <button data-cup="clear" class="again">${w.clear}</button>
    </div>
    <p class="tea-turn" role="status"></p>
    <div class="cup-list">${w.seats.map((seat,i)=>`<button data-seat="${i}"><b>${seat}</b><span></span><small></small></button>`).join('')}</div>
    <div class="tea-reading">
      <p aria-live="polite"></p>
      <a target="_blank" rel="noopener noreferrer" href="${stories.tea.links[0]}">${w.source}</a>
    </div>
    <p class="explain" aria-live="polite">${w.game}</p></div>
    <div class="studio-nav"><button data-cup="back" class="plain">${icon('tea')}${w.back}</button>
      <button class="primary" data-cup="save" hidden>${w.save}</button>
      <button class="secondary" data-do="close">${w.exit}</button></div>`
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
    surface.setAttribute('aria-label',w.cups(i,ready(order)))
    surface.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Enter Space')
    const map=board.dataset.mode==='paper'
    hint.textContent=(map?w.map:'')+(offer!==null?w.adjust:ready(order)?w.pick:w.fill(matchMedia('(pointer:coarse)').matches))
  }
  function saveLine(){
    const note=selection()
    save.hidden=!note
    confirm=''
    const exists=!!note&&teaKey(note)===teaKey(book.current())
    save.disabled=exists&&book.local()
    save.textContent=save.disabled?w.done:exists?w.retry:known?w.update:w.save
    noteLine.textContent=!note?explanation:exists?
      book.local()?w.noted:w.lost:
      known?w.overwrite:w.local
  }
  function refresh(){
    // A storage event may arrive before the player sees the other tea
    // note. Don't disturb the ladle, replace a draft, or confirm for them.
    if(known===teaKey(book.current()))return
    saveLine()
    if(selection())noteLine.textContent=w.conflict
  }
  function remember(){
    const note=selection()
    if(!note)return
    const stamp=teaKey(note)
    if(known&&confirm!==stamp){
      confirm=stamp;save.textContent=w.confirm
      noteLine.textContent=w.replace
      return
    }
    const state=book.write(note,known)
    known=teaKey(book.current())
    saveLine()
    if(state==='changed'){
      noteLine.textContent=w.changed
    }else if(state==='invalid'){
      save.disabled=true;save.textContent=w.failed
      noteLine.textContent=w.invalid
    }
  }
  function paint(blocked?:Seat){
    const done=ready(order)
    const stage=offer!==null?'offer':done?'read':'pour'
    board.dataset.serving=stage
    panel.dataset.pours=String(order.length)
    panel.dataset.even=String(even(order))
    panel.dataset.guest=offer===null?'':seats[offer]
    undo.disabled=clear.disabled=!order.length
    undo.textContent=offer===null?w.undo:w.return
    const line=!done?w.serving(order.length+1,foam[order.length]):offer===null?w.question:w.offering(offer)
    step.textContent=blocked!==undefined?w.filled(blocked,foam[order.length]):line
    reading.textContent=!done?w.rules:offer===null?w.compareFoam(even(order)):w.reflection[offer]
    link.hidden=!done||offer!==null
    buttons.forEach((button,index)=>{
      const i=index as Seat
      const {water,flower}=portion(order,i)
      button.querySelector('span')!.textContent=w.water[water]
      button.querySelector('small')!.textContent=w.flower(flower)
      button.setAttribute('aria-label',w.seat(i,water,flower,!done&&water===2))
      button.dataset.full=String(!done&&water===2)
      if(done)button.setAttribute('aria-pressed',String(offer===i))
      else button.removeAttribute('aria-pressed')
    })
    const host=offer!==null&&atCounter()
    exit.dataset.do=host?'tea-host':'close'
    exit.textContent=host?w.serve:w.exit
    saveLine()
    draw()
  }
  function pick(i:Seat){
    if(paused)return
    focus=i
    if(ready(order))offer=i
    else{
      const next=addScoop(order,i)
      if(order===next){paint(i);return}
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
      step.textContent=w.focus(focus!,portion(order,focus!).flower)
    }
  },{signal})
  surface.addEventListener('click',e=>{if(e.detail===0)pick(focus??1)},{signal})
  paint()
  if(room)room.scrollTop=0
  surface.focus({preventScroll:true})
  return {selection,refresh,pause(value:boolean){paused=value;if(value)cancel()},redraw:draw}
}
