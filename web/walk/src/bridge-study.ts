import {asks,questions,steps,titles,type Ask,type Hearing,type Side} from './bridge-note'
import {studyPress} from './study-press'
import type {ModelViewer} from './practice'

type Words=[string,string]
const sequence:Record<Side,Words[]>={
  below:[
    ['听见清道的呼声，桥下的人先躲了起来。','Hearing the road being cleared, a man takes cover under the bridge.'],
    ['等了好一会儿。他以为车队过去了，这才走出来。','He waits. Thinking the procession has passed, he steps out.'],
    ['一出来就看见车骑，他随即跑开。你会先问他什么？','He sees the procession and runs. What would you ask him first?']
  ],
  road:[
    ['文帝的车驾行到中渭桥。留意前面那段路。','Emperor Wen’s carriage approaches Zhongwei Bridge. Look ahead.'],
    ['有人从桥下走了出来，车驾还没过去。','A man steps out from below. The procession has not passed.'],
    ['马受了惊。文帝后来问，若换一匹马，自己会不会摔伤？','The horse shies. The emperor later asks what another horse might have done.']
  ]
}
const phases:Words[]=[['等候','Wait'],['走出','Step out'],['马惊','Startle']]
const still=(u:number)=>u<.34?0:u<.85?1:2
export type Angle={from?:Side}

