import {initialize} from './index.js'

const host=document.querySelector('#component')
const output=document.querySelector('#js-status')
const linked=document.querySelector('#frame-status')
function describe(state){
  return {loading:'正在载入',ready:state.paused?'已暂停':'播放中',fallback:'显示静帧',destroyed:'已销毁'}[state.phase]??'等待响应'
}
host.addEventListener('gz:state',e=>{output.value='组件 · '+describe(e.detail)})
let player=initialize(host,{scene:'snow'})
for(const b of document.querySelectorAll('[data-command]'))b.onclick=async()=>{
  const {command,value}=b.dataset
  if(command==='mount'){
    player.destroy()
    player=initialize(host,{scene:'snow'})
    await player.ready
  }else if(player.getState().phase==='destroyed'&&command!=='destroy'){
    output.value='请先重新挂载组件'
    return
  }else await player[command](value)
  output.value='组件 · '+describe(player.getState())
}

const frame=document.querySelector('iframe')
const url=new URL('./embed.html',import.meta.url)
url.search=new URLSearchParams({scene:'river',parent:location.origin})
let counter=0
window.addEventListener('message',e=>{
  if(e.origin!==url.origin||e.source!==frame.contentWindow||e.data?.channel!=='guanzhi/1')return
  if(e.data.event==='height'&&Number.isFinite(e.data.height))frame.style.height=Math.max(1,e.data.height)+'px'
  if(e.data.event==='result'||e.data.event==='ready'){
    const state=e.data.state
    if(!state)return
    frame.hidden=state.phase==='destroyed'
    linked.value='子页 · '+(e.data.ok||state.phase==='fallback'?describe(state):'调用未完成')
  }
})
frame.src=url.href
for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>{
  const {frame:action,value}=b.dataset
  if(action==='mount'){
    frame.hidden=false
    linked.value='子页 · 正在载入'
    frame.src=url.href
    return
  }
  if(frame.hidden){linked.value='请先重新挂载子页';return}
  frame.contentWindow.postMessage({channel:'guanzhi/1',action,value,requestId:++counter},url.origin)
}
