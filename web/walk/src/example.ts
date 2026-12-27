import {mountWalk} from './embed'
import {prepareVisit} from './host-plan'
import {allPins} from './places'
import {stories} from './stories'
import {themes,getTheme} from './themes'

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const status=el('status'),pause=el('pause'),dialog=el<HTMLDialogElement>('chooser')
const topic=el<HTMLSelectElement>('topic'),story=el<HTMLSelectElement>('story'),report=el<HTMLInputElement>('report')
const only=el<HTMLInputElement>('complete-only')
const plan=el<HTMLDialogElement>('tailoring')
const routes={'snow-bell':'雪夜与诗',history:'记录历史',family:'致后来人'}
const mobile=matchMedia('(max-width:1039px),(max-height:680px)')
let paused=false,approved=false,minimal=false
// Consent belongs to this document only, including after form restoration.
only.checked=report.checked=false
const game=mountWalk(el('host'),{
  url:new URLSearchParams(location.search).get('mode')==='map'?'./index.html?mode=map':'./index.html',
  report:false,discoverReadings:true,
  onComplete:id=>{if(minimal)status.textContent='已完成 · '+routes[id]},
  onEvent:event=>{
    const label=event.scene==='river'?'烟雨江南':'雪落京华'
    const outcome=event.type==='practice'?(event.id==='tea'?'已辨二沸':event.id==='catkin'?'已题新雪':'已记缶声'):
      event.type==='theme-complete'?'已读两篇':event.type==='route-complete'?'三站已走完':''
    status.textContent=label+' · '+(event.mode==='3d'?'三维游境':'游览图')+' · 已集 '+event.count+' 印'+
      (outcome?' · '+outcome:'')
  }
})
only.onchange=()=>{
  minimal=only.checked
  approved=report.checked=false
  status.textContent=minimal?'仅提示本次完成的旅程':'本页进度显示已关闭'
  game.setCompletionReporting(minimal)
}
report.onchange=()=>{
  minimal=only.checked=false
  approved=report.checked
  status.textContent=report.checked?'从现在开始记录进度':'本页进度显示已关闭'
  game.setReporting(report.checked)
}
function syncPlayback(){
  if(paused||dialog.open||plan.open)game.pause()
  else game.resume()
  pause.textContent=paused?'继续':'暂停'
  pause.setAttribute('aria-pressed',String(paused))
  el('veil').hidden=!paused
}
function enter(run:()=>boolean){
  if(dialog.open)dialog.close()
  paused=false
  syncPlayback()
  if(run())game.frame.focus({preventScroll:true})
}
function arrange(){
  if(dialog.open)dialog.close()
  const container=mobile.matches?dialog:el('side')
  container.append(el('guide'))
}
arrange()
mobile.addEventListener('change',arrange)
el('choose').onclick=()=>{
  dialog.showModal()
  dialog.scrollTop=0
  syncPlayback()
}
el('back').onclick=()=>dialog.close()
dialog.onclose=syncPlayback
pause.onclick=()=>{paused=!paused;syncPlayback()}
el('continue').onclick=()=>{paused=false;syncPlayback();game.frame.focus({preventScroll:true})}

for(const t of themes)topic.add(new Option(t.title,t.id))
for(const p of allPins)story.add(new Option(stories[p.id].title+' · '+p.name,p.id))
const describe=()=>{el('question').textContent=getTheme(topic.value)?.cue||''}
topic.onchange=describe
describe()
el('open-theme').onclick=()=>enter(()=>game.theme(topic.value))
el('open-story').onclick=()=>enter(()=>game.story(story.value))
for(const id of ['snow-bell','quick-route'])el(id).onclick=()=>enter(()=>game.route())
for(const land of ['river','snow'] as const)el(land).onclick=()=>enter(()=>game.open(land))
for(const id of ['tea','catkin'])el(id).onclick=()=>enter(()=>game.walk(id))
for(const id of ['history','family'])el(id).onclick=()=>enter(()=>game.route(id))
prepareVisit(game,{
  show(){
    if(dialog.open)dialog.close()
    plan.showModal();plan.scrollTop=0;syncPlayback()
  },
  start(){
    plan.close()
    enter(()=>true)
  }
})
plan.onclose=syncPlayback
function clearConsent(){
  minimal=only.checked=false
  approved=report.checked=false
  game.setReporting(false)
  status.textContent='本页进度显示已关闭'
}
window.addEventListener('pagehide',e=>{
  if(e.persisted)clearConsent()
  else game.destroy()
})
window.addEventListener('pageshow',e=>{
  if(e.persisted)clearConsent()
  else {report.checked=approved;only.checked=minimal}
})
