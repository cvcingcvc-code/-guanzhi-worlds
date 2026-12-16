import { artwork, films, sizes, lenses, studies } from './catalogue.js'

const $=selector=>document.querySelector(selector)
const all=selector=>Array.from(document.querySelectorAll(selector))
function element(tag,cls='',content=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=content
  return el
}
function glyph(name){
  const ns='http://www.w3.org/2000/svg'
  const icon=document.createElementNS(ns,'svg'),ref=document.createElementNS(ns,'use')
  icon.setAttribute('aria-hidden','true')
  ref.setAttribute('href','#i-'+name)
  icon.append(ref)
  return icon
}
function exclusive(selector,fn){
  const buttons=all(selector)
  buttons.forEach(b=>b.addEventListener('click',()=>{
    for(const item of buttons)item.setAttribute('aria-pressed',String(item===b))
    fn(b.dataset)
  }))
}
function mast(open){
  $('.mast').dataset.open=String(open)
  $('.menu').setAttribute('aria-expanded',String(open))
}
$('.menu').onclick=()=>mast($('.mast').dataset.open!=='true')
$('#links').onclick=()=>mast(false)
document.addEventListener('click',e=>{if(!e.target.closest('.mast'))mast(false)})
document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))mast(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('.mast').dataset.open==='true'){
    mast(false)
    $('.menu').focus()
  }
})
const scenes={
  snow:{title:'雪落京华',volume:'卷一',latin:'SNOWFALL IN THE CAPITAL',id:'axis',line:'晨光越过重檐，朱门外落了一夜雪。'},
  river:{title:'烟雨江南',volume:'卷二',latin:'RAIN SOUTH OF THE YANGTZE',id:'stern',line:'船过青石桥，水纹揉开两岸灯火。'}
}
let scene='snow'
const next=$('#other'),land=$('#land')
next.onclick=()=>{
  const previous=scenes[scene]
  scene=scene==='snow'?'river':'snow'
  const current=scenes[scene]
  land.src=artwork[current.id].src
  land.alt=artwork[current.id].description
  $('#start').dataset.scene=scene
  $('#scene-name').textContent=current.title
  $('#volume').textContent=current.volume
  $('#latin').textContent=current.latin
  $('#scene-line').textContent=current.line
  next.querySelector('strong').textContent=previous.title
  next.querySelector('img').src=artwork[previous.id].src
  next.setAttribute('aria-label','切到'+previous.title)
}

