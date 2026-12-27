import {arrivalQuestion} from './archive/story-arrival'
import {getTheme} from './themes'
import {byCode} from './archive/knowledge'
import {roles,roleTasks,prompts} from './guide/words'
import {familyOrders,recording,heritage} from './path-memory'
import {routeTitle,stops} from './route'
import type {Brief} from './contract'
import {englishStops} from './archive/stops'
import type {Lens} from './guide/signals'

export {englishStops}
const themes:Record<string,string>={
  choice:'To stay or leave',listening:'What carries across a distance?',
  attention:'Noticing a small change',care:'How do we respond?',common:'Sharing a place'
}
const family={
  tea:['fan.gossip','开匣，想想三册书由谁照看。','Open the case. Who keeps the books?'],
  letter:['fan.letter','比较两家书目，选出缺项。','Which title is missing from the list?'],
  terrace:['fan.sort','将散帖按早晚归位。','Arrange the slips by date.']
} as const

// Text and source links come only from the reviewed structure in the bundled
// catalogue. A parent cannot supply a headline, a quote or markup.
export function briefData(brief:Brief,flat:boolean,resume?:Lens){
  const {target,lang,audience}=brief,en=lang==='en',k=en?1:0
  const pick=(zh:string,english:string)=>en?english:zh
  let title='',note='',button='',items:{code:string;text:string}[]=[]
  const stop=(id:string)=>{
    const entry=byCode(id)!
    return {code:id,text:en?entry.en.watch:entry.action}
  }
  switch(target.type){
    case 'open':{
      const river=target.scene==='river'
      title=river?pick('烟雨江南','Riverside in the rain'):pick('雪落京华','The snowy capital')
      note=pick('自由探索。点游览图中的地标可自动前往。','Explore freely. Choose a landmark on the map to walk there.')
      items=(river?['tea','bell']:['drum','catkin']).map(stop)
      button=pick('进入游境','Enter the scene')
      break
    }
    case 'story':
    case 'walk':{
      const entry=byCode(target.id)!
      title=pick(entry.name,entry.en.name)
      note=target.type==='story'?pick('抵达后打开故事，可在单篇中切换中英文。','Outside guided routes, this story opens in English.'):pick('到达后，自行点击“读故事”。','At the stop, tap 读故事 to open the story.')
      items=[target.type==='story'?{code:entry.id,text:arrivalQuestion(entry.id,en)}:stop(entry.id)]
      button=target.type==='story'?pick('到场展读','Go to the story'):pick('带我过去','Take me there')
      break
    }
    case 'theme':{
      const theme=getTheme(target.id)!
      title=pick(theme.title,themes[theme.id])
      note=pick(theme.cue,'Read both accounts. What changes when you compare them?')
      items=theme.pins.map(stop)
      button=pick('展开对读','Open the pair')
      break
    }
    case 'route':{
      if(target.id===heritage.id){
        const lens=brief.lens||resume||'succession'
        title=pick(heritage.title,'What can a family pass on?')
        note=prompts[lens][k]
        items=familyOrders[lens].map(id=>({code:family[id][0],text:family[id][1+k]}))
      }else if(target.id===recording.id){
        title=pick(recording.title,'What would you put on record?')
        note=pick('三则史料、两段时代。先执笔，再核对《史记》。','Different times share an invented stage. Write first, then compare with the Records of the Grand Historian.')
        items=recording.stops.map(stop)
      }else{
        title=pick(routeTitle,'Snow, a bell and a line of your own')
        note=pick('从乌篷渡启程，选择亲历雪夜。','Head to 乌篷渡 and choose the night crossing before reading the account.')
        items=stops.map(stop)
      }
      button=pick('查看三站','Open the journey')
      break
    }
  }
  const role=roles[audience][k]
  const task=en&&audience==='school'?'Work in pairs. Find a quote and an invented detail. Swap roles.':roleTasks[audience][k]
  const kind=flat?pick('轻量图文','Map'):pick('三维游境','3D walk')
  const places=items.map(({code})=>{
    const s=byCode(code)!.stage
    return {id:s.pin,label:en?englishStops[s.pin]:s.name}
  })
  return {title,note,button,items,places,role,task,kind}
}
export function briefPage(brief:Brief,flat:boolean,resume?:Lens){
  const en=brief.lang==='en'
  const {target}=brief
  const inherited=target.type==='route'&&target.id===heritage.id
  const {title,note,button,items,role,task,kind}=briefData(brief,flat,resume)
  const guide=en?'Guide':'行前导读'
  const warning=target.type==='story'?
    (en?'Fictional scene. Travel and guided routes in Chinese.':'虚构借景。漫游和路线操作为中文。'):
    en?'Fictional scenes. Controls in Chinese.':'各处均为游戏借景，操作界面为中文。'
  const label=en?'Source':'出处'
  return `<article class="host-brief" lang="${brief.lang}" data-audience="${brief.audience}">
    <div class="brief-head">
      <p>${guide}　/　${role} · ${kind}</p>
      <h2 id="heading">${title}</h2>
      <p>${note}</p>
    </div>
    <div class="brief-body">
      <ol>${items.map(({code,text},i)=>{
        const entry=byCode(code)!
        return `<li>
          <b>0${i+1}</b>
          <div><strong>${entry.stage.name}</strong>${en?' <span>'+englishStops[entry.stage.pin]+'</span>':''} <a href="${entry.source.links[0]}" target="_blank" rel="noopener noreferrer">${label} ↗</a>
          <p>${text}</p></div>
        </li>`
      }).join('')}</ol>
      <div class="brief-context"><p class="brief-task">${task}</p>
      <p class="caption">${warning}${inherited?(en?' Tianyi Pavilion is not recreated.':'未复原真实天一阁。'):''}</p></div>
      <div class="brief-actions">
        <button type="button" class="secondary" data-lang>${en?'中文':'English'}</button>
        <button type="button" class="primary" data-enter>${button}</button>
      </div>
    </div>
  </article>`
}
