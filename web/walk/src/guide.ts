import {englishIndex} from './archive/vocabulary'
import {englishStops} from './archive/stops'
import {initial,advance,adjust,select,type Intent} from './guide/intent'
import {isSubject,normalize,topics,type Subject,type Lens,type Audience} from './guide/signals'
import {visitInfo} from './guide/relations'
import {entry,recommend,type Recommendation} from './guide/retrieve'
import {bridge,prompts,roles,roleTasks,titles,reasons,samples,scenes} from './guide/words'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const form=get<HTMLFormElement>('compose'),note=get<HTMLTextAreaElement>('note'),send=get<HTMLButtonElement>('send')
const step=get('step'),tail=get('tail'),scene=get('scene')
const lenses=Object.keys(prompts) as Lens[]
const audience=Object.keys(roles) as Audience[]
const query=new URLSearchParams(location.search)
const map=query.get('mode')==='map'
const localHref=(s:string)=>s+(map?(s.includes('?')?'&':'?')+'mode=map':'')
const back=get<HTMLAnchorElement>('home')
back.href=localHref('./')
const requestedLanguage=query.get('lang')
const explicit=requestedLanguage==='en'||requestedLanguage==='zh'?requestedLanguage:undefined
let user:Intent={...initial(),lang:explicit||'zh',chosenLanguage:explicit}
type Page='intro'|'question'|'result'
let page:Page='intro'
let last=''
const stack:{user:Intent;page:Page;last:string}[]=[]
const isEn=()=>user.lang==='en'
const t=(cn:string,en:string)=>isEn()?en:cn
const text=(pair:[string,string])=>t(...pair)
const heading=(n:string)=>'<h2 id="focus" tabindex="-1">'+n+'</h2>'
const btn=(attrs:string,label:string)=>'<button type="button" '+attrs+'>'+label+'</button>'
const route=(topic:Subject)=>topic==='history'?'history':topic==='journey'||topic==='restart'?'snow-bell':''
const choices=(list:Subject[])=>'<div class="topics">'+list.filter(subject=>!user.avoid.includes(subject)).map(subject=>btn('data-choice="'+subject+'"',text(titles[subject]))).join('')+'</div>'
const results=()=>recommend(user)
function editor(){
  return '<div class="meta"><label for="who">'+t('同行','For')+'</label><select id="who">'+
    audience.map(a=>'<option value="'+a+'" '+(user.audience===a?'selected':'')+'>'+text(roles[a])+'</option>').join('')+'</select>'+
    '<span>'+t('本地规则','Offline rules')+'</span></div>'
}
function confirmation(subject:Subject){
  const current=user.goals[0]
  let replies=''
  if(subject==='legacy'){
    const sorted=[...lenses].sort((a,b)=>Number(b===user.lens)-Number(a===user.lens))
    replies='<div class="replies">'+sorted.map((id,i)=>btn('data-lens="'+id+'"',(!i&&user.lens?'<small>'+t('或许','Try')+'</small>':'')+text(prompts[id]))).join('')+'</div>'
  }else{
    const alt:Partial<Record<Subject,Subject[]>>={
      restart:['journey','gratitude'],journey:['longing','restart'],library:['architecture','legacy'],
      history:['justice'],architecture:['library'],language:['craft'],craft:['language'],longing:['journey']
    }
    const r=results()[0]
    const point=r?t(r.item.name,r.item.en.name):text(titles[subject])
    replies='<p class="reply">'+text(reasons[subject])+'</p>'+
      btn('class="primary" data-confirm',t('确认，先看','Start with ')+point)+
      choices([...new Set([...user.goals.slice(1).map(g=>g.subject),...alt[subject]||[]])])
  }
  const msg=subject==='legacy'?t('眼下最牵挂的，<br>是哪一件事？','What matters most to you?'):
    t('先从这个角度看，好吗？','Is this the angle you had in mind?')
  return '<div class="cue">'+text(titles[current.subject])+'</div>'+heading(msg)+replies
}
function ask(){
  if(user.topic==='outside'){
    const logistics=visitInfo(normalize(last))
    const boundary=logistics?t(
      '行前请查场馆或交通方的最新公告。开放时间、票务、交通和行李寄存都需要以现场服务为准。',
      'Check the venue or transport operator for current hours, tickets, travel and luggage storage. This guide has no live visitor information.'
    ):t(
      '这里只能从江南与京华的十个故事、天一阁读本里找线索。没有实时出行、票务、餐饮或专业咨询服务。',
      'This guide covers ten stories in two fictional worlds and a Tianyi reader. It has no live travel, ticketing, dining or professional advice service.'
    )
    return heading(t('这件事，目前的资料答不了','Outside this collection'))+
      '<p class="reply">'+boundary+'</p>'+
      (user.goals[0]?btn('class="primary" data-choice="'+user.goals[0].subject+'"',t('回到','Return to ')+text(titles[user.goals[0].subject])):'')+
      (logistics&&!user.goals.length?'<p class="note">'+t('想继续看故事，可以另选一个角度。','For stories, choose a starting point below.')+'</p>':'')+
      choices(((logistics?['library','architecture','language']:['craft','architecture','language']) as Subject[]).filter(k=>k!==user.goals[0]?.subject))
  }
  if(user.topic==='clarify'){
    return heading(t('想先动手，还是听个故事？','Try something or hear a story?'))+
      '<p class="reply">'+t('选一个愿意试的角度，或再说说你想到的地方、人物和心事。','Pick a starting point or tell us about a place, a person or a question.')+'</p>'+
      choices(user.audience==='parent'?['language','craft','gratitude','journey']:['journey','history','craft','architecture','legacy','language'])
  }
  return confirmation(user.topic)
}
function references(r:Recommendation){
  const a=r.item
  return '<details class="source"><summary>'+t('查原字和版本','Source and edition')+'</summary>'+
    '<blockquote lang="zh">'+a.source.quote+'</blockquote><p lang="zh">'+a.source.title+' · '+a.source.edition+'</p>'+
    '<p class="note">'+t(a.limit,'The Chinese passage is the source. The English notes are modern interpretations awaiting review.')+'</p>'+
    '<a href="'+a.source.links[0]+'" target="_blank" rel="noopener noreferrer">'+t('核对原文','Check the text')+' ↗</a>'+
    '<a href="./graph.html?entry='+a.id+(isEn()?'&amp;lang=en':'')+(map?'&amp;mode=map':'')+'">'+t('看关系','Explore links')+' →</a></details>'
}
function direct(r:Recommendation){
  return r.item.leaf?'./library.html?leaf='+r.item.leaf+(isEn()?'&amp;lang=en':''):localHref('./?story='+r.item.id+(isEn()?'&amp;lang=en':''))
}
function plan(subject:Subject){
  const [lead,...list]=results()
  if(!lead)return heading(t('这份原文暂时缺失，请更换主题','Source unavailable. Please choose another topic.'))
  const a=lead.item,track=route(subject),focus=subject==='legacy'&&user.lens
  const label=t(a.name,a.en.name),where=a.leaf?t('宁波 · 天一阁读本','Ningbo · Tianyi reader'):t('虚构借景 · '+a.stage.name,'Fictional setting · '+englishStops[a.stage.pin]+' <span lang="zh-Hans">'+a.stage.name+'</span>')
  const content=t(a.look,a.en.watch)
  const to=focus?localHref('./?route=family')+'#lens='+focus:track&&!(subject==='history'&&a.stage.pin!=='drum')?localHref('./?route='+track):''
  const trail=track==='snow-bell'?(subject==='restart'?'step':'distance'):undefined
  const journey=trail?to+'#trail='+trail:to
  const short=user.time==='short'
  const routeName=focus?t('理书写家信','Begin the letter'):t('进入三站旅程','Begin three stops')
  const shortName=a.leaf?t('去圈读原文','Read the passage'):t('去现场体验','Visit the scene')
  const go=to&&!short?journey:direct(lead)
  const context=focus?(short?t('分家一事据传闻记述，读时留意开头二字。','The account of the family division is hearsay. Look at the first two characters.'):text(reasons.legacy)):''
  const languages=isEn()&&(to||!a.leaf||list.some(r=>!r.item.leaf))?'<p class="note">Read individual stories, make tea or strike the jar in English. The rest of the game is in Chinese.</p>':''
  const head=to&&!short?routeName:shortName
  const angle=trail?(trail==='step'?t('再出发','Setting out again'):t('何为抵达','What counts as arriving?')):''
  const alternative=short?routeName:focus?t('先读原文','Read first'):t('只看这一篇','Only this story')
  return '<div class="cue">'+text(titles[subject])+'</div>'+heading(label)+
    '<p class="where">'+where+' · '+t(a.kind,a.en.kind)+'</p>'+
    '<p class="reply">'+(focus?text(bridge[focus]):text(reasons[subject]))+'</p>'+
    (angle?'<p class="note">'+t('三站读法 · ','Reading · ')+angle+t('　启程前可换',' · Change before starting')+'</p>':'')+
    (context?'<p class="note">'+context+'</p>':'')+languages+
    '<a class="primary" data-start href="'+go+'">'+head+' →</a>'+
    (to?'<a class="direct" href="'+(short?journey:direct(lead))+'">'+alternative+'</a>':'')+
    '<div class="brief"><h3>'+t('现场留心','Look for')+'</h3>'+(short&&focus?'':'<p>'+content+'</p>')+
    '<p>'+text(roleTasks[user.audience])+'</p></div>'+
    references(lead)+
    list.map(r=>'<a href="'+direct(r)+'" class="linked"><span>'+t(r.item.name,r.item.en.name)+'</span><small>'+
      (r.kind==='other'?t('你也提到','Also requested'):t('同见 ','Linked by ')+r.via.slice(0,2).map(e=>t(e.label,englishIndex(e.type,e.label)??e.label)).join(' · '))+' →</small></a>').join('')
}

