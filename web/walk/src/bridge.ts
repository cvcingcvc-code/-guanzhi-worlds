import {type Land,findPin} from './places'
import {getTheme} from './themes'
import {ns,isRoute,isScene,target,contract,readingProfile,checkOffer,type Destination,type Offer,type RouteName} from './contract'
export {ns}
export type Command=Destination|{type:'present';offer:Offer}|{type:'pause'|'resume'}
export type Finished={type:'finished';id:RouteName}
export type Event={
  scene:Land; mode:'3d'|'map'; count:number; id?:string
  type:'ready'|'visit'|'stamp'|'complete'|'practice'|'route-complete'|'theme-complete'
}
type Wire={ns?:unknown;type?:unknown;scene?:unknown;mode?:unknown;count?:unknown;id?:unknown;offer?:unknown}
export function destination(msg:Wire):Command|undefined{
  if(msg.type==='pause'||msg.type==='resume')return {type:msg.type}
  if(msg.type==='present'){
    const check=checkOffer(msg.offer)
    if(check.ok)return {type:'present',offer:check.offer}
    return
  }
  return target(msg)
}

/** Reconstruct the public payload, never relay DOM state, the full save, input,
 * album entries, the current position, supplied message fields or query text. */
export function publicEvent(msg:Wire):Event|undefined{
  const {scene,type,id,mode,count}=msg
  if(!isScene(scene)||mode!=='map'&&mode!=='3d'||typeof count!=='number'||!Number.isInteger(count)||count<0||count>5)return
  if(type==='ready'||type==='complete')return {type,mode,scene,count}
  if(typeof id!=='string')return
  if((type==='visit'||type==='stamp'||type==='practice')&&findPin(id)?.land===scene){
    if(type==='practice'&&!['tea','catkin','drum'].includes(id))return
    return {type,mode,id,scene,count}
  }
  if(type==='theme-complete'&&getTheme(id))return {type,mode,id,scene,count}
  if(type==='route-complete'&&isRoute(id))return {type,mode,id,scene,count}
}

/** Same-origin parent only. With no explicit subscription the only response
 * to the host handshake is readiness, without any scene or collection data. */
export function connect(accept:(value:Command)=>void){
  if(parent===window||location.origin==='null')return (_e:Event)=>{}
  let connected=false,report=false,completion=false,ack=false,last:Event|undefined
  const stamps={river:new Set<string>(),snow:new Set<string>()}
  const practised=new Set<string>()
  const post=(data:Event|Finished|{type:'available'}|{type:'capabilities';contract:typeof contract;reading?:typeof readingProfile})=>parent.postMessage({ns,...data},location.origin)
  function ready(){
    if(!connected||!last)return
    if(report)post({...last,count:stamps[last.scene].size})
    else if(!ack){ack=true;post({type:'available'})}
  }
  window.addEventListener('message',e=>{
    const msg=e.data
    if(e.origin!==location.origin||e.source!==parent||!msg||msg.ns!==ns||typeof msg!=='object')return
    if(msg.type==='attach'&&typeof msg.events==='boolean'){
      connected=true;report=msg.events;ack=false
      completion=!report&&msg.completion===true
      if(!report){stamps.river.clear();stamps.snow.clear();practised.clear()}
      ready()
      return
    }
    if(msg.type==='describe'){
      post({type:'capabilities',contract,...(msg.reading===readingProfile?{reading:readingProfile}:{})})
      return
    }
    const cmd=destination(msg)
    if(cmd)accept(cmd)
  })
  return (event:Event)=>{
    const clean=publicEvent(event)
    if(!clean)return
    if(clean.type==='ready'){last=clean;ready();return}
    if(!report){
      if(completion&&clean.type==='route-complete'&&isRoute(clean.id))post({type:'finished',id:clean.id})
      return
    }
    const active=stamps[clean.scene]
    if(clean.type==='stamp'&&clean.id){if(active.has(clean.id))return;active.add(clean.id)}
    if(clean.type==='practice'&&clean.id){if(practised.has(clean.id))return;practised.add(clean.id)}
    if(clean.type==='complete'&&active.size!==5)return
    post({...clean,count:active.size})
  }
}