// An independently labelled schematic works without Three.js or WebGL.
const diagram=`<svg viewBox="0 0 500 230" class="bridge-sketch" aria-hidden="true">
  <path d="M5 209H495M151 217H347M218 224h117" fill="none" stroke="#90c2ba" stroke-width="2"/>
  <path d="M13 110H487V204H360C348 101 154 101 141 204H13Z" fill="#879582"/>
  <g fill="none" stroke="#ead8a4" stroke-width="3">
    <path d="M13 108H487M21 87H476M23 82V108M61 82V108M440 82V108M476 82V108M131 204C150 88 347 88 371 204"/>
    <path d="M223 204h122v-16h20v-16h20v-16h20v-16h20v-16h20v-16"/>
  </g>
  <g class="bridge-cart" fill="#ca6243" stroke="#fcc772" stroke-width="2">
    <path d="M-163 -50h65v31h-65zM-164 -51l34-12 35 12Z"/>
    <path d="M-142 -48v24m26-24v24M-98-28H-46"/>
    <circle cx="-130" cy="-14" r="14" fill="#1f3e3b"/><circle cx="-130" cy="-14" r="5"/>
    <path fill="#da9e58" d="M-85 -30Q-70 -45 -43 -38L-26 -58L-20 -65L-19 -56L-2 -45L-6 -38L-21 -42L-28 -24L-16 -14L-23 -1H-28L-26 -13L-41 -21H-63L-74 -1H-81L-75 -23L-80 -31L-94 -13Q-92 -29 -85 -30Z"/>
  </g>
  <g class="bridge-man" fill="#efe4be" stroke="#123f40" stroke-width="2">
    <ellipse cy="1" rx="16" ry="3" fill="#284842"/><circle r="7" cy="-40"/><path d="M-5 -34L-12 -8H-5V0H0V-8H4L8 0H12L10 -8L6 -34Z"/>
  </g>
</svg>`
export function bridgeStudy(sheet:HTMLDialogElement,prep:HTMLElement,en:boolean,flat:boolean,
  previous:Hearing|undefined,back:()=>void,commit:(code:Hearing)=>void,start?:Side){
  const controller=new AbortController(),{signal}=controller
  const t=(a:string,b:string)=>en?b:a,idx=Number(en)
  prep.outerHTML=`<section class="court" lang="${en?'en':'zh-Hans'}" data-model="loading">
    <div class="bridge-art">
      <header><button data-court-back>‹ ${t('回故事','Story')}</button>
        <small>${t('中渭桥 · 情境演绎','Zhongwei Bridge · Imagined')}</small>
      </header>
      <h2 id="heading">${t('同一刻，两处看','One moment, two views')}</h2>
      <div class="bridge-box">${diagram}<canvas aria-hidden="true"></canvas></div>
      <small class="bridge-mode">${t('正搭起桥景…','Building the scene…')}</small>
    </div>
    <div class="bridge-desk">
      <div class="lamp-views">${(start==='road'?[...steps].reverse():steps).map(s=>`<button data-lamp="${s}" aria-pressed="false"><i aria-hidden="true"></i><b>${titles[s][idx]}</b><small></small></button>`).join('')}</div>
      <p class="bridge-account" aria-live="polite"></p>
      <div class="bridge-rail">
        <input type="range" aria-label="${t('回看经过','Replay the incident')}" min="0" max="100" value="0">
        <div>${phases.map((p,i)=>`<button data-moment="${i}">${p[idx]}</button>`).join('')}</div>
      </div>
      <button class="primary bridge-next"></button>
      <div class="bridge-decide" hidden>
        <h3>${t('你想带着哪一问读原文？','Which question would you take to the text?')}</h3>
        <div>${asks.map(k=>`<button data-ask-law="${k}" aria-pressed="false">${questions[k][idx]}</button>`).join('')}</div>
        <small role="status"></small>
        <button class="primary" data-file-law></button>
      </div>
    </div>
  </section>`
  const root=sheet.querySelector<HTMLElement>('.court')!
  const el=<T extends Element=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  const mode=el('.bridge-mode'),rail=el<HTMLInputElement>('input'),message=el('.bridge-account')
  const next=el<HTMLButtonElement>('.bridge-next'),decision=el('.bridge-decide')
  const save=el<HTMLButtonElement>('[data-file-law]'),notice=el('.bridge-decide small')
  const canvas=el<HTMLCanvasElement>('canvas'),cart=el<SVGGElement>('.bridge-cart'),man=el<SVGGElement>('.bridge-man')
  const own=()=>root.isConnected&&sheet.open&&!signal.aborted
  sheet.querySelector('.close')?.setAttribute('aria-label',t('关闭','Close'))
  const angle:Angle={},seen=new Set<Side>()
  let u=0,first:Side|undefined,ask:Ask|undefined,confirm=false,paused=false
  let model:ModelViewer|undefined
  const update=()=>{
    const {from}=angle,n=still(u),ready=seen.size===2&&u===1
    root.dataset.suggestion=start||''
    root.dataset.side=from||''
    root.dataset.moment=String(n)
    root.dataset.seen=String(seen.size)
    rail.value=String(Math.round(u*100))
    rail.setAttribute('aria-valuetext',phases[n][idx]+' '+rail.value+'%')
    for(const s of steps){
      const b=el('button[data-lamp='+s+']')
      b.setAttribute('aria-pressed',String(from===s))
      b.querySelector('small')!.textContent=seen.has(s)?t('已看','Seen'):from===s?t('看这里','Here'):t('点灯','Light')
    }
    message.textContent=from?sequence[from][n][idx]:
      start==='below'?t('从开渠的人想到桥下的人。先点桥下，也可以先看车上。','Follow the workers to another ordinary voice. Start below, or choose the carriage.'):
      start==='road'?t('不妨先从车上看桥。点亮一处，再换到另一边。','Try the view from the carriage. You can choose either light first.'):
      t('先点一盏灯。把经过拨到最后，再从另一边看。','Light one side. Move to the end, then switch views.')
    for(let i=0;i<3;i++)el('[data-moment="'+i+'"]').setAttribute('aria-pressed',String(i===n))
    next.hidden=ready
    next.disabled=!from
    next.textContent=!from?t('先选桥下或车上','Choose a view above'):
      u<.52?t('向前看 · 走出','Next · Step out'):u<1?t('再看 · 马惊','Next · Horse shies'):
      from==='below'?t('同一刻，换到车上','Switch to the carriage'):t('同一刻，换到桥下','Switch to the man')
    decision.hidden=!ready
    for(const k of asks)el('[data-ask-law='+k+']').setAttribute('aria-pressed',String(ask===k))
    save.disabled=!ask
    save.textContent=confirm?t('确认替换 · 读原文','Replace and read'):t('记下这一问 · 读《史记》','Keep my question and read')
    notice.textContent=confirm?t('将替换上次的看法，原文不会改变。','This replaces your previous note. The text stays unchanged.'):
      t('只在本机记下先看的位置和选中的问题。','Only the first view and question are kept on this device.')
    cart.setAttribute('transform','translate('+(187+Math.min(u,.84)*169)+' 105) rotate('+(-Math.max(0,u-.84)*25)+')')
    const step=Math.min(6,Math.max(0,(u-.52)/.41*6))
    const walk=Math.min(1,Math.max(0,(u-.2)/.32))
    man.setAttribute('transform','translate('+(242+91*walk+20*step)+' '+(203-16*Math.round(step))+')')
    model?.phase(u)
  }
  function advance(side:Side|undefined,x:number){
    if(paused||!own())return
    if(side&&first===undefined)first=side
    angle.from=side
    u=x;confirm=false
    if(side&&u===1)seen.add(side)
    update()
  }
  const choose=(side:Side)=>advance(side,u)
  const {press,cancel,blocked}=studyPress(root,signal)
  const on=(button:HTMLElement,fn:()=>void)=>press(button,()=>{if(!paused&&own())fn()})
  on(el('[data-court-back]'),back)
  for(const s of steps)on(el('[data-lamp='+s+']'),()=>choose(s))
  rail.addEventListener('input',()=>{
    if(blocked()){rail.value=String(Math.round(u*100));return}
    advance(angle.from,rail.valueAsNumber/100)
  },{signal})
  for(const [i,time] of [0,.52,1].entries())on(el('[data-moment="'+i+'"]'),()=>advance(angle.from,time))
  on(next,()=>{
    if(!angle.from)return
    if(u<1)advance(angle.from,u<.52?.52:1)
    else choose(angle.from==='below'?'road':'below')
    if(!decision.hidden){
      el('.bridge-decide button').focus({preventScroll:true})
      decision.scrollIntoView({block:'nearest'})
    }
  })
  for(const k of asks)on(el('[data-ask-law='+k+']'),()=>{
    ask=k;confirm=false;update()
    save.scrollIntoView({block:'nearest'})
  })
  on(save,()=>{
    if(!first||!ask||decision.hidden)return
    const code:Hearing=`${first}-${ask}`
    if(previous&&previous!==code&&!confirm){
      confirm=true;update()
      save.scrollIntoView({block:'nearest'})
      return
    }
    commit(code)
  })
  let drag:{id:number;x:number;y:number}|undefined
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||paused||e.button!==0||!model)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(e.pointerId)
  },{signal})
  canvas.addEventListener('pointermove',e=>{
    if(!drag||paused||blocked()||drag.id!==e.pointerId)return
    model?.aim((e.clientX-drag.x)*.007,(e.clientY-drag.y)*.003)
    drag.x=e.clientX;drag.y=e.clientY
  },{signal})
  canvas.addEventListener('lostpointercapture',()=>drag=undefined,{signal})
  function paper(){
    if(!own())return
    model?.dispose();model=undefined
    root.dataset.model='paper'
    mode.textContent=flat?t('纸上示意 · 构图为创作','Diagram · Imagined setting'):t('三维暂不可用 · 改看示意','3D unavailable · Diagram')
  }
  update()
  if(flat)paper()
  else void import('./bridge-model').then(({bridgeModel})=>{
    if(!own())return
    model=bridgeModel(canvas,signal,paper,angle)
    root.dataset.model='3d'
    mode.textContent=t('拖动转看 · 道具与行进为创作','Drag to turn · Imagined model and movement')
    update();if(paused)model.pause(true)
    // Revealing a question can stretch the stage without a viewport resize.
    const observer=new ResizeObserver(()=>{if(model&&own())model.act()})
    observer.observe(canvas)
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  }).catch(paper)
  return {
    pause(value:boolean){paused=value;drag=undefined;cancel();model?.pause(value)},
    dispose(){controller.abort();model?.dispose()}
  }
}
