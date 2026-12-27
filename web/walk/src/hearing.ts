import {trails,comparison,type Trail} from './poem-trail'
import {Listening,nameplates,reaches,isReach,reachText,paperMarks,type WakeMarks,type Reach} from './echo-bank'
import {inkRiver} from './echo-paper'
import {icon} from './icons'
import type {Skiff} from './boat'
import type {CourtyardSound} from './sound'
import type {View} from './renderer'

type Actions={back:()=>void;trail?:Trail;keep:(reach:Reach,audible:boolean,from?:Reach)=>void}

export const soundscape=`<section id="ear" data-view="waiting">
  <div id="echo-print"></div>
  <header>
    <small>听雨桥 · <span id="echo-source">正在看向水面…</span></small>
    <h2 id="heading">一声钟，你想留在哪儿？</h2>
  </header>
  <div id="echo-marks" role="group" aria-label="水上听位" hidden>
    ${reaches.map(k=>`<button data-hear="${k}" aria-pressed="false">
      <span>${reachText[k].tag}</span><i aria-hidden="true"></i></button>`).join('')}
  </div>
  <div id="echo-foot">
    <p role="status" aria-live="polite" aria-atomic="true"><small></small><span></span></p>
    <div>
      <button data-back>回读诗句</button>
      <button data-sound aria-pressed="false">${icon('mute')}开钟声</button>
      <button data-keep disabled>留下听位</button>
    </div>
  </div>
</section>`

