import type {Tour} from './curation/tour'
import {type Across,applicable,carryFrom,checkReading,incoming,afterStudy,firstView,firstTask} from './across'
import {labourNote,type Labour} from './canal-note'
import {bridgeNote,type Hearing} from './bridge-note'
import {setting} from './rice-place'
import {landing,boatTalk,invite} from './punt-talk'
import {atTea,placeInBook,type Prompt} from './rice-note'
import {storyReader,soundCaption} from './tale-reader'
import {type Land,type Landmark,lands,landmarks,findPin,nearPin,wrap,floor,distance,heading,TAU} from './places'
import {meet,placeCall,besideCall,streetTalk,callName} from './encounter'
import {directions as describeWay,type Directions,type Gesture} from './directions'
import {placeBeacon} from './beacons'
import {Walker,walkingMetres} from './navigation'
import {Passage,slip,ashoreHeading} from './landing'
import {Skiff,otherPier,pierNames,quay,type Pier} from './boat'
import {updateBoard,resetVoyage,toggleVoyage,waterHUD,pierFor} from './voyage'
import {icon} from './icons'
import {Progress,journalKey} from './progress'
import {PathMemory,recording,heritage,isLens} from './path-memory'
import type {PathActivity,PathPage,PathControls,Presenter} from './path-screen'
import type {Lang,Lens} from './guide/signals'
import {isStudy,studyNames,type Study} from './practice'
import {playSnow,pavilion} from './poetry'
import {practise,workshop} from './studio'
import {CourtyardSound} from './sound'
import {atlas,mapPosition,mapPoint} from './atlas'
import * as screen from './screens'
import {paintCard,souvenir} from './card'
import {album,albumEntry,clearCardArchive,listPrints,showPrint,removePrompt,deletePhoto,storePrint} from './album'
import {finder} from './finder'
import {expose,proof,develop,type Exposure} from './postcard'
import {controls} from './input'
import {connect,type Command} from './bridge'
import {checkOffer,type Brief} from './contract'
import {getTheme} from './themes'
import {themePage,pairedReading,type Pair} from './theme-ui'
import {openObject} from './folio'
import {getHour,knownHour,saveHour,type Hour} from './hour'
import {knownQuality,preference,remember,type Quality} from './quality'
import type {Device,View} from './renderer'
import type {LocalMeasurement} from './measure'
import {loadModel} from './assets'
import {prime,entryChoice} from './context'
import {isTrail} from './poem-trail'
import {SnowBell,routeId,journeyKey,type Edition} from './route'
import {threshold,closeToLight,recordWake,driftwood,isThought,isTurn,type Turn} from './night'
import {inviteNight,chooseNight,compareNight,nightHUD,ideas,arrangeReading} from './night-ui'
import {routeSheet,resonance,storyStep,previewImprint,heardHere} from './route-ui'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const game=get('game'), sheet=get<HTMLDialogElement>('sheet'), splash=get('splash')
const flatStage=get('flat'),beacons=get('beacons'),action=get('act'),route=get('route')
const toast=get('toast'),place=get('place'),counter=get('counter'),audioBtn=document.querySelector<HTMLButtonElement>('[data-do="sound"]')!
const lead=get<HTMLButtonElement>('lead')
let resumePin:Landmark|undefined
let puntEnglish=false
const puntButton=document.createElement('button')
puntButton.id='punt-call';puntButton.dataset.do='punt';puntButton.hidden=true
const streetButton=document.createElement('button')
streetButton.id='street-call';streetButton.dataset.do='greet';streetButton.hidden=true
let reproject:(()=>void)|undefined
let encounter:{route:Walker['route'];pin:Landmark}|undefined
const perform=get<HTMLButtonElement>('perform')
const placed=new Set<string>()
let camera:ReturnType<typeof finder>|undefined,exposure:Exposure|undefined
let folio:ReturnType<typeof openObject>|undefined
let studio:ReturnType<typeof practise>|undefined
const eyes=document.querySelector<HTMLButtonElement>('[data-do="eyes"]')!
const search=new URLSearchParams(location.search)
const rehearsal=search.get('preview')==='local'||location.hash.startsWith('#draft=')
const params=rehearsal?new URLSearchParams(search.get('mode')==='map'?'mode=map':''):search
let exhibit:Tour|undefined
let hour:Hour=getHour(params.get('light'))
let quality:Quality=preference(params.get('quality'))
let turningUntil=0,renderingMotion=false
const progress=new Progress(rehearsal),audio=new CourtyardSound()
const journey=new SnowBell(progress)
const records=new PathMemory(recording,progress),family=new PathMemory(heritage,progress)
let chronicle=records,opened=records
let routeScreen:PathActivity|undefined
const pathCodes=new Map<PathMemory,Presenter>()
const sharedLens=params.get('route')==='family'?new URLSearchParams(location.hash.slice(1)).get('lens'):null
let givenLens=isLens(sharedLens)?sharedLens:undefined
function clearFragment(){
  try{history.replaceState(history.state,'',location.pathname+location.search)}catch{ /* optional in a restricted embed */ }
}
if(sharedLens!==null)clearFragment()
function readTrail(){
  const hash=new URLSearchParams(location.hash.slice(1))
  const key=hash.get('trail')
  if(key===null||params.get('route')!==routeId)return
  clearFragment()
  if(hash.size===1&&isTrail(key))return key
}
let givenTrail=readTrail()
let journalEpoch=progress.data.epoch
const selected=params.get('scene')
const theme=getTheme(params.get('theme'))
const linkedStory=findPin(params.get('story')||'')
let requestedPanel=params.has('route')?params.get('route')===heritage.id?'family':params.get('route')===recording.id?'history':params.get('route')===routeId?'journey':'unavailable':
  params.has('theme')?theme?'theme':'unavailable':
  params.has('story')&&!linkedStory||!params.has('story')&&params.has('stop')&&!findPin(params.get('stop')||'')?'unavailable':''