const reader=$('.reader'),content=$('#content')
let generation=0,player
function release(){
  ++generation
  const video=content.querySelector('video')
  if(video){
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
  player?.destroy()
  player=undefined
  content.replaceChildren()
}
function open(kind,name,note){
  release()
  reader.dataset.kind=kind
  $('#page-title').textContent=name
  $('#context').textContent=note
  $('#turn').hidden=kind!=='plate'
  $('#see').hidden=true
  if(!reader.open)reader.showModal()
  if(!reader.contains(document.activeElement)||document.activeElement.hidden)$('#exit').focus()
  reader.scrollTop=0
  return generation
}
$('#exit').onclick=()=>reader.close()
reader.addEventListener('close',()=>{if(!reader.open)release()})
reader.addEventListener('click',e=>{
  const r=reader.getBoundingClientRect()
  if(e.target===reader&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom))reader.close()
})
async function world(shot){
  const ticket=open('world',artwork[shot].name,'正在准备模型…')
  const host=element('div','stage')
  content.append(host)
  host.addEventListener('gz:state',({detail:state})=>{
    if(generation!==ticket||state.phase==='destroyed')return
    const plate=artwork[state.shot]
    $('#page-title').textContent=scenes[plate.scene].title+' · '+plate.name
    $('#context').textContent=state.phase==='loading'?'正在准备模型…':
      state.phase==='fallback'?'模型未载入。可以重试或换一个机位。':
      matchMedia('(pointer:coarse)').matches?'单指拖动画面，双指推拉，双击回到原位。':'拖动画面环顾，按加减键推拉，双击回到原位。'
  })
  try{
    const {initialize}=await import('./index.js')
    if(generation!==ticket||!reader.open)return
    player=initialize(host,{shot})
    await player.ready
  }catch{
    if(generation===ticket)$('#context').textContent='未能打开三维组件。请检查资源路径或网络后重试。'
  }
}
all('[data-open]').forEach(btn=>btn.onclick=()=>world(btn.dataset.open==='current'?scenes[scene].id:btn.dataset.open))
function illustration(src,description,lazy=false){
  const img=new Image()
  if(lazy)img.loading='lazy'
  img.src=src
  img.alt=description
  return img
}
const order=['axis','stern','gallery','arch','lantern','tea','sign','bend','crown','landing','walking']
let plates=order,position=0
function showPlate(index){
  position=(index+plates.length)%plates.length
  const id=plates[position],print=artwork[id]
  open('plate',print.name,print.description)
  content.append(illustration(print.src,print.description))
  $('#counter').textContent=(position+1)+' / '+plates.length
  $('#see').hidden=!print.shot
  $('#see').onclick=()=>world(id)
}
$('#previous').onclick=()=>showPlate(position-1)
$('#following').onclick=()=>showPlate(position+1)
reader.addEventListener('keydown',event=>{
  if(reader.dataset.kind!=='plate')return
  if(['ArrowLeft','ArrowRight'].includes(event.key)){
    event.preventDefault()
    showPlate(position+(event.key==='ArrowLeft'?-1:1))
  }
})
function gallery(group){
  plates=order.filter(id=>group==='all'||artwork[id].scene===group)
  $('#pictures').replaceChildren(...plates.map((id,i)=>{
    const p=artwork[id],button=element('button','picture')
    button.type='button'
    button.setAttribute('aria-label','查看'+p.name)
    button.dataset.print=id
    const frame=element('span','print')
    const image=illustration(p.src,p.description,true)
    image.width=1600
    image.height=900
    image.decoding='async'
    frame.append(image)
    const cap=element('span','caption')
    cap.append(element('strong','',p.name),element('small','',scenes[p.scene].title),glyph('out'))
    button.append(frame,cap)
    button.onclick=()=>showPlate(i)
    return button
  }))
}
exclusive('#filters button',({group})=>gallery(group))
gallery('all')

