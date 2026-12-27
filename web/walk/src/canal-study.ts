import {roles,who,jobs,sites,type Site,type Role,type Labour} from './canal-note'
import {clamp} from './places'
import {studyPress} from './study-press'
import type {ModelViewer} from './practice'

const timber=['board','beam','oar'] as const
export type Timber=typeof timber[number]
export type Bench={site:Site;fixed:Set<Timber>}
const pieces={board:['舷板','Sides'],beam:['横梁','Beams'],oar:['桨','Oar']}
const river='M23 141C140 146 150 36 248 99S394 187 475 59'
const paperCut=`<g fill="none" stroke="#efc98b" stroke-width="2">
  <path d="M22 31H478V200H22Z" stroke="#ae9369"/>
  <path d="M27 37H473V194H27Z" fill="#ece3ad" opacity=".13"/>
  <path d="M143 179H259M143 173H259M143 167H259M143 161H259M143 155H259M268 179H288V157H268Z"/>
  <path d="M294 80H347V57H294ZM282 57L319 39 361 57H282M369 78H401V58H369L385 49 401 58H369"/>
  <path d="M48 129V61H80L69 71 80 80H48M446 179V102H412L426 113 412 123H446" fill="#ae4328"/>
  <path d="${river}" stroke="#eacf89" stroke-width="32"/>
  <path d="${river}" stroke="#64402f" stroke-width="28"/>
  <path d="${river}" stroke-dasharray="8,10" stroke-width="1.9"/>
  <path d="${river}" pathLength="100" stroke="#59c5b1" stroke-width="27" data-fill/>
  <path d="${river}" pathLength="100" stroke="#baecdf" stroke-width="3" data-fill/>
</g>`
const paperShip=`<g stroke="#eec885" stroke-width="2.5" fill="#7c492e">
  <path d="M39 130Q244 185 461 130L411 188Q248 225 89 188Z" fill="#976738"/>
  <path d="M58 140L82 105M113 151L128 121M160 165L171 132M218 169L218 129M282 168L279 129M351 160L348 123M397 147L397 108M441 136L431 102"/>
  <g data-join="board"><path d="M31 123Q245 176 469 123L422 168Q242 218 78 168Z" fill="#893425"/><path d="M50 141Q245 196 450 141" fill="none"/></g>
  <g data-join="beam" fill="#bb7d43"><path d="M131 143L147 107H162L146 146ZM207 150L211 111H225L221 151ZM294 150L287 111H303L309 149ZM362 144L342 105H359L374 140Z"/></g>
  <g data-join="oar"><path d="M111 88L374 123" stroke-width="6"/><path d="M344 116L392 116L428 125L421 143L377 135L344 124Z" fill="#ae4328"/></g>
</g>`

