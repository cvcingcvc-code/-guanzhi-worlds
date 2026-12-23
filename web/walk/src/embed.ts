import {destination,publicEvent,ns,type Event,type Command} from './bridge'
import type {Land} from './places'

type Settings={
  url?:string; scene?:Land; stop?:string; story?:string; theme?:string; route?:string
  onEvent?:(event:Event)=>void
  /** Enable only after the player consents. An event listener alone
   * never enables reporting. May instead be enabled with setReporting. */
  report?:boolean
}
/** Mount an independent player. Only a same-origin parent that has explicitly
 * registered an event receiver can opt in to this session's minimal progress. */
export function mountWalk(host:HTMLElement,settings:Settings={}){
  const url=new URL(settings.url||'./index.html',import.meta.url)
  if(!['https:','http:'].includes(url.protocol))throw Error('Use HTTP(S) hosting')
  if(settings.scene&&destination({type:'open',scene:settings.scene}))url.searchParams.set('scene',settings.scene)
  for(const [key,type] of [['route','route'],['theme','theme'],['story','story'],['stop','walk']] as const){
    const id=settings[key]
    if(id===undefined)continue
    if(!destination({type,id}))throw Error('Unknown walk destination')
    for(const k of ['stop','story','theme','route'])url.searchParams.delete(k)
    url.searchParams.set(key,id)
    break
  }
  const frame=document.createElement('iframe')
  frame.title='观止 · 山河行记'
  frame.allowFullscreen=true;frame.referrerPolicy='no-referrer'
  frame.style.cssText='display:block;width:100%;height:100%;border:0'
  const same=url.origin===location.origin&&location.origin!=='null'
  let ready=false,destroyed=false,report=!!settings.onEvent&&settings.report===true
  let goal:Command|undefined,playback:Command|undefined
  const attach=()=>{
    if(same&&!destroyed)frame.contentWindow?.postMessage({ns,type:'attach',events:report},url.origin)
  }
  const send=(item:Command)=>{
    if(destroyed||!same||!destination(item))return false
    if(!ready){
      // Last destination wins. Playback is an independent decision.
      if(item.type==='pause'||item.type==='resume')playback=item
      else goal=item
      return true
    }
    frame.contentWindow?.postMessage({ns,...item},url.origin)
    return true
  }
  const receive=(e:MessageEvent)=>{
    const msg=e.data
    if(destroyed||!same||e.origin!==url.origin||e.source!==frame.contentWindow||!msg||msg.ns!==ns)return
    const event=publicEvent(msg)
    if(!ready&&(event?.type==='ready'||msg.type==='available')){
      ready=true
      if(playback)send(playback)
      if(goal)send(goal)
      playback=goal=undefined
    }
    if(event&&report)settings.onEvent?.({ns,...event} as Event)
  }
  window.addEventListener('message',receive)
  frame.addEventListener('load',attach)
  frame.src=url.href
  host.append(frame)
  return {
    frame,
    open:(scene:Land)=>send({type:'open',scene}),
    walk:(id:string)=>send({type:'walk',id}),
    story:(id:string)=>send({type:'story',id}),
    theme:(id:string)=>send({type:'theme',id}),
    route:(id='snow-bell')=>send({type:'route',id}),
    pause:()=>send({type:'pause'}),
    resume:()=>send({type:'resume'}),
    setReporting(enabled:boolean){
      if(!same||destroyed||!settings.onEvent)return false
      report=enabled===true
      attach()
      return true
    },
    destroy(){
      destroyed=true
      window.removeEventListener('message',receive)
      frame.removeEventListener('load',attach)
      frame.remove()
    }
  }
}