const stop=requestedPanel?undefined:linkedStory||findPin(params.get('stop')||'')
let crossing:Across|undefined
let taleOnArrival:{pin:Landmark;lang?:Lang;carry?:Across}|undefined=!requestedPanel&&linkedStory?{pin:linkedStory}:undefined
const {readTale,practiceWords,setVisitor}=storyReader(!!taleOnArrival&&params.getAll('lang').length===1&&params.get('lang')==='en')
let pair:Pair|undefined
const initial=stop?.land||(requestedPanel==='family'?findPin(heritage.orders[family.draft?.lens||givenLens||'succession'][family.index]||'tea')!.land:requestedPanel==='history'?'snow':selected==='river'||selected==='snow'?selected:requestedPanel==='journey'&&!journey.phase?'river':progress.data.land)
let walker=new Walker(initial)
let trip:Skiff|undefined,afterDock:Landmark|undefined,lastPier:Pier|undefined
let heardBell=false
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const crossingButton=get<HTMLButtonElement>('passage')
let approaching:{pier:Pier;route:Walker['route']}|undefined
let monitor:LocalMeasurement|undefined
let device:Device|undefined
let view:View|undefined,build:AbortController|undefined,pendingPin:Landmark|undefined
const restore=get<HTMLButtonElement>('restore'),lensScale=get('lens-scale')
let lensTimer=0
function quiet(on:boolean){
  restore.hidden=!on
  game.classList.toggle('unframed',on)
  toast.hidden=lensScale.hidden=true
  game.focus({preventScroll:true})
  needsDraw=true
}
function zoom(factor:number){
  if(flat||!view||trip?.passage)return false
  const scale=view.dolly(factor)
  needsDraw=true
  clearTimeout(lensTimer)
  if(restore.hidden){
    lensScale.textContent=scale.toFixed(1)+' ×'
    lensScale.hidden=false
    lensTimer=window.setTimeout(()=>{lensScale.hidden=true},780)
  }
  return true
}
let flat=params.get('mode')==='map',paperOnly=flat,loading=true,paused=false,visible=true
let toastTimer=0,lastTime=0,lastDraw=0,lastAnimation=0,lastSave=0,skipTimer=0,hintTimer=0
let nearby:Landmark|undefined,active:Landmark|undefined,lastArrival:Landmark|undefined
let lastLabel='',lastGuide='',lastProximity='',needsDraw=false,waitFor:Command|undefined
let pinNodes:HTMLButtonElement[]=[]
let wasMoving=false
let knownDialog='',previousFocus:HTMLElement|null=null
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
function enabled(){return !camera&&!loading&&!sheet.open&&!paused&&visible&&!document.hidden}
function persist(passive=false){
  if(!loading)progress.checkpoint(walker.land,walker.pose(),passive)
}
let releaseReading:(()=>void)|undefined
function disposeStudio(){
  releaseReading?.();releaseReading=undefined
  if(knownDialog==='listening'||knownDialog==='meal'||knownDialog==='knocker')needsDraw=true
  routeScreen?.dispose();routeScreen=undefined
  folio?.dispose();folio=undefined
  studio?.dispose();studio=undefined
}
function leaveFinder(){
  camera?.dispose();camera=undefined;exposure=undefined;placed.clear()
  delete game.dataset.camera
  lastTime=lastDraw=0;needsDraw=true
}
function shotFailed(){
  leaveFinder()
  if(sheet.open)closeSheet()
  game.focus({preventScroll:true})
  message('当前画面无法保存，请稍后再试。')
}
let printEntry:Edition|undefined
async function edition(frame?:HTMLCanvasElement,entry=journey.editions[0]){
  if(!entry||!journey.lines.includes(entry.verse))return
  const {verse,memory,reach}=entry
  printEntry=entry
  const stage=view,land=walker.land,paper=flat
  display('photo','<section id="edition"><div class="pad"><h2 id="heading">三站纪念笺</h2><p role="status">正在取景落印…</p></div></section>')
  const root=get('edition')
  try{
    const [{press}]=await Promise.all([import('./journey-print'),new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))])
    if(!root.isConnected||stage!==view||!sheet.open)return
    await press(root,{land,verse,memory,reach,paper,frame:()=>{
      if(frame)return frame
      if(!stage)return
      const width=game.clientWidth,height=game.clientHeight
      return stage.photograph({x:0,y:0,width,height,figure:stage.figureVisible(),zoom:1,pitch:0,yaw:0},true)
    }})
  }catch{
    if(!root.isConnected)return
    root.innerHTML='<div class="pad"><h2 id="heading">三站纪念笺</h2><p role="status">取景暂时不可用，题句和三站印章仍留在本次行记里。</p><div class="story-bottom"><button class="secondary" data-do="journey">三站行记</button><button class="primary" data-do="edition">重新制作</button></div></div>'
  }
}
function takePhoto(forRoute?:Edition){
  if(!view||!enabled()||flat)return
  input.reset();persist();toast.hidden=true;game.dataset.camera='active'
  const name=trip?(trip.bell?'听雨桥':'雪夜行舟'):nearby?.name||''
  camera=finder(get('finder'),view,forRoute?'三站纪念笺':name||lands[walker.land].label,{
    available:()=>!sheet.open&&!loading&&visible&&!paused&&!document.hidden,
    exit(){leaveFinder();if(forRoute)panel('journey');else game.focus({preventScroll:true})},
    fail:shotFailed,
    take(image){
      if(forRoute){leaveFinder();void edition(image,forRoute);return}
      placed.clear();exposure=expose(image,walker.land,name,nearby?.id,progress)
      display('photo',proof(exposure))
      develop(sheet,exposure)
    }
  })
}
function collectState(saved:boolean,full=false){
  const button=get<HTMLButtonElement>('collect'),note=sheet.querySelector<HTMLElement>('.photo-note [role=status]')!
  note.textContent=full?'相册已满，已有留影会保留':saved?'已存入本机行记':'仅存本机，长按也可保存'
  button.dataset.do=saved||full?'album':'collect'
  button.innerHTML=saved||full?icon('picture')+'查看留影':icon('journal')+'存入行记'
}
async function collectPhoto(){
  if(!exposure||knownDialog!=='photo')return
  const photo=exposure,select=get<HTMLSelectElement>('caption'),button=get<HTMLButtonElement>('collect')
  const note=sheet.querySelector<HTMLElement>('.photo-note [role=status]')!
  if(button.disabled)return
  button.disabled=select.disabled=true
  note.textContent='正在存入…'
  try{
    const ok=await storePrint(get<HTMLImageElement>('picture'),photo,select.value)
    if(photo!==exposure||!button.isConnected)return
    if(ok)placed.add(select.value)
    collectState(ok,!ok)
  }catch{note.textContent='未存入，可长按或另存图片'}
  finally{button.disabled=select.disabled=false}
}
function closeSheet(retake=false){
  setVisitor()
  const reading=sheet.open&&!camera&&!retake
  if(knownDialog==='chat'){needsDraw=true;resetGesture()}
  if(knownDialog==='boatman'&&!flat)needsDraw=true
  pair=crossing=undefined
  if(!retake&&camera)leaveFinder()
  disposeStudio()
  if(sheet.open)sheet.close()
  if(knownDialog==='photo'||knownDialog==='album'||knownDialog==='hearing'||knownDialog==='canal'||sheet.querySelector('#meal-copy'))sheet.replaceChildren()
  game.dataset.dialog=''
  knownDialog=''
  active=undefined
  if(previousFocus?.isConnected&&!previousFocus.hidden)previousFocus.focus({preventScroll:true})
  else game.focus({preventScroll:true})
  if(reading&&view&&!loading){
    lastTime=0;lastDraw=performance.now();view.resume()
    updateHUD()
  }else{lastTime=lastDraw=0;needsDraw=true}
  if(retake){exposure=undefined;camera?.refresh()}
}
function display(type:string,html:string){
  if(knownDialog==='chat'&&type!=='chat')resetGesture()
  if(type!=='story'&&type!=='practice'&&type!=='meal'&&type!=='hearing'&&type!=='canal')setVisitor()
  taleOnArrival=undefined
  disposeStudio()
  input.reset()
  toast.hidden=true
  if(!sheet.open)previousFocus=document.activeElement as HTMLElement
  monitor?.rest()
  knownDialog=game.dataset.dialog=type
  sheet.toggleAttribute('data-calm',view?.calm()??false)
  sheet.className='sheet-'+type
  sheet.innerHTML=screen.close+html
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
  sheet.querySelector<HTMLElement>('.close')?.focus({preventScroll:true})
  if(type==='atlas')mapPosition(sheet,walker,trip)
  if(type==='compare')releaseReading=arrangeReading(sheet)
  persist()
}
function panel(name:string,specific=false){
  switch(name){
    case 'history':void openRecords('home',0,records);break
    case 'family':void openRecords('home',0,family);break
    case 'themes':display('themes',themePage('',progress));break
    case 'unavailable':display('themes',themePage('',progress,true));break
    case 'atlas':display(name,screen.itinerary(walker,progress,trip,!trip&&!visiting()?flat?'paper':'street':undefined));break
    case 'worlds':display(name,screen.worlds(walker,progress,journey));break
    case 'journey':
      journey.sync();records.sync();family.sync()
      display(name,routeSheet(journey,flat,records,family,{
        specific,trail:specific?givenTrail:undefined,atPier:!trip&&!walker.route.length&&nearPin(walker.land,walker)?.id==='boat'
      }));break
    case 'album':
      if(camera)leaveFinder()
      display('album',album);void listPrints(get('prints'),flat);break
    case 'journal':display(name,screen.journal(walker.land,progress,journey));break
    case 'options':display(name,screen.options(walker,progress,flat,audio.active,
      !!document.fullscreenElement,document.fullscreenEnabled,!!trip,quality,hour,!!monitor,
      !!(journey.phase||journey.lines.length||records.draft||records.works.length||family.draft||family.works.length)));break
    case 'reset':display(name,screen.reset);break
  }
}
const lamplight=nightHUD()
// Receiving a checkpoint must not put a second tab into the first
// tab's boat. Only an explicit resume takes the helm.
let nightElsewhere=false
function visiting(){return !nightElsewhere&&walker.land==='river'&&journey.active?journey.night:undefined}
function nightMark(turn?:Turn):Landmark{
  if(turn==='return')return {...threshold,pos:slip('canal'),marker:{x:3.34,z:-16.28},id:'back-to-boat',name:'乌篷船'}
  if(turn==='roam')return {...threshold,pos:{x:6.28,z:-12.15},marker:{x:.33,z:-5.15},id:'snow-bank',name:'沿岸赏景'}
  return threshold
}
function rememberBoat(){
  if(trip&&!trip.passage&&visiting()?.stage==='sailing')journey.anchor(recordWake(trip))
}
function pauseVisit(){
  if(!visiting())return
  rememberBoat()
  journey.pause()
  walker.cancel();trip?.stop()
  afterDock=resumePin=approaching=undefined
  lamplight.clear()
  resetVoyage()
  needsDraw=true;lastLabel=lastProximity=lastGuide=''
}
function resumeVisit(){
  const note=visiting()
  if(!note)return
  if(note.stage==='sailing'&&!trip){
    trip=driftwood(note.wake)
    lastPier=trip.landed;heardBell=false
    initHUD()
  }else if(note.stage==='casting'&&!trip&&nearPin('river',walker)?.id==='boat'){
    boardAction();return
  }
  if(note.stage==='read'&&note.turn){
    display('compare',compareNight(note.turn,note.paper,journey.trail,note.tap))
  }
  needsDraw=true;updateHUD()
}
function startNight(){
  if(knownDialog!=='story'||active?.id!=='boat'||trip||nearPin('river',walker)?.id!=='boat')return
  if(journey.night){follow();return}
  if(!journey.embark(flat))return
  nightElsewhere=false
  closeSheet()
  boardAction()
}
function visitNext(){
  const note=visiting()
  if(!note||sheet.open||trip?.passage)return
  if(trip?.auto||walker.route.length){
    trip?.stop();walker.cancel()
    afterDock=approaching=undefined
  }else if(note.stage==='casting'){
    if(nearPin('river',walker)?.id==='boat')boardAction()
    else guide(findPin('boat')!)
  }else if(note.stage==='sailing'){
    if(!trip)resumeVisit()
    else if(trip.landed==='canal')disembark()
    else trip.sail('canal')
  }else if(note.stage==='ashore'){
    if(!closeToLight(walker))guide(threshold)
    else{
      display('night',chooseNight(note.paper))
    }
  }else if(note.turn){
    if(note.stage==='chosen'){
      const fresh=progress.award('boat')
      if(!journey.compare())return
      markPins()
      if(fresh)audio.chime('stamp')
      notify({type:'stamp',...details(),id:'boat'})
      if(progress.total('river')===5)notify({type:'complete',...details()})
    }
    display('compare',compareNight(note.turn,note.paper,journey.trail,note.tap))
  }
  needsDraw=true;updateHUD()
}
function openRing(){
  const stage=view,note=visiting()
  if(!stage||!enabled()||flat||note?.stage!=='ashore'||note.paper||!closeToLight(walker)||walker.route.length)return
  display('knocker','<section id="ring-study"><header><h2 id="heading">近看门环</h2></header></section>')
  const el=get('ring-study')
  const here=()=>knownDialog==='knocker'&&sheet.open&&el.isConnected&&stage===view
  const back=()=>{if(here())closeSheet()}
  const failed=()=>{
    if(!here())return
    closeSheet()
    message('近景暂时打不开，可点「观灯」继续。',3300)
  }
  void import('./ring-touch').then(({handleRing})=>{
    if(!here())return
    studio=handleRing(sheet,el,stage,{
      back,failed,
      choose:tap=>{
        if(!here()||paused||!visible||document.hidden||visiting()?.stage!=='ashore'||!closeToLight(walker))return false
        if(!journey.choose('knock',tap))return false
        updateHUD();return true
      },
      impact:force=>{if(here())audio.metalTap(force)},
      read:()=>{
        if(!here()||visiting()?.stage!=='chosen')return
        closeSheet()
        visitNext()
      }
    })
    if(paused||!visible||document.hidden)studio.pause(true)
  }).catch(failed)
}
function decideNight(turn:Turn){
  if(knownDialog!=='night'||!visiting()||!closeToLight(walker)||!journey.choose(turn))return
  closeSheet()
  if(turn==='knock')audio.knock()
  if(turn==='return'||turn==='roam'){
    guide(nightMark(turn))
  }
  needsDraw=true;updateHUD()
}
function writeNight(value:string){
  if(knownDialog!=='compare'||!visiting())return
  if(!isThought(value)){
    get('thought-status').textContent='请选择一句，或用 1 至 24 个字写下想法。请用文字和常用标点。'
    const field=get<HTMLInputElement>('thought')
    field.setAttribute('aria-invalid','true')
    field.focus()
    get('thought-status').scrollIntoView({block:'nearest'})
    return
  }
  if(!journey.reflect(value))return
  closeSheet()
  lamplight.clear();resetVoyage()
  initHUD();updateHUD()
  boardAt('canal')
}
const wantsBell=()=>journey.active&&journey.phase==='bell'
const atBridge=()=>!!trip?.bell&&!trip.auto
function inStory(id:string){
  return journey.target===id&&(id==='bell'?atBridge():!trip&&nearPin(walker.land,walker)?.id===id)
}
let otherHearing=0

