import {trails,comparison,type Trail} from './poem-trail'
import {reachText,type Reach} from './echo-bank'
import {responses,taps} from './night'
import {icon} from './icons'
import {memoryNote,stageName,cue as bellCue} from './night-ui'
import {findPin} from './places'
import {stories} from './stories'
import {stops,type SnowBell,type Edition} from './route'
import type {PathMemory} from './path-memory'
import {line,isInk} from './verse'

const descriptions=[
  '登舟找一盏灯。行了一夜水路，到了门前你会怎么做？',
  '停舟桥边。听钟或静看声波，替张继的诗补一个字。',
  '转入京华，试试谢家咏雪的两种比喻，给眼前的雪题一句。'
]
const guidance={
  boat:'在乌篷渡，读雪夜访戴',
  board:'登上乌篷船',
  bell:'停舟听钟，补一句诗',
  catkin:'到照雪梅读咏雪',
  verse:'撒盐、拂絮，题一句雪',
  finished:'三站已走完'
}

export function routeLink(book:SnowBell){
  const text=book.phase==='finished'?'旅程行记':book.phase?'旅程进度':'选旅程'
  return `<button class="route-link" data-do="journey" aria-label="${text} · 雪夜、记史、家书">${icon('route')}${text}</button>`
}

function readingNote(item:Pick<Edition,'trail'|'from'|'reach'>,done=false){
  if(!item.trail)return ''
  const prompt=trails[item.trail]
  const shift=item.from&&item.reach?'　'+reachText[item.from].tag+' → '+reachText[item.reach].tag+'，'+comparison(item.from,item.reach):''
  return `<p class="trail-note" data-trail="${item.trail}"><b>${prompt.name}</b>${shift}<span>${done?prompt.last:prompt.prompt}</span></p>`
}

function keepsake(place?:Reach){
  if(!place)return ''
  const text=reachText[place]
  return `<p class="echo-kept">听雨桥 · 我选了${text.tag}<small>当代导读　${text.after}</small></p>`
}

export function heardHere(sheet:HTMLDialogElement,place:Reach|undefined,read:boolean,local:boolean){
  if(!place)return
  const at=reachText[place]
  if(read)sheet.querySelector('blockquote')?.insertAdjacentHTML('afterend',keepsake(place))
  else sheet.querySelector('.listen-way')?.insertAdjacentHTML('beforebegin',
    `<p class="echo-saved" role="status">${local?'行记':'仅本页'} · 我选了${at.tag}　${at.sense}</p>`)
}

export function previewImprint(root:HTMLElement,book:SnowBell,index:number){
  const holder=root.querySelector<HTMLElement>('[data-archive-note]')
  const item=book.editions[index]
  if(holder&&item)holder.innerHTML=readingNote(item,true)+(item.memory?memoryNote(item.memory):'')+keepsake(item.reach)
}

function anthology(book:SnowBell){
  if(!book.lines.length)return ''
  const completed=book.phase==='finished'
  if(completed&&book.editions.length===1&&book.verse)return `<div class="own-line"><small>照雪梅　·　我的当代拟句</small><strong>${line(book.verse)}</strong></div>`
  return `<div class="own-line anthology">
    <label for="archive">${completed?'选择入笺的题句':'往期三站题句'} · 共 ${book.editions.length} 篇</label>
    <div><select id="archive">${book.editions.map(({verse:v,memory:m,reach:r},i)=>`<option value="${i}">${line(v)} · ${isInk(v)?'自题':'选配'}${r?' · '+reachText[r].tag:''}${m?' · '+(m.tap?taps[m.tap].label:responses[m.turn].name)+' · '+(i+1):''}</option>`).join('')}</select>
    ${completed?'':'<button data-do="edition" class="secondary">制笺</button>'}</div>
  </div>`
}

function progressLabel(path:PathMemory,unit:string,start:string){
  if(path.damaged)return '旧稿待检查'
  if(path.complete)return '待落款'
  if(path.pending!==undefined)return '第'+'一二三'[path.index]+'站待对读'
  if(path.draft)return '续 · 第'+'一二三'[path.index]+'站'
  if(path.works.length)return '已存 '+path.works.length+' '+unit
  return start
}

const question=(flat:boolean)=>`href="./guide.html${flat?'?mode=map':''}" ${typeof window!=='undefined'&&window.self!==window.top?'target="_blank" rel="noopener noreferrer"':''}`

