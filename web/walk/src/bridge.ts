import {type Land,findPin} from './places'
import {getTheme} from './themes'
import {routeId} from './route'
export const ns='guanzhi.walk.v1'
export type Command={type:'open';scene:Land}|{type:'walk'|'story'|'theme'|'route';id:string}|{type:'pause'|'resume'}
export type Event={
  scene:Land; mode:'3d'|'map'; count:number; id?:string
  type:'ready'|'visit'|'stamp'|'complete'|'practice'|'route-complete'|'theme-complete'
}
const land=(id:unknown):id is Land=>id==='river'||id==='snow'
type Wire={ns?:unknown;type?:unknown;scene?:unknown;mode?:unknown;count?:unknown;id?:unknown}
export function destination(msg:Wire):Command|undefined{
  const {type,id}=msg
  if(type==='open'&&land(msg.scene))return {type,scene:msg.scene}
  if(type==='pause'||type==='resume')return {type}
  if(typeof id!=='string')return
  if((type==='walk'||type==='story')&&findPin(id))return {type,id}
  if(type==='theme'&&getTheme(id))return {type,id}
  if(type==='route'&&id===routeId)return {type,id}
}

/** Reconstruct the public payload, never relay DOM state, the full save, input,
 * album entries, the current position, supplied message fields or query text. */
export function publicEvent(msg:Wire):Event|undefined{
  const {scene,type,id,mode,count}=msg
  if(!land(scene)||mode!=='map'&&mode!=='3d'||typeof count!=='number'||!Number.isInteger(count)||count<0||count>5)return
  if(type==='ready'||type==='complete')return {type,mode,scene,count}
  if(typeof id!=='string')return
  if((type==='visit'||type==='stamp'||type==='practice')&&findPin(id)?.land===scene){
    if(type==='practice'&&!['tea','catkin','drum'].includes(id))return
    return {type,mode,id,scene,count}
  }
  if(type==='theme-complete'&&getTheme(id))return {type,mode,id,scene,count}
  if(type==='route-complete'&&id===routeId)return {type,mode,id,scene,count}
}

/** Same-origin parent only. With no explicit subscription the only response
 * to the host handshake is readiness, without any scene or collection data. */
export function connect(accept:(value:Command)=>void){
  if(parent===window||location.origin==='null')return (_e:Event)=>{}
  let connected=false,report=false,last:Event|undefined
  const stamps={river:new Set<string>(),snow:new Set<string>()}
  const practised=new Set<string>()
  const post=(data:Event|{type:'available'})=>parent.postMessage({ns,...data},location.origin)
  function ready(){
    if(!connected||!last)return
    if(report)post({...last,count:stamps[last.scene].size})
    else post({type:'available'})
  }
  window.addEventListener('message',e=>{
    const msg=e.data
    if(e.origin!==location.origin||e.source!==parent||!msg||msg.ns!==ns||typeof msg!=='object')return
    if(msg.type==='attach'&&typeof msg.events==='boolean'){
      connected=true;report=msg.events
      if(!report){stamps.river.clear();stamps.snow.clear();practised.clear()}
      ready()
      return
    }
    const cmd=destination(msg)
    if(cmd)accept(cmd)
  })
  return (event:Event)=>{
    const clean=publicEvent(event)
    if(!clean)return
    if(clean.type==='ready'){last=clean;ready();return}
    if(!report)return
    const active=stamps[clean.scene]
    if(clean.type==='stamp'&&clean.id){if(active.has(clean.id))return;active.add(clean.id)}
    if(clean.type==='practice'&&clean.id){if(practised.has(clean.id))return;practised.add(clean.id)}
    if(clean.type==='complete'&&active.size!==5)return
    post({...clean,count:active.size})
  }
}
