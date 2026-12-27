import {knowledge,type Entry} from './archive/knowledge'
import {findPin} from './places'
import {type Sheet,type Stop,type Language,groups,states,Invalid,maxSize,maxStops,sheet,pack,unpack,anchor} from './curation/schema'
import {save,read,list,reference,parseRef,type Edition} from './curation/archive'
import {one,article,water} from './curation/sample'
import {plot} from './curation/plot'
import {el,button,line,pick,field,note} from './curation/ui'
import {paragraphs,sources,proof} from './curation/pages'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const modal=get<HTMLDialogElement>('drawer'),body=get('body'),warning=get('alert')
const status=get('status'),upload=get<HTMLInputElement>('upload')
let draft=water(),index=0,part='story',lang:Language='zh',dirty=false
let parent:Edition|undefined
let busy=false,token=0
const current=()=>draft.stops[index]
const say=(msg:string,bad=false)=>{
  status.textContent=msg;status.classList.toggle('error',bad)
  if(bad&&!modal.open&&matchMedia('(max-height:490px)').matches)status.scrollIntoView({block:'nearest'})
  if(modal.open){warning.hidden=!bad;warning.textContent=bad?msg:''}
}
function failed(e:unknown){
  const message=e instanceof Invalid?e.message:'无法完成操作。请保留本页并导出备份。'
  say(message,true)
}
function drawer(title:string,...nodes:HTMLElement[]){
  token++
  get('head').textContent=title;body.replaceChildren(...nodes)
  warning.textContent='';warning.hidden=true
  if(!modal.open)modal.showModal()
  body.scrollTop=0
  get('close').focus({preventScroll:true})
  return token
}
function ask(title:string,msg:string,yes:string,next:()=>void){
  drawer(title,note(msg),button(yes,next,'primary'))
}
function edited(){
  if(draft.state!=='draft')draft.state='draft'
  changed()
}
function changed(){
  dirty=true;summary()
  say('有修改 · 尚未保存')
}
function summary(){
  const s=current(),pin=findPin(s.spot.pin)!
  get('title').textContent=draft.title||'未题名'
  get('meta').textContent=[groups[draft.group],draft.stops.length+' 站',parent?'第 '+parent.rev+' 版'+(dirty?' *':''):'未存稿'].join(' · ')
  get('where').textContent=String(index+1).padStart(2,'0')+'　'+pin.name
  get('audit').textContent='自查 · '+(draft.state==='check'?'待审':draft.state==='return'?'退修':'草稿')
  get('keep').textContent=parent&&!dirty?'试走 · '+parent.rev+' 版':'保存版本'
  get('view').replaceChildren(el('h2','读稿 · 仅本机'),proof(s,lang,index))
  const names=document.querySelectorAll<HTMLElement>('#list span')
  draft.stops.forEach((s,i)=>{if(names[i])names[i].textContent=s.zh.title||'未题名'})
}
function render(){
  get('list').replaceChildren(...draft.stops.map((s,i)=>{
    const b=button('',()=>{index=i;render()})
    b.append(el('small',String(i+1).padStart(2,'0')),el('span',s.zh.title))
    b.dataset.index=String(i)
    b.setAttribute('aria-current',String(index===i))
    return b
  }))
  get<HTMLButtonElement>('add').disabled=draft.stops.length>=maxStops
  for(const b of document.querySelectorAll<HTMLElement>('[data-part]'))b.setAttribute('aria-pressed',String(b.dataset.part===part))
  get('language').textContent=lang==='zh'?'English':'中文'
  get('language').hidden=!['story','task'].includes(part)
  const fields=get('fields'),s=current()
  if(part==='place')plot(fields,s,edited)
  else fields.replaceChildren(part==='source'?sources(s,edited,()=>library('replace')):paragraphs(s,lang,part,edited))
  summary()
  const nav=get('list'),btn=nav.children[index] as HTMLButtonElement
  if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=btn.getBoundingClientRect().left-nav.getBoundingClientRect().left
}
function open(next:Sheet,msg:string,version?:Edition){
  modal.close()
  draft=next;parent=version;index=0;part='story';lang='zh';dirty=!version
  if(version)history.replaceState(null,'','#edit='+reference(version.id,version.rev))
  else history.replaceState(null,'',location.pathname)
  render();say(msg)
  scrollTo(0,0)
}
function replacePage(fn:()=>void){
  if(dirty)ask('当前稿尚未保存','继续会放弃未保存的修改。已存版本不会删除。','放弃修改并继续',fn)
  else fn()
}
async function keep(copy=false){
  if(busy)return
  if(parent&&!dirty&&!copy){
    location.assign('./?preview=local#draft='+reference(parent.id,parent.rev))
    return
  }
  busy=true
  const last=document.activeElement
  get('bench').inert=get('tools').inert=body.inert=true
  try{
    const record=await save(copy?{...draft,state:'draft'}:draft,copy?undefined:parent)
    parent=record;draft=structuredClone(record.data);dirty=false
    modal.close()
    history.replaceState(null,'','#edit='+reference(record.id,record.rev))
    render();say('本机第 '+record.rev+' 版 · '+states[draft.state])
  }catch(e){failed(e)}
  finally{
    get('bench').inert=get('tools').inert=body.inert=false
    if(last instanceof HTMLElement&&last.isConnected)last.focus({preventScroll:true})
    busy=false
  }
}
function route(){
  drawer('路线与学习目标',
    field(draft,'title','路线名',1,edited),field(draft,'english','English',1,edited),
    pick('group','主要同行者',groups,draft.group,g=>{draft.group=g;edited()}),
    field(draft,'goal','希望学到什么',3,edited),field(draft,'objective','Learning objective',3,edited),
    note('返回后保留编辑。点「保存版本」才会写入本机。'))
}
function audit(){
  const a=structuredClone(draft)
  const apply=()=>{
    try{
      sheet(a)
      draft.state=a.state;draft.note=a.note;changed()
      modal.close();say('已标记，记得保存版本')
    }catch(e){failed(e)}
  }
  drawer('编辑自查',note('请核对每站的引文、讲述边界、场景与任务、英译和权属。这里记录个人自查或退回意见，不代表专家审核。继续改内容会回到草稿。'),
    pick('state','标记',states,a.state,state=>a.state=state),
    field(a,'note','自查或退回说明',4,()=>{},'起草时可空。请勿输入个人信息。'),
    button('检查格式并应用',apply,'primary'))
}
function reading(){
  drawer('全程试读',note('内审稿 · '+states[draft.state]+' · 虚构借景'),el('h2',lang==='en'?draft.english:draft.title),
    note(lang==='en'?draft.objective:draft.goal),...draft.stops.map((s,i)=>proof(s,lang,i)))
}
function reorder(){
  const move=(i:number,to:number)=>{
    const selected=current(),item=draft.stops.splice(i,1)[0]
    if(to>=0)draft.stops.splice(to,0,item)
    index=Math.max(0,draft.stops.indexOf(selected))
    edited();render();reorder()
  }
  const rows=draft.stops.map((s,i)=>{
    const item=el('article','','sort')
    const previous=button('上移',()=>move(i,i-1)),next=button('下移',()=>move(i,i+1))
    previous.disabled=i===0;next.disabled=i===draft.stops.length-1
    const remove=button('移除',()=>ask('从路线移除这一站？',s.zh.title+' · 仅修改当前草稿。','确认移除',()=>move(i,-1)))
    remove.disabled=draft.stops.length===1
    item.append(el('strong',i+1+'　'+s.zh.title),line(previous,next,remove))
    return item
  })
  drawer('编排站次',note('按游览次序排列。可在同一地点安排不同故事。'),...rows)
}
function manual(){
  const s=article(knowledge[0])
  s.source={code:'local',title:'',edition:'',kind:'',links:[''],quote:'',limit:'',rights:'权属与许可待核'}
  s.index={people:'',period:'',place:'',theme:'',event:'',objects:'',relation:''}
  s.spot=anchor('tea')
  for(const c of [s.zh,s.en]){c.title='';c.look='';c.voice='';c.reflect=''}
  return s
}
type Action='new'|'add'|'replace'
function choose(act:Action,s:Stop,k?:Entry){
  function apply(){
    if(act==='new'){
      const d=one(k??knowledge[0])
      d.stops=[s];d.title=s.zh.title;d.english=s.en.title
      open(d,'按讲述、互动、出处、布点逐项编辑')
    }else{
      modal.close()
      if(act==='add'){draft.stops.push(s);index=draft.stops.length-1}
      else{current().source=s.source;current().index=s.index}
      edited()
    }
    part=k&&act!=='replace'?'story':'source';lang='zh'
    render()
    if(act==='replace')say('已换出处，请复核故事与观察任务')
  }
  if(act==='new')replacePage(apply)
  else if(act==='replace')ask('替换资料与索引？','讲解、互动和布点将保留。换资料后请逐项复核，确保有依据。','替换出处',apply)
  else apply()
}
function library(act:Action){
  const results=el('div','','results'),filter=el('input'),label=el('label','从文化图谱选一条依据')
  filter.type='search';filter.placeholder='搜人物、主题、篇名或地点';filter.id='search';label.append(filter)
  const search=()=>{
    const q=filter.value.trim().toLowerCase()
    const entries=knowledge.filter(k=>[k.name,k.id,k.stage.name,k.source.title,...Object.values(k.nodes).flat()].join(' ').toLowerCase().includes(q))
    results.replaceChildren(...entries.map(k=>{
      const b=button('',()=>choose(act,article(k),k))
      b.dataset.source=k.id
      b.append(el('strong',k.name),el('small',k.kind+' · '+k.source.title))
      return b
    }))
    if(!entries.length)results.append(note('没有找到。可清空搜索，或自录一条待核资料。'))
  }
  filter.oninput=search;search()
  drawer(({new:'新建一条路线',add:'加入新故事',replace:'更换资料'})[act],
    line(button('自录资料',()=>choose(act,manual()),'subtle'),...(act==='new'?[button('用江南三站样稿',()=>replacePage(()=>open(water(),'样稿已载入')),'subtle')]:[])),
    label,results)
}
async function shelf(id?:string){
  const page=drawer(id?'历史版本':'本机版本库',note('正在读取…'))
  try{
    const rows=await list(id)
    if(token!==page||!modal.open)return
    const items=rows.map(r=>{
      const item=el('article','','sort')
      item.dataset.current=String(r.id===parent?.id)
      item.dataset.revision=String(r.rev)
      const load=async()=>{
        const stamp=token
        try{
          const v=await read(r.id,r.rev)
          if(modal.open&&stamp===token)open(structuredClone(v.data),'已打开第 '+r.rev+' 版',v)
        }catch(e){failed(e)}
      }
      item.append(el('strong',r.title),note((r.id===parent?.id&&(!id||r.rev===parent?.rev)?'当前 · ':'')+'第 '+r.rev+' 版　·　'+new Date(r.date).toLocaleString('zh-CN')+'　'+states[r.state]),
        line(button('打开',()=>replacePage(load)),...(!id?[button('历史版本',()=>shelf(r.id))]:[])))
      return item
    })
    body.replaceChildren(...(id?[button('回版本库',()=>shelf(),'subtle')]:[]),
      note(rows.length?'已存版本保持原样。打开旧稿后可在「文件」里另存副本。':'本机还没有保存的方案。在编排页点「保存版本」即可留一份。'),...items)
  }catch(e){failed(e)}
}
function backup(){
  try{
    const url=URL.createObjectURL(new Blob([pack(draft)],{type:'application/json'}))
    const link=el('a')
    link.href=url;link.download='wenjing-route.json';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    modal.close();say('已生成备份，请确认浏览器下载')
  }catch(e){failed(e)}
}
async function restore(){
  const f=upload.files?.[0]
  if(!f)return
  upload.value=''
  const stamp=token
  try{
    if(f.size>maxSize)throw new Invalid('最多导入 512 KiB')
    const data=unpack(await f.text())
    if(stamp!==token||!modal.open)return
    ask('恢复为独立草稿',data.title+' · '+data.stops.length+' 站。不会覆盖旧版本。自查状态会重置。'+(dirty?'当前未保存的修改将丢失。':''),'恢复这份备份',()=>open(data,'已恢复 · 请复核并保存'))
  }catch(e){failed(e)}
}
function files(){
  const deliver=button(parent&&!dirty?'查看交付册 · 第 '+parent.rev+' 版':'保存后可查看交付册',()=>{
    if(parent&&!dirty)location.assign('./packet.html#draft='+reference(parent.id,parent.rev))
  },'primary')
  deliver.disabled=!parent||dirty
  const example=el('a','先看江南三站交付册 ↗','browse-dossier')
  example.href='./packet.html';example.target='_blank';example.rel='noopener noreferrer'
  drawer('本机文件',note('备份只含当前方案，不含玩家行记和其他版本。清除站点数据或更换浏览器可能导致本机稿件丢失。'),
    deliver,button('另存副本',()=>keep(true)),button('导出备份 · JSON',backup),button('恢复方案 · JSON',()=>upload.click()),
    note('导出前将检查必填项与内置引文。恢复前请核对来源，只导入可信工作台备份。'),example)
}
get('close').onclick=()=>modal.close()
get('new').onclick=()=>library('new')
get('shelf').onclick=()=>shelf()
get('file').onclick=files
get('audit').onclick=audit
get('sample').onclick=reading
get('sort').onclick=reorder
get('plan').onclick=route
get('keep').onclick=()=>keep()
get('add').onclick=()=>library('add')
get('language').onclick=()=>{lang=lang==='zh'?'en':'zh';render()}
upload.onchange=restore
for(const tab of document.querySelectorAll<HTMLElement>('[data-part]'))tab.onclick=()=>{part=tab.dataset.part!;render()}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
async function start(){
  const query=location.hash
  if(query.startsWith('#edit=')){
    try{
      const {id,rev}=parseRef(query.slice(6))
      const v=await read(id,rev)
      if(!dirty){open(structuredClone(v.data),'已打开本机稿',v);return}
    }catch(e){failed(e)}
  }else say('江南样稿 · 仅本机，未保存')
  render()
}
void start()
