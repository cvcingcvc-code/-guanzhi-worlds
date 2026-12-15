import { scenes, shots, type Quality, type ShotId, type SceneId, type Level } from './scenes'

const glyph={
  play:'M6.5 4.5v15l13-7.5z',
  pause:'M8 5v14m8-14v14',
  frame:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  exit:'M3 9h5V4m8 0v5h5m0 6h-5v5m-8 0v-5H3',
  home:'M3 12a9 9 0 1 1 2.64 6.36M3 5v7h7',
  track:'M2 16l7-8 5 5 7-8m-6 0h6v6M3 20h18'
}
function element<K extends keyof HTMLElementTagNameMap>(tag:K,cl:string,txt='') {
  const e=document.createElement(tag)
  if(cl)e.className='gz-'+cl
  if(txt)e.textContent=txt
  return e
}
function icon(name:keyof typeof glyph) {
  const ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  const path=document.createElementNS(ns,'path')
  path.setAttribute('d',glyph[name])
  svg.append(path)
  return svg
}
function label(el:HTMLElement,text:string){
  el.title=text
  el.setAttribute('aria-label',text)
}
function button(text:string,name?:keyof typeof glyph) {
  const b=element('button',name?'icon':'text',name?'':text)
  b.type='button'
  label(b,text)
  if(name)b.append(icon(name))
  return b
}
function group(name:string,cl:string) {
  const e=element('div',cl)
  e.setAttribute('role','group')
  e.setAttribute('aria-label',name)
  return e
}

export type Phase='loading'|'ready'|'fallback'|'destroyed'
export type UiState={
  phase:Phase; scene:SceneId; shot:ShotId; quality:Quality; level:Level
  auto:boolean; paused:boolean; weather:number
}

export function controls(host:HTMLElement,enabled:boolean) {
  const container=element('section','viewer')
  container.lang='zh-CN'
  container.setAttribute('aria-label','观止·山河 三维展示')
  const head=element('div','head')
  const sceneGroup=group('场景','scenes')
  const tabs=(Object.keys(scenes) as SceneId[]).map(id=>{
    const tab=button(scenes[id].title)
    tab.dataset.scene=id
    sceneGroup.append(tab)
    return {id,tab}
  })
  const shotGroup=group('镜头','shots')
  const lenses=(Object.keys(shots) as ShotId[]).map(id=>{
    const tab=button(shots[id].name)
    tab.dataset.shot=id
    shotGroup.append(tab)
    return {id,tab}
  })
  head.append(sceneGroup,shotGroup)

  const stage=element('div','stage')
  const poster=element('img','poster')
  poster.width=1600
  poster.height=900
  poster.draggable=false
  poster.decoding='async'
  poster.fetchPriority='high'
  const canvas=element('canvas','image')
  canvas.tabIndex=0
  canvas.setAttribute('role','img')
  const status=element('div','status')
  const message=element('span','message')
  message.setAttribute('role','status')
  message.setAttribute('aria-live','polite')
  const progress=element('progress','progress')
  progress.max=1
  progress.value=0
  label(progress,'载入三维资源')
  const retry=button('重试')
  status.append(message,progress,retry)
  stage.append(poster,canvas,status)

  const bar=element('div','bar')
  const motion=group('运镜','motion')
  const play=button('暂停','pause'),home=button('回到机位','home')
  const auto=button('自动运镜','track')
  auto.append(element('span','caption','自动运镜'))
  motion.append(play,home,auto)
  const amount=element('label','amount')
  const type=element('span','type')
  const weather=element('input','weather')
  weather.type='range'
  weather.min='0'
  weather.max='100'
  weather.step='1'
  amount.append(type,weather)
  const display=group('显示','display')
  const quality=element('select','quality')
  label(quality,'画质')
  for(const [name,value] of [['自动画质','auto'],['标准','standard'],['轻量','light']])quality.add(new Option(name,value))
  const full=button('进入全屏','frame')
  full.hidden=!document.fullscreenEnabled||!container.requestFullscreen
  display.append(quality,full)
  const notice=element('span','notice')
  notice.setAttribute('role','status')
  bar.append(motion,amount,display,notice)
  if(enabled)container.append(head)
  container.append(stage)
  if(enabled)container.append(bar)
  host.append(container)
  const fullState=()=>{
    const isFull=document.fullscreenElement===container
    label(full,isFull?'退出全屏':'进入全屏')
    full.replaceChildren(icon(isFull?'exit':'frame'))
  }
  function update(s:UiState) {
    for(const {tab,id} of tabs)tab.setAttribute('aria-pressed',String(id===s.scene))
    for(const {tab,id} of lenses){
      tab.hidden=shots[id].scene!==s.scene
      tab.setAttribute('aria-pressed',String(id===s.shot))
    }
    container.dataset.phase=s.phase
    container.dataset.level=s.level
    const name=scenes[s.scene].title+' · '+shots[s.shot].name
    const loading=s.phase==='loading', ready=s.phase==='ready'
    stage.setAttribute('aria-busy',String(loading))
    poster.alt=name+'。'+shots[s.shot].description
    poster.setAttribute('aria-hidden',String(ready))
    canvas.setAttribute('aria-hidden',String(!ready))
    canvas.tabIndex=ready?0:-1
    canvas.setAttribute('aria-label',name+'。拖动或用方向键观察，加减键推拉，Home 复位，空格暂停或播放。')
    type.textContent=s.scene==='snow'?'雪量':'雨量'
    weather.value=String(Math.round(s.weather*100))
    weather.setAttribute('aria-valuetext',weather.value+'%')
    quality.value=s.quality
    label(quality,'画质，当前'+(s.level==='light'?'轻量':'标准'))
    label(play,s.paused?'播放':'暂停')
    play.replaceChildren(icon(s.paused?'play':'pause'))
    auto.setAttribute('aria-pressed',String(s.auto))
    for(const e of [auto,home,weather,play])e.disabled=!ready
    status.hidden=ready
    progress.hidden=!loading
    retry.hidden=loading
    message.textContent=ready?'':loading?'载入三维场景':'三维场景暂不可用，当前为静帧'
  }
  return {container,head,tabs,lenses,stage,poster,canvas,progress,message,retry,auto,home,weather,play,quality,
    full,fullState,notice,update}
}
