import {Skiff,docks,otherPier,pierNames,type Pier} from './boat'
import {findPin,type Landmark} from './places'
import {type Progress} from './progress'
import {placeBeacon} from './beacons'
import {icon} from './icons'
import {type View} from './renderer'

const get=(id:string)=>document.getElementById(id)!
const board=get('board'),eye=document.querySelector<HTMLElement>('#footer [data-do=eyes]')!
const route=get('route'),act=get('act'),game=get('game'),bar=get('voyage')
const bell=findPin('bell')!
const tip=get('tips'),original=tip.innerHTML,stick=get('stick'),legText=get('leg')
export function updateBoard(pin:Landmark|undefined,docked:Pier){
  board.hidden=pin?.id!=='boat'&&pin?.id!=='canal'
  const label=pin?.id===docked?'登舟':'唤舟'
  if(!board.hidden&&board.dataset.label!==label){
    board.innerHTML=icon('boat')+'<span>'+label+'</span>'
    board.title=label+'看雪 B';board.dataset.label=label
  }
}
export function resetVoyage(){
  game.classList.remove('sailing')
  delete game.dataset.boat
  stick.setAttribute('aria-label','拖动摇杆行走')
  tip.innerHTML=original;bar.hidden=true;board.hidden=true
  act.removeAttribute('data-label');route.replaceChildren();route.hidden=true
  route.dataset.leg=''
}
export function toggleVoyage(v:Skiff,progress:Progress,guided=false){
  if(v.auto){v.stop();return}
  if(guided){v.sail('bell');return}
  const goal=v.landed?otherPier(v.landed):v.goal
  const ahead=(v.z+.05)*(goal==='canal'?1:-1)
  v.sail(!progress.has('bell')&&ahead>.11?'bell':goal)
}
export function waterHUD(v:Skiff,progress:Progress,nodes:HTMLButtonElement[],view?:View,guided=false,visiting=false){
  if(bar.hidden){
    game.classList.add('sailing');bar.hidden=false;board.hidden=false
    stick.setAttribute('aria-label','摇杆前后划行，左右掌舵')
    tip.innerHTML='<div class="keys"><kbd>W S</kbd> 前后划行 <span></span> <kbd>A D</kbd> 左右掌舵 <span></span> 拖动环看 <span></span> <kbd>V</kbd> 第一人称</div><div class="thumb">推摇杆行舟 · 拖动环看 · 点启航自动划</div>'
  }
  const state=v.passage?(v.passage.aboard?'boarding':'landing'):v.landed||v.auto&&'auto'||v.bell&&'bridge'||'afloat'
  if(game.dataset.boat!==state)game.dataset.boat=state
  const finish=v.landed&&v.landed!==v.start
  const actionName=finish?'上岸':v.auto?'停舟':v.bell&&(guided||!progress.has('bell'))?'听钟':guided?'去听钟':v.landed?'启航':'自动划'
  const label=v.landed?finish?'返航':'上岸':'调头'
  if(board.dataset.label!==label){
    board.dataset.label=label;board.title=label+' B'
    board.innerHTML=icon(label==='上岸'?'home':'replay')+'<span>'+label+'</span>'
  }
  if(eye.getAttribute('aria-pressed')!==String(v.eyes)||!eye.getAttribute('aria-label')?.includes('船')){
    eye.setAttribute('aria-pressed',String(v.eyes))
    eye.setAttribute('aria-label',v.eyes?'切回船上跟随视角':'切换船上第一人称')
  }
  if(!visiting&&act.dataset.label!==actionName){
    act.innerHTML=icon(actionName==='听钟'?'star':actionName==='上岸'?'home':actionName==='停舟'?'close':'boat')+
      `<span>${actionName}</span><kbd>E</kbd>`
    act.dataset.label=actionName
    act.classList.toggle('live',!v.auto)
    act.setAttribute('aria-label',actionName)
  }
  if(route.hidden===!!v.auto)route.hidden=!v.auto
  const leg=v.landed?pierNames[v.landed]+' · 已靠岸':v.bell?'听雨桥下':
    '距'+pierNames[v.goal]+' '+Math.ceil(Math.abs(v.z-docks[v.goal].z))+' m'
  if(legText.textContent!==leg)legText.textContent=leg
  const caption='划向'+(v.auto==='bell'?'听雨桥':pierNames[v.goal])+' · '+Math.ceil(v.remaining)+' m'
  if(v.auto&&route.dataset.leg!==caption){
    route.dataset.leg=caption;route.innerHTML=icon('boat')+caption+icon('close')
  }
  const near=v.bell&&!v.auto&&!visiting
  if(game.dataset.near!==(near?'bell':''))game.dataset.near=near?'bell':''
  for(const el of nodes){
    const hidden=el.dataset.pin!=='bell'||!near
    if(el.hidden!==hidden)el.hidden=hidden
    if(el.hidden||!view)continue
    const header=get('head'),w=game.clientWidth,h=game.clientHeight
    const margin=Math.max(9,header.offsetLeft-6)
    const top=header.offsetTop+header.offsetHeight+12
    const bounds={left:margin,right:w-margin,top,bottom:Math.max(top+95,h*.54)}
    placeBeacon(el,bell,v,view.project(bell.marker,5.24),true,bounds,[],h*.41)
  }
  return near?bell:undefined
}
export function pierFor(s:Landmark):Pier{
  return s.id==='canal'?'canal':'boat'
}
