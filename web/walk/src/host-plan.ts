import type {mountWalk} from './embed'
import {featureList,checkOffer} from './contract'
import {roles,roleTasks,prompts} from './guide/words'
import {getTheme} from './themes'
import {findPin} from './places'
import {stories} from './stories'
import {isLens} from './path-memory'
import type {Audience} from './guide/signals'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const titles={'snow-bell':'一场雪，一声钟，一句自己的诗',history:'如果由你来记录历史',family:'一个家族，究竟应该传承什么'}
export function prepareVisit(game:ReturnType<typeof mountWalk>,view:{show():void;start():void}){
  const plan=get<HTMLDialogElement>('tailoring')
  const form=get<HTMLFormElement>('brief-form')
  const send=get<HTMLButtonElement>('present')
  const reconnect=get<HTMLButtonElement>('retry-plan')
  const fields=['target','lens','audience','language'].map(key=>get<HTMLSelectElement>(key))
  const [target,lens,who,language]=fields
  const warning=get('plan-error')
  const capabilities=featureList()
  let supported=false,epoch=0
  let reading:string[]=[],practices:string[]=[]
  const note=document.querySelector<HTMLElement>('#brief-form .plan-note')!
  let make:typeof import('./brief').briefData|undefined
  function group(name:string,key:string,keys:string[],title:(id:string)=>string){
    const group=document.createElement('optgroup')
    group.label=name
    for(const id of keys)group.append(new Option(title(id),key+'.'+id))
    target.append(group)
  }
  group('三站旅程','route',capabilities.routes,id=>titles[id as keyof typeof titles])
  group('主题对读','theme',capabilities.themes,id=>getTheme(id)!.title)
  group('到场展读','story',capabilities.stories,id=>stories[id].title)
  group('走到地点','stop',capabilities.places,id=>findPin(id)!.name)
  group('自由漫游','scene',capabilities.scenes,id=>id==='river'?'烟雨江南':'雪落京华')
  for(const key of capabilities.lenses)if(isLens(key))lens.add(new Option(prompts[key][0],key))
  for(const key of capabilities.audiences)who.add(new Option(roles[key][0],key))
  target.value='route.family';who.value='school'
  const narrow=matchMedia('(max-width:690px) and (max-height:550px) and (orientation:landscape)')
  function fitNames(){
    const compact={'snow-bell':'一场雪，一声钟',history:'记录历史',family:'家族传承'}
    for(const op of Array.from(target.options).slice(0,capabilities.routes.length)){
      const id=op.value.split('.')[1] as keyof typeof compact
      op.text=(narrow.matches?compact:titles)[id]
    }
    const short={succession:'接班与责任',effort:'前人的付出',gift:'留给后来人',practice:'怎样传手艺',freedom:'选择的自由'}
    for(const op of Array.from(lens.options))if(isLens(op.value))op.text=narrow.matches?short[op.value]:prompts[op.value][0]
  }
  narrow.addEventListener('change',fitNames);fitNames()
  function selection(){
    const [key,id]=target.value.split('.')
    return checkOffer({
      [key]:id,lang:language.value,audience:who.value,
      ...(target.value==='route.family'?{lens:lens.value}:{})
    })
  }
  function preview(){
    const data=selection()
    get('lens-box').hidden=target.value!=='route.family'
    send.disabled=!supported||!data.ok
    if(!data.ok)return
    const destination=data.brief.target
    const id=destination.type==='story'?destination.id:''
    const scope=reading.includes(id)?
      (practices.includes(id)?'单篇和这项练习可用英文，漫游为中文。':'单篇可用英文，漫游和路线为中文。'):
      '可选英文导读，游境以中文为主。'
    note.textContent=scope+'虚构借景。不会改变进度回传偏好。'
    const audience:Audience=data.brief.audience,k=data.brief.lang==='en'?1:0
    const preview=make?.(data.brief,new URLSearchParams(location.search).get('mode')==='map')
    get('plan-role').lang=get('plan-sample').lang=data.brief.lang
    get('plan-title').lang=preview?data.brief.lang:'zh'
    get('plan-role').textContent=roles[audience][k]+'　/　'+language.selectedOptions[0].text
    get('plan-title').textContent=preview?.title||target.selectedOptions[0].text
    get('plan-sample').textContent=(data.brief.lens?preview?.note:preview?.task)||roleTasks[audience][k]
    get('plan-path').lang=data.brief.lang
    get('plan-path').textContent=preview?.places.map(p=>p.label).join(' → ')||''
    get('brief-cover').dataset.art=target.value==='route.family'?'tea':target.value==='route.history'?'lamp':'arch'
    get('offer').textContent='player.present('+JSON.stringify(data.offer,null,2)+')'
  }
  function showError(text:string){
    supported=false;send.disabled=send.hidden=true
    warning.textContent=text;warning.hidden=false
    reconnect.hidden=false
  }
  async function verify(){
    const ticket=++epoch
    supported=false;reading=[];practices=[];warning.hidden=true
    reconnect.hidden=true;send.hidden=false
    get('versions').textContent='正在核对版本…'
    send.textContent='正在核对版本…'
    preview()
    const [reply,copy]=await Promise.all([game.discover(),import('./brief').catch(()=>undefined)])
    if(!plan.open||ticket!==epoch)return
    make=copy?.briefData
    send.textContent='预览行前导读'
    if(!reply.ok||!make){
      get('versions').textContent='本次未连接'
      showError('导读暂未连上。选项已保留，可重新连接或独立游玩。')
      return
    }
    const f=reply.features
    reading=reply.reading?.stories||[];practices=reply.reading?.practices||[]
    get('versions').textContent=f.contract+'　/　'+f.routes.length+' 条路线，'+f.stories.length+' 个故事。仅传公开代号。'
    supported=true;preview()
  }
  get('tailor').onclick=()=>{
    get<HTMLDetailsElement>('handoff').open=false
    view.show()
    void verify()
  }
  reconnect.onclick=()=>{
    if(!plan.open||reconnect.hidden)return
    void verify().then(()=>{
      if(plan.open&&supported)send.focus({preventScroll:true})
    })
  }
  form.addEventListener('change',preview)
  form.addEventListener('submit',event=>{
    event.preventDefault()
    const choice=selection()
    if(!supported)return
    if(!choice.ok||!game.present(choice.offer).ok){
      showError('暂未送达。请重新连接，确认选项后再预览。')
      return
    }
    view.start()
  })
  get('leave-plan').onclick=()=>plan.close()
}
