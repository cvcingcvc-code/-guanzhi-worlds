import {getTheme,themes,type Theme} from './themes'
import {icon} from './icons'
import {findPin,lands} from './places'
import {stories} from './stories'
import type {Progress} from './progress'

export function themePage(id:string,p:Progress,missing=false,following=false,finished=false){
  const focus=getTheme(id)
  const heading=focus?.title||'从一个问题出发'
  return `<article class="theme-page" data-finished="${finished}">
    <header><p class="eyebrow"><span></span>观止 · ${finished?'两篇已读':'主题导读'}</p><h2 id="heading">${heading}</h2>
    <p>${focus?.cue||(missing?'这个主题尚未收录。可另选一组，或回到游境自由走。':'两境十篇，选一组故事，换个角度读山河。')}</p></header>
    ${focus?`<div class="theme-pair">${focus.pins.map((pin,i)=>{
      const place=findPin(pin)!,s=stories[pin]
      return `<button data-story="${pin}" data-pair="${focus.id}">
        <span class="theme-art" style="background-image:url(./art/${s.art}.webp)"><small>${lands[place.land].label} · ${place.name}</small></span>
        <span class="theme-reading">
          <small>${s.period} · ${s.genre}</small>
          <strong>${s.title}</strong>
          <span>${focus.readings[i]}</span>
          <b>${icon('route')} 前往${p.has(pin)?'重读':'阅读'}</b>
        </span>
      </button>`
    }).join('')}</div>`:`<nav aria-label="主题">${themes.map(t=>`<button data-theme="${t.id}"><b>${t.title}</b><span>${t.pins.map(k=>stories[k].title).join(' · ')}</span>${icon('down')}</button>`).join('')}</nav>`}
    ${focus?'':'<div class="books"><a class="shelf" href="./library.html?leaf=fan.gossip" target="_blank" rel="noopener noreferrer">天一阁读本 ↗</a><a class="shelf" href="./graph.html" target="_blank" rel="noopener noreferrer">文化图谱 ↗</a></div>'}
    <p class="caption">两境为虚构借景，故事各有时地。配对为今人设问。${focus&&following?'选篇会暂停三站跟游，可从行记继续。':'选篇即领路，途中可停。'}</p>
    <div class="foot-actions">${focus?' <button class="secondary" data-do="themes">全部主题</button>':''}
      <button class="primary" data-do="close">回到游境</button></div>
  </article>`
}

export type Pair={theme:Theme;pin:string;second:boolean}
export function pairedReading(sheet:HTMLDialogElement,pair:Pair){
  const tale=sheet.querySelector<HTMLElement>('.tale')
  if(tale)tale.dataset.pair=pair.theme.id
  const place=sheet.querySelector<HTMLElement>('.art-place')
  if(place)place.textContent=pair.theme.title+' · '+findPin(pair.pin)!.name+' · 虚构借景'
  const next=sheet.querySelector<HTMLButtonElement>('.story-bottom .primary')
  if(!next)return
  const peer=pair.theme.pins.find(k=>k!==pair.pin)!
  delete next.dataset.do
  delete next.dataset.card
  next.dataset.peer=peer
  next.textContent=pair.second?'回到主题':'去'+findPin(peer)!.name
  const heading=pair.second?pair.theme.title:stories[peer].title
  const plain=next.textContent+' · '+heading
  next.setAttribute('aria-label',plain)
  if(!pair.second&&pair.theme.id==='common'&&sheet.querySelector('.bridge-note:is([data-status=saved],[data-status=session])')){
    next.dataset.plain=plain
    next.insertAdjacentHTML('afterbegin','<span data-take>携问</span>')
    next.setAttribute('aria-label','携问'+plain)
  }
}
