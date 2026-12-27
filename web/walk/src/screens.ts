import {callName} from './encounter'
import {invitation} from './folio'
import type {SnowBell} from './route'
import {routeLink} from './route-ui'
import {type Hour,hours} from './hour'
import {type Quality,qualityLabels} from './quality'
import {type Land,type Landmark,lands,landmarks,nearPin} from './places'
import {type Walker,path,walkingMetres} from './navigation'
import {Progress} from './progress'
import {stories} from './stories'
import {line} from './verse'
import {reachText} from './echo-bank'
import {icon} from './icons'
import {labourEntry} from './canal-note'
import {bridgeEntry} from './bridge-note'
import {mealEntry,mealLeaf} from './rice-note'
import {seats,foam,reflection,servingLine,mixLine,type TeaNote} from './tea-table'
import {isStudy,studied,studyNames,studyQuotes} from './practice'
import {atlas} from './atlas'
import {type Skiff} from './boat'
import {memoryNote} from './night-ui'

const cover=(land:Land)=>land==='river'?'stern':'axis'
const describe=(land:Land)=>land==='river'?'乌篷穿水巷，听雨过石桥。':'沿御道踏雪，至红墙寻梅。'
const secondary=(label:string,id:string,symbol:string)=>`<button class="secondary" data-do="${id}">${icon(symbol)}${label}</button>`
const prefix=(label:string)=>`<p class="eyebrow"><span></span>${label}</p>`
const heading=(title:string)=>`<h2 id="heading">${title}</h2>`
export const close=`<button class="close circle" data-do="close" aria-label="关闭">${icon('close')}</button>`
const activities={
  river:[['boat','雪夜行舟'],['tea','茶寮煮水']],
  snow:[['drum','东廊击缶'],['catkin','檐下咏雪']]
} as const
export function worlds(w:Walker,p:Progress,book:SnowBell){
  return `<div class="pad">
    ${prefix('问境 · 观止山河')}${heading('择一境，入山河')}
    <div class="places">${(['river','snow'] as const).map(l=>`
      <div class="land-card"><button class="destination" data-land="${l}" aria-label="进入${lands[l].label}">
        <img src="./art/${cover(l)}.webp" alt="">
        <span class="flag-top">${w.land===l?'当前所在':p.total(l)>0?'续游':'前往'} </span>
        <span class="land-info"><em>${lands[l].sub} · ${p.total(l)}/5 印</em>
        <strong>${lands[l].label}</strong><small>${describe(l)}</small></span>
      </button>
      <div class="activities">${activities[l].map(([id,label])=>`<button data-go="${id}" aria-label="领路去${label}">
        ${icon(id)}${label}${icon('route')}</button>`).join('')}</div>
      </div>`).join('')}</div>
    <p class="caption">点图入境，点玩法自动领路。到达后点金标读故事。两境均为虚构空间。</p>
    <div class="foot-actions">${secondary('看看玩法','options','help')}${routeLink(book)}${secondary('返回游境','close','eye')}</div>
  </div>`
}
function journeyLabel(w:Walker,pin:Landmark,v?:Skiff){
  if(v)return pin.id==='bell'?v.bell?'船旁':'划船':'上岸'
  if(nearPin(w.land,w)===pin)return '附近'
  const plan=path(w.land,w,pin.pos)
  return plan.length?walkingMetres(w,plan)+' m':'暂不可达'
}
export function itinerary(w:Walker,p:Progress,trip?:Skiff,meet?:'street'|'paper'){
  const land=w.land
  return `<div class="pad">
    ${prefix(lands[land].label+' · '+lands[land].sub)}<div class="atlas-heading">${heading('游览图')}<button class="theme-link" data-do="themes">${icon('journal')} 主题导读</button></div>
    <div class="itinerary">
      <div class="mapbox">${atlas(land,p,false,trip)}
        <div class="map-legend"><span>你的位置</span><span>未阅</span><span>已集印</span></div>
      </div>
      <div class="stop-list">
        <p class="caption">${trip?'选岸上地点将先靠岸，再步行。':'距离按步行路线估算，点选可领路。'}</p>
        ${landmarks[land].map((s,i)=>`<button data-go="${s.id}" class="map-row ${p.has(s.id)?'collected':''}">
          <span class="number">${i+1}</span>
          <span><b>${s.name}</b><small>${s.hint}</small></span>
          <small>${journeyLabel(w,s,trip)}</small>
        </button>`).join('')}
      </div>
    </div>
    <div class="foot-actions">
      ${meet?`<button class="meet-guide" data-do="greet">${icon('chat')}
        <span>${meet==='paper'?'纸上问路':'找'+callName(land)+'问路'}</span><small>虚构人物</small></button>`:''}
      ${secondary('切换游境','worlds','map')}${secondary('返回游境','close','eye')}
    </div>
  </div>`
}
function teaLeaf(note:TeaNote){
  const order=note.order.map((s,i)=>`<span>${seats[s]}<b>${foam[i]}</b></span>`).join('')
  return `<details class="tea-leaf"><summary>我的分盏 · ${servingLine(note)}</summary>
    <p>从第一勺到第六勺，数字是这一勺的汤花份数。</p>
    <div class="tea-line">${order}</div>
    <p>家人、过客、自己各两勺，汤花分别为 ${mixLine(note.order)} 份。这是我的游戏选择。</p>
    <p class="tea-source">“${studyQuotes.tea[3]}”<br>${stories.tea.book}</p>
    <p>${reflection[note.guest]}</p>
    <a href="${stories.tea.links[0]}" target="_blank" rel="noopener noreferrer">查核酌茶原文 ↗</a>
  </details>`
}
export function journal(land:Land,p:Progress,book:SnowBell){
  const got=p.total(land),both=p.data.found.length===10
  return `<div class="pad">
    ${prefix('山河行记 · 共集 '+p.data.found.length+' 印')}<div class="journal-title">${heading('我的行记')}
      ${routeLink(book)}
      <button class="album-link" data-do="album">${icon('picture')}我的留影${icon('down')}</button>
    </div>
    <div class="tabs">${(['river','snow'] as const).map(l=>`<button data-journal="${l}" aria-pressed="${l===land}">${lands[l].label} <small>${p.total(l)}/5</small></button>`).join('')}</div>
    ${land==='river'&&book.echo?memoryNote(book.echo):''}
    ${land==='river'&&p.data.tea?teaLeaf(p.data.tea):''}
    ${land==='river'&&p.data.meal!==undefined?mealLeaf(p.data.meal,p.data.tea?.guest):''}
    <div class="collection">
      ${landmarks[land].map(s=>{
        const yes=p.has(s.id)
        const hearing=s.id==='bell'&&p.data.reach?'听位 · '+reachText[p.data.reach].tag:''
        const detail=s.id==='canal'&&p.data.labour?labourEntry(p.data.labour):s.id==='law'&&p.data.hearing?bridgeEntry(p.data.hearing):s.id==='rice'&&p.data.meal!==undefined?mealEntry(p.data.meal):hearing?hearing:s.id==='catkin'&&p.data.verse?'题句 · '+line(p.data.verse):isStudy(s.id)&&p.data.studied.includes(s.id)?studied[s.id]:stories[s.id].period+' · '+stories[s.id].genre
        return `<button class="journal-row" ${yes?'data-review':'data-go'}="${s.id}">
          <span class="seal ${yes?'stamped':''}">${yes?s.token:'未'}</span>
          <span><b>${yes?stories[s.id].title:s.name}</b><small>${yes?s.name+' · '+detail:hearing?hearing+' · 待读诗':s.hint}</small></span>
          <span>${yes?'重读':'前往'} </span>
        </button>`
      }).join('')}
    </div>
    <div class="reward ${got===5?'available':''}">
      <p>${got===5?(both?'十印齐聚 · 两境已遍游':'此境五印已齐'):'再集 '+(5-got)+' 印，解锁此境纪念笺'}</p>
      ${got===5?`<button class="primary" data-card="${land}">${icon('picture')} 生成纪念笺</button>`:''}
    </div>
    <p class="caption">${p.damaged||book.damaged?'本机旧记录无法读取，已保留原件。本次进度可能无法保存。':p.local?'行记保存在当前浏览器。更换设备或清理浏览数据会失去进度。':'当前浏览器禁止存储。关闭此页将失去本次进度。'}</p>
  </div>`
}
export function story(pin:Landmark,p:Progress,choice?:number,review=false,fresh=false,sailing=false){
  const s=stories[pin.id],answer=review||choice!==undefined
  const count=p.total(pin.land),complete=count===5
  const afloat=sailing&&pin.id==='bell'
  const pier=pin.id==='boat'||pin.id==='canal'
  const sound=pin.id==='bell'?'听一声钟':pin.id==='drum'&&!answer?'击一次缶':''
  return `<div class="tale" lang="zh-Hans"${pin.id==='law'||pin.id==='canal'?' data-inquiry':''}>
    <div class="story-art" style="background-image:url(./art/${s.art}.webp)">
      <div><span class="tag">${s.period}　·　${s.genre}</span>${heading(s.title)}</div>
      <span class="art-place">${pin.name} · 虚构借景</span>
    </div>
    <div class="story-text">
      ${answer&&isStudy(pin.id)?`<div class="story-source">`:''}
      ${!answer||review?`<p class="prose">${afloat&&s.onWater?s.onWater:s.lead}</p>`:''}
      ${sound?`<button class="listen" data-do="listen">${icon('audio')}<span>${sound}</span><small aria-live="polite">模拟音效</small></button>`:''}
      ${!answer?`<h3>${s.ask}</h3>
        <div class="choices">${s.answers.map((v,i)=>`<button data-choice="${i}"><i>${i?'乙':'甲'}</i><span>${v}</span></button>`).join('')}</div>
        <button class="plain" data-choice="2">直接读原文与结局 </button>
      `:`<div class="verdict"><span>${review?'重读此篇':choice===2?'书中所记':choice===s.key?'与书中所记相合':'古书记下了另一种选择'}</span>
        <span class="seal stamped ${fresh?'imprint':''}">${pin.token}</span></div>
        <p class="prose" data-reading-text>${s.turn}</p>
        <blockquote>${s.quote}
          <cite>${s.book}</cite>
        </blockquote>
        <details>
          <summary>故事与场景 · 核对出处</summary>
          <p>${s.note}</p><p>古籍据 Kanripo 电子本，字形转简，标点为编者所加。讲述与提问为今人改写。</p>
          <div>${s.links.map((l,i)=>`<a target="_blank" rel="noopener noreferrer" href="${l}">查古籍原文${s.links.length>1?' '+(i+1):''}</a>`).join('')}</div>
        </details>
        ${pin.id==='tea'&&p.data.tea?teaLeaf(p.data.tea):''}
        ${invitation(pin.id)}
        <p class="stamp-line">${fresh?'已收入行记':'已集此印'} · ${lands[pin.land].label}　${count}/5 印${complete?'　纪念笺已解锁':''}</p>
        ${!review&&pier&&!sailing?`<button class="boarding" data-do="board">
          ${icon('boat')}<span><b>${pin.id===p.data.pier?'登舟看雪':'唤舟看雪'}</b><small>亲自掌橹，划过听雨桥</small></span>
        </button>`:''}
        ${isStudy(pin.id)?`</div><button class="boarding study-entry" data-study="${pin.id}">
          ${icon(pin.id)}<span><b>${studyNames[pin.id]}</b><small>${p.data.studied.includes(pin.id)?studied[pin.id]+' · 再试一次':pin.id==='tea'?'看水泡，亲手舀出一瓢':pin.id==='catkin'?'撒盐、拂絮，为初雪题一句':'轻击陶缶，替赵国御史落笔'}</small></span>
        </button>`:''}
        <div class="story-bottom">
        ${review?`<button data-journal="${pin.land}" class="secondary">行记</button>
          <button class="primary" data-go="${pin.id}">回到${pin.name} ${icon('route')}</button>`:
          `<button class="secondary" data-do="close">${afloat?'在此停舟':'继续漫游'}</button>${complete?
            `<button class="primary" data-card="${pin.land}">看纪念笺 ${icon('picture')}</button>`:
            `<button class="primary" data-do="next">${afloat?'继续行舟':'去'+(p.next(pin.land,pin.id)?.name||'下一处')} </button>`}`}
        </div>
      `}
    </div>
  </div>`
}
export function qualityNote(q:Quality){
  return q==='smooth'?'减少远景细节和移动时的绘制量。':q==='fine'?'保留近景细节与高分辨率，适合静赏。':'移动时按负载调整，停下后恢复清晰度。'
}
export function lightNote(hour:Hour){
  return {scene:'随游境光色，登舟时进入雪夜。',dawn:'晨光照过屋檐，远处有薄雾。',dusk:'斜阳穿过檐角，留意石面上的暖光。',night:'月色与灯火。登舟时会有落雪。'}[hour]
}
export function options(w:Walker,p:Progress,flat:boolean,sound:boolean,fullscreen:boolean,canFull:boolean,sailing=false,quality:Quality='auto',hour:Hour='scene',monitor=false,hasWriting=false){
  return `<div class="pad">
    ${prefix('问境 · 观止山河')}${heading('玩法与设置')}
    ${monitor?'<button class="secondary view-report" data-do="measurement">本机测量 · 查看与导出</button>':''}
    ${flat?'':`<div class="look-actions">${secondary('静赏 · 隐藏界面','quiet','landscape')}${secondary('恢复镜头距离','zoom-reset','replay')}</div>`}
    ${flat?'':`<div class="quality">
      <div role="group" aria-label="画质"><b>画质</b>${(Object.keys(qualityLabels) as Quality[]).map(q=>
        `<button data-quality="${q}" aria-pressed="${quality===q}">${qualityLabels[q]}</button>`).join('')}</div>
      <p id="quality-info" aria-live="polite">${qualityNote(quality)}</p>
      <div role="group" aria-label="时辰"><b>光景</b>${sailing?'<span>雪夜行舟 · 靠岸后可调</span>':(Object.keys(hours) as Hour[]).map(h=>
        `<button data-light="${h}" aria-pressed="${hour===h}">${hours[h]}</button>`).join('')}</div>
      ${sailing?'':`<p id="light-info" aria-live="polite">${lightNote(hour)}</p>`}
    </div>`}
    <div class="manual">
      <p>${icon('route')}<span><b>走一走</b>${flat?'点图上道路行走，选印记自动前往。':'拖摇杆行走，拖空白处环看。双指或滚轮调整远近，点地面前往。'}选游览图里的地标可以自动寻路。</span></p>
      <p>${icon('star')}<span><b>读旧事</b>走近金标，点它或按探索。乌篷渡可以登舟夜访。也可猜古人怎么做，再对照书中记载。</span></p>
      <p>${icon('boat')}<span><b>登舟看雪</b>在乌篷渡或水驿碑旁登舟。前推行舟，后拉倒划，左右调整航线。试试在听雨桥下停舟听钟。离开本境会回到岸上。</span></p>
      <p>${icon('tea')}<span><b>动手试试</b>在临水茶寮试火候，到东廊击缶记事，去照雪梅拂风题句。读完故事即可体验，行记里还能重玩。</span></p>
      ${flat?'':`<p>${icon('camera')}<span><b>取景留影</b>点相机即可暂停取景。拖动画面，双指变焦。拍下后，可选本境已集印故事的原句题在画上。</span></p>`}
      <p>${icon('journal')}<span><b>集五印</b>本境的五篇读完，就能在行记里生成纪念笺。点左上角的景名可去另一境。</span></p>
    </div>
    <p class="keymap">键盘　WASD / 方向键行走，Shift 快走，Q 和 R 转向，E 探索，B 舟船操作，M 游览图，J 行记，V 切换视角，P 留影，I 静赏，0 恢复距离，Esc 返回。</p>
    <div class="toggles">
      ${secondary(sound?'关闭声音':'开启声音','sound',sound?'audio':'mute')}
      ${flat?'':secondary(sailing?'切换船上视角':w.eyes?'跟随视角':'第一人称','eyes','eye')}
      ${secondary(flat?'重试三维游境':'轻量游览图',flat?'three':'flat','map')}
      ${canFull?secondary(fullscreen?'退出全屏':'进入全屏','fullscreen','full'):''}
      ${secondary('回到出发点','home','home')}
      ${secondary('切换游境','worlds','map')}
    </div>
    <p class="caption">关卡为虚构空间，借景读史。叙述、提问和观察任务为当代创作。原典可在每篇结尾查阅。</p>
    <div class="foot-actions">
      <a href="./NOTICE.md" target="_blank" rel="noopener noreferrer">第三方许可</a>
      ${p.data.found.length||p.data.reach||hasWriting?`<button class="plain" data-do="reset">清空行记</button>`:''}
      <button class="primary" data-do="close">回到游境 </button>
    </div>
  </div>`
}
export const reset=`<div class="pad">${heading('清空两境行记？')}<p class="confirm">此浏览器中两处游境的印章与五印笺、分茶、摆饭、水驿碑与御道的选择、跟游进度与题句、夜访随想与听位、记史和家书的草稿及成篇、所在位置都会清除，留影单独保存在本机相册中。此操作无法撤销。</p><div class="story-bottom">${secondary('保留行记','options','journal')}<button class="primary warn" data-do="confirm">确认清空</button></div></div>`
