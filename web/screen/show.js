'use strict'

// The included loopback host serves all assets. No remote links or persistent storage are needed.
const data=guanzhiBooks
const at=sel=>document.querySelector(sel)
const node=name=>document.createElement(name)
const book=data.books.defense.slides
const routes={
  defense:{title:'毕业答辩',pages:book},
  short:{title:'五分钟选页',pages:data.short.map(page=>book[page-1])},
  portfolio:{title:'求职作品集',pages:data.books.portfolio.slides}
}
const numbers=value=>String(value).padStart(2,'0')
const page=at('#page'),menu=at('#contents'),video=at('video'),theater=at('#cinema')
const play=at('#play'),notes=at('#notes'),root=document.documentElement
let mode='defense',position=0,slide,film,hiddenSoon,preview
let elapsed=0,started=null,interval
const model=at('#model')
let player,session=0
const live=(row,route)=>route==='portfolio'?(row.page===13?'stern':null):
  (row.page===14?'stern':row.page===15?'axis':null)
const activeRoute=()=>routes[mode]
function showControls(){
  clearTimeout(hiddenSoon)
  document.body.classList.remove('still')
  if(document.fullscreenElement&&!menu.open&&!model.open&&notes.hidden){
    hiddenSoon=setTimeout(()=>{
      if(!menu.open&&notes.hidden&&!at('button:focus-visible')){
        document.body.classList.add('still')
      }
    },2300)
  }
}
function seek(name,i) {
  if(!Object.hasOwn(routes,name))name='defense'
  const pages=routes[name].pages
  i=Math.max(0,Math.min(pages.length-1,i))
  mode=name
  position=i
  slide=pages[i]
  film=data.media[slide.movie]
  const route=activeRoute()
  const serial=numbers(i+1)+' / '+numbers(pages.length)
  history.replaceState(null,'','#'+mode+'/'+(i+1))
  page.alt=slide.title
  at('#error').hidden=true
  page.src='./'+slide.image
  document.title=slide.title+'  ·  '+route.title+' '+serial
  at('#route').textContent=(data.trial?'校样　':'')+route.title+(name==='short'?'　原页 '+numbers(slide.page):'')
  at('#title').textContent=slide.title
  at('#number').textContent=serial
  at('#prev').disabled=i===0
  at('#next').disabled=i===pages.length-1
  at('progress').max=pages.length
  at('progress').value=i+1
  at('h1').textContent=slide.title
  at('#speech').textContent=slide.notes
  at('aside section').scrollTop=0
  const example=live(slide,name)
  play.hidden=!film&&!example
  at('#play span').textContent=example?'进入':'播放'
  if(example){
    at('#play b').textContent='三维现场'
    at('#play small').textContent='G'
  }
  if(film){
    at('#play b').textContent=film.title
    at('#play small').textContent=film.seconds+'″'
  }
  at('#cue').textContent=example?'G　载入本页三维机位，拖动画面观察遮挡面。':film?'V　播放'+film.title+'　'+film.seconds+' 秒'+(film.sound?' · 有声':' · 无声'):''
  at('#reading small').textContent=at('#route').textContent
  at('#reading h2').textContent=slide.title
  for(const [key,idx] of [['earlier',i-1],['later',i+1]]){
    const b=at('#'+key),photo=b.querySelector('img')
    b.hidden=!pages[idx]
    if(!b.hidden){
      photo.loading='lazy'
      photo.src=pages[idx].image
      b.setAttribute('aria-label',(idx<i?'上一页':'下一页')+' '+pages[idx].title)
      b.querySelector('span').textContent=(idx<i?'←\u00a0':'')+pages[idx].title+(idx>i?'\u00a0→':'')
    }else photo.removeAttribute('src')
  }
  if(i+1<pages.length){
    preview=new Image()
    preview.fetchPriority='low'
    preview.src=pages[i+1].image
  }
  showControls()
}
function openRoute(){
  const request=/^#(defense|short|portfolio)\/(\d{1,3})$/.exec(location.hash)
  if(theater.open)end()
  if(model.open)leave()
  if(menu.open)menu.close()
  seek(request?.[1]??'defense',request?Number(request[2])-1:0)
}
function move(n){seek(mode,position+n)}
function makeButton(title,click){
  const b=node('button')
  b.textContent=title
  b.onclick=click
  return b
}
function outline(name){
  const route=routes[name]
  for(const btn of at('#modes').children)btn.setAttribute('aria-pressed',String(btn.dataset.name===name))
  const list=at('#list')
  list.replaceChildren()
  for(const [i,row] of route.pages.entries()){
    const li=node('li'),num=node('span')
    const b=makeButton(row.title,()=>{menu.close();seek(name,i)})
    num.textContent=numbers(row.page)
    b.prepend(num)
    if(live(row,name)){
      const action=node('small')
      action.textContent='三维'
      b.append(action)
    }
    if(row.movie){
      const cue=node('small')
      cue.textContent='▶ '+data.media[row.movie].seconds+'″'
      b.append(cue)
    }
    if(name===mode&&position===i)b.setAttribute('aria-current','true')
    li.append(b)
    list.append(li)
  }
  list.scrollTop=0
  list.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'})
}
function browse(){
  showControls()
  menu.showModal()
  outline(mode)
  at('#close').focus()
}
function reveal(flag){
  notes.hidden=!flag
  at('#outline').setAttribute('aria-expanded',String(flag))
  showControls()
}
function tick(){
  const total=Math.floor((elapsed+(started===null?0:performance.now()-started))/1000)
  at('time').textContent=numbers(Math.floor(total/60))+':'+numbers(total%60)
}
function timer(){
  if(started===null){
    started=performance.now()
    interval=setInterval(tick,250)
  }else{
    clearInterval(interval)
    elapsed+=performance.now()-started
    started=null
  }
  at('#timer').textContent=started===null?'继续计时':'暂停计时'
  tick()
}
function reset(){
  if(started!==null)timer()
  elapsed=0
  tick()
  at('#timer').textContent='开始计时'
}
function alertText(text){
  at('#notice').textContent=text
  at('#notice').hidden=false
  clearTimeout(hiddenSoon)
  document.body.classList.remove('still')
}
function leave(){
  session++
  if(player)player.destroy()
  player=null
  at('#mount').replaceChildren()
  if(model.open)model.close()
  showControls()
}
async function demonstrate(){
  const shot=live(slide,mode)
  if(!shot||menu.open||theater.open||model.open)return
  const ticket=++session
  const status=at('#model-status')
  const container=node('div')
  at('#mount').replaceChildren(container)
  status.textContent='准备模型…'
  model.showModal()
  showControls()
  container.addEventListener('gz:state',e=>{
    if(ticket!==session)return
    const state=e.detail
    status.textContent=state.phase==='ready'?'拖动环顾　双击复位':state.phase==='fallback'?'已切换静帧，可重试':'准备模型…'
  })
  try{
    const {initialize}=await import('../exhibition/index.js')
    if(ticket!==session||!model.open)return
    player=initialize(container,{shot})
    await player.ready
  }catch{
    if(ticket===session)status.textContent='未能载入模型，请检查文件。'
  }
}
function screen(){
  if(!film||menu.open||theater.open)return
  showControls()
  at('#notice').hidden=true
  theater.showModal()
  video.src=film.file
  video.muted=!film.sound
  video.setAttribute('aria-label',film.title)
  video.focus()
  video.play().catch(()=>{
    if(theater.open)alertText('请用播放器开始放映，或返回本页。')
  })
}
function end(){
  if(!theater.open)return
  theater.close()
  video.pause()
  video.removeAttribute('src')
  video.load()
  showControls()
}
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.fullscreenEnabled){
      reveal(false)
      await root.requestFullscreen()
    }
  }catch{
    at('#error').textContent='此窗口未启用全屏。仍可在窗口中放映。'
    at('#error').hidden=false
  }
}
for(const [name,route] of Object.entries(routes)){
  const b=makeButton(route.title,()=>outline(name))
  b.dataset.name=name
  at('#modes').append(b)
}
at('#prev').onclick=()=>move(-1)
at('#next').onclick=()=>move(1)
at('#earlier').onclick=()=>move(-1)
at('#later').onclick=()=>move(1)
at('#menu').onclick=browse
at('#close').onclick=()=>menu.close()
menu.onclose=showControls
at('#outline').onclick=()=>reveal(notes.hidden)
at('#dismiss').onclick=()=>reveal(false)
at('#timer').onclick=timer
at('#reset').onclick=reset
at('#full').onclick=full
at('#full').hidden=!document.fullscreenEnabled
play.onclick=()=>live(slide,mode)?demonstrate():screen()
at('#leave-model').onclick=leave
model.oncancel=e=>{e.preventDefault();leave()}
at('#back').onclick=end
theater.oncancel=e=>{e.preventDefault();end()}
video.onended=end
video.onplaying=()=>{at('#notice').hidden=true}
video.onerror=()=>{if(theater.open)alertText('未能打开影片。请保留作品包中原有的文件夹。')}
page.onerror=()=>{
  at('#error').textContent='找不到此页。请检查 pages 目录，或打开随包的 PDF。'
  at('#error').hidden=false
}
document.onfullscreenchange=()=>{
  const state=document.fullscreenElement===root
  document.body.classList.toggle('projecting',state)
  at('#full').textContent=state?'退出':'全屏'
  at('#full').setAttribute('aria-label',state?'退出全屏':'全屏')
  showControls()
}
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
  const key=e.key.toLowerCase()
  if(model.open){
    if(key==='g'){e.preventDefault();leave()}
    return
  }
  if(menu.open){
    if(key==='m')menu.close()
    return
  }
  if(theater.open){
    if(key==='v'){e.preventDefault();end()}
    return
  }
  if((key===' '||key==='enter')&&e.target.closest('button'))return
  const act={
    arrowleft:()=>move(-1),arrowright:()=>move(1),pageup:()=>move(-1),pagedown:()=>move(1),
    home:()=>seek(mode,0),end:()=>seek(mode,activeRoute().pages.length-1),
    ' ':()=>move(1),n:()=>reveal(notes.hidden),m:browse,v:screen,g:demonstrate,f:full,escape:()=>reveal(false)
  }
  if(Object.hasOwn(act,key)&&(!e.repeat||key.startsWith('arrow'))){
    e.preventDefault()
    act[key]()
  }
})
let touch
page.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
page.addEventListener('touchend',e=>{
  if(touch&&e.changedTouches.length===1&&window.visualViewport?.scale<=1.01){
    const x=touch.clientX-e.changedTouches[0].clientX,y=touch.clientY-e.changedTouches[0].clientY
    if(Math.abs(x)>52&&Math.abs(x)>Math.abs(y)*1.7)move(Math.sign(x))
  }
  touch=null
},{passive:true})
page.addEventListener('touchcancel',()=>{touch=null},{passive:true})
for(const name of ['pointerdown','pointermove','keydown','focusin'])document.addEventListener(name,showControls)
window.onhashchange=openRoute
openRoute()
