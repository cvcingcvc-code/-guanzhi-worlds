import {destination,publicEvent,ns,type Event,type Command} from './bridge'
import type {Land} from './places'
import {checkOffer,featureList,readingProfile,readingFeatures,contract,isRoute,type RouteName,type Features,type Offer,type Invalid} from './contract'
export {checkOffer,featureList}
type Result={ok:true}|{ok:false;reason:Invalid|'destroyed'|'origin'}
type Discovery={ok:true;features:Features;reading?:ReturnType<typeof readingFeatures>}|{ok:false;reason:'origin'|'destroyed'|'timeout'|'version'}

type Settings={
  /** Ask whether this specific frame supports bilingual free stories. */
  discoverReadings?:boolean
  url?:string; scene?:Land; stop?:string; story?:string; theme?:string; route?:string
  onEvent?:(event:Event)=>void
  /** Receives only a route key, and only after setCompletionReporting(true). */
  onComplete?:(route:RouteName)=>void
  /** Enable only after the player consents. An event listener alone
   * never enables reporting. May instead be enabled with setReporting. */
  report?:boolean
}
/** Mount an independent player. Only a same-origin parent that has explicitly
 * registered an event receiver can opt in to this session's minimal progress. */
export function mountWalk(host:HTMLElement,settings:Settings={}){
  const url=new URL(settings.url||'./index.html',import.meta.url)
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error('Use HTTP(S) hosting without credentials')
  if(settings.scene!==undefined){
    if(!destination({type:'open',scene:settings.scene}))throw Error('Unknown walk scene')
    url.searchParams.set('scene',settings.scene)
  }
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
  let attached=false,ready=false,destroyed=false,report=!!settings.onEvent&&settings.report===true
  let goal:Command|undefined,playback:Command|undefined,completion=false
  const pending=new Set<(v:Discovery)=>void>()
  const ask=settings.discoverReadings===true
  const describe=()=>frame.contentWindow?.postMessage({ns,type:'describe',...(ask?{reading:readingProfile}:{})},url.origin)
  function discover():Promise<Discovery>{
    if(!same||destroyed)return Promise.resolve({ok:false,reason:destroyed?'destroyed':'origin'})
    return new Promise(resolve=>{
      const finish=(v:Discovery)=>{pending.delete(finish);clearTimeout(timer);resolve(v)}
      const timer=setTimeout(()=>finish({ok:false,reason:'timeout'}),8000)
      pending.add(finish)
      if(attached)describe()
    })
  }
  const attach=()=>{
    if(same&&!destroyed)frame.contentWindow?.postMessage({ns,type:'attach',events:report,completion},url.origin)
  }
  const send=(input:Command)=>{
    const item=destination(input)
    if(destroyed||!same||!item)return false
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
    if(msg.type==='capabilities'){
      const offered=ask&&msg.reading===readingProfile
      for(const finish of pending){
        if(msg.contract!==contract)finish({ok:false,reason:'version'})
        else finish({ok:true,features:featureList(),...(offered?{reading:readingFeatures()}:{})})
      }
      return
    }
    if(msg.type==='finished'){
      if(completion&&isRoute(msg.id))settings.onComplete?.(msg.id)
      return
    }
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
  // Contract discovery needs the controller, not the first rendered frame.
  // Keep control commands queued for the separate scene-ready message.
  const loaded=()=>{
    ready=false;attached=true;attach()
    if(pending.size)describe()
  }
  frame.addEventListener('load',loaded)
  frame.src=url.href
  host.append(frame)
  return {
    frame,discover,
    present(offer:Offer):Result{
      if(destroyed||!same)return {ok:false,reason:destroyed?'destroyed':'origin'}
      const checked=checkOffer(offer)
      if(!checked.ok)return checked
      return send({type:'present',offer:checked.offer})?{ok:true}:{ok:false,reason:'fields'}
    },
    open:(scene:Land)=>send({type:'open',scene}),
    walk:(id:string)=>send({type:'walk',id}),
    story:(id:string)=>send({type:'story',id}),
    theme:(id:string)=>send({type:'theme',id}),
    route:(id='snow-bell')=>send({type:'route',id}),
    pause:()=>send({type:'pause'}),
    resume:()=>send({type:'resume'}),
    setReporting(enabled:boolean){
      if(!same||destroyed||enabled&&!settings.onEvent)return false
      completion=false;report=enabled===true
      attach()
      return true
    },
    setCompletionReporting(enabled:boolean){
      if(!same||destroyed||enabled&&!settings.onComplete)return false
      report=false;completion=enabled===true
      attach()
      return true
    },
    destroy(){
      destroyed=true
      for(const finish of pending)finish({ok:false,reason:'destroyed'})
      window.removeEventListener('message',receive)
      frame.removeEventListener('load',loaded)
      frame.remove()
    }
  }
}