function volumes(book:SnowBell,flat:boolean,history:PathMemory,family:PathMemory){
  const paths=[
    ['follow','诗','一场雪，一声钟，','一句自己的诗',flat?'观声波，给雪题诗':'掌橹听钟，给雪题诗',book.editions.length?'已存 '+book.editions.length+' 篇':'去乌篷渡'],
    ['history','史','如果由你来','记录历史',flat?'对读史料，试写手记':'击缶展简，写三站手记',progressLabel(history,'份','看京华')],
    ['family','家','一个家族，','究竟应该传承什么','开匣理书，写封家书',progressLabel(family,'封','读天一阁')]
  ]
  return `<article class="route-page volumes" data-step="intro">
    <div class="shelf-title">
      <h2 id="heading">选一段旅程</h2>
      <p class="route-note">每程三站 · 随时可停${flat?' · 轻量图文':''}</p>
    </div>
    <div class="route-actions">
    ${paths.map(([key,seal,line,end,action,label],i)=>`<button class="volume${!i?' primary':''}" data-do="${key}">
      <span class="shelf-art" aria-hidden="true"><i>${seal}</i></span>
      <span class="shelf-about">
        <b>${line}<br>${end}</b>
        <span>${action}</span>
        <strong>${label} ${icon('down')}</strong>
      </span>
    </button>`).join('')}
    </div>
    <nav class="more-routes" aria-label="其他出发方式">
      <a ${question(flat)}>${icon('route')} 问境 · 从问题出发 ${icon('down')}</a>
      <button data-do="close">自由漫游</button>
    </nav>
    <p class="shelf-foot">各站均为虚构借景。${!book.local||!history.local||!family.local?'部分存档暂时不可用，请留意提示。':'从行记续游，进度仅存本机。'}</p>
  </article>`
}

function trailSwitch(trail:Trail,next=false){
  return `<label class="trail-switch">
    <span>${next?'再走一遍时':'这次想读'}</span>
    <select id="poem-trail">${Object.entries(trails).map(([key,t])=>`<option value="${key}"${trail===key?' selected':''}>${t.name}</option>`).join('')}</select>
  </label>`
}
function overture(flat:boolean,local:boolean,atPier:boolean,trail?:Trail){
  const actions=[
    flat?'沿水路寻灯，自己决定去留。':'掌橹寻灯，自己决定去留。',
    flat?'看钟声的波纹，补一字入诗。':'停舟听钟，替张继的诗补个字。',
    '试撒盐、拂絮，为雪题一句诗。'
  ]
  return `<article class="route-page overture" data-step="intro">
    <header>
      <p><span>江南至京华</span><span>${flat?'游览图':'三站诗旅'}</span></p>
      <h2 id="heading"><span>一场雪，</span><span>一声钟，</span><br><span>一句自己的诗</span></h2>
    </header>
    <div class="route-body">
      ${trail?trailSwitch(trail):'<p class="route-note">一夜水路，已到故人门前。<br>这一步，你想怎么走？</p>'}
      <ol class="route-stops">
        ${stops.map((id,i)=>`<li><span class="seal">${'一二三'[i]}</span><div>
          <h3>${findPin(id)!.name}<small>${stories[id].title}</small></h3>
          <p>${trail?trails[trail].stops[i]:actions[i]}</p>
        </div></li>`).join('')}
      </ol>
      <div class="route-actions">
        <button class="secondary" data-do="journey">换旅程</button>
        <button class="primary" data-do="follow">${atPier?'从乌篷渡启程':'引路到乌篷渡'} ${icon('boat')}</button>
      </div>
      <p class="caption">虚构借景，随时可停。${local?'进度仅存本机。':'当前无法保存，进度仅本页有效。'}</p>
    </div>
  </article>`
}

export function routeSheet(book:SnowBell,flat:boolean,history:PathMemory,family:PathMemory,
    {specific,atPier,trail}:{specific:boolean;atPier:boolean;trail?:Trail}){
  if(!book.phase)return specific?overture(flat,book.local,atPier,trail):volumes(book,flat,history,family)
  const complete=book.phase==='finished'
  const action=book.night?stageName(book.night):book.phase==='boat'&&!atPier?'引路到乌篷渡':guidance[book.phase]
  const status=book.paused?'暂歇':complete?'三站已收齐':'正在跟游'
  return `<article class="route-page" data-step="${book.phase}">
    <header>
      <p>${icon('route')} ${status}　·　江南至京华</p>
      <h2 id="heading">一场雪，一声钟，<br>一句自己的诗</h2>
    </header>
    <div class="route-body">
      <nav class="more-routes" aria-label="选择旅程"><button data-do="history">${icon('journal')} 如果由你来记录历史 ${icon('down')}</button><button data-do="family">${icon('tea')} 家族，传承什么？ ${icon('down')}</button><a ${question(flat)}>问境 · 从问题出发 ${icon('down')}</a></nav>
      <p class="route-note">从一时兴起，到听见远方，再到自己题诗。借两处虚构景致，串起不同时地的东晋轶事与唐诗。</p>
      ${trail&&!complete?'<p class="guide-support">上次的旅程尚未走完，继续时保留原进度与读法。</p>':''}
      <ol class="route-stops">
        ${stops.map((id,i)=>{
          const place=findPin(id)!,s=stories[id]
          const passed=book.index>i,current=book.index===i
          return `<li class="${passed?'passed':''}"${current?' aria-current="step"':''}>
            <span class="seal ${passed?'stamped':''}">${passed?place.token:'一二三'[i]}</span>
            <div>
              <h3>${place.name} <small>${s.title} · ${s.period}</small></h3>
              <p>${passed?s.quote:current&&book.phase==='board'?'已读访戴。现在唤舟或登舟，出发时可自己掌橹。':current&&book.phase==='verse'?'已读咏雪。比较撒盐和柳絮后，题一句当代拟句。':book.trail?trails[book.trail].stops[i]:descriptions[i]}</p>
            </div>
          </li>`
        }).join('')}
      </ol>
      <div${complete?' data-archive-note':''}>${readingNote(book,complete)}${book.echo?memoryNote(book.echo):''}${keepsake(book.reach)}</div>
      ${complete?anthology(book):''}
      ${complete&&trail?trailSwitch(trail,true):''}
      ${flat?'<p class="guide-support">本次为游览图与文字体验，未进行三维取景。</p>':''}
      ${!book.local?'<p class="guide-support" role="status">暂时无法保存，离开本页会失去本次跟游进度。</p>':''}
      <div class="route-actions">
        ${complete?`<button class="secondary" data-do="follow">${icon('replay')} 再走一遍</button>
        <button class="primary" data-do="edition">${icon('picture')} 制作纪念笺</button>`:
        `<button class="secondary" data-do="${book.active?'roam':'close'}">${book.active?'暂停跟游':'自由漫游'}</button>
        <button class="primary" data-do="follow">${action} ${icon('route')}</button>`}
      </div>
      ${complete?'':anthology(book)+(book.editions.length?' <div data-archive-note></div>':'')}
      <p class="caption">${complete?'再次启程将保留印章和题句。点右上角可回到游境。':'随时可停下自由走，从行记继续跟游。进度只存在本机。'}</p>
    </div>
  </article>`
}