const details={
  'joinery':{
    title:'承霁殿 · 明间',subtitle:'由屋面往下看',alt:'屋面两行瓦层与檐下构件分开，六扇门稍后退，前柱对着石础。',
    related:'snow-surface',back:'看釉、漆与积雪',
    layers:[
      ['筒瓦与板瓦','板瓦承水，筒瓦压住两侧接缝。顺着瓦垄看到檐边，一圆一尖是瓦当与滴水。'],
      ['飞椽与斗栱','飞椽伸到檐口，斗栱逐层挑出。青绿彩画把梁枋从深色檐影里分出来。'],
      ['隔扇与檐柱','让门扇退到柱后，保留一段过渡阴影。柱脚与石础同轴。']
    ]
  },
  'skiff':{
    title:'乌篷船 · 分件',subtitle:'从水线往上看',alt:'船壳悬在舱骨之下，上方依次是脚板、篷架和油篾。长橹在左。',
    related:'river-surface',back:'看湿木与油篷',
    layers:[
      ['船底与舱骨','沿着船壳内侧排舱骨，舷边收住两头的弧线。水面下也有完整船板。'],
      ['脚板与橹','船头留出挂灯和安放果篮的位置。长橹连着舵枕，从船尾斜伸到水面。'],
      ['弯弓与油篾','篷架分三段，拱起的弯弓托住油篾。蓝印花布系在中段，留出进舱的位置。']
    ]
  },
  'snow-surface':{
    title:'雪落京华 · 材质',subtitle:'雪中的冷暖',alt:'两排八种材料分别包覆在同样的圆形曲面上。',
    related:'joinery',back:'看承霁殿明间',
    layers:[
      ['上排 · 从左至右','朱髹、石绿、琥珀釉、炉铜'],
      ['下排 · 从左至右','金砖、青白石、河冰、积雪'],
      ['辨别反光','看朱漆竖向的刷痕，再看琉璃上比较集中的高光。石材亮部疏松，雪比石头更白。']
    ]
  },
  'river-surface':{
    title:'烟雨江南 · 材质',subtitle:'水边的湿光',alt:'两排八种材料分别包覆在同样的圆形曲面上。',
    related:'skiff',back:'看乌篷船分件',
    layers:[
      ['上排 · 从左至右','白垩、小青瓦、湿石、旧杉'],
      ['下排 · 从左至右','油篾、蓝印花布、紫砂、影青'],
      ['辨别反光','石上留着水迹和青苔，木上的亮纹沿纹理延伸。茶壶的紫砂比旁边的瓷罐更哑。']
    ]
  }
}
// Keep the large original print until someone asks to play or seek. The two studies
// have true static ends, so the last frame can return to the higher resolution plate.
function assembly(poster,clip){
  const box=element('div','assembly'),stage=element('div','assembly-stage')
  const video=element('video'),controls=element('div','assembly-controls')
  const play=element('button','','播放拆解')
  const track=element('input'),counter=element('span','assembly-count')
  const last=clip.frames-1
  const ticket=generation
  video.playsInline=true
  video.muted=true
  video.preload='none'
  video.setAttribute('aria-label',clip.title)
  video.hidden=true
  track.type='range'
  track.min='0'
  track.max=String(last)
  track.setAttribute('aria-label',clip.title+'逐帧查看')
  function index(frame){
    track.value=String(frame)
    counter.textContent=String(frame+1).padStart(2,'0')+' / '+clip.frames
    track.setAttribute('aria-valuetext','第 '+(frame+1)+' 帧，共 '+clip.frames+' 帧')
  }
  function showPrint(print){
    poster.classList.toggle('conceal',!print)
    video.hidden=print
  }
  function prepare(){
    if(video.hasAttribute('src'))return
    // A paused first seek must be able to decode. Do not request any bytes before intent.
    video.preload='auto'
    video.src=clip.src
    video.load()
  }
  function seek(frame){
    video.pause()
    index(frame)
    showPrint(frame===last||video.readyState<2)
    play.textContent=frame===last?'播放拆解':'继续播放'
    if(frame===last)return
    prepare()
    video.currentTime=(frame+.25)/clip.fps
  }
  let currentTick=0
  function update(){
    if(ticket!==generation||video.paused||video.ended)return
    index(Math.min(last,Math.floor(video.currentTime*clip.fps)))
    currentTick=requestAnimationFrame(update)
  }
  play.onclick=()=>{
    if(!video.paused){
      seek(Math.min(last,Math.floor(video.currentTime*clip.fps)))
      return
    }
    prepare()
    if(track.valueAsNumber===last)video.currentTime=0
    if(video.readyState>1)showPrint(false)
    video.play().catch(()=>{
      if(ticket===generation&&!video.error)play.textContent='继续播放'
    })
  }
  track.oninput=()=>seek(track.valueAsNumber)
  video.onseeked=()=>{
    if(ticket===generation&&track.valueAsNumber!==last)showPrint(false)
  }
  video.onplaying=()=>{
    if(ticket!==generation)return
    showPrint(false)
    cancelAnimationFrame(currentTick)
    play.textContent='暂停'
    update()
  }
  video.onended=()=>seek(last)
  video.onerror=()=>{
    if(ticket!==generation)return
    showPrint(true)
    controls.replaceChildren(element('p','','浏览器无法播放拆解动画，现展示完整分件图。'))
  }
  index(last)
  stage.append(poster,video)
  controls.append(play,track,counter)
  box.append(stage,controls)
  return box
}