function limitInput(){
  send.disabled=!note.value.trim()
  get('length').textContent=note.value.length?note.value.length+' / 240':''
}
function show(focus=true){
  document.documentElement.lang=isEn()?'en':'zh-Hans'
  document.body.dataset.page=page
  const subject=isSubject(user.topic)?user.topic:undefined
  const [art,cn,en]=scenes[subject||'intro']
  scene.dataset.photo=art
  scene.style.setProperty('--photo','url("./art/'+art+'.webp")')
  scene.querySelector('h1')!.innerHTML=t('带着一个问题<br>走进山河','One question.<br>Two worlds.')
  scene.querySelector('p')!.textContent=t(cn+'　/　游戏借景',en+' / Game scene')
  back.textContent=t('回游境','Walk')
  get('catalog').textContent=t('文化图谱','Explore')
  get('lang').textContent=t('English','中文')
  note.placeholder=t('说一件你正在想的事，或一个想去的地方…','A question, a place or something on your mind…')
  send.textContent=page==='intro'?t('问境　→','Explore →'):t('补充　→','Add →')
  form.querySelector('label')!.textContent=page==='intro'?t('此刻，想聊点什么？','What’s on your mind?'):t('还可以改主意或补充细节','Refine or change your request')
  get('local').textContent=t('本页离线规则 · 问题不上传，请勿输入个人信息','Offline rules. Questions stay here. Leave out personal details.')
  const backNav=page==='intro'?'':'<div class="tools">'+btn('data-prev',t('← 上一步','← Back'))+btn('data-clear',t('清空重问','Start over'))+'</div>'
  const partial=user.boundary==='partial'?'<p class="note">'+t('有一部分超出读本范围，只为有出处的部分引路。','Part of this request is outside the collection. Only supported topics are shown.')+'</p>':''
  step.innerHTML=backNav+(last?'<p class="my"></p>':'')+partial+
    (page==='intro'?'':page==='result'&&subject?plan(subject):ask())+(page==='intro'?'':editor())
  const question=step.querySelector('.my')
  if(question)question.textContent=last
  tail.innerHTML=page==='intro'?'<p>'+t('或从这些念头出发','Or try an idea')+'</p>'+samples.map((line,i)=>btn('data-sample="'+i+'"',text(line))).join(''):
    '<details class="topics-more"><summary>'+t('看其他文化主题','Other ideas')+'</summary>'+choices([...topics])+'</details>'
  limitInput()
  if(focus){
    scrollTo(0,0)
    if(page!=='intro')get('focus').focus({preventScroll:true})
  }
}
function proceed(next:Intent,target:Page,input=last){
  if(stack.length>=8)stack.shift()
  stack.push({user,page,last})
  user=next;page=target;last=input;note.value='';note.blur()
  show()
}
function submit(question:string){
  if(!question.trim())return
  const same=page==='result'&&adjust(normalize(question))
  proceed(advance(user,question),same?'result':'question',same?last:question.trim())
}
form.addEventListener('submit',e=>{e.preventDefault();submit(note.value)})
note.addEventListener('input',limitInput)
note.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit(note.value)}
})
step.addEventListener('change',e=>{
  if(e.target instanceof HTMLSelectElement&&audience.includes(e.target.value as Audience)){
    user={...user,audience:e.target.value as Audience}
    show(false)
    get('who').focus({preventScroll:true})
  }
})
function clear(){
  stack.length=0;last='';user={...initial(),lang:user.lang,chosenLanguage:user.chosenLanguage}
  note.value='';page='intro'
}
document.addEventListener('click',event=>{
  const bt=event.target instanceof Element?event.target.closest('button'):null
  if(!bt||bt.disabled)return
  const d=bt.dataset
  if(bt.id==='lang'){
    const lang=isEn()?'zh':'en'
    user={...user,lang,chosenLanguage:lang}
    show(false)
  }else if('prev' in d){
    const prev=stack.pop()
    if(prev){user=prev.user;page=prev.page;last=prev.last;note.value='';show()}
  }else if('clear' in d){clear();show()}
  else if('confirm' in d)proceed(user,'result')
  else if(isSubject(d.choice)){
    const subject=d.choice
    proceed(select(user,user.goals.find(g=>g.subject===subject)||{subject,anchor:entry[subject]}),'question')
  }else if(d.lens&&lenses.some(id=>id===d.lens)){
    proceed(select(user,{subject:'legacy',anchor:entry.legacy},d.lens as Lens),'result')
  }else if(d.sample&&samples[Number(d.sample)])submit(text(samples[Number(d.sample)]))
})
window.addEventListener('pagehide',()=>{clear();show(false)})
// A visitor may have already started typing while a script or image is
// still loading. Never erase that draft on the initial pageshow. A cached
// page returning from history belongs to a fresh session.
window.addEventListener('pageshow',event=>{
  if(event.persisted){clear();show(false)}
  else limitInput()
})
get<HTMLButtonElement>('lang').disabled=false
show(false)