/** The guided edition keeps the same quotations, story questions and callbacks.
 * Replace the suggested next destination only while that stop is in progress. */
export function storyStep(sheet:HTMLDialogElement,book:SnowBell,id:string,answer:boolean){
  const tale=sheet.querySelector<HTMLElement>('.tale')
  if(!tale)return
  const index=stops.findIndex(k=>k===id)
  if(index===-1)return
  const top=tale.querySelector<HTMLElement>('.art-place')
  if(top)top.textContent=`第${'一二三'[index]}站 · ${findPin(id)!.name} · 虚构借景`
  if(!answer){
    tale.querySelector('[data-choice="2"]')?.remove()
    const task=book.trail&&trails[book.trail]
    if(task){
      // Guessing the old account remains available, but do not preview its
      // answers while the player is still deciding whether to go ashore.
      if(id==='boat'){
        const h=tale.querySelector('.story-text h3'),answers=tale.querySelector('.choices')
        if(h&&answers){
          const more=document.createElement('details')
          more.className='read-instead'
          more.innerHTML='<summary>暂不登舟，猜猜书中怎么写</summary>'
          h.replaceWith(more);more.append(h,answers)
        }
      }
      const words=id==='boat'?task.prompt:id==='bell'?task.bell:task.write
      tale.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',
        `<p class="trail-hint"><b>${task.name}</b>${words}</p>`)
    }
    if(id==='catkin'&&book.reach){
      const here=reachText[book.reach]
      tale.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',
        `<p class="night-link">在听雨桥，你留下的是「${here.tag}」。${task?(book.from?'回想从'+reachText[book.from].tag+'移向这里的一瞬。':''):here.prompt}</p>`)
    }
    if(id!=='bell')return
    if(book.echo)tale.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',`<p class="night-link">${bellCue(book.echo)}</p>`)
    const listen=tale.querySelector<HTMLElement>('.listen')!
    listen.insertAdjacentHTML('afterend',`<div class="listen-quiet">
        <button data-do="resonance">${icon('mute')} 静看声波</button>
        <span class="ring-note" role="status"></span></div>`)
    tale.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(b=>b.disabled=!book.hearing)
    const cue=tale.querySelector<HTMLElement>('.ring-note')!
    cue.textContent=book.hearing?'请试着补一个字。':'先听或看，再补一个字。'
    if(book.reach)cue.textContent='听位已记 · 请补字'
    else if(book.hearing)resonance(sheet,book.hearing==='silent')
    return
  }
  const next=tale.querySelector<HTMLElement>('.story-bottom .primary')
  if(!next)return
  delete next.dataset.card
  if(id==='bell'){
    next.dataset.do='follow'
    next.textContent='转入京华 · 寻雪梅'
    const caption=tale.querySelector('.stamp-line')!
    caption.textContent='下一站借京华雪景，回到东晋谢家的咏雪轶事。'
  }else{
    next.dataset.do='journey'
    next.textContent='看三站路线'
  }
}
export function resonance(sheet:HTMLDialogElement,silent:boolean){
  const el=sheet.querySelector<HTMLElement>('.ring-note')
  if(!el)return
  el.innerHTML=`<span class="rings" aria-hidden="true"><i></i><i></i><i></i></span>${silent?'远寺 → 水面 → 客船':'余音越过水面…'}`
  sheet.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(b=>b.disabled=false)
}
