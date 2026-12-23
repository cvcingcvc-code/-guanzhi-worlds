import {mountWalk} from './embed'
const status=document.querySelector('#status')!,pause=document.querySelector('#pause')!
let paused=false
const game=mountWalk(document.querySelector('#host')!,{onEvent:event=>{
  const label=event.scene==='river'?'烟雨江南':'雪落京华'
  status.textContent=label+' · '+(event.mode==='3d'?'三维游境':'游览图')+' · 已集 '+event.count+' 印'+
    (event.type==='practice'?' · '+(event.id==='tea'?'已辨二沸':event.id==='catkin'?'已题新雪':'已记缶声'):'')
}})
function toggle(on:boolean){
  paused=on
  pause.textContent=paused?'继续':'暂停'
  if(paused)game.pause()
  else game.resume()
}
for(const land of ['river','snow'] as const){
  document.querySelector('#'+land)!.addEventListener('click',()=>{toggle(false);game.open(land)})
}
for(const id of ['tea','catkin']){
  document.querySelector('#'+id)!.addEventListener('click',()=>{toggle(false);game.walk(id)})
}
pause.addEventListener('click',()=>toggle(!paused))
window.addEventListener('pagehide',e=>{if(!e.persisted)game.destroy()})