// Nothing in this temporary comparison is written until the player
// explicitly keeps one position. It never claims a stamp or moves a boat.
export function audition(sheet:HTMLDialogElement,trip:Skiff,view:View|undefined,audio:CourtyardSound,actions:Actions){
  const ctrl=new AbortController(),{signal}=ctrl
  const root=sheet.querySelector<HTMLElement>('#ear')!
  const points=root.querySelector<HTMLElement>('#echo-marks')!
  const label=root.querySelector<HTMLElement>('#echo-source')!
  const status=root.querySelector<HTMLElement>('#echo-foot p span')!
  const count=root.querySelector<HTMLElement>('#echo-foot p small')!
  const sound=root.querySelector<HTMLButtonElement>('[data-sound]')!
  const keep=root.querySelector<HTMLButtonElement>('[data-keep]')!
  const buttons=reaches.map(k=>points.querySelector<HTMLButtonElement>(`[data-hear="${k}"]`)!)
  const task=actions.trail&&trails[actions.trail]
  const reading=new Listening(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let surface:ReturnType<View['soundView']>|undefined
  let paused=false,audible=false,blocked=false,serial=0,sounded=0
  let frame=0,start=-Infinity,last=-Infinity

  function position(marks:WakeMarks){
    const delta=nameplates(marks,root.clientWidth)
    if(root.dataset.view==='paper')root.querySelector('#echo-print')!.innerHTML=inkRiver(root.clientWidth,root.clientHeight)
    for(const [i,key] of reaches.entries()){
      const {x,y}=marks[key]
      const dx=delta[key],h=window.innerHeight>520?19:15
      buttons[i].style.left=`calc(${x*100}% + ${dx}px)`
      buttons[i].style.setProperty('--to-water',-dx+'px')
      buttons[i].style.setProperty('--lean',Math.atan2(-dx,h)+'rad')
      buttons[i].style.top=(y*100)+'%'
    }
    points.hidden=false
  }
  function paper(){
    surface?.dispose();surface=undefined
    root.dataset.view='paper'
    label.textContent=view?'画幅示意 · 三维暂歇':'游览图 · 水纹示意'
    position(paperMarks)
  }
  function request(){
    if(!frame&&surface&&!paused&&!signal.aborted)frame=requestAnimationFrame(paint)
  }
  function paint(now:number){
    frame=0
    if(signal.aborted||paused||!surface)return
    const elapsed=Math.max(0,(now-start)/1000)
    const still=reduced.matches||elapsed>=2.79||!reading.focus
    if(!still&&now-last<40){request();return}
    try{
      const marks=surface.render({focus:reading.focus,seconds:elapsed,still})
      if(!marks){request();return}
      if(root.dataset.view!=='river'){
        root.dataset.view='river'
        label.textContent='三维借景 · 模拟音效'
      }
      if(points.hidden||marks!==lastMarks)position(marks)
      lastMarks=marks
      last=now
      if(!still)request()
    }catch{paper()}
  }
  let lastMarks:WakeMarks|undefined
  // The 3D module and its shader are not requested by a map session.
  if(!view)paper()
  else void import('./echo-lens').then(({listeningLens})=>{
    if(signal.aborted)return
    const lens=listeningLens(trip)
    try{surface=view.soundView(lens)}
    catch{lens.dispose();paper();return}
    request()
  }).catch(()=>{if(!signal.aborted)paper()})

  function update(){
    const {focus,kept,visited}=reading
    for(const [i,k] of reaches.entries()){
      const b=buttons[i]
      b.toggleAttribute('data-seen',visited.has(k))
      b.setAttribute('aria-label',reachText[k].tag+(visited.has(k)?'，已看':''))
      b.setAttribute('aria-pressed',String(focus===k))
    }
    count.textContent=focus?visited.size+' / 3':''
    const aim=task&&(focus===task.next?task.first:task.next)
    status.textContent=task&&aim?(!focus?task.start:
      reading.previous?comparison(reading.previous,focus)+'，留在'+reachText[focus].tag+'？':
      reachText[focus].sense+' 再试'+reachText[aim].tag+'。'):
      focus?reachText[focus].sense+(kept?'':' 再选一处。'):'点两处水纹，比较钟声远近。可静看。'
    keep.textContent=kept?'留下 · '+reachText[kept].tag:'留下听位'
    keep.disabled=!kept
    sound.setAttribute('aria-pressed',String(audible))
    sound.disabled=blocked
    sound.innerHTML=icon(audible?'audio':'mute')+(blocked?'仅静看':audible?'关钟声':'开钟声')
    sound.title=blocked?'当前设备暂时无法播放，静看也可记录。':'模拟音效 · 仅本次比较'
  }
  function replay(){
    const at=reading.focus
    if(!at)return
    const attempt=++serial
    start=performance.now();last=-Infinity
    request()
    sounded=0
    if(audible)void audio.listenAt(at,((lastMarks??paperMarks)[at].x-.5)*2).then(()=>{
      if(!signal.aborted&&serial===attempt)sounded=attempt
    }).catch(()=>{
      if(signal.aborted||serial!==attempt)return
      audio.hush();blocked=true;audible=false;update()
      status.textContent='钟声暂不可用，静看也可留下听位。'
    })
  }
  points.addEventListener('click',event=>{
    if(paused||!(event.target instanceof Element))return
    const key=event.target.closest<HTMLButtonElement>('[data-hear]')?.dataset.hear
    if(!isReach(key)||!reading.pick(key))return
    update();replay()
  },{signal})
  sound.addEventListener('click',()=>{
    if(paused||blocked)return
    audible=!audible
    update()
    if(audible)replay()
    else{serial++;audio.hush()}
  },{signal})
  keep.addEventListener('click',()=>{
    if(!paused&&reading.kept)actions.keep(reading.kept,audible&&sounded===serial,reading.previous)
  },{signal})
  root.querySelector('[data-back]')!.addEventListener('click',()=>{if(!paused)actions.back()},{signal})
  window.addEventListener('resize',()=>{lastMarks=undefined;if(root.dataset.view==='paper')position(paperMarks);else request()},{signal})
  reduced.addEventListener('change',request,{signal})
  update()
  return {
    dispose(){
      ctrl.abort();cancelAnimationFrame(frame);serial++;audio.hush();surface?.dispose()
    },
    pause(p:boolean){
      paused=p
      if(p){cancelAnimationFrame(frame);frame=0;serial++;audio.hush()}
      else request()
    }
  }
}
