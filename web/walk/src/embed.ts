import type {Event,Command} from './bridge'
import type {Land} from './places'

/** Insert the standalone build in a host, with an optional same-origin bridge. */
export function mountWalk(host:HTMLElement,settings:{
  url?:string; scene?:Land; stop?:string; onEvent?:(event:Event)=>void
}={}){
  const url=new URL(settings.url||'./index.html',import.meta.url)
  if(!['https:','http:'].includes(url.protocol))throw Error('Use HTTP(S) hosting')
  if(settings.scene)url.searchParams.set('scene',settings.scene)
  if(settings.stop)url.searchParams.set('stop',settings.stop)
  const frame=document.createElement('iframe')
  frame.title='观止 · 山河行记'
  frame.allowFullscreen=true;frame.referrerPolicy='no-referrer'
  frame.style.cssText='display:block;width:100%;height:100%;border:0'
  const ns='guanzhi.walk.v1'
  let ready=false,destroyed=false
  let destination:Command|undefined,playback:Command|undefined
  const send=(item:Command)=>{
    if(destroyed||url.origin!==location.origin)return
    // postMessage to the empty initial document is lost. Only the latest intent of each kind matters.
    if(!ready){
      if(item.type==='walk'||item.type==='open')destination=item
      else playback=item
      return
    }
    frame.contentWindow?.postMessage({ns,...item},url.origin)
  }
  const receive=(e:MessageEvent)=>{
    const msg=e.data
    if(destroyed||url.origin!==location.origin||e.origin!==url.origin||e.source!==frame.contentWindow||
      !msg||msg.ns!==ns||!['ready','visit','stamp','complete','practice'].includes(msg.type))return
    if(!ready&&msg.type==='ready'){
      ready=true
      if(playback)send(playback)
      if(destination)send(destination)
      playback=destination=undefined
    }
    settings.onEvent?.(msg)
  }
  window.addEventListener('message',receive)
  frame.src=url.href
  host.append(frame)
  return {
    frame,
    open:(scene:Land)=>send({type:'open',scene}),
    walk:(id:string)=>send({type:'walk',id}),
    pause:()=>send({type:'pause'}),
    resume:()=>send({type:'resume'}),
    destroy(){destroyed=true;window.removeEventListener('message',receive);frame.remove()}
  }
}
