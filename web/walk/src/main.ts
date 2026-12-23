import {type Land,type Landmark,lands,landmarks,findPin,nearPin,wrap,floor,distance,clamp,TAU} from './places'
import {Walker} from './navigation'
import {Skiff,otherPier,pierNames,quay,type Pier} from './boat'
import {updateBoard,resetVoyage,toggleVoyage,waterHUD,pierFor} from './voyage'
import {icon} from './icons'
import {Progress} from './progress'
import {isStudy,studyNames,type Study} from './practice'
import {practise,workshop} from './studio'
import {CourtyardSound} from './sound'
import {atlas,mapPosition,mapPoint} from './atlas'
import * as screen from './screens'
import {paintCard,souvenir} from './card'
import {controls} from './input'
import {connect,type Command} from './bridge'
import type {View} from './renderer'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const game=get('game'), sheet=get<HTMLDialogElement>('sheet'), splash=get('splash')
const flatStage=get('flat'),beacons=get('beacons'),action=get('act'),route=get('route')
const toast=get('toast'),place=get('place'),counter=get('counter'),audioBtn=document.querySelector<HTMLButtonElement>('[data-do="sound"]')!
const perform=get<HTMLButtonElement>('perform')
let studio:ReturnType<typeof practise>|undefined
const eyes=document.querySelector<HTMLButtonElement>('[data-do="eyes"]')!
const params=new URLSearchParams(location.search)
const progress=new Progress(),audio=new CourtyardSound()
const selected=params.get('scene')
const stop=findPin(params.get('stop')||'')
const initial=stop?.land||(selected==='river'||selected==='snow'?selected:progress.data.land)
let walker=new Walker(initial)
let trip:Skiff|undefined,afterDock:Landmark|undefined,lastPier:Pier|undefined
let heardBell=false
let view:View|undefined,build:AbortController|undefined
let flat=params.get('mode')==='map',paperOnly=flat,loading=true,paused=false,visible=true
let toastTimer=0,lastTime=0,lastDraw=0,lastSave=0,skipTimer=0,hintTimer=0
let nearby:Landmark|undefined,active:Landmark|undefined,lastArrival:Landmark|undefined
let lastLabel='',lastGuide='',lastProximity='',needsDraw=false,waitFor:Command|undefined
let pinNodes:HTMLButtonElement[]=[]
let wasMoving=false
let knownDialog='',previousFocus:HTMLElement|null=null
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const mobile=matchMedia('(pointer: coarse), (max-width: 780px)')
const directions=['北','东北','东','东南','南','西南','西','西北'].map((d,i)=>{
  const item=document.createElement('span')
  item.textContent=d
  get('bearings').append(item)
  return {node:item,angle:i*TAU/8}
})
for(const element of document.querySelectorAll<HTMLElement>('[data-icon]'))element.innerHTML=icon(element.dataset.icon!)
function message(text:string,ms=2200){
  clearTimeout(toastTimer);toast.textContent=text;toast.hidden=false
  toastTimer=window.setTimeout(()=>{toast.hidden=true},ms)
}
function hideTips(){
  if(!hintTimer)hintTimer=window.setTimeout(()=>{get('tips').classList.add('quiet')},2200)
}
function details(){return {scene:walker.land,count:progress.total(walker.land),mode:flat?'map' as const:'3d' as const}}
function enabled(){return !loading&&!sheet.open&&!paused&&visible&&!document.hidden}
function persist(){
  if(!loading)progress.checkpoint(walker.land,walker.pose())
}
function disposeStudio(){
  studio?.dispose();studio=undefined
}
function closeSheet(){
  disposeStudio()
  if(sheet.open)sheet.close()
  game.dataset.dialog=''
  knownDialog=''
  active=undefined
  if(previousFocus?.isConnected&&!previousFocus.hidden)previousFocus.focus({preventScroll:true})
  else game.focus({preventScroll:true})
  lastTime=lastDraw=0;needsDraw=true
}
function display(type:string,html:string){
  disposeStudio()
  input.reset()
  toast.hidden=true
  if(!sheet.open)previousFocus=document.activeElement as HTMLElement
  knownDialog=game.dataset.dialog=type
  sheet.className='sheet-'+type
  sheet.innerHTML=screen.close+html
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
  sheet.querySelector<HTMLElement>('.close')?.focus({preventScroll:true})
  if(type==='atlas')mapPosition(sheet,walker,trip)
  persist()
}
function panel(name:string){
  switch(name){
    case 'atlas':display(name,screen.itinerary(walker,progress,trip));break
    case 'worlds':display(name,screen.worlds(walker,progress));break
    case 'journal':display(name,screen.journal(walker.land,progress));break
    case 'options':display(name,screen.options(walker,progress,flat,audio.active,
      !!document.fullscreenElement,document.fullscreenEnabled,!!trip));break
    case 'reset':display(name,screen.reset);break
  }
}
function openTale(pin:Landmark,review=false){
  if(trip&&!review&&pin.id==='bell'&&trip.bell){
    trip.stop();afterDock=undefined
  }else if(!review&&(nearPin(walker.land,walker)?.id!==pin.id||!!walker.route.length)){
    walkTo(pin);return
  }
  if(review&&!progress.has(pin.id))return
  walker.cancel();active=pin
  display('story',screen.story(pin,progress,undefined,review,false,!!trip))
  audio.chime(pin.id==='bell'?'bell':pin.id==='drum'?'drum':'open')
  if(!review)notify({type:'visit',...details(),id:pin.id})
}
function reveal(value:number){
  if(!active||knownDialog!=='story'||!sheet.querySelector('[data-choice]'))return
  const fresh=progress.award(active.id)
  display('story',screen.story(active,progress,value,false,fresh,!!trip))
  markPins()
  if(fresh){
    audio.chime('stamp')
    notify({type:'stamp',...details(),id:active.id})
    if(progress.total(active.land)===5)notify({type:'complete',...details()})
  }
}
function openStudy(id:Study){
  if(!progress.has(id))return
  const site=findPin(id)!
  if(sheet.open?knownDialog!=='story'||active?.id!==id:!!trip||nearby?.id!==id)return
  display('practice',workshop(id))
  studio=practise(sheet,id,flat,{
    strike:delay=>audio.listen('drum',delay),
    record(){
      const first=progress.completeStudy(id)
      if(first)notify({type:'practice',...details(),scene:site.land,id,count:progress.total(site.land)})
      return progress.local
    }
  })
}
function card(land:Land){
  if(progress.total(land)!==5)return
  display('print',souvenir(land));void paintCard(land,progress,get('print'))
}
function atPier(pier:Pier){
  const pos=quay(pier)
  walker.cancel();walker.x=pos.x;walker.z=pos.z
  walker.yaw=walker.face=pier==='boat'?.457:-2.78
  walker.pitch=.167;walker.eyes=false
  progress.data.pier=pier;persist()
}
function disembark(){
  if(!trip?.landed)return
  const pier=trip.landed
  atPier(pier)
  trip=undefined;lastPier=undefined
  initHUD();updateHUD()
  audio.chime('arrive')
  if(afterDock){const target=afterDock;afterDock=undefined;guide(target)}
  else message('已在'+pierNames[pier]+'上岸')
}
function boardAction(){
  if(trip){
    afterDock=undefined
    if(trip.landed===trip.start){disembark();return}
    if(trip.landed)trip.sail(otherPier(trip.landed))
    else{trip.reverse();message('已调头 · 前推摇杆或点自动划')}
    needsDraw=true;return
  }
  const pier=nearPin(walker.land,walker)?.id
  if(pier!=='boat'&&pier!=='canal')return
  closeSheet();input.reset()
  atPier(pier);trip=new Skiff(pier)
  lastPier=pier;heardBell=false
  initHUD();updateHUD();audio.chime('open')
  game.focus({preventScroll:true})
}
function sailStep(delta:number,lateral:number,forward:number,sprint:boolean){
  if(!trip)return
  if(lateral||forward){afterDock=undefined;hideTips()}
  trip.update(delta,lateral,forward,sprint)
  if(trip.bell&&!heardBell){heardBell=true;audio.chime('bell')}
  if(!trip.bell)heardBell=false
  if(trip.landed!==lastPier){
    lastPier=trip.landed
    if(lastPier){
      if(afterDock){disembark();return}
      audio.chime('arrive');message(pierNames[lastPier]+'已到，点上岸继续步行')
    }
  }
}
function guide(pin:Landmark){
  if(!walker.go(pin.pos,pin)){message('这条路暂时不通，请换个位置再试');return}
  lastArrival=undefined
  needsDraw=true;hideTips()
}
function walkTo(pin:Landmark){
  closeSheet()
  if(pin.land!==walker.land){void enter(pin.land,pin);return}
  if(trip){
    afterDock=pin.id==='bell'?undefined:pin
    const dest=pin.id==='bell'?'bell':pierFor(pin)
    if(dest===trip.landed)disembark()
    else{trip.sail(dest);hideTips();needsDraw=true}
    return
  }
  guide(pin)
}
function nextPin(){
  const list=landmarks[walker.land]
  const start=Math.max(0,list.findIndex(p=>nearby?.id===p.id))
  const remaining=[...list.slice(start+1),...list.slice(0,start+1)].filter(s=>!progress.has(s.id))
  return remaining[0]
}
function markPins(){
  counter.textContent=progress.total(walker.land)+'/5'
  get('book').setAttribute('aria-label','我的行记，当前已集 '+progress.total(walker.land)+' 枚印章')
  pinNodes.forEach((el,i)=>{
    const pin=landmarks[walker.land][i],done=progress.has(pin.id)
    el.classList.toggle('done',done)
    el.innerHTML=`<span class="flag">${pin.name}<small>${done?'再读':'读故事'}</small></span><span class="target">${icon(done?'check':'star')}</span><span class="stalk"></span>`
  })
  if(flat){
    flatStage.innerHTML=`<div class="flat-content"><p>${lands[walker.land].sub} · 轻量游览图</p>${atlas(walker.land,progress,true,trip)}<small>点图上道路行走，点印记前往故事地点</small></div>`
    mapPosition(flatStage,walker,trip)
  }
  lastLabel=lastProximity=lastGuide='';needsDraw=true
}
function initHUD(){
  perform.hidden=true
  if(!trip)resetVoyage()
  place.textContent=lands[walker.land].label
  game.dataset.view=flat?'map':'3d'
  eyes.hidden=flat
  get('compass').hidden=flat
  eyes.setAttribute('aria-pressed',String(walker.eyes))
  eyes.setAttribute('aria-label',walker.eyes?'切换跟随视角':'切换第一人称')
  beacons.replaceChildren()
  pinNodes=flat?[]:landmarks[walker.land].map(s=>{
    const el=document.createElement('button')
    el.className='beacon';el.hidden=true;el.dataset.pin=s.id
    beacons.append(el)
    return el
  })
  clearTimeout(hintTimer);hintTimer=0
  get('tips').classList.remove('quiet')
  markPins()
}
function updateHUD(){
  const w=walker
  if(trip){
    nearby=waterHUD(trip,progress,pinNodes,view)
    if(flat)mapPosition(flatStage,w,trip)
    return
  }
  if(w.arrived&&w.arrived!==lastArrival){
    lastArrival=w.arrived;audio.chime('arrive');persist()
  }
  nearby=w.route.length?undefined:nearPin(w.land,w)
  updateBoard(nearby,progress.data.pier)
  const task=nearby?.id
  if(isStudy(task)&&progress.has(task)){
    if(perform.dataset.study!==task){
      perform.dataset.study=task
      perform.title=studyNames[task];perform.setAttribute('aria-label',studyNames[task])
      perform.innerHTML=icon(task)+'<span>'+(task==='tea'?'煮水':'击缶')+'</span>'
    }
    perform.hidden=false
  }else if(!perform.hidden)perform.hidden=true
  const label=w.route.length?'停步':nearby?progress.has(nearby.id)?'重读':'读故事':nextPin()?'寻故事':'看行记'
  if(label!==lastLabel||lastProximity!==(nearby?.id||'')){
    action.classList.toggle('live',!!nearby)
    action.innerHTML=icon(w.route.length?'close':nearby?'star':nextPin()?'route':'journal')+
      `<span>${label}</span><kbd>E</kbd>`
    action.setAttribute('aria-label',label+(nearby?' · '+nearby.name:''))
    lastLabel=label;lastProximity=game.dataset.near=nearby?.id||''
  }
  const next=w.destination
  route.hidden=!next
  if(next){
    const rem=Math.max(1,Math.ceil(w.route.reduce((n,v,i)=>n+distance(v,i?w.route[i-1]:w),0)))
    const title=w.target?.name||'正在前往'
    if(lastGuide!==title+rem){
      route.innerHTML=icon('route')+title+` <strong>${rem} m</strong> `+icon('close')
      lastGuide=title+rem
    }
  }
  if(flat){mapPosition(flatStage,w);return}
  if(!view)return
  if(!mobile.matches)for(const {node,angle} of directions){
    const offset=wrap(angle-w.yaw)/1.873
    node.hidden=Math.abs(offset)>.54
    if(!node.hidden)node.style.left=(.5+offset)*100+'%'
  }
  const wid=game.clientWidth,h=game.clientHeight
  const head=get('head')
  const headerBottom=head.offsetTop+head.offsetHeight+10
  const low=next?route.offsetTop+route.offsetHeight+10:headerBottom
  const high=h-(h<500?63:mobile.matches?146:94)
  const used:{x:number;y:number}[]=[]
  const order=landmarks[w.land].map((s,i)=>({s,i,d:distance(s.pos,w)})).sort((a,b)=>a.d-b.d)
  for(const {s,i,d} of order){
    const btn=pinNodes[i],close=s.id===nearby?.id
    const alt=s.id==='boat'?2.39:floor(w.land,s.pos.x,s.pos.z)+s.height
    const point=view.project(s.marker,alt)
    const hidden=!point||d>(mobile.matches?12.4:18.7)||point.x<17||point.x>wid-17||point.y<low+52||point.y>high||
      (w.target&&w.target.id!==s.id)||(!close&&used.some(p=>Math.abs(p.x-point.x)<119&&Math.abs(p.y-point.y)<103))
    if(hidden&&!close){btn.hidden=true;continue}
    let x=point?.x??wid/2,y=point?.y??h*.41
    if(close){
      if(!point||x<0||x>wid||y<0||y>h){
        const bearing=Math.atan2(s.marker.x-w.x,w.z-s.marker.z)
        x=wrap(bearing-w.yaw)<0?0:wid;y=h*.46
      }
      const side=mobile.matches?88:99
      x=clamp(x,side,wid-side)
      if(Math.abs(x-wid/2)<wid*.088)y=Math.min(y,h*.395)
      y=clamp(y,headerBottom+(h<=540?89:mobile.matches?114:124),high)
    }
    btn.hidden=false;btn.classList.toggle('near',close)
    const desc=close?'读故事':'前往'
    if(btn.dataset.label!==desc){
      btn.dataset.label=desc
      btn.setAttribute('aria-label',desc+' · '+s.name)
      btn.title=s.name+' · '+desc
    }
    btn.style.transform=`translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,-100%)`
    used.push({x,y})
  }
}

