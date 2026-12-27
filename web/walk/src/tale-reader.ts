import type {TeaNote} from './tea-table'
import {practiceZh} from './practice-language'

export type Reading={id:string;choice?:number;review:boolean;total:number;resume:boolean;tea?:TeaNote}

const sounds={
  initial:['模拟音效','Simulated'],
  bell:['钟声渐远…','Fading…'],drum:['一声缶响','One strike'],
  replay:['再听一次','Listen again'],error:['声音不可用','Unavailable']
}
export function soundCaption(node:HTMLElement,stage?:keyof typeof sounds){
  if(stage)node.dataset.sound=stage
  const current=node.dataset.sound||'initial'
  if(Object.hasOwn(sounds,current))node.textContent=sounds[current as keyof typeof sounds][node.closest<HTMLElement>('.tale')?.lang==='en'?1:0]
}

// Free reading only. A translated view never awards a second stamp,
// re-enters a story, changes the answer or notifies the embedding page.
export function storyReader(initial:boolean){
  let english=initial
  let bundle:typeof import('./story-english')|undefined
  let loading:Promise<typeof import('./story-english')>|undefined
  function load(){
    return loading??=import('./story-english').then(mod=>bundle=mod)
  }
  // A rejected optional request must not block the original Chinese game.
  if(english)void load().catch(()=>{})
  function readTale(sheet:HTMLDialogElement,step:Reading){
    const root=sheet.querySelector<HTMLElement>('.tale')
    const place=root?.querySelector('.art-place')
    if(!root||!place)return
    const bar=document.createElement('div'),button=document.createElement('button')
    bar.className='story-tools'
    button.type='button';button.className='tale-language'
    place.before(bar)
    bar.append(place,button)
    const title=(busy=false)=>{
      button.textContent=busy?'EN …':english?'中文':'English'
      button.lang=english&&!busy?'zh-Hans':'en'
      button.disabled=busy
    }
    let translate:((on:boolean)=>void)|undefined
    function render(on:boolean){
      if(!root?.isConnected||!sheet.open||sheet.querySelector('.tale')!==root)return
      if(!translate&&on&&bundle){
        translate=bundle.view(root,sheet,step)
      }
      translate?.(on)
      const status=root.querySelector<HTMLElement>('.listen small')
      if(status)soundCaption(status)
      title()
    }
    function fail(){
      if(!root?.isConnected||!sheet.open)return
      english=false
      loading=undefined
      button.disabled=false
      button.textContent='Retry EN'
      button.lang='en'
      const warning=document.createElement('p')
      warning.className='reading-error';warning.lang='en'
      warning.setAttribute('role','status')
      warning.textContent='English notes could not load. Try again or keep reading in Chinese.'
      root.querySelector('.story-text')?.prepend(warning)
    }
    function show(){
      if(english&&!bundle){
        root?.querySelector('.reading-error')?.remove()
        title(true)
        void load().then(()=>render(true)).catch(fail)
      }else render(english)
    }
    button.addEventListener('click',()=>{english=!english;show()})
    show()
  }
  // Use the language that is actually visible. A queued or failed request
  // must never change the language after a player has started practising.
  function practiceWords(sheet:HTMLDialogElement){
    const translated=sheet.open&&sheet.querySelector('.tale[lang=en]:not([hidden]),.studio[lang=en]')
    return translated&&bundle?bundle.practiceEn:practiceZh
  }
  return {readTale,practiceWords}
}
