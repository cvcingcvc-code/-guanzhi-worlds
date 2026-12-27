import {icon} from './icons'
import type {ObjectStudy,ModelViewer,Brew} from './practice'
import type {PracticeWords} from './practice-language'
import type {TeaNote,TeaBook} from './tea-table'
import {pourTea} from './pour-tea'
import {paperView} from './paper'

export function workshop(id:ObjectStudy,w:PracticeWords){
  const tea=id==='tea'
  const tool=(key:string,text:string,main=false)=>`<button class="${main?'primary':'secondary'}" data-tool="${key}">${text}</button>`
  return `<div class="studio toolroom" lang="${w.lang}" data-object="${id}" data-mode="loading">
    <div class="tray">
      <div class="provenance">${w.provenance[id]}</div>
      <button class="artifact" type="button" aria-label="${w.describe(id,tea?w.actions.scoop:w.actions.hit)}" aria-describedby="manipulate">
        <canvas aria-hidden="true"></canvas><span hidden></span>
      </button>
      <div id="manipulate" aria-live="polite">${w.ready}</div>
    </div>
    <div class="bench"><div class="lesson">
      <div class="practice-head"><h2 id="heading">${w.heading[id]}</h2>
        <p class="credited" hidden></p><button data-tool="again" class="again">${icon('replay')}${w.repeat}</button></div>
      ${tea?`<div class="knobs">${tool('cool',w.cool)}<div class="heats" aria-hidden="true"><i></i><i></i><i></i></div>${tool('heat',w.heat)}</div>
        <div class="inscription" aria-live="polite"></div>`:`<div class="rubbing">
          <p>${w.first}</p>
          <div class="inscription" aria-live="polite"></div>
        </div>`}
      <div class="result" role="status" aria-live="polite"></div>
      <div class="hands">
        ${tea?tool('scoop',icon('tea')+'<span>'+w.scoop+'</span>',true)+tool('divide',w.divide,true):
          tool('hit',icon('audio')+'<span>'+w.hit+'</span>',true)+
          tool('zhao',w.zhao)+tool('qin',w.qin)}
      </div>
      <p class="explain">${w.explain[id]}</p></div>
      <div class="studio-nav">
        <button class="plain" data-review="${id}">${icon('journal')}${w.story}</button>
        <button class="secondary" data-do="close">${w.exit}</button>
      </div>
    </div>
  </div>`
}