function detail(key){
  const entry=details[key]
  const object=!key.endsWith('-surface')
  open('detail',entry.title,object?'从场景原件拆出，间距仅用于展示。':'同一灯位和相机下的原场景材质。')
  const sheet=element('figure','sheet '+(object?'parts':'material'))
  const caption=element('figcaption')
  caption.append(element('h3','',entry.subtitle))
  const list=element('ol')
  for(const [heading,text] of entry.layers){
    const part=element('li')
    part.append(element('strong','',heading),element('p','',text))
    list.append(part)
  }
  const button=element('button','action-link',entry.back)
  button.append(glyph('out'))
  button.onclick=()=>{detail(entry.related);$('#exit').focus()}
  caption.append(list,button)
  const plate=illustration('./plates/'+key+'.webp',entry.alt)
  sheet.append(studies[key]?assembly(plate,studies[key]):plate,caption)
  content.append(sheet)
}
for(const b of all('[data-study-image]'))b.onclick=()=>detail(b.dataset.studyImage)
const study={
  axis:{prefix:'court',name:$('#study-name').textContent,note:$('#study-note').textContent},
  stern:{prefix:'canal',name:'循着水光，看见桥洞',note:'先用河岸的转折定下桥的位置。把船放回桥前，再逐层补上水痕、湿木和廊下的灯。推开灰模，看水纹如何接住白墙和船头的倒影。'}
}
let target='axis',step='old'
const slider=$('#divider')
function divide(){
  $('.compare').style.setProperty('--split',slider.value+'%')
  slider.setAttribute('aria-valuetext','左侧灰模占 '+slider.value+'%')
}
function compare(){
  const {prefix,name,note}=study[target]
  $('#art').src=artwork[target].src
  $('#art').alt=artwork[target].name+'精修画面'
  $('#early').textContent=step==='old'?'早期体块':'精修灰模'
  $('#clay').alt='同机位'+$('#early').textContent
  $('#clay').src='./plates/'+prefix+'-'+step+'.webp'
  $('#lens').textContent=lenses[prefix].toFixed(2)+' mm'
  $('#study-name').textContent=name
  $('#study-note').textContent=note
  $('#trial').dataset.open=target
  $('#trial').setAttribute('aria-label','进入三维 · '+artwork[target].name)
}
slider.addEventListener('input',divide)
exclusive('#models button',({study})=>{target=study;compare()})
exclusive('.choices button',data=>{step=data.step;compare()})
compare()
divide()