async function enter(land:Land,pin?:Landmark,mode=paperOnly,home=false){
  if(!loading&&!home)persist()
  disposeStudio();input.reset();sheet.close();active=undefined;knownDialog='';game.dataset.dialog=''
  build?.abort()
  if(land!=='river'||home){trip=undefined;afterDock=undefined;lastPier=undefined}
  if(home&&land==='river')progress.data.pier='boat'
  const controller=build=new AbortController()
  const {signal}=controller
  loading=true;game.dataset.scene=land;game.dataset.view='loading'
  splash.hidden=false
  get('entry').textContent='正入'+lands[land].label
  clearTimeout(skipTimer);get('skip').hidden=true
  skipTimer=window.setTimeout(()=>{if(loading)get('skip').hidden=false},4200)
  toast.hidden=true;lastArrival=undefined;nearby=undefined
  walker=new Walker(land,home?undefined:progress.data.saved[land])
  const old=get<HTMLCanvasElement>('vista'),canvas=old.cloneNode(false) as HTMLCanvasElement
  old.replaceWith(canvas)
  view?.dispose();view=undefined
  const oldContext=old.dataset.active==='true'?old.getContext('webgl2'):null
  oldContext?.getExtension('WEBGL_lose_context')?.loseContext()
  audio.land=land;flat=mode
  let warning=''
  if(!mode){
    try{
      const {createView}=await import('./renderer')
      if(signal.aborted)return
      canvas.hidden=false
      const world=await createView(canvas,land,signal)
      if(signal.aborted){world.dispose();return}
      canvas.dataset.active='true'
      view=world
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault()
        if(!signal.aborted&&!loading){
          void enter(land,undefined,true).then(()=>message('三维画面中断，已转为游览图。设置中可重试。',4600))
        }
      },{signal})
      view.draw(walker,0,true,trip,progress.data.pier)
    }catch{
      if(signal.aborted)return
      view?.dispose();view=undefined;flat=true
      warning='三维画面暂不可用，已转为游览图。设置中可重试。'
    }
  }
  if(signal.aborted)return
  clearTimeout(skipTimer)
  flatStage.hidden=!flat;canvas.hidden=flat;get('skip').hidden=true
  if(!flat)flatStage.replaceChildren()
  initHUD()
  if(pin&&pin.land===land)guide(pin)
  updateHUD()
  loading=false;splash.hidden=true;lastTime=lastDraw=performance.now();needsDraw=false
  game.focus({preventScroll:true})
  if(warning)message(warning,5000)
  else if(!progress.local)message('浏览器未允许保存，行记仅在本次游玩有效。',4800)
  notify({type:'ready',...details()})
  if(waitFor){const cmd=waitFor;waitFor=undefined;command(cmd)}
}
function setPaused(state:boolean){
  paused=state;game.classList.toggle('paused',paused)
  game.inert=sheet.inert=state
  studio?.pause(paused||!visible||document.hidden)
  if(state){input.reset();persist()}
  lastTime=lastDraw=0
  void audio.pause(paused||!visible||document.hidden).catch(()=>{})
}
function command(cmd:Command){
  if(cmd.type==='pause'||cmd.type==='resume'){setPaused(cmd.type==='pause');return}
  if(loading){waitFor=cmd;return}
  if(cmd.type==='open')void enter(cmd.scene)
  if(cmd.type==='walk'){
    const pin=findPin(cmd.id)
    if(pin)walkTo(pin)
  }
}
const notify=connect(command)
function interact(){
  if(trip){
    if(trip.landed&&trip.landed!==trip.start){disembark();return}
    if(!trip.auto&&trip.bell&&!progress.has('bell')){openTale(findPin('bell')!);return}
    afterDock=undefined;toggleVoyage(trip,progress);hideTips();needsDraw=true
    return
  }
  if(walker.route.length){walker.cancel();needsDraw=true;return}
  const pin=nearPin(walker.land,walker)
  if(pin)openTale(pin)
  else if(nextPin())panel('atlas')
  else panel('journal')
}
async function act(name:string){
  if(loading&&name!=='flat')return
  switch(name){
    case 'close':closeSheet();break
    case 'board':boardAction();break
    case 'interact':interact();break
    case 'next':{
      if(trip){closeSheet();trip.sail(trip.goal);hideTips();break}
      const pin=nextPin()
      if(pin)walkTo(pin)
      else panel('journal')
      break
    }
    case 'cancel':trip?.stop();afterDock=undefined;walker.cancel();needsDraw=true;break
    case 'listen':{
      const btn=sheet.querySelector<HTMLButtonElement>('[data-do=listen]')
      const id=active?.id
      if(!btn||btn.disabled||!(id==='drum'||id==='bell'))return
      const status=btn.querySelector('small')!
      try{
        btn.disabled=true
        await audio.listen(id)
        status.textContent=id==='bell'?'钟声渐远…':'一声缶响'
        btn.classList.add('struck')
        window.setTimeout(()=>{
          btn.disabled=false
          btn.classList.remove('struck')
          status.textContent='再听一次'
        },id==='bell'?2650:680)
      }catch{
        status.textContent='声音不可用'
        btn.disabled=false
      }
      break
    }
    case 'sound':{
      try{
        await audio.set(!audio.active)
        audioBtn.setAttribute('aria-pressed',String(audio.active))
        audioBtn.setAttribute('aria-label',audioBtn.title=audio.active?'关闭声音':'开启声音')
        audioBtn.innerHTML=icon(audio.active?'audio':'mute')
        if(sheet.open)panel('options')
        else message(audio.active?'已开启环境声与乐音':'已静音',1250)
      }catch{if(sheet.open)closeSheet();message('浏览器未能开启声音，可继续静音游玩。')}
      break
    }
    case 'eyes':
      if(flat)break
      if(sheet.open)closeSheet()
      if(trip){
        trip.eyes=!trip.eyes;trip.looking=false;trip.yaw=trip.forward;trip.pitch=trip.eyes?.095:.213
        message(trip.eyes?'船头视角':'跟随视角');needsDraw=true;break
      }
      walker.turn(0,0);walker.eyes=!walker.eyes;walker.pitch=walker.eyes?.022:.163
      eyes.setAttribute('aria-label',walker.eyes?'切换跟随视角':'切换第一人称')
      eyes.setAttribute('aria-pressed',String(walker.eyes))
      message(walker.eyes?'第一人称 · 拖动环看':'跟随视角',1200)
      needsDraw=true;persist();break
    case 'fullscreen':
      if(!document.fullscreenEnabled)break
      try{
        if(document.fullscreenElement)await document.exitFullscreen()
        else await game.requestFullscreen()
      }catch{closeSheet();message('当前浏览器未允许全屏')}
      break
    case 'flat':
    case 'three':
      paperOnly=name==='flat'
      await enter(walker.land,undefined,paperOnly);break
    case 'home':await enter(walker.land,undefined,flat,true);persist();break
    case 'confirm':
      if(knownDialog==='reset'){progress.clear();await enter('river',undefined,flat,true);message('已回到江南渡口')}
      break
    default:panel(name)
  }
}
const input=controls(game,{
  allowed:enabled,
  step(){if(enabled())step(performance.now())},
  turn(dx,dy){if(!flat){(trip||walker).turn(dx,dy);needsDraw=true;hideTips()}},
  manual(){walker.cancel();hideTips();needsDraw=true},
  tap(x,y){
    if(trip){
      if(trip.auto)void act('cancel')
      else message(mobile.matches?'前推摇杆划船，后拉倒划':'按 W 前划，S 倒划，A 和 D 调整航线')
      return
    }
    const target=flat?mapPoint(flatStage.querySelector<HTMLElement>('.atlas')!,x,y):view?.ground(x,y)
    if(target&&walker.go(target)){hideTips();needsDraw=true}
    else message('请点石板路、桥面或游览图上的地标',1700)
  },
  action:name=>{void act(name)}
})
game.addEventListener('click',event=>{
  if(paused||!(event.target instanceof Element))return
  const btn=event.target.closest<HTMLButtonElement>('button')
  if(!btn||btn.disabled)return
  const d=btn.dataset
  if(d.do){void act(d.do);return}
  if(loading)return
  if(isStudy(d.study)){openStudy(d.study);return}
  if(d.land){if(d.land===walker.land)closeSheet();else void enter(d.land as Land);return}
  if(d.card){card(d.card as Land);return}
  if(d.journal){display('journal',screen.journal(d.journal as Land,progress));return}
  if(d.choice){reveal(Number(d.choice));return}
  const item=findPin(d.pin||d.go||d.review||'')
  if(!item)return
  if(d.review)openTale(item,true)
  else if(trip?.bell&&item.id==='bell')openTale(item)
  else if(!trip&&(d.pin||!sheet.open&&flat)&&nearPin(walker.land,walker)?.id===item.id){
    walker.cancel();openTale(item)
  }else walkTo(item)
})
sheet.addEventListener('cancel',e=>{e.preventDefault();if(!paused)closeSheet()})
sheet.addEventListener('click',e=>{
  if(paused||e.target!==sheet)return
  const r=sheet.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet()
})
document.addEventListener('fullscreenchange',()=>{if(knownDialog==='options')panel('options');needsDraw=true})
window.addEventListener('resize',()=>{needsDraw=true})
window.addEventListener('pagehide',()=>{persist();input.reset()})
document.addEventListener('visibilitychange',()=>setPaused(paused))
if(window.parent!==window&&typeof IntersectionObserver!=='undefined'){
  const watch=new IntersectionObserver(rows=>{
    visible=rows[0].isIntersecting
    if(!visible){input.reset();persist()}
    setPaused(paused)
  })
  watch.observe(game)
}
// Sample at input edges too. A key may be pressed and released between two paints.
function step(ms:number){
  const dt=lastTime?Math.min(.38,Math.max(0,(ms-lastTime)/1000)):0
  lastTime=ms
  const {lateral,forward,sprint}=input.read(dt)
  if(trip){
    const animating=!!trip.auto||!!lateral||!!forward||Math.abs(trip.speed)>.001||trip.power>.01||
      !trip.looking&&Math.abs(wrap(trip.forward-trip.yaw))>.002
    for(let left=dt;left>0;left-=.042)sailStep(Math.min(.042,left),lateral,forward,sprint)
    if(animating)needsDraw=true
    return animating
  }
  let x=lateral,z=forward
  if(flat){
    x=lateral*Math.cos(walker.yaw)-forward*Math.sin(walker.yaw)
    z=lateral*Math.sin(walker.yaw)+forward*Math.cos(walker.yaw)
  }
  const moving=walker.route.length>0||!!x||!!z||walker.speed>.025||walker.turning
  let elapsed=dt
  while(elapsed>0){
    const delta=Math.min(elapsed,.069)
    walker.update(delta,x,z,sprint)
    elapsed-=delta
  }
  if(moving)needsDraw=true
  return moving
}
function loop(){
  requestAnimationFrame(loop)
  if(!enabled()){lastTime=0;return}
  const ms=performance.now(),moving=step(ms)
  audio.update(walker.steps,trip)
  const settled=wasMoving&&!moving
  wasMoving=moving
  if(moving||settled||needsDraw||!lastDraw||view?.animating()&&ms-lastDraw>50){
    const frameTime=lastDraw?Math.min((ms-lastDraw)*.001,.34):0
    lastDraw=ms
    view?.draw(walker,frameTime,false,trip,progress.data.pier,moving)
    if(moving||settled||needsDraw||view?.animating()&&reduced.matches)updateHUD()
    needsDraw=false
    if(settled||ms-lastSave>1800&&(moving||Math.abs((progress.data.saved[walker.land]?.yaw??-10)-walker.yaw)>.01)){
      persist();lastSave=ms
    }
  }
}
void enter(initial,stop)
requestAnimationFrame(loop)
