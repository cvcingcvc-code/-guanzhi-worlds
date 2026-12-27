import type {PathActivity,PathControls} from './path-screen'
import type {PathMemory} from './path-memory'
import {chapters,place,previous,visits} from './family'
import type {Arrangement,familyModel} from './family-props'
import {icon} from './icons'

const tags=['雨册','梅册','舟册'],years=['一年','二年','三年']
export function familyTask(book:PathMemory,cb:PathControls,flat:boolean):PathActivity{
  const ctrl=new AbortController(),{signal}=ctrl
  const draft=book.draft!,lens=draft.lens!,i=book.index,site=visits(lens)[i]
  const row=chapters[site],box=site==='tea',send=site==='letter'
  const gap=(draft.picks.at(-1)??1)
  const state:Arrangement={lid:0,gift:-1,look:-1,order:gap===0?[1,2,0]:gap===1?[2,0,1]:[2,1,0],paired:false}
  const marker=send?'对方的书目缺哪一册？':box?'轻触书匣，或用下方滑杆揭开盖子。':'先选一片，再点另一片，互换位置。'
  const clue=send?'来目有'+tags.filter((_,n)=>n!==gap).join('、')+'。选出对方缺少的题签。':marker
  cb.display(`<article class="h-stage f-stage" data-page="activity" data-site="${site}" data-mode="loading">
    <div class="h-stage-art">
      <p>${'一二三'[i]} / ${place(site)}<span><i aria-hidden="true"> · </i>虚构借景</span></p>
      <button class="h-object" aria-label="${marker}拖动转动道具" disabled><canvas aria-hidden="true"></canvas><span hidden></span></button>
      <div class="h-motion">正在取出书具…</div>
    </div>
    <div class="h-body h-console">
      <h2 id="heading">${row.name}</h2>
      <p class="h-echo">${previous(lens,draft.picks)}</p>
      <p class="h-invite">${row.invitation}</p>
      <div class="h-tools">
        ${box?'<input type="range" id="f-lid" aria-label="推开匣盖" min="0" max="100" value="0"><button class="secondary" data-open>开匣</button>':
        '<div class="h-options f-tools">'+[0,1,2].map(n=>'<button data-token="'+n+'"></button>').join('')+'</div>'}
      </div>
      <p class="h-result" role="status"></p>
      <div class="h-decision" hidden>
        <h3>${row.question}</h3>
        <div class="h-options">${row.actions.map((s,j)=>`<button data-gift="${j}" aria-pressed="false">${s}</button>`).join('')}</div>
        <p class="h-note"></p>
      </div>
      <div class="h-actions">
        <button class="secondary" data-rest>暂停</button>
        <button class="primary" disabled data-seal>${icon('stamp')}写进家书 · 对读</button>
      </div>
    </div>
  </article>`)
  const root=document.querySelector<HTMLElement>('#sheet .f-stage')!
  const el=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
  const button=el<HTMLButtonElement>('.h-object'),canvas=el<HTMLCanvasElement>('canvas'),paper=el('.h-object span')
  const slider=root.querySelector<HTMLInputElement>('#f-lid')
  const tokenButtons=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-token]'))
  const choices=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-gift]'))
  const enter=el<HTMLButtonElement>('[data-seal]')
  let paused=false,ready=false,hint=clue
  let model:ReturnType<typeof familyModel>|undefined
  let drag:{id:number;x:number;y:number}|undefined,moved=false
  function update(){
    const light=!model
    const filled=box?state.lid>=99:send?state.paired:state.order.every((n,k)=>n===k)
    ready=filled
    root.dataset.ready=String(ready)
    root.dataset.look=String(state.look)
    if(!ready)state.gift=-1
    if(slider){
      slider.value=String(state.lid);el('[data-open]').textContent=ready?'合上':'开匣'
    }
    tokenButtons.forEach((b,n)=>{
      b.textContent=send?tags[n]:years[state.order[n]]
      b.setAttribute('aria-pressed',String(n===state.look))
      b.disabled=button.disabled
    })
    if(light){
      const words=box?(ready?tags:['家藏三册']):send?tags.map((s,n)=>!state.paired&&n===gap?'？':s):state.order.map(v=>years[v])
      paper.innerHTML='<div class="f-paper">'+words.map((v,k)=>'<b class="'+(k===state.look?'set':'')+'">'+v+'</b>').join('')+'</div>'
    }
    el('.h-motion').textContent=light?'轻量示意 · 当代练习':box?'轻触开合 · 拖动旋转':send?'轻触左页题签 · 拖动旋转':'点两片换位 · 拖动旋转'
    el('.h-result').textContent=ready?(box?'匣内三册，雨、梅、舟。留下哪一种约定？':send?'对上了，来目少的是'+tags[gap]+'。':'整理好了。即便后来的人不认识你，也能按次序找书。'):hint
    el('.h-decision').hidden=!ready
    for(const [j,b] of choices.entries())b.setAttribute('aria-pressed',String(j===state.gift))
    el('.h-note').textContent=state.gift<0?'':row.choice[state.gift]
    enter.disabled=!ready||state.gift<0
    model?.phase(box?state.lid/100:ready?1:0)
    model?.act()
  }
  function pick(n:number){
    if(paused||signal.aborted||button.disabled||n<0||n>2)return
    if(box)state.lid=ready?0:100
    else if(send){
      if(state.paired)return
      state.look=n;state.paired=n===gap
      hint=state.paired?'':'来目已有'+tags[n]+'。'+clue
    }else if(state.look<0){
      state.look=n;hint='选了“'+years[state.order[n]]+'”。再点一片交换位置。'
    }else{
      const a=state.look
      ;[state.order[n],state.order[a]]=[state.order[a],state.order[n]]
      hint=a===n?marker:'现在按 '+state.order.map(v=>years[v]).join('、')+' 排列。把较早的放在左边。'
      state.look=-1
    }
    update()
  }
  function lost(){
    if(signal.aborted)return
    model?.dispose();model=undefined
    root.dataset.mode='paper'
    button.disabled=false;canvas.hidden=true;paper.hidden=false
    button.setAttribute('aria-label',box?'轻触开合书匣':'题签示意，使用下方文字按钮选择')
    update()
  }
  el('[data-rest]').addEventListener('click',()=>{if(!paused)cb.leave()},{signal})
  enter.addEventListener('click',()=>{if(!paused&&ready&&state.gift>=0)cb.choose(state.gift,!model)},{signal})
  slider?.addEventListener('input',()=>{
    if(!paused&&!button.disabled){state.lid=slider.valueAsNumber;update()}
  },{signal})
  root.querySelector('[data-open]')?.addEventListener('click',()=>pick(0),{signal})
  tokenButtons.forEach((b,n)=>b.addEventListener('click',()=>pick(n),{signal}))
  choices.forEach((b,n)=>b.addEventListener('click',()=>{
    if(paused||!ready)return
    state.gift=n;update()
  },{signal}))
  button.addEventListener('pointerdown',e=>{
    if(paused||drag||e.button!==0)return
    moved=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    button.setPointerCapture(e.pointerId)
  },{signal})
  button.addEventListener('pointermove',e=>{
    if(paused||drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!moved&&Math.hypot(dx,dy)<6)return
    moved=true;drag.x=e.clientX;drag.y=e.clientY;model?.aim(dx*.012,dy*.008)
  },{signal})
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)button.addEventListener(type,e=>{
    if(drag?.id===e.pointerId)drag=undefined
  },{signal})
  button.addEventListener('click',e=>{
    if(paused||moved&&e.detail>0)return
    if(box){pick(0);return}
    const which=model?.hit(e.clientX,e.clientY)
    if(which!==undefined)pick(which)
    else if(!ready){hint=clue+' 也可用下方文字按钮。';update()}
  },{signal})
  button.addEventListener('keydown',e=>{
    if(!e.key.startsWith('Arrow')||paused||!model)return
    e.preventDefault()
    model.aim(e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0,e.key==='ArrowDown'?.1:e.key==='ArrowUp'?-.1:0)
  },{signal})
  async function start(){
    if(flat){lost();return}
    try{
      const {familyModel}=await import('./family-props')
      if(signal.aborted)return
      model=familyModel(canvas,signal,lost,site,state,gap)
      root.dataset.mode='3d'
      button.disabled=false
      if(paused)model.pause(true)
      update()
    }catch{lost()}
  }
  void start()
  return {
    dispose(){ctrl.abort();model?.dispose()},
    pause(value){paused=value;if(value){drag=undefined;moved=true}model?.pause(value)}
  }
}
