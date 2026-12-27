import type {Landmark,Point} from './places'
import {placeCall,besideCall} from './encounter'
import {acts} from './rice-note'
import {setting} from './rice-place'
import {stories} from './stories'
import {icon} from './icons'

export function landing(marker:Point):Landmark{
  return {id:'punt-call',land:'river',name:'岸边的船夫',token:'问',pos:{x:6.27,z:14.12},
    marker,height:1.83,reach:3.74,hint:'向船夫打个招呼'}
}

type Rect={left:number;right:number;top:number;bottom:number}
type Dot={x:number;y:number}
export function invite(btn:HTMLButtonElement,face:Dot,crown:Dot|null,b:Rect,used:Rect[]){
  if(face.x<b.left||face.x>b.right||face.y<b.top||face.y>b.bottom)return
  const rise=Math.max(25,crown?Math.abs(crown.y-face.y):34)
  const brim=rise*1.22
  const keep=[...used,{left:face.x-brim,right:face.x+brim,top:face.y-rise,bottom:face.y+rise*3.58}]
  // Never let the lower edge of the label brush the brim of the hat.
  placeCall(btn,{x:face.x,y:face.y-rise-9},b,keep)
  // In short landscape there may be no room above the hat. Keep
  // the gesture visible too, with a face-only reserve as a last resort.
  if(btn.hidden)besideCall(btn,face,b,keep)
  if(btn.hidden){
    keep[keep.length-1].bottom=face.y+rise*.68
    besideCall(btn,face,b,keep)
  }
}

const answers={
  beside:['多谢你先问一声。两只手还把着篙，能先替我搁在篓边吗？',
    'Thank you for asking. My hands are full with this pole. Could you set it by the basket for me?'],
  between:['两双筷子！等我收了篙，咱们一块吃。今早光顾着撑船，还没跟人说过话呢。',
    'Two pairs of chopsticks! Let me put the pole away and join you. I’ve been on the water all morning without a word to anyone.'],
  apart:['瞧见你盖着的那碗饭了。等这阵船过了，我想一个人坐一会儿。多谢。',
    'I see the bowl you covered. When the boats have gone by, I’d like a little time on my own. Thank you.'],
  none:['腾不出手的时候，递到跟前的饭也不好接。你要是端着这碗饭，会往哪儿放？',
    'It’s hard to take a bowl with both hands on the pole. If you were bringing the rice, where would you put it?']
} as const

// A second voice in a present-day exercise. Only the historical passage
// already read at the table is quoted here, under its own heading.
export function boatTalk(u:number|undefined,en:boolean,paper:boolean){
  const i=en?1:0,key=u===undefined?'none':setting(u)
  const {quote,book,links}=stories.rice
  const label=paper?['纸上回话','Written reply']:['河岸相逢','At the bank']
  const note=key==='none'?'':`<p class="punt-setting">${en?'Your choice':'你的摆法'} · ${acts[key][i]}</p>`
  return `<div class="pad encounter boat-talk${paper?' on-paper':''}" data-reply="${key}" lang="${en?'en':'zh-Hans'}">
    <header>
      <div class="punt-name"><h2 id="heading">${en?'Boatman':'船夫'}</h2>
        <button class="punt-lang" data-do="punt-lang" lang="${en?'zh-Hans':'en'}">${en?'中文':'English'}</button></div>
      <p class="eyebrow"><span></span>${label[i]} · ${en?'Fictional character':'游境虚构人物'}</p>
    </header>
    <div class="punt-body" role="region" aria-labelledby="heading" tabindex="0">
    ${note}<p class="said">${answers[key][i]}</p>
    ${key==='none'?'':`<details class="punt-source"><summary>${en?'Compare the washerwoman’s words':'对读 · 漂母的原话'}</summary>
      <p>${en?'The reply above is imagined. In the Shiji, it is a washerwoman who feeds Han Xin.':'上面是游戏创作。《史记》中给韩信饭吃的是漂母。'}</p>
      <q lang="zh-Hans">${quote}</q><a href="${links[0]}" lang="zh-Hans" target="_blank" rel="noopener noreferrer">${book} ↗</a>
    </details>`}
    </div>
    <div class="talk-actions"><button class="secondary" data-do="close">${en?'Close':'道别'}</button>
      <button class="primary" data-do="punt-next">${icon('route')}${key==='none'?(en?'Place the bowl':'去摆一碗饭'):(en?'Share tea':'去分一盏茶')}</button></div>
  </div>`
}
