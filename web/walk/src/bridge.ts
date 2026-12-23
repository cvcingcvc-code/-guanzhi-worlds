import {type Land,findPin} from './places'
const ns='guanzhi.walk.v1'
type Command={type:'open';scene:Land}|{type:'walk';id:string}|{type:'pause'|'resume'}
type Event={
  scene:Land; mode:'3d'|'map'; count:number; id?:string
  type:'ready'|'visit'|'stamp'|'complete'|'practice'
}
/** Only a same-origin parent may control movement or observe completion. */
export function connect(accept:(value:Command)=>void){
  if(parent===window||location.origin==='null')return (_e:Event)=>{}
  window.addEventListener('message',e=>{
    const msg=e.data
    if(e.origin!==location.origin||e.source!==parent||!msg||msg.ns!==ns)return
    if(msg.type==='open'&&['river','snow'].includes(msg.scene))accept({type:'open',scene:msg.scene})
    if(msg.type==='walk'&&findPin(msg.id))accept({type:'walk',id:msg.id})
    if(msg.type==='pause'||msg.type==='resume')accept({type:msg.type})
  })
  return (event:Event)=>parent.postMessage({ns,...event},location.origin)
}
export type {Event,Command}