function listenByBoat(){
  const boat=trip,pin=active
  if(!boat||pin?.id!=='bell'||!atBridge()||pair||rehearsal||visiting()||
    knownDialog!=='story'||!sheet.querySelector('[data-do="audition"]'))return
  audio.hush()
  const guided=inStory('bell'),epoch=progress.data.epoch,revision=otherHearing
  display('listening','<div id="opening-sound" class="pad"><h2 id="heading">听雨桥 · 停舟</h2></div>')
  const pending=get('opening-sound')
  const back=()=>openTale(pin,false,true)
  void import('./hearing').then(({soundscape,audition})=>{
    if(!pending.isConnected||!sheet.open||knownDialog!=='listening'||trip!==boat)return
    pending.outerHTML=soundscape
    studio=audition(sheet,boat,flat?undefined:view,audio,{back,trail:guided?journey.trail:undefined,keep(reach,audible,from){
      otherTab()
      if(knownDialog!=='listening')return
      if(epoch!==progress.data.epoch||trip!==boat||!atBridge()||
         guided!==inStory('bell')||otherHearing!==revision||
         (guided&&!journey.listen(audible?'sound':'silent',true,reach,from))||
         !progress.keepSound(reach)){
        closeSheet();message('行记已在别处更新，请重新停舟听钟。',3600);return
      }
      back()
    }})
    if(paused||!visible||document.hidden)studio.pause(true)
  }).catch(()=>{
    if(!sheet.open||knownDialog!=='listening'||trip!==boat)return
    back()
    sheet.querySelector('.listen-way')?.insertAdjacentHTML('beforebegin',
      '<p role="status">暂时无法看水纹，仍可读诗或直接听钟。</p>')
  })
}
function fromTable(){
  display('journal',screen.journal('river',progress,journey))
  const leaf=sheet.querySelector<HTMLDetailsElement>('.meal-leaf')
  if(!leaf)return
  leaf.open=true
  const next=sheet.querySelector<HTMLElement>('.one-table')||leaf.querySelector<HTMLElement>('summary')
  next?.focus({preventScroll:true})
  next?.scrollIntoView({block:'center'})
}
async function copyTable(){
  if(rehearsal||!sheet.open||!sheet.querySelector('.meal-leaf[open] + .one-table'))return
  const change=progress.sync()
  const {tea,meal}=progress.data
  if(change==='reset'||change==='collection'||!tea||meal===undefined){fromTable();return}
  display('print',`<div id="meal-copy" class="pad"><h2 id="heading">一茶一饭</h2>
    <div id="print"><p class="caption" role="status">整理两次选择…</p></div>
    <div class="story-bottom"><button data-do="meal-book" class="secondary">回行记</button></div></div>`)
  const root=get('meal-copy')
  try{
    const {pressTable}=await import('./meal-print')
    if(!root.isConnected)return
    const shot=!flat&&walker.land==='river'&&view?async()=>{
      const {setOut}=await import('./rice-table')
      if(!root.isConnected||!view)throw Error('Page changed')
      needsDraw=true
      return view.mealPicture(setOut,{u:meal,rest:setting(meal)})
    }:undefined
    await pressTable(root,meal,tea,shot)
  }catch{
    if(root.isConnected)root.querySelector('.caption')!.textContent='制笺暂时不可用。两次选择仍可在行记查看，请回行记重试。'
  }
}
type CanalPick={code:Labour;epoch?:string;expected?:Labour}
function workOnCanal(){
  const pin=active
  if(pin?.id!=='canal'||knownDialog!=='story'||!sheet.querySelector('[data-do="canal"]')||rehearsal||trip)return
  const en=!!sheet.querySelector('.tale[lang=en]')
  const {epoch,labour:expected}=progress.data
  const back=()=>openTale(pin,false,false,true)
  display('canal',`<div id="canal-prep" class="pad"><h2 id="heading">${en?'Preparing the bench…':'正在铺开两案…'}</h2></div>`)
  const pending=get('canal-prep')
  const here=()=>sheet.open&&knownDialog==='canal'&&active===pin
  void import('./canal-study').then(({canalStudy})=>{
    if(!pending.isConnected||!here())return
    const note=applicable(crossing,pin.id,progress)
    studio=canalStudy(sheet,pending,en,flat,expected,back,code=>{
      if(!here())return
      if(progress.sync()==='reset'||progress.data.epoch!==epoch){
        closeSheet()
        message(en?'Journal reset. Nothing saved.':'行记已清空，本次没有写入。')
      }else reveal(2,{work:{code,expected,epoch}})
    },note?.to==='canal'?firstTask(note.hearing):undefined)
    if(paused||!visible||document.hidden)studio.pause(true)
  }).catch(()=>{
    if(!here())return
    back()
    sheet.querySelector('[data-do="canal"]')?.insertAdjacentHTML('afterend',
      `<p role="status" class="bridge-error">${en?'Could not open the bench. Retry or read the passage.':'案上模型暂未打开，可重试或直接读原文。'}</p>`)
  })
}
type CourtPick={code:Hearing;epoch?:string;expected?:Hearing}
function lookFromBridge(){
  const pin=active
  if(pin?.id!=='law'||knownDialog!=='story'||!sheet.querySelector('[data-do="hearing"]')||rehearsal||trip)return
  const en=!!sheet.querySelector('.tale[lang=en]')
  const {epoch,hearing:expected}=progress.data
  const back=()=>openTale(pin,false,false,true)
  display('hearing',`<div id="hearing-prep" class="pad"><h2 id="heading">${en?'Unfolding the bridge…':'展开桥景…'}</h2></div>`)
  const pending=get('hearing-prep')
  const here=()=>sheet.open&&knownDialog==='hearing'&&active===pin
  void import('./bridge-study').then(({bridgeStudy})=>{
    if(!pending.isConnected||!here())return
    const note=applicable(crossing,pin.id,progress)
    studio=bridgeStudy(sheet,pending,en,flat,expected,back,code=>{
      if(!here())return
      if(progress.sync()==='reset'||progress.data.epoch!==epoch){
        closeSheet()
        message(en?'Journal reset. Nothing saved.':'行记已清空，本次没有写入。')
      }else reveal(2,{witness:{code,expected,epoch}})
    },note?.to==='law'?firstView(note.labour):undefined)
    if(paused||!visible||document.hidden)studio.pause(true)
  }).catch(()=>{
    if(!pending.isConnected||!here())return
    back()
    sheet.querySelector('[data-do="hearing"]')?.insertAdjacentHTML('afterend',
      `<p role="status" class="bridge-error">${en?'Could not open the model. Retry or read the passage.':'桥景暂时打不开，可重试或直接读原文。'}</p>`)
  })
}
function canVisitPunt(){
  return !trip&&!exhibit&&!rehearsal&&!camera&&!visiting()&&!journey.active&&!chronicle.active&&
    !pair&&walker.land==='river'&&!flat&&!!view?.boatman
}
function paintBoatman(){
  if(view?.boatman&&!flat&&!loading&&sheet.open&&!sheet.querySelector('.on-paper')&&!document.hidden){
    view.draw(walker,0,false,undefined,progress.data.pier,false,undefined,'punt')
  }
}
function hearBoatman(paper:boolean,en=puntEnglish){
  const opening=knownDialog!=='boatman'
  puntEnglish=en
  progress.sync()
  display('boatman',boatTalk(progress.data.meal,en,paper))
  const source=sheet.querySelector<HTMLDetailsElement>('.punt-source')
  source?.addEventListener('toggle',()=>{
    if(source.open&&source.isConnected)source.scrollIntoView({block:'start'})
  })
  if(opening&&!paper)paintBoatman()
}
function toBoatman(pin:Landmark){
  if(!view||!canVisitPunt())return
  walker.eyes=true
  syncEyes();view.dolly(0)
  if(sheet.open)closeSheet()
  guide(pin)
}
function meetBoatman(review=false){
  if(rehearsal||trip||pair||visiting()||chronicle.active||journey.active)return
  const paper=review||!canVisitPunt()
  return {paper,start(en:boolean){
    if(knownDialog!=='story'||active?.id!=='rice')return
    if(paper||!canVisitPunt()||!view?.boatman){hearBoatman(true,en);return}
    puntEnglish=en
    toBoatman(landing(view.boatman))
  }}
}
function openMeal(){
  const pin=active
  if(pin?.id!=='rice'||knownDialog!=='story'||!sheet.querySelector('[data-do="meal"]')||rehearsal||trip)return
  const en=!!sheet.querySelector('.tale[lang=en]')
  const {epoch,meal:expected}=progress.data
  const back=()=>openTale(pin,false,false,true)
  display('meal',`<div id="rice-prep" class="pad"><h2 id="heading">${en?'Setting the table…':'摆好碗筷…'}</h2></div>`)
  const pending=get('rice-prep')
  const here=()=>sheet.open&&knownDialog==='meal'&&active===pin
  void import('./rice-supper').then(({supper})=>{
    if(!pending.isConnected||!here())return
    studio=supper(sheet,pending,en,flat?undefined:view,{
      back,previous:expected,compare:u=>{if(here())reveal(2,{meal:{u,expected,epoch}})}
    })
    if(paused||!visible||document.hidden)studio.pause(true)
  }).catch(()=>{
    if(!pending.isConnected||!here())return
    back()
    const line=sheet.querySelector('[data-do="meal"]')
    line?.insertAdjacentHTML('afterend',`<p role="status">${en?'The table could not load. Retry or read the passage.':'未能摆好饭桌，请重试或继续读原文。'}</p>`)
  })
}
function openTale(pin:Landmark,review=false,fromBoat=false,returning=false){
  if(trip&&!review&&pin.id==='bell'&&trip.bell){
    trip.stop();afterDock=undefined
  }else if(!review&&(nearPin(walker.land,walker)?.id!==pin.id||!!walker.route.length)){
    walkTo(pin);return
  }
  if(review&&!progress.has(pin.id))return
  if(review||pair?.pin!==pin.id)pair=undefined
  const prior=review?undefined:crossing
  crossing=applicable(prior,pin.id,progress)
  // A reading pause must not discard the settled shoulder framing.
  if(walker.route.length)walker.cancel()
  active=pin
  display('story',screen.story(pin,progress,undefined,review,false,!!trip))
  if(pair)pairedReading(sheet,pair)
  else if(!review&&inStory(pin.id))storyStep(sheet,journey,pin.id,false)
  if(!pair&&pin.id==='bell'){
    const guided=!review&&inStory(pin.id)
    if(!review&&!rehearsal&&atBridge()&&!visiting()){
      const listen=sheet.querySelector<HTMLElement>('.listen')!
      listen.insertAdjacentHTML('beforebegin',`<div class="listen-way">
        <button data-do="audition">${icon('star')} ${flat?'看图 · 辨远近':'回到船上 · 辨远近'}</button>
      </div>`)
      sheet.querySelector('.listen-way')!.append(listen)
    }
    heardHere(sheet,guided?journey.reach:progress.data.reach,review,progress.local&&(!guided||journey.local))
  }
  if(!rehearsal&&!trip&&pin.id==='canal'){
    if(!review)sheet.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',
      `<button class="boarding canal-entry" data-do="canal">${icon('canal')}<span><b>水路背后，有哪些人？</b><small>试着引水、合舟 · 教学示意</small></span></button>`)
    else if(progress.data.labour)sheet.querySelector('blockquote')?.insertAdjacentHTML('afterend',labourNote(progress.data.labour))
  }
  if(!rehearsal&&!trip&&pin.id==='law'){
    if(!review)sheet.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',
      `<button class="boarding bridge-entry" data-do="hearing">${icon('law')}<span><b>同一刻，桥下与车上</b><small>拨动桥景 · 当代演绎</small></span></button>`)
    else if(progress.data.hearing)sheet.querySelector('blockquote')?.insertAdjacentHTML('afterend',bridgeNote(progress.data.hearing))
  }
  if(!review&&!rehearsal&&!trip&&pin.id==='rice'){
    sheet.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',
      `<button class="boarding meal-entry" data-do="meal">${icon('rice')}<span><b>把饭放在哪里？</b><small>先摆一碗饭 · 当代设想</small></span></button>`)
  }
  if(!rehearsal&&!trip&&(pin.id==='law'||pin.id==='canal')){
    if(crossing)incoming(sheet,crossing)
    else if(prior)checkReading(sheet,pin.id,progress,prior)
    if(review)afterStudy(sheet,pin.id,progress,undefined,false)
  }
  if(!rehearsal&&!pair&&!trip&&review&&pin.id==='rice')placeInBook(sheet,progress,undefined,meetBoatman(true))
  if(!rehearsal&&!pair&&!trip&&pin.id==='tea'&&progress.data.meal!==undefined){
    sheet.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',atTea(progress.data.meal,progress.data.tea?.guest))
  }
  if(!returning&&!fromBoat&&(!wantsBell()||pin.id!=='bell'))audio.chime(pin.id==='bell'?'bell':pin.id==='drum'?'drum':'open')
  if(!review&&!pair&&pin.id==='boat'&&!trip&&(!journey.phase||journey.phase==='boat'||journey.phase==='finished')){
    sheet.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',inviteNight(flat,journey.night))
    const alternate=sheet.querySelector('.story-text h3')
    if(alternate)alternate.textContent='也可猜一猜，书里的王子猷怎么做？'
  }
  if(!rehearsal&&!pair&&!trip&&(review||!inStory(pin.id)))readTale(sheet,{
    id:pin.id,review,total:progress.total(pin.land),resume:!!journey.night,tea:progress.data.tea
  })
  if(!returning&&!review&&!fromBoat)notify({type:'visit',...details(),id:pin.id})
}
type StudyChoice={meal:Prompt}|{witness:CourtPick}|{work:CanalPick}
function reveal(value:number,choice?:StudyChoice){
  const answer=choice&&'meal' in choice?choice.meal:undefined
  const witness=choice&&'witness' in choice?choice.witness:undefined
  const work=choice&&'work' in choice?choice.work:undefined
  const built=work&&knownDialog==='canal'&&active?.id==='canal'
  const compared=witness&&knownDialog==='hearing'&&active?.id==='law'
  const served=!!answer&&knownDialog==='meal'&&active?.id==='rice'
  if(!active||!served&&!compared&&!built&&(knownDialog!=='story'||!sheet.querySelector('[data-choice]')))return
  const guided=!pair&&inStory(active.id)
  if(guided&&(value!==0&&value!==1||active.id==='bell'&&!journey.hearing))return
  const fresh=progress.award(active.id)
  if(guided)journey.read(active.id,value,atBridge())
  display('story',screen.story(active,progress,value,false,fresh,!!trip))
  if(work&&built){
    const status=progress.keepLabour(work.code,work.expected,work.epoch)
    sheet.querySelector('blockquote')?.insertAdjacentHTML('afterend',labourNote(work.code,status))
  }
  if(served)placeInBook(sheet,progress,answer,meetBoatman())
  if(witness&&compared){
    const status=progress.keepHearing(witness.code,witness.expected,witness.epoch)
    sheet.querySelector('blockquote')?.insertAdjacentHTML('afterend',bridgeNote(witness.code,status))
  }
  if(built||compared)afterStudy(sheet,active.id,progress,crossing,!!pair)
  if(!rehearsal&&!guided&&!pair&&!trip&&active.id==='tea'&&progress.data.meal!==undefined){
    sheet.querySelector('blockquote')?.insertAdjacentHTML('afterend',atTea(progress.data.meal,progress.data.tea?.guest))
  }
  if(pair)pairedReading(sheet,pair)
  else if(guided)storyStep(sheet,journey,active.id,true)
  if(!pair&&active.id==='bell')heardHere(sheet,guided?journey.reach:progress.data.reach,true,progress.local&&(!guided||journey.local))
  if(!rehearsal&&!pair&&!trip&&!guided)readTale(sheet,{
    id:active.id,choice:value,review:false,total:progress.total(active.land),resume:!!journey.night,tea:progress.data.tea
  })
  markPins()
  if(fresh)audio.chime('stamp')
  notify({type:'stamp',...details(),id:active.id})
  if(progress.total(active.land)===5)notify({type:'complete',...details()})
  if(pair?.second)notify({type:'theme-complete',...details(),id:pair.theme.id})
}
function openStudy(id:Study){
  if(!progress.has(id))return
  const site=findPin(id)!
  if(sheet.open?knownDialog!=='story'||active?.id!==id:!!trip||nearby?.id!==id)return
  const writing=id==='catkin'&&inStory(id)&&journey.phase==='verse'&&(!sheet.open||!sheet.querySelector('[data-journal]'))
  function record(verse?:string){
    progress.completeStudy(id,verse)
    const done=journey.phase==='finished'
    const completed=writing&&verse&&journey.finish(verse,true)
    if(progress.data.studied.includes(id))notify({type:'practice',...details(),scene:site.land,id,count:progress.total(site.land)})
    if(completed&&!done)notify({type:'route-complete',...details(),id:routeId})
    return progress.local&&(!writing||journey.local)
  }
  if(id==='catkin'){
    display('practice',pavilion)
    studio=playSnow(sheet,flat,{
      words:writing&&journey.trail?{trail:journey.trail,turn:journey.echo?.turn,reach:journey.reach}:undefined,
      verse:writing?undefined:progress.data.verse,record,journey:writing?()=>panel('journey'):undefined,
      picture:!flat&&walker.land==='snow'?()=>{closeSheet();takePhoto()}:undefined
    })
  }else{
    const words=practiceWords(sheet)
    display('practice',workshop(id,words))
    const edition=progress.data.epoch
    studio=practise(sheet,id,flat,{
      strike:delay=>audio.listen('drum',delay),record,
      book:{
        current:()=>progress.data.tea,
        write:(note,key)=>progress.keepTea(note,key,edition),
        local:()=>progress.local&&!progress.temporary
      },
      atCounter:()=>!!view?.keeper&&!trip&&nearPin(walker.land,walker)?.id==='tea'
    },words)
  }
}
function card(land:Land){
  if(progress.total(land)!==5)return
  display('print',souvenir(land));void paintCard(land,progress,get('print'))
}
function atPier(pier:Pier,onFoot=false){
  const pos=onFoot?slip(pier):quay(pier)
  walker.cancel();walker.x=pos.x;walker.z=pos.z;walker.speed=0
  walker.yaw=walker.face=onFoot?ashoreHeading(pier):pier==='boat'?.457:-2.78
  walker.pitch=.167;walker.eyes=false
  progress.setPier(pier);persist()
}
function ashore(pier:Pier,crossed=false){
  const landed=visiting()?.stage==='sailing'&&pier==='canal'&&journey.alight()
  atPier(pier,crossed)
  if(landed&&!crossed){
    walker.face=walker.yaw=ashoreHeading('canal');walker.pitch=.044
    persist()
  }
  trip=undefined;lastPier=undefined
  initHUD();updateHUD()
  audio.chime('arrive')
  if(landed){afterDock=undefined;return}
  if(afterDock){const target=afterDock;afterDock=undefined;guide(target)}
  else message('已在'+pierNames[pier]+'上岸')
}
function setPassage(pass?:Passage){
  if(trip)trip.passage=pass
  crossingButton.hidden=!pass
  if(pass){
    game.dataset.passage=pass.aboard?'boarding':'landing'
    crossingButton.innerHTML=(pass.aboard?'踏板登舟':'靠岸下船')+'<span>跳过 →</span>'
    view?.dolly(0);lensScale.hidden=toast.hidden=true
    lastTime=0
  }else delete game.dataset.passage
  needsDraw=true
}
function settlePassage(){
  const cross=trip?.passage
  if(!cross)return
  setPassage()
  if(cross.aboard){
    if(visiting()?.stage==='casting')journey.launch()
    else journey.board(cross.port)
    initHUD();updateHUD()
  }else ashore(cross.port,true)
  game.focus({preventScroll:true})
}
function disembark(){
  if(!trip?.landed)return
  if(flat||reduced.matches){ashore(trip.landed);return}
  trip.stop()
  setPassage(new Passage(trip.landed,false,-.244))
}
function takeBoat(pier:Pier,animated:boolean){
  const face=walker.face
  atPier(pier,animated);trip=new Skiff(pier)
  lastPier=pier;heardBell=false
  if(animated)setPassage(new Passage(pier,true,face))
  else if(visiting()?.stage==='casting')journey.launch()
  else journey.board(pier)
  initHUD();updateHUD();audio.chime('open')
  game.focus({preventScroll:true})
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
  boardAt(pier)
}
function boardAt(pier:Pier){
  if(trip||walker.land!=='river')return
  closeSheet();input.reset()
  if((flat||reduced.matches)&&nearPin('river',walker)?.id===pier){takeBoat(pier,false);return}
  const end=slip(pier)
  if(distance(walker,end)<.035){takeBoat(pier,true);return}
  if(!walker.go(end)){message('靠近渡口的跳板再试一次');return}
  approaching={pier,route:walker.route}
  walker.turning=true
  resumePin=lastArrival=undefined
  needsDraw=true;hideTips();updateHUD()
  game.focus({preventScroll:true})
}
function sailStep(delta:number,lateral:number,forward:number,sprint:boolean){
  if(!trip)return
  if(lateral||forward){afterDock=undefined;hideTips()}
  trip.update(delta,lateral,forward,sprint,reduced.matches)
  // Keep the flight and the bow on the same simulation clock. The
  // renderer may skip multiple frames while the boat keeps travelling.
  view?.egret?.advance(delta,trip,true,reduced.matches)
  if(trip.bell&&!heardBell){heardBell=true;if(!wantsBell()&&!visiting())audio.chime('bell')}
  if(!trip.bell)heardBell=false
  if(trip.landed!==lastPier){
    lastPier=trip.landed
    if(lastPier){
      if(afterDock){disembark();return}
      audio.chime('arrive')
      if(visiting())journey.anchor(recordWake(trip))
      else message(pierNames[lastPier]+'已到，点上岸继续步行')
    }
  }
}
// A caller's approach finishes only when the two people face each other.
// The walker can be on the last stone before the framing has settled.
function walkingToCaller(){
  return !!encounter&&walker.route===encounter.route&&
    (walker.target===encounter.pin||walker.arrived===encounter.pin)
}
let holdingStop:{id:number;course:Walker['route'];button:Element}|undefined
const releaseStop=()=>{holdingStop=undefined}
function releaseCaller(){
  releaseStop()
  if(view?.resident)view.resident.actor.invited=false
  encounter=undefined
}
function greet(){
  if(trip||visiting())return
  if(flat){
    walker.cancel()
    display('chat',streetTalk(walker.land,true,progress))
    return
  }
  const caller=view?.resident?.actor
  if(!caller)return
  const pin=meet(walker,caller)
  closeSheet()
  if(!pin){message('此处不便停步，往街巷里走一点再问路');return}
  guide(pin)
  if(walker.target===pin){
    caller.invited=true
    encounter={pin,route:walker.route}
  }
}
let gesture:Gesture|undefined,answer:Directions|undefined
let lastGesture=0
function resetGesture(){
  gesture=answer=undefined
  lastGesture=0
  delete game.dataset.pointing
}
function paintTalk(){
  if(!view||flat||loading)return
  view.draw(walker,0,false,undefined,progress.data.pier,false,undefined,true,gesture)
  if(gesture?.amount===1)game.dataset.pointing=gesture.way.id
  else delete game.dataset.pointing
}
function reply(question=''){
  delete game.dataset.pointing
  answer=describeWay(walker,question)
  display('chat',streetTalk(walker.land,flat,progress,question,answer))
  lastGesture=performance.now()
}
// The conversation pauses both walkers. Spend frames only on a short
// indication, without enqueuing animation behind a busy graphics device.
function talkFrame(){
  if(!view||flat||loading||paused||!visible||document.hidden)return
  if(gesture?.way===answer&&(!gesture||gesture.amount===1))return
  const ms=performance.now()
  if(!reduced.matches&&(ms-lastGesture<42||view.busy(ms,false)))return
  const dt=Math.min(ms-lastGesture,420)
  lastGesture=ms
  if(reduced.matches)gesture=answer?{way:answer,amount:1}:undefined
  else if(gesture&&gesture.way!==answer){
    gesture.amount=Math.max(0,gesture.amount-dt/650)
    if(gesture.amount===0)gesture=undefined
  }else if(answer){
    gesture??={way:answer,amount:0}
    gesture.amount=Math.min(1,gesture.amount+dt/1020)
  }
  paintTalk()
}
function tryChat(){
  const actor=view?.resident?.actor
  if(!encounter||!actor)return
  const {route,pin}=encounter
  if(trip||visiting()||walker.route!==route||walker.target!==pin&&walker.arrived!==pin){
    releaseCaller();return
  }
  if(route.length||walker.turning||view?.settling()||holdingStop?.course===route)return
  releaseCaller()
  if(distance(actor,walker)>2.7){updateHUD();message('对方让开了路，可再靠近一些');return}
  // Freeze a settled full-resolution picture behind the conversation.
  paintTalk()
  // The last walking paint can still be queued. A dialog suspends the loop,
  // so publish arrival and retire the route in this same settled frame.
  updateHUD()
  display('chat',streetTalk(walker.land,false,progress))
}
function guide(pin:Landmark){
  if(!walker.go(pin.pos,pin)){taleOnArrival=undefined;message('这条路暂时不通，请换个位置再试');return}
  lastArrival=undefined;resumePin=undefined
  needsDraw=true;hideTips()
  // A route can start within reach of its destination. Remove old actions before the next tap.
  if(!loading)updateHUD()
}
function walkTo(pin:Landmark,reading?:{pair?:Pair;lang?:Lang;carry?:Across}){
  pauseVisit()
  taleOnArrival=reading?{pin,lang:reading.lang,carry:reading.carry}:undefined
  closeSheet()
  pair=reading?.pair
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
function arrivedForReading(){
  if(!taleOnArrival||!enabled())return
  const {pin,lang,carry}=taleOnArrival
  if(pin.land!==walker.land)return
  if(holdingStop?.course===walker.route)return
  if(trip){
    if(pin.id!=='bell'||!atBridge())return
  }else if(nearby!==pin||walker.route.length||walker.turning||view?.settling())return
  taleOnArrival=undefined
  crossing=carry
  if(!trip&&!pair&&!inStory(pin.id))setVisitor(pin.id,lang)
  openTale(pin)
}
function follow(){
  chronicle.pause()
  const resuming=journey.paused||nightElsewhere
  nightElsewhere=false
  if(!journey.active){
    const angle=knownDialog==='journey'?sheet.querySelector<HTMLSelectElement>('#poem-trail')?.value:undefined
    journey.start(isTrail(angle)?angle:undefined)
  }
  givenTrail=undefined
  closeSheet()
  if(journey.night){
    if(walker.land!=='river'){void enter('river');return}
    if(trip&&(journey.night.stage!=='sailing'||resuming)){
      trip=undefined;lastPier=undefined;initHUD()
    }
    resumeVisit()
    return
  }
  const site=nearPin(walker.land,walker)?.id
  const target=journey.target
  // A deliberately started or resumed guide can offer to walk, but it
  // never reads a page, listens, writes a poem or awards a stamp for you.
  if(target==='bell'&&trip){
    if(atBridge()){openTale(findPin('bell')!);return}
    afterDock=undefined;trip.sail('bell');needsDraw=true;updateHUD()
    return
  }
  if(target==='bell'&&journey.echo&&walker.land==='river'&&site==='canal'){boardAction();return}
  const pin=findPin(target==='catkin'?'catkin':target==='bell'&&journey.echo?'canal':'boat')!
  if(trip||walker.land!==pin.land||walker.route.length||pin.id!==site){walkTo(pin);return}
  if(journey.phase==='board'||target==='bell'){boardAction();return}
  if(journey.phase==='verse'){openStudy('catkin');return}
  openTale(pin)
}
function readyToWrite(){
  return chronicle.active&&!trip&&!walker.route.length&&chronicle.pin===nearPin(walker.land,walker)?.id&&!!chronicle.pin
}
function pathConflict(){
  chronicle.pause();closeSheet();updateHUD()
  message('另一页已更新这条路线。请从行记重新打开。',3500)
}
function recordStep(){
  if(!chronicle.active){panel(chronicle.spec.id);return}
  if(chronicle.complete){void openRecords('finish');return}
  const pin=findPin(chronicle.pin||'')
  if(!pin)return
  if(!readyToWrite()){walkTo(pin);return}
  void openRecords(chronicle.pending===undefined?'activity':'compare')
}
let pathStyle:Promise<void>|undefined
function routeStyles(){
  return pathStyle??=new Promise<void>((resolve,reject)=>{
    const link=document.createElement('link')
    link.rel='stylesheet';link.href='./paths.css'
    link.onload=()=>resolve()
    link.onerror=()=>{pathStyle=undefined;link.remove();reject(Error('Missing route styles'))}
    document.head.append(link)
  })
}
// Keep the intent (including a private lens) in this open sheet only.
function retryPrompt(gate:HTMLElement,retry:()=>void,en=false){
  if(!gate.isConnected||!sheet.open)return
  gate.textContent=en?'Guide unavailable. Check the connection and try again.':'这页暂未取到。检查网络后可在这里重试。'
  const button=document.createElement('button')
  button.className='primary'
  button.dataset.retryReading=''
  button.textContent=en?'Try again':'重新打开'
  button.onclick=()=>{
    if(paused||!sheet.open||!gate.isConnected||button.disabled)return
    button.disabled=true
    retry()
  }
  gate.after(button)
}
async function openRecords(page:PathPage,index=0,book=chronicle){
  const inherited=book===family
  opened=book
  let present=pathCodes.get(book)
  if(!present){
    display('records','<div class="pad optional-page"><h2 id="heading">'+book.spec.title+'</h2><p id="open-records" role="status">正在取简…</p></div>')
    const gate=get('open-records')
    try{
      const module=inherited?import('./family-route').then(m=>m.familyRoute):import('./history-route').then(m=>m.historyRoute)
      ;[present]=await Promise.all([module,routeStyles()])
      pathCodes.set(book,present)
    }catch{
      retryPrompt(gate,()=>void openRecords(page,index,book))
      return
    }
    if(!gate.isConnected||!sheet.open)return
  }
  if(book.sync()&&page!=='home'){pathConflict();return}
  const i=book.index
  const move=(lens?:Lens,restart=false)=>{
    if(!book.resume(flat,lens,restart)){pathConflict();return}
    if(book!==chronicle)chronicle.pause()
    chronicle=book
    if(inherited)givenLens=undefined
    pauseVisit();journey.pause()
    closeSheet();recordStep();updateHUD()
  }
  const leave=()=>{
    if(chronicle===book){chronicle.pause();walker.cancel();afterDock=undefined}
    closeSheet();updateHUD()
    if(book.draft)message('本次记录已暂停 · 从行记的旅程入口继续')
  }
  const controls:PathControls={
    display:html=>display('records',html),routes:()=>panel('journey'),begin:move,leave,
    show:(where,edition)=>{void openRecords(where,edition,book)},
    choose:(pick,paper)=>{
      if(chronicle!==book||!readyToWrite()||!book.seal(i,pick,paper)){pathConflict();return}
      void openRecords('compare')
    },
    rewrite:()=>{
      if(chronicle!==book||!book.reconsider(i)){pathConflict();return}
      recordStep()
    },
    accept:()=>{
      const id=book.pin
      if(chronicle!==book||!id||!readyToWrite()||!book.accept(i)){pathConflict();return}
      // The family activities are separate from Lu Yu, Tiying and the terrace.
      if(!inherited)progress.award(id)
      markPins()
      recordStep()
    },
    finish:line=>{
      if(chronicle!==book||!book.finish(line)){pathConflict();return}
      notify({type:'route-complete',...details(),id:book.spec.id})
      updateHUD();void openRecords('work')
    },
    preview:frame=>{
      if(!view||flat||!inherited&&walker.land!=='snow')return Promise.reject(Error('Paper route'))
      return view.detailView(frame)
    },
    sound:delay=>audio.listen('drum',delay)
  }
  routeScreen=present(sheet,book,page,index,flat,controls,inherited?givenLens:undefined)
  routeScreen.pause(paused||!visible||document.hidden)
}
function nextPin(){return progress.next(walker.land,nearby?.id)}
function updateLead(){
  if(walkingToCaller()){lead.hidden=true;return}
  if(exhibit){exhibit.hud();return}
  if(resumePin===nearby||resumePin?.id==='punt-call'&&!canVisitPunt())resumePin=undefined
  if(chronicle.active&&!walker.route.length&&!trip?.auto){
    const inherited=chronicle===family
    const label=chronicle.complete?(inherited?'给后来人写信':'给自己的手记题跋'):readyToWrite()?(chronicle.pending===undefined?inherited?'接着理书':'接着记录':'对读原典')+' · '+findPin(chronicle.pin!)!.name:'继续去'+findPin(chronicle.pin!)!.name
    if(lead.dataset.label!==label){
      delete lead.dataset.go;delete lead.dataset.home
      lead.dataset.do='record-next';lead.dataset.label=label
      lead.innerHTML=icon('journal')+'<span>'+label+'</span>'+icon('down')
    }
    lead.hidden=false
    return
  }
  const home=!journey.phase&&!trip&&nearby?.id==='boat'&&!progress.has('boat')&&!resumePin
  const complete=journey.phase==='finished'&&nearby?.id==='catkin'
  if(!walker.route.length&&!trip?.auto&&(home||journey.active||complete)){
    const label=home?'问境 · 选旅程':complete?'看三站行记':journey.night?'接续雪夜访戴':journey.phase==='boat'?(nearby?.id==='boat'&&!trip?'一 · 读雪夜访戴':'一 · 去乌篷渡'):
      journey.phase==='board'?'一 · 登舟看雪':wantsBell()?trip?atBridge()?'二 · 停舟听钟':'二 · 划向听雨桥':'二 · 回渡口登舟':
      journey.phase==='verse'?'三 · 拂絮题句':'三 · 照雪梅读咏雪'
    if(lead.dataset.label!==label){
      delete lead.dataset.go
      lead.dataset.do=home||complete?'journey':'follow'
      lead.dataset.label=label
      lead.toggleAttribute('data-home',home)
      lead.innerHTML=icon('route')+'<span>'+label+'</span>'+icon('down')
    }
    lead.hidden=false
    return
  }
  if(lead.dataset.do){
    delete lead.dataset.do;delete lead.dataset.label;delete lead.dataset.home
  }
  const pin=walker.route.length||trip?undefined:resumePin||(nearby&&progress.has(nearby.id)?nextPin():undefined)
  if(!pin){if(!lead.hidden)lead.hidden=true;return}
  const label=(resumePin?'继续去':'下一处 · ')+pin.name
  if(lead.dataset.label!==label){
    lead.dataset.go=pin.id;lead.dataset.label=label
    lead.innerHTML=icon('route')+'<span>'+label+'</span>'+icon('down')
  }
  if(lead.hidden)lead.hidden=false
}
function displayedPins(){
  if(!exhibit)return landmarks[walker.land]
  return !exhibit.done&&exhibit.pin.land===walker.land?[exhibit.pin]:[]
}
function markPins(){
  if(!exhibit){
    counter.textContent=progress.total(walker.land)+'/5'
    get('book').setAttribute('aria-label','我的行记，当前已集 '+progress.total(walker.land)+' 枚印章')
  }
  const pins=displayedPins()
  pinNodes.forEach((el,i)=>{
    const pin=pins[i],done=progress.has(pin.id)
    el.classList.toggle('done',done)
    el.innerHTML=`<span class="flag">${pin.name}<small>${done?'再读':'读故事'}</small></span><span class="target">${icon(pin.id)}</span><span class="stalk"></span>`
  })
  if(flat){
    flatStage.innerHTML=`<div class="flat-content"><p><span id="flat-location">${lands[walker.land].label}</span> · 轻量游览图</p>${atlas(walker.land,progress,true,trip,exhibit?(pins[0]??null):undefined)}<small>点图上道路行走，点印记前往故事地点</small></div>`
    mapPosition(flatStage,walker,trip)
  }
  lastLabel=lastProximity=lastGuide='';needsDraw=true
}
function syncEyes(){
  eyes.setAttribute('aria-pressed',String(walker.eyes))
  eyes.setAttribute('aria-label',walker.eyes?'切换跟随视角':'切换第一人称')
}
function initHUD(){
  perform.hidden=lead.hidden=true;resumePin=undefined
  if(!trip)resetVoyage()
  place.textContent=lands[walker.land].label
  game.dataset.view=flat?'map':'3d'
  eyes.hidden=flat
  get('camera').hidden=get('compass').hidden=flat||!!exhibit
  syncEyes()
  beacons.replaceChildren()
  if(view?.boatman&&!exhibit&&!flat){
    puntButton.hidden=true
    beacons.append(puntButton)
  }
  if(view?.resident&&!exhibit){
    streetButton.hidden=true
    streetButton.setAttribute('aria-label','向'+callName(walker.land)+'问路')
    streetButton.innerHTML=icon('chat')+'问路'
    beacons.append(streetButton)
  }
  pinNodes=flat?[]:displayedPins().map(s=>{
    const el=document.createElement('button')
    el.className='beacon';el.hidden=true;el.dataset.pin=s.id
    beacons.append(el)
    return el
  })
  clearTimeout(hintTimer);hintTimer=0
  get('tips').classList.toggle('quiet',walker.framed&&!trip)
  markPins()
}
function updateFlatPosition(){
  // The map caption names the nearest open story, not a fixed landmark.
  const caption=get('flat-location'),name=nearby?.name||lands[walker.land].label
  if(caption.textContent!==name)caption.textContent=name
  mapPosition(flatStage,walker,trip)
}
function updateHUD(){
  reproject=undefined
  if(!streetButton.hidden)streetButton.hidden=true
  if(!puntButton.hidden)puntButton.hidden=true
  const w=walker
  const framed=w.framed&&!w.turning&&!w.route.length&&!view?.settling()&&!trip?w.arrived?.id||'':''
  if(game.dataset.composed!==framed)game.dataset.composed=framed
  if(trip){
    const night=visiting()
    nearby=waterHUD(trip,progress,pinNodes,view,wantsBell(),!!night)
    if(night)lamplight.draw(night,w,trip,view)
    else{lamplight.clear();updateLead()}
    if(flat)updateFlatPosition()
    return
  }
  if(w.arrived&&w.arrived!==lastArrival){
    lastArrival=w.arrived;audio.chime('arrive');persist()
  }
  const caller=walkingToCaller(),guided=!!w.route.length||caller
  nearby=exhibit?(exhibit.ready()?exhibit.pin:undefined):guided?undefined:nearPin(w.land,w)
  const night=visiting()
  if(night){
    const destination=w.destination
    route.hidden=!destination
    if(destination){
      const title='前往'+(w.target?.name||'目标')+' · '+Math.max(1,walkingMetres(w,w.route))+' m'
      if(lastGuide!==title){route.innerHTML=icon('route')+title+icon('close');lastGuide=title}
    }
    lamplight.draw(night,w,undefined,view)
    if(flat)updateFlatPosition()
    return
  }
  lamplight.clear()
  updateLead()
  if(!exhibit)updateBoard(nearby,progress.data.pier)
  const task=nearby?.id
  if(isStudy(task)&&progress.has(task)){
    if(perform.dataset.study!==task){
      perform.dataset.study=task
      perform.title=studyNames[task];perform.setAttribute('aria-label',studyNames[task])
      perform.innerHTML=icon(task)+'<span>'+(task==='tea'?'煮水':task==='catkin'?'咏雪':'击缶')+'</span>'
    }
    perform.hidden=false
  }else if(!perform.hidden)perform.hidden=true
  const label=guided?'停步':exhibit?(exhibit.done?'回看':nearby?'到场读':'引路'):chronicle.active&&nearby&&task===chronicle.pin?chronicle.pending===undefined?chronicle===family?'理书':'执笔':'对读':nearby?progress.has(nearby.id)?'重读':'读故事':nextPin()?'寻故事':'看行记'
  if(label!==lastLabel||lastProximity!==(nearby?.id||'')){
    action.classList.toggle('live',!!nearby)
    action.innerHTML=icon(guided?'close':nearby?'star':nextPin()?'route':'journal')+
      `<span>${label}</span><kbd>E</kbd>`
    action.setAttribute('aria-label',label+(nearby?' · '+nearby.name:''))
    lastLabel=label;lastProximity=game.dataset.near=nearby?.id||''
  }
  const next=w.destination
  route.hidden=!guided
  if(guided){
    const note=next?Math.max(1,walkingMetres(w,w.route))+' m':'取消'
    const title=caller?encounter!.pin.name:approaching?.route===w.route?'走向跳板':w.target?.name||'正在前往'
    if(lastGuide!==title+note){
      // Retain the same hit target (including its children) on pointer down/up.
      const digit=route.querySelector('strong')
      if(digit&&lastGuide.startsWith(title))digit.textContent=note
      else route.innerHTML=icon('route')+title+` <strong>${note}</strong> `+icon('close')
      lastGuide=title+note
    }
  }
  if(flat){updateFlatPosition();return}
  if(!view)return
  if(!mobile.matches)for(const {node,angle} of directions){
    const offset=wrap(angle-w.yaw)/1.873
    node.hidden=Math.abs(offset)>.54
    if(!node.hidden)node.style.left=(.5+offset)*100+'%'
  }
  const wid=game.clientWidth,h=game.clientHeight
  const head=get('head')
  const headerBottom=head.offsetTop+head.offsetHeight+10
  const low=guided?route.offsetTop+route.offsetHeight+10:headerBottom
  const margin=Math.max(9,head.offsetLeft-6)
  const bounds={left:margin,right:wid-margin,top:low,bottom:h-(h<=540?110:mobile.matches?158:94)}
  const used:typeof bounds[]=[]
  const residentHere=w.framed&&w.arrived?.id==='street-call'&&view.resident?.group.visible?view.resident.actor:undefined
  const speaker=residentHere&&view.project(residentHere,residentHere.y+1.57)
  const order=displayedPins().map((s,i)=>({s,i,d:distance(s.pos,w)})).sort((a,b)=>a.d-b.d)
  for(const {s,i,d} of order){
    const btn=pinNodes[i],close=s.id===nearby?.id
    if((s.id==='tea'&&w.eyes&&view.keeper?.offering)||!close&&(d>(mobile.matches?12.4:18.7)||w.target&&w.target.id!==s.id)){
      if(!btn.hidden)btn.hidden=true
      continue
    }
    const alt=s.id==='boat'?(exhibit?s.height+.25:2.39):floor(w.land,s.pos.x,s.pos.z)+s.height
    const host=s.id==='tea'&&close&&view.keeper?.group.visible?view.keeper.counter:undefined
    const face=speaker||host&&view.project(host,floor(w.land,host.x,host.z)+1.599)
    const pad=speaker?Math.max(30,h*.092):Math.max(19,h*.053)
    const portrait=face?{includeEdge:!!speaker,left:face.x-pad,right:face.x+pad,top:face.y-pad,bottom:face.y+pad}:undefined
    placeBeacon(btn,s,w,view.project(s.marker,alt),close,bounds,used,h*.395,close&&(exhibit||chronicle.active&&chronicle.pin===s.id)?label:'',portrait)
  }
  const boatman=view.boatman
  if(boatman&&!guided&&!w.turning&&canVisitPunt()&&w.x>boatman.x&&distance(w,boatman)<3.86){
    const face=view.project(boatman,1.845)
    if(face){
      const lang=puntEnglish?'en':'zh-Hans'
      if(puntButton.lang!==lang){
        puntButton.lang=lang
        puntButton.innerHTML=icon('chat')+(puntEnglish?'Boatman':'招呼船夫')
      }
      const avoid=[...used]
      const player=!w.eyes&&view.project(w,w.y+1.66)
      if(player){
        const pad=h*.088
        avoid.push({left:player.x-pad,right:player.x+pad,top:player.y-pad,bottom:player.y+pad})
      }
      invite(puntButton,face,view.project(boatman,2.19),bounds,avoid)
      if(!puntButton.hidden){
        const r=puntButton.getBoundingClientRect(),box=game.getBoundingClientRect()
        used.push({left:r.left-box.left,right:r.right-box.left,top:r.top-box.top,bottom:r.bottom-box.top})
      }
    }
  }
  if(!exhibit&&view.resident&&!w.route.length&&!w.turning){
    const resident=view.resident
    reproject=()=>{
      const p=resident.actor
      const shown=resident.group.visible&&!p.invited&&distance(w,p)<4.68
      const crown=shown?view?.project(p,p.y+(p.land==='river'?2.57:2.04))??null:null
      if(!shown||!w.eyes&&!residentHere){placeCall(streetButton,crown,bounds,used);return}
      // At 2.3× a fixed fraction of the screen can be narrower than
      // the face. Measure the projected head instead of covering the brow.
      const face=view?.project(p,p.y+1.57)
      if(!face||face.x<bounds.left||face.x>bounds.right||face.y<bounds.top||face.y>bounds.bottom){
        placeCall(streetButton,crown,bounds,used);return
      }
      const brow=view?.project(p,p.y+1.79)
      const pad=Math.max(30,h*.075,brow?Math.abs(brow.y-face.y):h*.091)
      const side=pad*.79
      const keep=[...used,{left:face.x-side,right:face.x+side,top:face.y-pad*1.18,bottom:face.y+pad}]
      placeCall(streetButton,crown,bounds,keep)
      if(streetButton.hidden)placeCall(streetButton,{x:face.x,y:face.y-pad*1.18-6},bounds,keep)
      const toward=face.x>wid*.5?-1:1
      for(const sign of [toward,-toward]){
        if(!streetButton.hidden)break
        placeCall(streetButton,{x:face.x+sign*(side+54),y:face.y+18},bounds,keep)
      }
      // The close-up can occupy the whole row. Leave the player's eyes alone.
      if(streetButton.hidden)placeCall(streetButton,{x:face.x,y:face.y+pad+65},bounds,keep)
      if(streetButton.hidden&&residentHere){
        // Reserve the invitation and the player's own hat. Coordinates
        // must stay local to the embedded game, even inside a page.
        if(!lead.hidden){
          const box=game.getBoundingClientRect(),r=lead.getBoundingClientRect()
          keep.push({left:r.left-box.left,right:r.right-box.left,top:r.top-box.top,bottom:r.bottom-box.top})
        }
        const hat=!w.eyes&&view?.project(w,w.y+1.68)
        if(hat)keep.push({left:hat.x-pad*1.42,right:hat.x+pad*1.42,top:hat.y-pad,bottom:hat.y+pad})
        besideCall(streetButton,face,bounds,keep)
      }
    }
    reproject()
  }
}

async function enter(land:Land,pin?:Landmark,mode=paperOnly,home=false){
  releaseCaller()
  reproject=undefined
  if(!loading&&!home){rememberBoat();persist()}
  if(home||land!=='river')pauseVisit()
  if(!restore.hidden)quiet(false)
  lensScale.hidden=true
  approaching=undefined
  if(trip?.passage)settlePassage()
  pendingPin=pin
  monitor?.open()
  leaveFinder();disposeStudio();input.reset();resetGesture();sheet.close();active=undefined;knownDialog='';game.dataset.dialog=''
  build?.abort()
  if(land!=='river'||home){trip=undefined;afterDock=undefined;lastPier=undefined}
  if(home&&land==='river')progress.setPier('boat')
  const controller=build=new AbortController()
  const {signal}=controller
  loading=true;game.dataset.scene=land;game.dataset.view='loading'
  splash.hidden=false
  get('entry').textContent='正入'+lands[land].label
  const skip=get('skip'),slower=get('slower'),status=get('received')
  clearTimeout(skipTimer)
  slower.hidden=skip.hidden=true
  const item=land==='river'?'乌篷船':'殿宇'
  let received=0,total:number|undefined,ready=false
  const amount=(n:number)=>n<1000?n+' B':(n/1000).toFixed(1)+' KB'
  const update=()=>{
    if(signal.aborted||slower.hidden)return
    const text=ready?'模型就绪 · 正在准备三维画面':received===0?'正在载入'+item+'模型':
      item+'模型 · '+(total?amount(received)+' / '+amount(total):'已收 '+amount(received))
    if(text!==status.textContent)status.textContent=text
  }
  skipTimer=window.setTimeout(()=>{
    if(loading&&!signal.aborted){
      slower.hidden=skip.hidden=false
      update()
    }
  },900)
  toast.hidden=true;lastArrival=undefined;nearby=undefined
  walker=new Walker(land,home?undefined:progress.data.saved[land])
  if(visiting()&&progress.data.saved[land]?.framed){
    const target=nightMark(visiting()?.turn)
    if(distance(walker,target.pos)<.02){
      walker.arrived=target;walker.framed=true;walker.turning=true
    }
  }
  if(visiting()?.stage==='sailing'&&!trip){
    trip=driftwood(visiting()?.wake)
    lastPier=trip.landed
  }
  view?.dispose();view=undefined
  let canvas=get<HTMLCanvasElement>('vista')
  // Reuse a live surface, never a lost context. Changing to paper or
  // retrying after a failure must relinquish the device immediately.
  if(mode||device?.context.isContextLost()||!device&&canvas.dataset.active){
    device?.close();device=undefined
    const fresh=canvas.cloneNode(false) as HTMLCanvasElement
    canvas.replaceWith(fresh);canvas=fresh
  }
  delete canvas.dataset.active;delete canvas.dataset.light;delete canvas.dataset.zoom
  canvas.hidden=true
  wasMoving=renderingMotion=false;turningUntil=0
  audio.land=land;flat=mode
  let warning='',guided=false
  if(!mode){
    const links=document.querySelector<HTMLTemplateElement>('#engine-files')
    if(links){document.head.append(links.content);links.remove()}
    const warm=device?undefined:prime(canvas,signal)
    // If importing the engine fails, end the pending response as well.
    // Keep the visit alive so its paper view can still accept input.
    const transfer=new AbortController(),cancel=()=>transfer.abort()
    signal.addEventListener('abort',cancel,{once:true})
    const released=entryChoice(skip,transfer.signal)
    try{
      const engine=import('./renderer')
      const study=loadModel(land,transfer.signal,(n,size)=>{received=n;total=size;update()})
        .then(model=>{ready=true;update();return model})
      const [{createView,createDevice},source]=await Promise.all([engine,study])
      await released()
      if(signal.aborted)return
      canvas.hidden=false
      canvas.dataset.active='true'
      const assembly=performance.now()
      device??=createDevice(canvas,warm?.take())
      const world=await createView(canvas,land,source,signal,quality,hour,device)
      if(signal.aborted){world.dispose();return}
      view=world
      canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault()
        if(!signal.aborted&&!loading){
          void enter(land,undefined,true).then(()=>message('三维画面中断，已转为游览图。设置中可重试。',4600))
        }
      },{signal})
      // A long, immediate approach on a slow build was submitting the
      // full resting view right before the first motion draw. Set up the
      // actual path first. Loading/network time alone cannot trigger this.
      if(pin&&pin.land===land&&!trip&&!visiting()&&!rehearsal&&!paused&&visible&&!document.hidden&&
        quality!=='fine'&&distance(walker,pin.pos)>=5&&(quality==='smooth'||performance.now()-assembly>=140)){
        guide(pin)
        guided=true
        renderingMotion=walker.route.length>0
      }
      view.draw(walker,0,true,trip,progress.data.pier,renderingMotion,visiting())
    }catch{
      warm?.release()
      await released()
      if(signal.aborted)return
      view?.dispose();view=undefined;flat=true
      device?.close();device=undefined
      // A failed download after a previous visit also closed that surface.
      // Give the explicit retry a completely fresh canvas.
      const retry=canvas.cloneNode(false) as HTMLCanvasElement
      delete retry.dataset.active
      canvas.replaceWith(retry);canvas=retry
      warning='三维画面暂不可用，已转为游览图。设置中可重试。'
    }finally{
      signal.removeEventListener('abort',cancel)
      cancel()
    }
  }
  if(signal.aborted)return
  clearTimeout(skipTimer)
  flatStage.hidden=!flat;canvas.hidden=flat;slower.hidden=skip.hidden=true
  if(!flat)flatStage.replaceChildren()
  initHUD()
  if(pin&&pin.land===land&&!guided)guide(pin)
  pendingPin=undefined
  updateHUD()
  loading=false;splash.hidden=true;lastTime=lastDraw=performance.now();needsDraw=false
  monitor?.ready(land,quality,flat?undefined:device)
  game.focus({preventScroll:true})
  if(warning)message(warning,5000)
  else if(progress.damaged||journey.damaged)message('本机旧记录无法读取，已保留原件。本次进度可能无法保存。',5200)
  else if(!progress.local)message('浏览器未允许保存，行记仅在本次游玩有效。',4800)
  notify({type:'ready',...details()})
  if(waitFor){const cmd=waitFor;waitFor=undefined;command(cmd)}
  else if(requestedPanel){
    const page=requestedPanel
    requestedPanel=''
    if(page==='theme'&&theme)display('themes',themePage(theme.id,progress,false,journey.active))
    else panel(page,page==='journey')
  }
}
function setPaused(state:boolean){
  monitor?.rest()
  paused=state;game.classList.toggle('paused',paused)
  game.inert=sheet.inert=state
  studio?.pause(paused||!visible||document.hidden)
  routeScreen?.pause(paused||!visible||document.hidden)
  camera?.pause(paused||!visible||document.hidden)
  if(state||document.hidden){releaseStop();input.reset();rememberBoat();persist()}
  lastTime=lastDraw=0
  void audio.pause(paused||!visible||document.hidden).catch(()=>{})
}
async function offerGuide(brief:Brief){
  const en=brief.lang==='en'
  display('brief',`<div class="pad optional-page" lang="${en?'en':'zh-Hans'}"><h2 id="heading">${en?'Guide':'行前导读'}</h2><p id="loading-guide" role="status">${en?'Opening…':'正在展开…'}</p></div>`)
  const gate=get('loading-guide')
  if(en)sheet.querySelector('.close')?.setAttribute('aria-label','Close')
  try{
    const {briefPage}=await import('./brief')
    if(!gate.isConnected||!sheet.open)return
    function show(selection:Brief){
      display('brief',briefPage(selection,flat,family.draft?.lens))
      if(selection.lang==='en')sheet.querySelector('.close')?.setAttribute('aria-label','Close')
      sheet.querySelector<HTMLButtonElement>('[data-lang]')!.onclick=()=>{
        if(!paused)show({...selection,lang:selection.lang==='en'?'zh':'en'})
      }
      sheet.querySelector<HTMLButtonElement>('[data-enter]')!.onclick=()=>{
        if(!paused)command(selection.target,selection.lens,selection.lang)
      }
    }
    show(brief)
  }catch{
    retryPrompt(gate,()=>void offerGuide(brief),en)
  }
}
function command(cmd:Command,lens?:Lens,lang?:Lang){
  if(cmd.type==='pause'||cmd.type==='resume'){setPaused(cmd.type==='pause');return}
  if(trip?.passage)settlePassage()
  requestedPanel=''
  taleOnArrival=pair=undefined
  if(loading){waitFor=cmd;return}
  if(camera)closeSheet()
  if(!restore.hidden)quiet(false)
  if(cmd.type==='present'){
    const check=checkOffer(cmd.offer)
    if(check.ok)void offerGuide(check.brief)
    return
  }
  if(cmd.type==='open')void enter(cmd.scene)
  if(cmd.type==='walk'||cmd.type==='story'){
    const pin=findPin(cmd.id)
    if(pin)walkTo(pin,cmd.type==='story'?{lang}:undefined)
  }
  if(cmd.type==='route'||cmd.type==='theme'){
    if(walker.route.length)walker.cancel()
    if(trip?.auto)trip.stop()
    afterDock=undefined;needsDraw=true
    if(cmd.type==='route'){
      if(cmd.id===heritage.id)givenLens=lens
      panel(cmd.id===routeId?'journey':cmd.id,true)
    }else display('themes',themePage(cmd.id,progress,false,journey.active))
  }
}
const notify=rehearsal?()=>{}:connect(command)
function interact(){
  if(!trip&&!visiting()&&(!route.hidden||walkingToCaller())){void act('cancel');return}
  if(readyToWrite()){recordStep();return}
  if(visiting()){visitNext();return}
  if(trip){
    if(trip.landed&&trip.landed!==trip.start){disembark();return}
    if(!trip.auto&&trip.bell&&(wantsBell()||!progress.has('bell'))){openTale(findPin('bell')!);return}
    afterDock=undefined;toggleVoyage(trip,progress,wantsBell());hideTips();needsDraw=true
    return
  }
  if(walker.route.length){walker.cancel();needsDraw=true;updateHUD();return}
  const pin=nearPin(walker.land,walker)
  if(pin)openTale(pin)
  else if(nextPin())panel('atlas')
  else panel('journal')
}
async function act(name:string){
  if(loading&&name!=='flat')return
  if(rehearsal&&(!exhibit||exhibit.handle(name)))return
  if(trip?.passage){
    settlePassage()
    if(['settle','board','interact','cancel','follow'].includes(name))return
  }
  if(name==='settle')return
  if(!loading&&name!=='eyes'&&name!=='zoom-reset'&&name!=='sound'){
    if(taleOnArrival)pair=undefined
    taleOnArrival=undefined
  }
  if(!restore.hidden&&!['eyes','zoom-reset','quiet'].includes(name)){
    quiet(false)
    if(name==='cancel')return
  }
  switch(name){
    case 'record-next':recordStep();break
    case 'meal-print':void copyTable();break
    case 'meal-book':if(sheet.querySelector('#meal-copy'))fromTable();break
    case 'punt':
      if(enabled()&&!puntButton.hidden&&canVisitPunt())hearBoatman(false)
      break
    case 'punt-lang':
      if(knownDialog==='boatman')hearBoatman(!!sheet.querySelector('.on-paper'),!puntEnglish)
      break
    case 'punt-next':
      if(knownDialog==='boatman'&&!trip){
        progress.sync()
        walkTo(findPin(progress.data.meal===undefined?'rice':'tea')!,{lang:puntEnglish?'en':'zh'})
      }
      break
    case 'greet':greet();break
    case 'chat':if(knownDialog==='chat')reply();break
    case 'night-cast':chronicle.pause();startNight();break
    case 'night-next':visitNext();break
    case 'near-ring':openRing();break
    case 'night-pause':if(visiting())panel('journey');break
    case 'night-bind':if(knownDialog==='compare')writeNight(get<HTMLInputElement>('thought').value.trim());break
    case 'night-again':
      if(knownDialog==='compare'&&visiting()&&journey.reconsider()){
        closeSheet()
        if(closeToLight(walker))visitNext()
        else guide(threshold)
      }
      break
    case 'measurement':if(monitor)display('options',monitor.html());break
    case 'save-measure':
      if(monitor&&get('save-result')){
        try{monitor.download();get('save-result').textContent='已请求保存，请检查浏览器的下载列表。'}
        catch{get('save-result').textContent='此浏览器无法保存，可以直接截屏。'}
      }
      break
    case 'end-measure':
      if(monitor){
        monitor.stop();monitor=undefined
        try{
          const address=new URL(location.href)
          address.searchParams.delete('measure')
          history.replaceState(history.state,'',address)
        }catch{/* URL changes can be disabled in a sandbox. */}
        panel('options')
      }
      break
    case 'follow':follow();break
    case 'roam':
      pauseVisit();journey.pause();chronicle.pause()
      if(walker.route.length)walker.cancel()
      if(trip?.auto)trip.stop()
      afterDock=undefined;closeSheet()
      updateHUD();message('已暂停跟游 · 从行记可继续');break
    case 'audition':listenByBoat();break
    case 'resonance':
      if(knownDialog==='story'&&active?.id==='bell'&&journey.listen('silent',atBridge()))resonance(sheet,true)
      break
    case 'quiet':
      if(flat)break
      if(sheet.open)closeSheet()
      quiet(restore.hidden)
      break
    case 'zoom-reset':
      if(sheet.open)closeSheet()
      zoom(0);break
    case 'canal':workOnCanal();break
    case 'hearing':lookFromBridge();break
    case 'meal':openMeal();break
    case 'tea-host':{
      const host=view?.keeper,words=practiceWords(sheet)
      if(knownDialog!=='practice'||!sheet.querySelector('.studio[data-brew=froth]'))return
      if(!host||flat||trip||nearPin(walker.land,walker)?.id!=='tea'){
        closeSheet()
        message(words.noHost)
        return
      }
      // A deliberate look from the current spot. Leave walking, turning,
      // first-person toggle and photography live throughout the gesture.
      const cup=studio?.selection?.()
      host.offer(cup)
      const d=distance(walker,host.counter)
      walker.cancel()
      walker.eyes=true
      syncEyes()
      walker.turn(heading(walker,host.counter)-walker.yaw,Math.atan2(.315,d)-walker.pitch)
      view?.dolly(0)
      closeSheet()
      needsDraw=true
      message(words.offered(cup?.guest),2600)
      break
    }
    case 'close':closeSheet();break
    case 'camera':takePhoto();break
    case 'edition':{
      const archive=sheet.querySelector<HTMLSelectElement>('#archive')
      await edition(undefined,archive?journey.editions[archive.selectedIndex]:knownDialog==='photo'?printEntry:undefined)
      break
    }
    case 'reframe':
      if(printEntry&&journey.lines.includes(printEntry.verse)&&!flat&&view){closeSheet();takePhoto(printEntry)}
      break
    case 'collect':await collectPhoto();break
    case 'retake':if(camera&&knownDialog==='photo')closeSheet(true);break
    case 'board':if(visiting())visitNext();else boardAction();break
    case 'interact':interact();break
    case 'next':{
      if(trip){closeSheet();trip.sail(trip.goal);hideTips();break}
      const pin=nextPin()
      if(pin)walkTo(pin)
      else panel('journal')
      break
    }
    case 'cancel':releaseCaller();resumePin=undefined;trip?.stop();afterDock=undefined;walker.cancel();needsDraw=true;updateHUD();break
    case 'listen':{
      const btn=sheet.querySelector<HTMLButtonElement>('[data-do=listen]')
      const id=active?.id
      if(!btn||btn.disabled||!(id==='drum'||id==='bell'))return
      const status=btn.querySelector('small')!
      try{
        btn.disabled=true
        await audio.listen(id)
        if(!btn.isConnected)return
        if(id==='bell'&&sheet.querySelector('.ring-note')&&journey.listen('sound',atBridge()))resonance(sheet,false)
        soundCaption(status,id)
        btn.classList.add('struck')
        window.setTimeout(()=>{
          btn.disabled=false
          btn.classList.remove('struck')
          soundCaption(status,'replay')
        },id==='bell'?2650:680)
      }catch{
        soundCaption(status,'error')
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
        message(trip.eyes?'船上第一人称 · 拖动环看':'跟随视角');needsDraw=true;break
      }
      walker.toggleEyes()
      syncEyes()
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
      await enter(walker.land,loading?pendingPin:walker.target,paperOnly);break
    case 'home':await enter(walker.land,undefined,flat,true);persist();break
    case 'confirm':
      if(knownDialog==='reset'){progress.clear();journey.clear();givenTrail=undefined;records.clear();family.clear();void clearCardArchive().catch(()=>{});printEntry=undefined;journalEpoch=progress.data.epoch;await enter('river',undefined,flat,true);message('已回到江南渡口')}
      break
    default:panel(name)
  }
}
const input=controls(game,{
  allowed:enabled,zoom,
  step(lateOnly){
    if(!enabled())return
    const now=performance.now()
    // Most ticks never enter the renderer. If the window is visible but
    // the animation loop has stalled, leave at least 180 ms between
    // repeated motion submissions. The normal loop remains the only RAF owner.
    if(lateOnly&&view&&lastDraw&&now-lastAnimation>90&&now-lastDraw>(renderingMotion?180:90)&&!encounter&&!trip?.passage){
      play(now,true)
    }else if(!lateOnly||now-lastTime>92)step(now)
  },
  turn(dx,dy){if(!flat&&!trip?.passage){turningUntil=performance.now()+157;(trip||walker).turn(dx,dy);needsDraw=true;hideTips()}},
  manual(){
    if(trip?.passage)settlePassage()
    // Update controls during this input event. A busy GPU can delay the
    // next painted frame even though the walker has already been released.
    const guided=!!trip?.auto||!!walker.route.length||!route.hidden
    if(trip?.auto){trip.auto=undefined;afterDock=undefined}
    taleOnArrival=pair=undefined
    if(walker.target&&walker.target!==encounter?.pin)resumePin=walker.target
    releaseCaller()
    walker.cancel();hideTips();needsDraw=true
    if(guided)updateHUD()
  },
  tap(x,y){
    if(trip?.passage)return
    taleOnArrival=pair=undefined
    if(trip){
      if(trip.auto)void act('cancel')
      else message(mobile.matches?'前推摇杆划船，后拉倒划':'按 W 前划，S 倒划，A 和 D 调整航线')
      return
    }
    const target=flat?mapPoint(flatStage.querySelector<HTMLElement>('.atlas')!,x,y):view?.ground(x,y)
    if(target&&walker.go(target)){resumePin=undefined;hideTips();needsDraw=true;updateHUD()}
    else message('请点石板路、桥面或游览图上的地标',1700)
  },
  action:name=>{void act(name)}
})
// Let a thumb reach a HUD action before submitting another weather
// frame. No changes to the stick, camera gestures or keyboard movement.
game.addEventListener('pointerdown',event=>{
  if(sheet.open||!(event.target instanceof Element))return
  const button=event.target.closest('button')
  if(button)view?.intent()
  if(event.isPrimary&&event.button===0&&(button===route||button===action)&&!trip&&!visiting()&&
    (!route.hidden||walkingToCaller()))holdingStop={id:event.pointerId,course:walker.route,button}
},{capture:true,passive:true})
// Do not open a modal over the pending click. Pointer cancellation or a
// departure from the page releases the guard without synthesizing a click.
window.addEventListener('pointerup',event=>{
  const held=holdingStop
  if(held?.id!==event.pointerId)return
  // A mouse released outside the original button cannot click it. Resume
  // the course on this tick, even if the next paint will arrive late.
  if(!(event.target instanceof Node)||!held.button.contains(event.target))releaseStop()
  else requestAnimationFrame(()=>{if(holdingStop===held)releaseStop()})
},true)
window.addEventListener('pointercancel',event=>{if(holdingStop?.id===event.pointerId)releaseStop()},true)
window.addEventListener('blur',releaseStop)
document.addEventListener('visibilitychange',releaseStop)
game.addEventListener('click',event=>{
  if(paused||!(event.target instanceof Element))return
  const btn=event.target.closest<HTMLButtonElement>('button')
  if(!btn||btn.disabled)return
  const d=btn.dataset
  if(d.do){void act(d.do);return}
  if(rehearsal){
    if(exhibit&&!loading&&!sheet.open&&(d.pin||d.go)===exhibit.pin.id)exhibit.activate()
    return
  }
  if(d.ask&&knownDialog==='chat'){reply(d.ask);return}
  if(isTurn(d.turn)){decideNight(d.turn);return}
  if(d.thought!==undefined){writeNight(ideas(journey.trail)[Number(d.thought)]||'');return}
  if(loading)return
  if(knownDialog==='themes'){
    if(d.theme&&getTheme(d.theme)){display('themes',themePage(d.theme,progress,false,journey.active));return}
    const pick=findPin(d.story||''),topic=getTheme(d.pair)
    if(pick&&topic?.pins.some(id=>id===pick.id)){
      if(journey.active)journey.pause()
      walkTo(pick,{pair:{theme:topic,pin:pick.id,second:false}})
      return
    }
  }
  if(d.carry&&knownDialog==='story'&&active&&!pair&&!trip&&!folio?.active()){
    const en=!!sheet.querySelector('.tale[lang=en]')
    otherTab()
    if(!active||!sheet.open)return
    const carry=carryFrom(sheet,active.id,progress)
    if(carry&&d.carry===carry.to){
      if(journey.active)journey.pause()
      walkTo(findPin(carry.to)!,{carry,lang:en?'en':'zh'})
    }else checkReading(sheet,active.id,progress,crossing)
    return
  }
  if(d.peer&&pair&&knownDialog==='story'&&active?.id===pair.pin){
    otherTab()
    if(!pair||!sheet.open)return
    const peer=findPin(d.peer)
    if(pair.second){
      display('themes',themePage(pair.theme.id,progress,false,false,true))
      pair=undefined
    }else if(peer&&pair.theme.pins.some(id=>id===peer.id)&&peer.id!==pair.pin){
      const carry=pair.theme.id==='common'?carryFrom(sheet,pair.pin,progress):undefined
      walkTo(peer,{pair:{theme:pair.theme,pin:peer.id,second:true},carry})
    }
    return
  }
  if(d.object&&knownDialog==='story'&&active?.id===d.object&&!folio?.active()){
    folio=openObject(sheet,active,progress.data.pier,walker.land===active.land?view:undefined,trip)
    return
  }
  if(knownHour(d.light)&&knownDialog==='options'&&!trip){
    hour=d.light;view?.setHour(hour);needsDraw=true
    for(const b of sheet.querySelectorAll<HTMLElement>('[data-light]'))
      b.setAttribute('aria-pressed',String(b.dataset.light===hour))
    get('light-info').textContent=screen.lightNote(hour)+(saveHour(hour)?'':' · 仅本次生效')
    return
  }
  if(knownQuality(d.quality)&&knownDialog==='options'){
    quality=d.quality;view?.setQuality(quality);needsDraw=true
    for(const b of sheet.querySelectorAll<HTMLElement>('[data-quality]'))
      b.setAttribute('aria-pressed',String(b.dataset.quality===quality))
    get('quality-info').textContent=screen.qualityNote(quality)+(remember(quality)?'':' · 仅本次生效')
    return
  }
  if(d.photo){
    display('photo',albumEntry);void showPrint(get('album-entry'),Number(d.photo));return
  }
  if(d.remove){display('reset',removePrompt(Number(d.remove)));return}
  if(d.erase){
    btn.disabled=true
    void deletePhoto(Number(d.erase)).then(()=>{if(btn.isConnected)panel('album')}).catch(()=>{
      btn.disabled=false;btn.textContent='重试移除'
    })
    return
  }
  if(isStudy(d.study)){openStudy(d.study);return}
  if(d.land){if(d.land===walker.land)closeSheet();else void enter(d.land as Land);return}
  if(d.card){card(d.card as Land);return}
  if(d.journal){display('journal',screen.journal(d.journal as Land,progress,journey));return}
  if(d.choice){reveal(Number(d.choice));return}
  // A walk interrupted by the stick is resumable from the ordinary
  // HUD. The boatman has no story pin, stamp, or public entry parameter.
  if(btn===lead&&d.go==='punt-call'&&resumePin?.id===d.go&&enabled()){
    toBoatman(resumePin)
    return
  }
  const item=findPin(d.pin||d.go||d.review||'')
  if(!item)return
  if(d.review)openTale(item,true)
  else if(trip?.bell&&item.id==='bell')openTale(item)
  else if(!trip&&(d.pin||!sheet.open&&flat)&&nearPin(walker.land,walker)?.id===item.id){
    if(walker.route.length)walker.cancel()
    if(readyToWrite()&&chronicle.pin===item.id)recordStep()
    else openTale(item)
  }else walkTo(item)
})
sheet.addEventListener('input',e=>{
  if(knownDialog!=='compare'||!(e.target instanceof HTMLInputElement)||e.target.id!=='thought')return
  e.target.removeAttribute('aria-invalid')
  get('thought-status').textContent=''
})
sheet.addEventListener('change',e=>{
  if(!paused&&e.target instanceof HTMLSelectElement&&e.target.id==='poem-trail'&&knownDialog==='journey'&&isTrail(e.target.value)){
    givenTrail=e.target.value
    panel('journey',true)
    sheet.querySelector<HTMLSelectElement>('#poem-trail')?.focus({preventScroll:true})
    return
  }
  if(!paused&&e.target instanceof HTMLSelectElement&&e.target.id==='archive')
    previewImprint(sheet,journey,e.target.selectedIndex)
  if(!paused&&e.target instanceof HTMLSelectElement&&e.target.id==='caption'&&exposure){
    try{develop(sheet,exposure);collectState(placed.has(e.target.value))}catch{shotFailed()}
  }
})
// Native close watchers can make a second cancel non-cancellable.
// Navigate the open leaves on keydown so one Escape always goes up
// one level. The outer dialog still uses its ordinary close behavior.
sheet.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||!folio?.active())return
  e.preventDefault()
  if(!paused&&!e.repeat)folio.back()
})
sheet.addEventListener('cancel',e=>{
  if(!e.cancelable){closeSheet();return}
  e.preventDefault()
  if(paused)return
  if(folio?.active())folio.back()
  else closeSheet()
})
sheet.addEventListener('click',e=>{
  if(paused||e.target!==sheet)return
  const r=sheet.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet()
})
document.addEventListener('fullscreenchange',()=>{if(knownDialog==='options')panel('options');needsDraw=true})
window.addEventListener('resize',()=>{
  needsDraw=true
  if(knownDialog==='chat'&&!document.hidden)paintTalk()
  if(knownDialog==='boatman')paintBoatman()
})
let lastMotionPreference=reduced.matches
function syncMotionPreference(){
  const next=reduced.matches
  if(next===lastMotionPreference)return
  lastMotionPreference=next
  if(next)settlePassage()
  needsDraw=true
}
reduced.addEventListener('change',syncMotionPreference)
window.addEventListener('pagehide',()=>{rememberBoat();persist(true);input.reset()})
function otherTab(){
  if(rehearsal)return
  const change=progress.sync(),guideChanged=journey.sync()
  const recordsChanged=records.sync(),familyChanged=family.sync()
  const recordChanged=recordsChanged||familyChanged
  const visiblePathChanged=opened===family?familyChanged:recordsChanged
  const reset=change==='reset'||journalEpoch!==progress.data.epoch
  if(guideChanged||reset)nightElsewhere=!!journey.night
  if(guideChanged||reset||change==='collection')otherHearing++
  journalEpoch=progress.data.epoch
  if(loading)return
  if(!reset&&change==='collection'&&knownDialog==='story'&&active)checkReading(sheet,active.id,progress,crossing)
  if(!reset&&change==='collection'&&knownDialog==='practice')studio?.refresh?.()
  if(!reset&&visiblePathChanged&&knownDialog==='records'){pathConflict();return}
  if(!recordChanged&&!reset&&!guideChanged&&(!change||change==='location'))return
  if(reset){
    givenTrail=undefined;lamplight.clear();printEntry=undefined
    if(sheet.open&&knownDialog!=='album'&&!(knownDialog==='photo'&&sheet.querySelector('#album-entry')))closeSheet()
    message('另一页已清空行记，留影仍在本机相册中。',3700)
  }else if(knownDialog==='boatman'&&change==='collection'){
    hearBoatman(!!sheet.querySelector('.on-paper'))
  }else if(guideChanged&&knownDialog==='knocker'){
    closeSheet();message('另一页更新了雪夜进度，请从行记继续。',3300)
  }else if(knownDialog==='print'&&sheet.querySelector('#meal-copy')&&change==='collection'){
    fromTable()
  }else if(knownDialog==='journey'&&(guideChanged||recordChanged)||knownDialog==='journal'&&change==='collection'){
    // Refresh only a summary. Do not interrupt a reading, a draft or a camera.
    const tab=sheet.querySelector<HTMLElement>('[data-journal][aria-pressed=true]')?.dataset.journal
    if(tab==='river'||tab==='snow')display('journal',screen.journal(tab,progress,journey))
    else panel(knownDialog,!!sheet.querySelector('.overture'))
  }
  markPins();updateHUD();needsDraw=true
}
window.addEventListener('storage',e=>{if(e.key===null||e.key===journalKey||e.key===family.key||e.key===records.key||e.key===journeyKey)otherTab()})
window.addEventListener('pageshow',e=>{if(e.persisted)otherTab()})
document.addEventListener('visibilitychange',()=>setPaused(paused))
if(window.parent!==window&&typeof IntersectionObserver!=='undefined'){
  const watch=new IntersectionObserver(rows=>{
    visible=rows[0].isIntersecting
    if(!visible){input.reset();persist(true)}
    setPaused(paused)
  })
  watch.observe(game)
}
// Sample at input edges too. A key may be pressed and released between two paints.
function step(ms:number){
  const gap=lastTime?Math.max(0,(ms-lastTime)/1000):0
  const dt=Math.min(.38,gap)
  lastTime=ms
  const {lateral,forward,sprint}=input.read(dt)
  if(trip?.passage){
    view?.egret?.advance(dt,trip,true,reduced.matches)
    if(trip.passage.advance(dt)||reduced.matches||lateral||forward)settlePassage()
    return true
  }
  if(trip){
    if(!visiting())view?.resident?.actor.update(dt,walker,reduced.matches)
    const animating=!!trip.auto||!!lateral||!!forward||Math.abs(trip.speed)>.001||trip.power>.01||
      !trip.looking&&Math.abs(wrap(trip.forward-trip.yaw))>.002
    for(let left=dt;left>0;left-=.042)sailStep(Math.min(.042,left),lateral,forward,sprint)
    if(animating)needsDraw=true
    return animating
  }
  // A press on Stop suspends the automatic leg immediately. Only a
  // completed click cancels it. Do not let the button turn into Read
  // between a pointer's down and up at a neighbouring story.
  if(holdingStop?.course===walker.route&&walker.route.length&&!lateral&&!forward)return false
  let x=lateral,z=forward
  if(flat){
    x=lateral*Math.cos(walker.yaw)-forward*Math.sin(walker.yaw)
    z=lateral*Math.sin(walker.yaw)+forward*Math.cos(walker.yaw)
  }
  const moving=walker.route.length>0||!!x||!!z||walker.speed>.025||walker.turning
  // Bound the distance covered during a stall, not just the elapsed
  // seconds. A gentle push may use more of the gap, never more than the
  // old full-stick travel budget. No debt survives the current sample.
  const strength=Math.hypot(lateral,forward)
  let elapsed=strength>0&&strength<1&&gap>dt?Math.min(gap,.38/Math.max(1/3,strength)):dt
  while(elapsed>0){
    const delta=Math.min(elapsed,.069)
    walker.update(delta,x,z,sprint)
    if(!approaching||view?.egret?.flying)view?.egret?.advance(delta,walker,false,reduced.matches)
    if(moving&&!visiting())view?.resident?.actor.update(delta,walker,reduced.matches)
    if(moving)view?.contact?.(walker,view.resident.actor)
    elapsed-=delta
  }
  if(approaching&&(approaching.route!==walker.route||!walker.route.length)){
    const a=approaching
    approaching=undefined
    if(a.route===walker.route&&distance(walker,slip(a.pier))<.04)takeBoat(a.pier,!reduced.matches&&!flat)
  }
  if(moving)needsDraw=true
  return moving
}
function loop(){
  requestAnimationFrame(loop)
  if(!enabled()){
    lastTime=0
    if(knownDialog==='chat'&&sheet.open)talkFrame()
    return
  }
  // Some embedded browsers update matches without dispatching change.
  // A quiet scene otherwise never paints the new motion preference.
  syncMotionPreference()
  if(encounter){tryChat();if(!enabled())return}
  if(taleOnArrival){arrivedForReading();if(!enabled())return}
  lastAnimation=performance.now()
  play(lastAnimation,false)
}
function play(ms:number,assisted:boolean){
  const moving=step(ms)
  audio.update(walker.steps,trip)
  const active=moving||ms<turningUntil||!lensScale.hidden
  // The held-control path is allowed to submit only real motion to
  // an available renderer. Do not drop a fence or play idle animation.
  if(assisted&&(!active||view?.busy(ms,true,true)))return
  const settled=wasMoving&&!moving||renderingMotion&&!active
  wasMoving=moving
  const pending=!assisted&&view?.busy(ms)
  if(pending&&!settled&&(active&&renderingMotion||!active&&!needsDraw))return
  if(moving||settled||needsDraw||!lastDraw||view?.ambientDue(ms,ms-lastDraw)){
    const frameTime=lastDraw?Math.min((ms-lastDraw)*.001,.34):0
    lastDraw=ms
    // The idle renderer can sleep for over a second on a constrained
    // device. Do not play back an entire unseen walk in one painted step.
    if(!moving&&!trip&&!visiting())view?.resident?.actor.update(Math.min(.18,frameTime),walker,reduced.matches)
    const reframing=view?.settling()
    renderingMotion=active
    const mode=assisted?'hold':active
    if(monitor&&device&&view)monitor.frame(walker.land,quality,device,active,
      ()=>view!.draw(walker,frameTime,false,trip,progress.data.pier,mode,visiting()),assisted)
    else view?.draw(walker,frameTime,false,trip,progress.data.pier,mode,visiting())
    if(moving||settled||needsDraw||reframing)updateHUD()
    else reproject?.()
    needsDraw=false
    if(settled||ms-lastSave>1800&&(moving||Math.abs((progress.data.saved[walker.land]?.yaw??-10)-walker.yaw)>.01)){
      rememberBoat();persist();lastSave=ms
    }
  }
}
function launch(){
  const backup=get('entry-retry')
  if(!getComputedStyle(document.documentElement).getPropertyValue('--serif').trim()){
    game.hidden=true
    backup.querySelector('span')!.textContent='排版文件未能载入。请检查网络后'
    return
  }
  // This link is present even when the entry itself or one of its static
  // imports failed. Only retire it once a working loader has taken over.
  backup.hidden=true
  void enter(exhibit?.pin.land??initial,stop).then(()=>exhibit?.intro()).catch(()=>{
    backup.hidden=false
    backup.querySelector('span')!.textContent='本次载入中断，请检查网络后'
  })
  requestAnimationFrame(loop)
}
// Opening another guide link can be a same-document navigation. Consume
// the fragment without disturbing a game, comparison or draft in progress.
if(params.get('route')===routeId)window.addEventListener('hashchange',()=>{
  const next=readTrail()
  if(!next||knownDialog!=='journey'||!sheet.querySelector('.overture'))return
  givenTrail=next
  panel('journey',true)
})
const measureChoice=params.get('measure')
// No instrumentation, object counts or additional download for normal
// sessions or embeds. Diagnostics are never required to enter the world.
if(rehearsal){
  // Do not initialize or mutate a player's journal when opening a local revision.
  const requestedHash=location.hash
  const id=requestedHash.startsWith('#draft=')?requestedHash.slice(7):''
  window.addEventListener('hashchange',()=>{if(location.hash!==requestedHash)location.reload()})
  void import('./curation/tour').then(({prepare})=>prepare(id,{
    show(node){display('exhibit','');sheet.append(node)},
    close:closeSheet,walker:()=>walker,flat:()=>flat,
    walk:pin=>walkTo(pin),rewind:()=>{initHUD();updateHUD()},
    cancel:()=>{void act('cancel')}
  })).then(tour=>{if(tour){exhibit=tour;launch()}}).catch(()=>{
    game.hidden=true
    const backup=get('entry-retry')
    backup.hidden=false;backup.dataset.local='true';backup.querySelector('span')!.textContent='试走模块载入中断，请检查网络后'
  })
}else if(measureChoice&&window.top===window&&['local','ios','android','desktop','simulation'].includes(measureChoice)){
  void import('./measure').then(({measure})=>{monitor=measure(measureChoice)})
    .catch(()=>message('测量模块未能载入，仍可正常游玩。')).finally(launch)
}else launch()