export function canalStudy(sheet:HTMLDialogElement,prep:HTMLElement,en:boolean,flat:boolean,
  previous:Labour|undefined,back:()=>void,commit:(code:Labour)=>void,start?:Site){
  const controller=new AbortController(),{signal}=controller
  const t=(a:string,b:string)=>en?b:a,i=Number(en)
  const svg=(name:Site,group:string)=>`<svg class="works-sketch" data-plan="${name}" viewBox="0 0 500 230" aria-hidden="true">${group}</svg>`
  prep.outerHTML=`<section class="court canal-work" lang="${en?'en':'zh-Hans'}" data-model="loading" data-site="cut">
    <div class="bridge-art">
      <header><button data-canal-back>‹ ${t('回故事','Story')}</button>
        <small>${t('隋书 · 两道工序','Book of Sui · Two tasks')}</small></header>
      <h2 id="heading">${t('一渠，一舟','Canal and craft')}</h2>
      <div class="bridge-box">${svg('cut',paperCut)}${svg('ship',paperShip)}<canvas aria-hidden="true"></canvas></div>
      <small class="bridge-mode">${t('正在展开案上模型…','Preparing the model…')}</small>
    </div>
    <div class="bridge-desk">
      <div class="lamp-views">${(start==='ship'?[...sites].reverse():sites).map(s=>`<button data-job="${s}" aria-pressed="false"><i aria-hidden="true">${s==='ship'?'舟':'水'}</i><b>${jobs[s][i]}</b><small></small></button>`).join('')}</div>
      <p class="bridge-account" aria-live="polite"></p>
      <div class="bridge-rail" data-water>
        <input type="range" aria-label="${t('引水入渠','Fill the canal')}" min="0" max="100" value="0">
        <div><button data-drain>${t('重试','Reset')}</button><button data-flow>${t('引一段水','Add water')}</button></div>
      </div>
      <div class="bridge-rail" data-timbers hidden>
        <div>${timber.map(k=>`<button data-timber="${k}" aria-pressed="false">${pieces[k][i]}</button>`).join('')}</div>
      </div>
      <button class="primary" data-swap hidden></button>
      <div class="bridge-decide" hidden>
        <h3>${t('若写一句话，你想让谁入画？','Who would you include in your account?')}</h3>
        <div>${roles.map(r=>`<button data-people="${r}" aria-pressed="false">${who[r][i]}</button>`).join('')}</div>
        <small role="status"></small>
        <button class="primary" data-file-canal></button>
      </div>
    </div>
  </section>`
  const root=sheet.querySelector<HTMLElement>('.canal-work')!
  const el=<T extends Element=HTMLElement>(key:string)=>root.querySelector<T>(key)!
  const mode=el('.bridge-mode'),rail=el<HTMLInputElement>('input'),message=el('.bridge-account')
  const decision=el('.bridge-decide'),save=el<HTMLButtonElement>('[data-file-canal]'),notice=el('.bridge-decide small'),swap=el('[data-swap]')
  const canvas=el<HTMLCanvasElement>('canvas'),box=el('.bridge-box')
  const bench:Bench={site:start||'cut',fixed:new Set()}
  const own=()=>!signal.aborted&&root.isConnected
  let progress=0,first:Site|undefined,choice:Role|undefined,confirm=false,paused=false
  let model:(ModelViewer&{hit:(x:number,y:number)=>Timber|undefined})|undefined
  const update=()=>{
    const {site,fixed}=bench,water=site==='cut',full=progress===100,whole=fixed.size===3
    const ready=full&&whole
    root.dataset.suggestion=start||''
    root.dataset.site=site
    root.dataset.ready=String(ready)
    root.dataset.first=first||''
    for(const key of sites){
      const b=el('[data-job='+key+']')
      b.setAttribute('aria-pressed',String(key===site))
      b.querySelector('small')!.textContent=key==='cut'?progress+'%':fixed.size+' / 3'
    }
    message.textContent=water?
      full?t('板渚引河，水通于淮。为这条路出力的人，在书中留下了什么？','From Banzhu to the Huai. How are the diggers remembered?'):
      t('从左往右划，让水沿渠流过。也可分段引水。','Swipe right to fill the canal or use Add water.'):
      whole?t('船已合拢。为了这样一只船，要从哪里采木？','The pieces meet. Where did the timber come from?'):
      t('点选三样部件合舟。再点一次，可以拆开看。','Fit the three parts in any order. Tap again to take one off.')
    el('[data-water]').hidden=!water
    el('[data-timbers]').hidden=water
    el<HTMLButtonElement>('[data-flow]').disabled=full
    el<HTMLButtonElement>('[data-drain]').disabled=!progress
    rail.value=String(progress)
    rail.setAttribute('aria-valuetext',progress+'%')
    for(const path of root.querySelectorAll('[data-fill]'))path.setAttribute('stroke-dasharray',progress+' 101')
    for(const [j,k] of timber.entries()){
      const b=el('[data-timber='+k+']')
      b.setAttribute('aria-pressed',String(fixed.has(k)))
      b.textContent=(fixed.has(k)?'✓ ':'')+pieces[k][i]
      el('[data-join='+k+']').setAttribute('transform',fixed.has(k)?'translate(0 0)':[
        'translate(0 100) scale(1 .655)','translate(0 -51)','translate(0 -78)'
      ][j])
    }
    swap.hidden=ready||!(water?full:whole)
    swap.textContent=water?t('换一案 · 合舟','Next · Fit the boat'):t('换一案 · 引水','Next · Fill the canal')
    decision.hidden=!ready
    for(const r of roles)el('[data-people='+r+']').setAttribute('aria-pressed',String(choice===r))
    save.disabled=!choice
    save.textContent=confirm?t('确认替换 · 看原文','Replace and read'):t('记下选择 · 读《隋书》','Keep my choice and read')
    notice.textContent=confirm?t('将替换上次的看法，史料不变。','Replace your previous note. The text stays the same.'):
      t('只在本机记录先动手的一案与这次选择。','Only the first task and your choice are kept here.')
    mode.textContent=root.dataset.model==='3d'?
      water?t('教学模型 · 路线为示意','Teaching model · Schematic route'):t('拖动转看 · 舟型与装配为创作','Drag to turn · Imagined boat and assembly'):
      root.dataset.model==='paper'?(flat?t('纸上示意 · 今人设计','Diagram · Modern design'):t('三维暂不可用 · 纸上示意','3D unavailable · Diagram')):mode.textContent
    model?.phase(progress/100)
  }

  let drag:{id:number;x:number;y:number;start:number;offset:number;turning:boolean}|undefined
  function operate(){
    first??=bench.site;choice=undefined;confirm=false;update()
  }
  function flow(p:number){
    const next=clamp(Math.round(p),0,100)
    if(progress===next)return
    progress=next;operate()
  }
  function join(k:Timber){
    if(!bench.fixed.delete(k))bench.fixed.add(k)
    operate()
  }
  function view(site:Site){
    drag=undefined
    bench.site=site;confirm=false;update()
  }
  const {press,cancel,blocked}=studyPress(root,signal)
  const on=(s:string,fn:()=>void)=>press(el(s),()=>{if(!paused&&own())fn()})
  on('[data-canal-back]',back)
  for(const site of sites)on('[data-job='+site+']',()=>view(site))
  on('[data-swap]',()=>view(bench.site==='cut'?'ship':'cut'))
  on('[data-drain]',()=>flow(0))
  on('[data-flow]',()=>flow(progress+34))
  for(const k of timber)on('[data-timber='+k+']',()=>join(k))
  for(const r of roles)on('[data-people='+r+']',()=>{
    choice=r;confirm=false;update()
    save.scrollIntoView({block:'nearest'})
  })
  on('[data-file-canal]',()=>{
    if(!choice||!first||decision.hidden)return
    const code:Labour=`${first}-${choice}`
    if(previous&&previous!==code&&!confirm){
      confirm=true;update();save.scrollIntoView({block:'nearest'});return
    }
    commit(code)
  })
  rail.addEventListener('input',()=>{
    if(blocked()){rail.value=String(progress);return}
    if(!paused&&own())flow(rail.valueAsNumber)
  },{signal})
  box.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||paused||!own())return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:e.clientX,offset:progress,turning:false}
    box.setPointerCapture(e.pointerId)
  },{signal})
  function move(e:PointerEvent){
    if(!drag||drag.id!==e.pointerId||paused||!own())return
    if(blocked()){drag=undefined;return}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(bench.site==='cut'){
      flow(drag.offset+(e.clientX-drag.start)*100/Math.max(1,box.clientWidth*.636))
    }else if(drag.turning||Math.hypot(dx,dy)>5){
      drag.turning=true
      model?.aim(dx*.006,dy*.004)
      drag.x=e.clientX;drag.y=e.clientY
    }
  }
  box.addEventListener('pointermove',move,{signal})
  box.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id||paused||!own())return
    move(e)
    if(drag&&bench.site==='ship'&&!drag.turning&&model){
      const part=model.hit(e.clientX,e.clientY)
      if(part)join(part)
    }
    drag=undefined
  },{signal})
  box.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=undefined},{signal})
  function paper(){
    if(!own())return
    model?.dispose();model=undefined
    root.dataset.model='paper'
    update()
  }
  update()
  if(flat)paper()
  else void import('./canal-model').then(({canalModel})=>{
    if(!own())return
    model=canalModel(canvas,signal,paper,bench)
    root.dataset.model='3d'
    update();if(paused)model.pause(true)
    const observer=new ResizeObserver(()=>{if(model&&own())model.act()})
    observer.observe(canvas)
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  }).catch(paper)
  return {
    pause(value:boolean){paused=value;drag=undefined;cancel();model?.pause(value)},
    dispose(){controller.abort();model?.dispose()}
  }
}
