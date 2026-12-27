import {icon} from './icons'
import {studyNames,studyQuotes,type ObjectStudy,type ModelViewer,type Brew} from './practice'
import type {TeaNote,TeaBook} from './tea-table'
import {pourTea} from './pour-tea'
import {paperView} from './paper'

export function workshop(id:ObjectStudy){
  const tea=id==='tea'
  const tool=(key:string,text:string,main=false)=>`<button class="${main?'primary':'secondary'}" data-tool="${key}">${text}</button>`
  return `<div class="studio" data-object="${id}" data-mode="loading">
    <div class="tray">
      <div class="provenance">${tea?'临水茶寮　·　《茶经》':'东廊陶缶　·　《史记》'}</div>
      <button class="artifact" type="button" aria-label="${tea?'煮水器，点按舀一瓢':'陶缶，点按击缶，模拟音效'}" aria-describedby="manipulate">
        <canvas aria-hidden="true"></canvas><span hidden></span>
      </button>
      <div id="manipulate" aria-live="polite">正取出器物…</div>
    </div>
    <div class="bench">
      <div class="practice-head"><h2 id="heading">${studyNames[id]}</h2>
        <p class="credited" hidden></p><button data-tool="again" class="again">${icon('replay')}重来</button></div>
      ${tea?`<div class="knobs">${tool('cool','收火')}<div class="heats" aria-hidden="true"><i></i><i></i><i></i></div>${tool('heat','添火')}</div>
        <div class="inscription" aria-live="polite"></div>`:`<div class="rubbing">
          <p>秦方已记　“${studyQuotes.drum[0]}”</p>
          <div class="inscription" aria-live="polite"></div>
        </div>`}
      <div class="result" role="status" aria-live="polite"></div>
      <div class="hands">
        ${tea?tool('scoop',icon('tea')+'<span>舀一瓢水</span>',true)+tool('divide','分三盏',true):
          tool('hit',icon('audio')+'<span>击一次缶</span>',true)+
          tool('zhao','赵王')+tool('qin','秦王')}
      </div>
      <p class="explain">${tea?'器物为今人想象，三档演示水势变化。':'陶缶形制与音色均为模拟。'}</p>
      <div class="studio-nav">
        <button class="plain" data-review="${id}">${icon('journal')}回看故事</button>
        <button class="secondary" data-do="close">回到游境</button>
      </div>
    </div>
  </div>`
}

