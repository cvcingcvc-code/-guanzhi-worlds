import {responses} from './night'
import {icon} from './icons'
import {memoryNote,stageName,cue as bellCue} from './night-ui'
import {findPin} from './places'
import {stories} from './stories'
import {routeTitle,stops,type SnowBell} from './route'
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
  const text=book.phase==='finished'?'三站行记':book.phase?'继续三站':'三站跟游'
  return `<button class="route-link" data-do="journey" aria-label="${text} · ${routeTitle}">${icon('route')}${text}</button>`
}

export function previewImprint(root:HTMLElement,book:SnowBell,index:number){
  const holder=root.querySelector<HTMLElement>('[data-archive-note]')
  const item=book.editions[index]
  if(holder&&item)holder.innerHTML=item.memory?memoryNote(item.memory):''
}

function anthology(book:SnowBell){
  if(!book.lines.length)return ''
  const completed=book.phase==='finished'
  if(completed&&book.editions.length===1&&book.verse)return `<div class="own-line"><small>照雪梅　·　我的当代拟句</small><strong>${line(book.verse)}</strong></div>`
  return `<div class="own-line anthology">
    <label for="archive">${completed?'选择入笺的题句':'往期三站题句'} · 共 ${book.editions.length} 篇</label>
    <div><select id="archive">${book.editions.map(({verse:v,memory:m},i)=>`<option value="${i}">${line(v)} · ${isInk(v)?'自题':'选配'}${m?' · '+responses[m.turn].name+' · '+(i+1):''}</option>`).join('')}</select>
    ${completed?'':'<button data-do="edition" class="secondary">制笺</button>'}</div>
  </div>`
}

export function routeSheet(book:SnowBell,flat:boolean){
  const complete=book.phase==='finished'
  const intro=!book.phase
  const action=book.night?stageName(book.night):intro?'启程 · 去乌篷渡':guidance[book.phase!]
  const status=book.paused?'暂歇':complete?'三站已收齐':intro?'跨境主题旅程':'正在跟游'
  return `<article class="route-page" data-step="${book.phase||'intro'}">
    <header>
      <p>${icon('route')} ${status}　·　江南至京华</p>
      <h2 id="heading">一场雪，一声钟，<br>一句自己的诗</h2>
    </header>
    <div class="route-body">
      <nav class="more-routes" aria-label="选择旅程"><button data-do="history">${icon('journal')} 如果由你来记录历史 ${icon('down')}</button><button data-do="family">${icon('tea')} 家族，传承什么？ ${icon('down')}</button><a href="./guide.html${flat?'?mode=map':''}" ${typeof window!=='undefined'&&window.self!==window.top?'target="_blank" rel="noopener noreferrer"':''}>问境 · 从问题出发 ${icon('down')}</a></nav>
      <p class="route-note">从一时兴起，到听见远方，再到自己题诗。借两处虚构景致，串起不同时地的东晋轶事与唐诗。</p>
      <ol class="route-stops">
        ${stops.map((id,i)=>{
          const place=findPin(id)!,s=stories[id]
          const passed=book.index>i,current=book.index===i
          return `<li class="${passed?'passed':''}"${current?' aria-current="step"':''}>
            <span class="seal ${passed?'stamped':''}">${passed?place.token:'一二三'[i]}</span>
            <div>
              <h3>${place.name} <small>${s.title} · ${s.period}</small></h3>
              <p>${passed?s.quote:current&&book.phase==='board'?'已读访戴。现在唤舟或登舟，出发时可自己掌橹。':current&&book.phase==='verse'?'已读咏雪。比较撒盐和柳絮后，题一句当代拟句。':descriptions[i]}</p>
            </div>
          </li>`
        }).join('')}
      </ol>
      <div${complete?' data-archive-note':''}>${book.echo?memoryNote(book.echo):''}</div>
      ${complete?anthology(book):''}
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
    if(id!=='bell')return
    if(book.echo)tale.querySelector('.story-text .prose')?.insertAdjacentHTML('afterend',`<p class="night-link">${bellCue(book.echo)}</p>`)
    const listen=tale.querySelector<HTMLElement>('.listen')!
    listen.insertAdjacentHTML('afterend',`<div class="listen-quiet">
        <button data-do="resonance">${icon('mute')} 静看声波</button>
        <span class="ring-note" role="status"></span></div>`)
    tale.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach(b=>b.disabled=!book.hearing)
    const cue=tale.querySelector<HTMLElement>('.ring-note')!
    cue.textContent=book.hearing?'请试着补一个字。':'先听或看，再补一个字。'
    if(book.hearing)resonance(sheet,book.hearing==='silent')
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