const detailsOf=film=>film.seconds+' 秒 · '+film.width+' × '+film.height+' · '+film.fps+' 帧／秒 · '+(film.audio?'立体声':'无声')
function seekbar(video,chapters){
  const strip=element('div','film-index')
  strip.setAttribute('role','group')
  strip.setAttribute('aria-label','跳至指定章节')
  const entries=chapters.map(({second,label})=>{
    const entry=element('button')
    entry.type='button'
    entry.disabled=true
    entry.dataset.seek=String(second)
    entry.append(element('span','','0:'+String(second).padStart(2,'0')),label)
    entry.onclick=()=>{video.currentTime=second}
    strip.append(entry)
    return entry
  })
  function update(){
    const pick=chapters.filter(x=>x.second<=video.currentTime+.001).length-1
    entries.forEach((button,i)=>{
      if(i===pick)button.setAttribute('aria-current','step')
      else button.removeAttribute('aria-current')
    })
  }
  video.addEventListener('loadedmetadata',()=>{
    for(const entry of entries)entry.disabled=false
    update()
  })
  video.addEventListener('timeupdate',update)
  video.addEventListener('seeked',update)
  video.addEventListener('error',()=>{for(const entry of entries)entry.disabled=true})
  return strip
}
// Keep playback chrome away from the lower-third labels when the presentation is paused.
function processPlayer(video,film){
  const screen=element('div','screening')
  const controls=element('div','screen-controls')
  const toggle=element('button','','播放'),size=element('button','','全屏')
  const time=element('span'),track=element('input')
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
  const last=film.frames-1
  let raf=0
  toggle.type=size.type='button'
  track.type='range'
  track.min='0'
  track.max=String(last)
  track.value='0'
  track.setAttribute('aria-label','拆解片逐帧查看')
  screen.append(video,controls,seekbar(video,film.chapters))
  controls.append(toggle,track,time,size)
  video.controls=false
  function refresh(){
    const frame=Math.min(last,Math.floor(video.currentTime*film.fps))
    track.value=String(frame)
    const hint='第 '+(frame+1)+' 帧，共 '+film.frames+' 帧'
    if(track.getAttribute('aria-valuetext')!==hint)track.setAttribute('aria-valuetext',hint)
    const label=clock(video.currentTime)+' / '+clock(film.seconds)
    if(time.textContent!==label)time.textContent=label
    const action=video.ended?'重播':video.paused?'播放':'暂停'
    if(toggle.textContent!==action)toggle.textContent=action
  }
  function tick(){
    if(!video.isConnected)return
    refresh()
    if(!video.ended&&!video.paused)raf=requestAnimationFrame(tick)
  }
  function control(){
    if(video.paused){
      if(video.ended||track.valueAsNumber===last)video.currentTime=0
      video.play().catch(refresh)
    }else video.pause()
  }
  track.oninput=()=>{
    const frame=track.valueAsNumber
    video.pause()
    video.currentTime=(frame+.25)/film.fps
    refresh()
  }
  video.onclick=toggle.onclick=control
  video.onplaying=()=>{cancelAnimationFrame(raf);tick()}
  video.onpause=video.onseeked=video.onended=refresh
  toggle.disabled=track.disabled=true
  video.addEventListener('loadedmetadata',()=>{toggle.disabled=track.disabled=false;refresh()})
  video.addEventListener('error',()=>{toggle.disabled=track.disabled=true;size.hidden=true})
  if(document.fullscreenEnabled&&screen.requestFullscreen){
    size.onclick=async()=>{
      try{
        if(document.fullscreenElement===screen)await document.exitFullscreen()
        else await screen.requestFullscreen()
      }catch{size.hidden=true}
    }
    screen.onfullscreenchange=()=>{size.textContent=document.fullscreenElement===screen?'退出':'全屏'}
  }else if(video.webkitEnterFullscreen)size.onclick=()=>video.webkitEnterFullscreen()
  else size.hidden=true
  refresh()
  return screen
}
function play(film){
  open(film.chapters?'process':'movie',film.title,detailsOf(film))
  const video=document.createElement('video')
  video.controls=true
  video.playsInline=true
  video.muted=!film.audio
  video.src=film.src
  video.setAttribute('aria-label',film.title)
  video.addEventListener('error',()=>{if(video.isConnected)$('#context').textContent='未能载入影片。请检查文件路径、网络和 H.264 播放支持。'})
  content.append(film.chapters?processPlayer(video,film):video)
  video.play().catch(()=>{ /* The browser may require another tap. Keep controls visible. */ })
}
for(const [i,[id,film]] of Object.entries(films).entries()){
  const chapter=element('button')
  chapter.type='button'
  chapter.dataset.film=id
  chapter.append(element('span','',String(i+1).padStart(2,'0')),film.title)
  $('#chapters').append(chapter)
}
all('[data-film]').forEach(b=>b.onclick=()=>play(films[b.dataset.film]))
$('#process').onclick=()=>play(studies.process)
$('#film-info').textContent=detailsOf(films.reel)
$('#weights').textContent='每个镜头的模型、分层贴图及动画数据合计，轻量档 '+sizes.light+'，标准档 '+sizes.standard+'。'