const boiling=['','水中央，几颗小泡初起','器壁边，小泡连成一圈','满锅水翻滚起浪']
type Callbacks={strike:(delay:number)=>Promise<void>;record:()=>boolean;atCounter:()=>boolean;book:TeaBook}
type Session={refresh?:()=>void;dispose:()=>void;pause:(value:boolean)=>void;selection?:()=>TeaNote|undefined}
export function practise(parent:HTMLElement,id:ObjectStudy,flat:boolean,cb:Callbacks):Session{
  const ctrl=new AbortController(),{signal}=ctrl
  const board=parent.querySelector<HTMLElement>('.studio')!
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
    const name=!tea?'击缶':!complete?'舀水':brew==='water'?'下茶':brew==='tea'?'止沸':'重煮'
    const label=(tea?'煮水器':'陶缶')+'，点按'+name+(tea?'':'，模拟音效')
    surface.setAttribute('aria-label',label)
    if(board.dataset.mode==='paper')hint.textContent='轻量示意图 · 点按'+name
    else if(board.dataset.mode==='3d')hint.innerHTML=icon('orbit')+(touch.matches?'拖动旋转':'拖动或按方向键旋转')+' · 点按'+name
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
    stamp.textContent=saved?'已记入行记':'仅本页有效'
    if(tea){
      paintWater()
      get('[data-tool=scoop] span').textContent='下茶，接着煮'
      tell('“'+studyQuotes.tea[0]+'” 这瓢水先留着，等会儿还有用。')
      label()
    }else tell('“'+studyQuotes.drum[1]+'” 两行并读，谁还会只记得赵王鼓瑟？')
  }
  function paintWater(){
    const heat=get('.heats')
    Array.from(heat.children).forEach((bar,i)=>bar.classList.toggle('lit',i<level))
    tool('cool').disabled=complete||level===1
    tool('heat').disabled=complete||level===3
    line.textContent=brew==='water'?boiling[level]:brew==='tea'?'茶汤翻涌，溅起细沫':'水势平了，浮沫未散'
    board.dataset.level=String(level)
    board.dataset.brew=brew
    const finish=get('.studio-nav [data-do]')
    tool('divide').hidden=brew!=='froth'
    tool('scoop').className=brew==='froth'?'secondary':'primary'
    const serve=brew==='froth'&&!flat&&cb.atCounter()
    finish.dataset.do=serve?'tea-host':'close'
    finish.textContent=serve?'近看奉茶':'回到游境'
    if(serve)get('.explain').textContent='茶寮主人与奉茶动作为游戏创作。'
    else get('.explain').textContent='器物为今人想象，三档演示水势变化。'
    viewer?.phase(level,brew)
    if(board.dataset.mode==='paper')paper.innerHTML=paperView(id,level,brew)
  }
  function heat(amount:number){
    level=Math.max(1,Math.min(3,level+amount))
    wrong=false
    paintWater()
    tell('按陆羽的煮茶法，此时该舀水了吗？')
  }
  function scoop(){
    if(complete){
      if(brew==='froth'){reset();return}
      const add=brew==='water'
      brew=add?'tea':'froth'
      level=add?3:1
      get('[data-tool=scoop] span').textContent=add?'倒回一瓢水止沸':'再煮一次'
      paintWater()
      if(!add)viewer?.act(true)
      tell(add?'茶下锅，汤面像奔涌的浪。还记得刚才留的那瓢水吗？':'“'+studyQuotes.tea[2]+'” 陆羽把茶汤上的沫饽称作“华”。')
      label();return
    }
    viewer?.act()
    if(level===2){success();return}
    wrong=true
    tell(level===1?'还早。泡如鱼眼，这是“一沸”。添火再看。':'迟了。“'+studyQuotes.tea[1]+'” 收火看看前一刻。')
  }
  function drawText(){
    const person=first==='qin'?'秦王':first==='zhao'?'赵王':'谁'
    const guest=first?(first==='qin'?'赵王':'秦王'):'谁'
    line.innerHTML=`<span class="${first?'filled':''}">${person}</span>为<span class="${complete||wrong?'filled':''}">${complete||wrong?guest:'谁'}</span>击缶`
    board.classList.toggle('writing',hit&&!complete)
    tool('hit').className=hit&&!complete?'secondary':'primary'
    for(const option of ['qin','zhao'])tool(option).className='primary'
    tool('qin').hidden=tool('zhao').hidden=!hit||complete
    tool('qin').disabled=first==='qin'&&!wrong
    tool('zhao').disabled=first==='zhao'&&!wrong
    get('[data-tool=hit] span').textContent=hit?'再击一次':'击一次缶'
  }
  function strike(){
    if(performance.now()<contact)return
    contact=performance.now()+510
    viewer?.act()
    const delay=viewer&&!matchMedia('(prefers-reduced-motion: reduce)').matches?.2:0
    void cb.strike(delay).catch(()=>{
      if(!signal.aborted)get('.explain').textContent='声音不可用，可继续记事。器形为模拟。'
    })
    if(!hit){
      hit=true
      drawText()
      tell('替赵国御史落笔。先选击缶的人。')
    }
  }
  function choose(name:string){
    if(complete||!hit)return
    if(wrong||!first){
      wrong=false;first=name
      tell('这一声缶响，是为谁而奏？')
    }else if(first!==name){
      if(first==='qin')success()
      else{
        wrong=true
        tell('两王的位置颠倒了。赵王鼓瑟，谁击缶？重新选一次。')
      }
    }
    drawText()
  }
  function reset(){
    complete=wrong=hit=false;first=''
    get('.credited').hidden=true
    brew='water';label()
    if(tea){
      get('[data-tool=scoop] span').textContent='舀一瓢水'
      heat(-3)
    }
    else{
      drawText()
      tell('轮到赵国御史记事。先敲一下陶缶。')
    }
  }
  function divide(){
    if(brew!=='froth'||!tea||table)return
    table=pourTea({
      board,signal,book:cb.book,getView:()=>viewer,atCounter:()=>!flat&&cb.atCounter(),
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