type Callbacks={strike:(delay:number)=>Promise<void>;record:()=>boolean;atCounter:()=>boolean;book:TeaBook}
type Session={refresh?:()=>void;dispose:()=>void;pause:(value:boolean)=>void;selection?:()=>TeaNote|undefined}
export function practise(parent:HTMLElement,id:ObjectStudy,flat:boolean,cb:Callbacks,w:PracticeWords):Session{
  const ctrl=new AbortController(),{signal}=ctrl
  const board=parent.querySelector<HTMLElement>('.studio')!
  parent.querySelector('.close')?.setAttribute('aria-label',w.close)
  const get=(selector:string)=>board.querySelector<HTMLElement>(selector)!
  const tool=(k:string)=>get('[data-tool='+k+']') as HTMLButtonElement
  const surface=get('.artifact'),paper=get('.artifact span'),hint=get('#manipulate')
  const canvas=surface.querySelector('canvas')!
  const result=get('.result'),line=get('.inscription')
  const tea=id==='tea'
  let paused=false,viewer:ModelViewer|undefined,level=1,complete=false,hit=false,first='',wrong=false
  let table:ReturnType<typeof pourTea>|undefined
  let contact=0,brew:Brew='water'
  const touch=matchMedia('(pointer:coarse)')
  const label=()=>{
    const k=!tea?'hit':!complete?'scoop':brew==='water'?'add':brew==='tea'?'pour':'again'
    const name=w.actions[k]
    surface.setAttribute('aria-label',w.describe(id,name))
    if(board.dataset.mode==='paper')hint.textContent=w.diagram(name)
    else if(board.dataset.mode==='3d')hint.innerHTML=icon('orbit')+w.rotate(touch.matches,name)
  }
  function tell(message:string){
    result.textContent=message
    result.classList.toggle('solved',complete)
    board.dataset.result=complete?'solved':wrong?'retry':'play'
  }
  function success(){
    complete=true;wrong=false
    const saved=cb.record()
    const stamp=get('.credited')
    stamp.hidden=false
    stamp.textContent=saved?w.saved:w.temporary
    if(tea){
      paintWater()
      get('[data-tool=scoop] span').textContent=w.add
      tell(w.keep)
      label()
    }else tell(w.compare)
  }
  function paintWater(){
    const heat=get('.heats')
    Array.from(heat.children).forEach((bar,i)=>bar.classList.toggle('lit',i<level))
    tool('cool').disabled=complete||level===1
    tool('heat').disabled=complete||level===3
    line.textContent=brew==='water'?w.boiling[level]:brew==='tea'?w.waves:w.foam
    board.dataset.level=String(level)
    board.dataset.brew=brew
    const finish=get('.studio-nav [data-do]')
    tool('divide').hidden=brew!=='froth'
    tool('scoop').className=brew==='froth'?'secondary':'primary'
    const serve=brew==='froth'&&!flat&&cb.atCounter()
    finish.dataset.do=serve?'tea-host':'close'
    finish.textContent=serve?w.serve:w.exit
    get('.explain').textContent=serve?w.host:w.explain.tea
    viewer?.phase(level,brew)
    if(board.dataset.mode==='paper')paper.innerHTML=paperView(id,level,brew)
  }
  function heat(amount:number){
    level=Math.max(1,Math.min(3,level+amount))
    wrong=false
    paintWater()
    tell(w.when)
  }
  function scoop(){
    if(complete){
      if(brew==='froth'){reset();return}
      const add=brew==='water'
      brew=add?'tea':'froth'
      level=add?3:1
      get('[data-tool=scoop] span').textContent=add?w.pour:w.restart
      paintWater()
      if(!add)viewer?.act(true)
      tell(add?w.rolling:w.settle)
      label();return
    }
    viewer?.act()
    if(level===2){success();return}
    wrong=true
    tell(level===1?w.early:w.late)
  }
  function drawText(){
    const person=first==='qin'?w.qin:first==='zhao'?w.zhao:w.who
    const guest=first?(first==='qin'?w.zhao:w.qin):w.who
    line.innerHTML=`<span class="${first?'filled':''}">${person}</span>${w.for}<span class="${complete||wrong?'filled':''}">${complete||wrong?guest:w.who}</span>${w.strike}`
    board.classList.toggle('writing',hit&&!complete)
    tool('hit').className=hit&&!complete?'secondary':'primary'
    for(const option of ['qin','zhao'])tool(option).className='primary'
    tool('qin').hidden=tool('zhao').hidden=!hit||complete
    tool('qin').disabled=first==='qin'&&!wrong
    tool('zhao').disabled=first==='zhao'&&!wrong
    get('[data-tool=hit] span').textContent=hit?w.again:w.hit
  }
  function strike(){
    if(performance.now()<contact)return
    contact=performance.now()+510
    viewer?.act()
    const delay=viewer&&!matchMedia('(prefers-reduced-motion: reduce)').matches?.2:0
    void cb.strike(delay).catch(()=>{
      if(!signal.aborted)get('.explain').textContent=w.silent
    })
    if(!hit){
      hit=true
      drawText()
      tell(w.subject)
    }
  }
  function choose(name:string){
    if(complete||!hit)return
    if(wrong||!first){
      wrong=false;first=name
      tell(w.guest)
    }else if(first!==name){
      if(first==='qin')success()
      else{
        wrong=true
        tell(w.reverse)
      }
    }
    drawText()
  }
  function reset(){
    complete=wrong=hit=false;first=''
    get('.credited').hidden=true
    brew='water';label()
    if(tea){
      get('[data-tool=scoop] span').textContent=w.scoop
      heat(-3)
    }
    else{
      drawText()
      tell(w.start)
    }
  }
  function divide(){
    if(brew!=='froth'||!tea||table)return
    table=pourTea({
      board,signal,w,book:cb.book,getView:()=>viewer,atCounter:()=>!flat&&cb.atCounter(),
      back:()=>{table=undefined;paintWater();label()}
    })
  }
  const act=()=>{if(!paused&&!table)(tea?scoop:strike)()}
  board.addEventListener('click',e=>{
    if(paused||table||!(e.target instanceof Element))return
    const item=e.target.closest<HTMLButtonElement>('[data-tool]')
    if(!item||item.disabled)return
    const k=item.dataset.tool
    if(k==='divide')divide()
    else if(k==='again')reset()
    else if(k==='scoop'||k==='hit')act()
    else if(k==='heat'||k==='cool')heat(k==='heat'?1:-1)
    else if(k==='qin'||k==='zhao')choose(k)
  },{signal})
  // A drag must not release into a second, accidental scoop or strike. Keyboard and
  // assistive clicks (detail 0) remain available even immediately after a drag.
  let drag:{pointer:number;x:number;y:number}|undefined,moved=false
  surface.addEventListener('pointerdown',e=>{
    if(paused||table||e.button!==0||drag)return
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY}
    moved=false
    surface.setPointerCapture(e.pointerId)
  },{signal})
  surface.addEventListener('pointermove',e=>{
    if(paused||table||drag?.pointer!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!moved&&Math.hypot(dx,dy)<6)return
    moved=true
    viewer?.aim(dx*.012,dy*.008)
    drag.x=e.clientX;drag.y=e.clientY
  },{signal})
  const release=(e:PointerEvent)=>{if(drag?.pointer===e.pointerId)drag=undefined}
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)surface.addEventListener(type,release,{signal})
  surface.addEventListener('click',e=>{if(!moved||e.detail===0)act()},{signal})
  surface.addEventListener('keydown',e=>{
    if(paused||table||!viewer||!e.key.startsWith('Arrow'))return
    e.preventDefault()
    viewer.aim(e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0,e.key==='ArrowUp'?.11:e.key==='ArrowDown'?-.11:0)
  },{signal})
  const fallback=()=>{
    if(signal.aborted)return
    viewer?.dispose();viewer=undefined
    board.dataset.mode='paper'
    canvas.hidden=true;paper.hidden=false
    if(table){table.redraw();return}
    paper.innerHTML=paperView(id,level,brew)
    label()
  }
  reset()
  if(flat)fallback()
  else void import('./specimen').then(({specimen})=>{
    if(signal.aborted)return
    viewer=specimen(canvas,id,signal,fallback)
    if(tea)viewer.phase(level,brew)
    if(paused)viewer.pause(true)
    board.dataset.mode='3d'
    if(table)table.redraw()
    else label()
  }).catch(fallback)
  return {
    dispose(){ctrl.abort()},
    selection:()=>table?.selection(),
    refresh:()=>table?.refresh(),
    pause(value:boolean){
      paused=value
      if(paused){drag=undefined;moved=true}
      table?.pause(value)
      viewer?.pause(value)
    }
  }
}
