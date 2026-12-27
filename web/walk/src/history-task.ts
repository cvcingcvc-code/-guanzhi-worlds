import {records} from './histories'
import {paperView} from './paper'
import {passages} from './petition'
import {icon} from './icons'
import type {ModelViewer} from './practice'

type Callbacks={
  display:(html:string)=>void
  choose:(pick:number,paper:boolean)=>void
  leave:()=>void;sound:(delay:number)=>Promise<void>
}
// Text and keyboard controls stay available with the same decisions if a
// secondary WebGL context is unavailable. Only the scene is substituted.
export function activity(i:number,picks:readonly number[],flat:boolean,cb:Callbacks,signal:AbortSignal){
  const row=records[i],label=['点按击缶，拖动转动陶缶','点按翻至下一段，拖动调整书卷角度','点按移入一户，拖动调整筹盘角度'][i]
  const cue=i===0?'':i===1?['你先记下了瑟声。这一回，谁在说话？','你先记下了缶声。这一回，谁在说话？','渑池的两行都留下了。这封上书只许摘一段。'][picks[0]]:
    ['上一页，你先看见了缇萦的家。这一页，把目光放到十户人家。','上一页，你留下了改过的可能。这一页，你想留下谁的日后？','上一页，你记下了一个人的代价。这一页，要衡量十户的分量。'][picks[1]]
  cb.display(`<article class="h-stage" data-page="activity" data-site="${i}" data-mode="loading">
    <div class="h-stage-art">
      <p>${'一二三'[i]} / ${row.where}<span><i aria-hidden="true"> · </i>虚构借景</span></p>
      <button class="h-object" aria-label="${label}" disabled><canvas aria-hidden="true"></canvas><span hidden></span></button>
      <div class="h-motion">正在取出器物…</div>
    </div>
    <div class="h-body h-console">
      <p class="eyebrow"><span></span>三站手记　/　第${'一二三'[i]}站</p>
      <h2 id="heading">${row.name}</h2>
      ${cue?`<p class="h-echo">${cue}</p>`:''}
      <p class="h-invite">${row.invite}</p>
      <div class="h-tools">
        ${i===0?'':`<input type="range" aria-label="${i===1?'展读上书':'家产筹码'}" min="0" max="${i===1?2:10}" step="1" value="0">`}
        <button class="secondary" data-play>${['击一次缶','展读下一段','移入一户'][i]}</button>
      </div>
      <p class="h-result" role="status"></p>
      <div class="h-decision" hidden>
        <h3>${row.question}</h3>
        <div class="h-options">${row.choices.map((label,n)=>`<button data-voice="${n}" aria-pressed="false">${label}</button>`).join('')}</div>
        <p class="h-note"></p>
      </div>
      <div class="h-actions"><button class="secondary" data-rest>暂停</button><button class="primary" data-ink disabled>${icon('stamp')}落笔与对读</button></div>
    </div>
  </article>`)
  const root=document.querySelector<HTMLElement>('#sheet .h-stage')!
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!
  const object=get<HTMLButtonElement>('.h-object'),canvas=get<HTMLCanvasElement>('canvas'),paper=get('.h-object span')
  const slider=root.querySelector<HTMLInputElement>('input')
  const result=get('.h-result'),note=get('.h-note'),play=get<HTMLButtonElement>('[data-play]')
  const ink=get<HTMLButtonElement>('[data-ink]')
  const decisions=get('.h-decision')
  let paused=false,selected=-1,motion:ModelViewer|undefined,level=0,ready=false,touched=1
  function text(){
    if(i===0)return level?'缶声已落。瑟声在先，缶声在后。':root.dataset.mode==='paper'?'点图上的缶，或按下“击一次缶”。':'转一转缶身，再点陶缶或按下“击一次缶”。'
    if(i===1)return passages[level].text
    return level===10?'筹码齐了。十户中等人家的家产，只作书中比喻。':`${level} / 10 户　·　拖动筹尺，让十户都上盘。`
  }
  function sketch(){
    if(i===0)paper.innerHTML=paperView('drum',1,'water')
    else if(i===1)paper.innerHTML=`<b class="h-paper">${passages[level].label}<span>上书第 ${level+1} 段 / 3</span></b>`
    else paper.innerHTML=`<b class="h-count">${Array.from({length:10},(_,n)=>`<i class="${n<level?'on':''}">${icon('home')}</i>`).join('')}</b>`
  }
  function update(){
    root.dataset.level=String(level)
    if(slider)slider.value=String(level)
    if(i===0){ready=level>0;play.textContent=ready?'再听一次':'击一次缶'}
    else if(i===1){
      touched|=1<<level
      ready=touched===7
      play.textContent=!ready&&touched===5?'补读“改过”':level===2?'回到卷首':'展读下一段'
    }else{
      ready=level===10
      play.textContent=ready?'重新比算':'移入一户'
    }
    if(i!==0)motion?.phase(level)
    if(root.dataset.mode==='paper')sketch()
    result.textContent=text()
    root.dataset.ready=String(ready)
    decisions.hidden=!ready
    if(!ready)selected=-1
    ink.disabled=selected<0
    for(const b of root.querySelectorAll<HTMLButtonElement>('[data-voice]'))b.setAttribute('aria-pressed',String(selected===Number(b.dataset.voice)))
    note.textContent=selected<0?'':row.captions[selected]
    if(i===1){
      const next=touched===5?'尚未读到“改过”':ready?'三段已读':'上书节录'
      get('.h-motion').textContent=(root.dataset.mode==='paper'?'轻量示意':'可转书卷')+' · '+(level+1)+' / 3　'+passages[level].label+' · '+next
    }
  }
  function fallback(){
    if(signal.aborted)return
    motion?.dispose();motion=undefined
    root.dataset.mode='paper'
    canvas.hidden=true
    paper.hidden=false;object.disabled=false
    get('.h-motion').textContent='轻量示意 · '+label.split('，')[0]
    update()
  }
  function step(){
    if(paused||signal.aborted||object.disabled)return
    if(i===0){
      motion?.act()
      level=1
      void cb.sound(.08).catch(()=>{})
    }else if(i===1&&touched===5)level=1
    else level=(level+1)%(i===1?3:11)
    update()
  }
  play.disabled=true
  play.addEventListener('click',step,{signal})
  slider?.addEventListener('input',()=>{
    if(paused||object.disabled)return
    level=slider.valueAsNumber
    update()
  },{signal})
  get('[data-rest]').addEventListener('click',()=>{if(!paused)cb.leave()},{signal})
  root.querySelectorAll<HTMLButtonElement>('[data-voice]').forEach((b,n)=>b.addEventListener('click',()=>{
    if(paused||!ready)return
    selected=n
    if(i===1)level=n
    else if(i===0)motion?.aim([-.42,.42,0][n],0)
    update()
  },{signal}))
  ink.addEventListener('click',()=>{
    if(!paused&&ready&&selected>=0&&!signal.aborted)cb.choose(selected,root.dataset.mode!=='3d')
  },{signal})
  let drag:{id:number;x:number;y:number}|undefined,moved=false
  object.addEventListener('pointerdown',event=>{
    if(paused||drag||event.button!==0)return
    moved=false;drag={id:event.pointerId,x:event.clientX,y:event.clientY}
    object.setPointerCapture(event.pointerId)
  },{signal})
  object.addEventListener('pointermove',e=>{
    if(paused||drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!moved&&Math.hypot(dx,dy)<6)return
    moved=true
    motion?.aim(dx*.012,dy*.008)
    drag.x=e.clientX;drag.y=e.clientY
  },{signal})
  const end=(e:PointerEvent)=>{if(drag?.id===e.pointerId)drag=undefined}
  for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const)object.addEventListener(ev,end,{signal})
  object.addEventListener('click',e=>{if(!moved||e.detail===0)step()},{signal})
  object.addEventListener('keydown',e=>{
    if(paused||!motion||!e.key.startsWith('Arrow'))return
    e.preventDefault()
    motion.aim(e.key==='ArrowLeft'?-.14:e.key==='ArrowRight'?.14:0,e.key==='ArrowDown'?.11:e.key==='ArrowUp'?-.11:0)
  },{signal})
  signal.addEventListener('abort',()=>motion?.dispose(),{once:true})
  async function start(){
    if(flat){fallback();play.disabled=false;return}
    try{
      if(i===0){
        const {specimen}=await import('./specimen')
        if(signal.aborted)return
        motion=specimen(canvas,'drum',signal,fallback)
      }else{
        const {diorama}=await import('./history-models')
        if(signal.aborted)return
        motion=diorama(canvas,i===1?'scroll':'account',signal,fallback)
      }
      if(paused)motion.pause(true)
      root.dataset.mode='3d'
      get('.h-motion').textContent='拖动旋转 · '+label.split('，')[0]
      object.disabled=false
      update()
    }catch{fallback()}
    finally{play.disabled=false}
  }
  void start()
  return {pause(v:boolean){paused=v;if(v){drag=undefined;moved=true}motion?.pause(v)}}
}
