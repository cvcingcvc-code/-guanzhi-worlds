import type {Progress} from './progress'
import {setting,type Setting} from './rice-place'
import {seats,type Seat} from './tea-table'

export const acts={
  beside:['递到手边','Offer it'],
  between:['摆在两人之间','Sit together'],
  apart:['留在另一端','Give space']
}
export const notes={
  beside:['我把饭推到空碗旁，问他愿不愿意接。','I slid the rice up to the empty bowl and asked if he wanted it.'],
  between:['我把饭摆在中间，添了一双筷子，邀他同坐。','I set the rice between us with two pairs of chopsticks and invited him to sit.'],
  apart:['我给饭碗加了盖，招呼他一声，留他独坐。','I covered the rice, let him know it was there and gave him room.']
}
const echoes={
  beside:['如果他摇头，你会怎么办？','What would you do if he shook his head?'],
  between:['陪人吃一顿饭和送人一顿饭，差别在哪儿？','How does sharing a meal differ from giving one?'],
  apart:['你受人帮助时，希望对方留下，还是走开？','When someone offers you help, would you like them to stay?']
}
export function mealNote(key:Setting){
  return `<aside class="meal-note" data-setting="${key}"><b>我的选择 · 当代设想</b><p>${notes[key][0]}</p><em>${echoes[key][0]}</em></aside>`
}
export function inEnglish(key:Setting){
  return {note:notes[key][1],question:echoes[key][1]}
}

// The row is the first cup, the column is the place chosen for the meal.
// These are discussion prompts, never moral scores or historical remarks.
const questions=[
  {
    beside:['给家人添茶容易，问一句“你要吗”容易吗？','Is it as easy to ask family what they want as it is to pour tea?'],
    between:['你和家人上回坐下来慢慢吃饭，聊的是什么？','What did you talk about the last time you lingered over a family meal?'],
    apart:['给家人留一碗饭，也留一点独处的时间，会怎样？','When might a member of your family want both a meal and time alone?']
  },
  {
    beside:['若从递茶换成递饭，你会先问陌生人什么？','What could you ask a stranger before offering food?'],
    between:['相逢只一程，你想听同桌的过客讲些什么？','You may only meet once. What would you ask a traveler over a meal?'],
    apart:['一面之缘，怎样让人收下好意又不必欠情？','How could a stranger accept your kindness without feeling indebted?']
  },
  {
    beside:['愿意先照顾自己，也愿意问问自己需要什么吗？','Could you ask yourself what you need as readily as you ask someone else?'],
    between:['先喝了自己的茶，再邀人共坐。哪一步你常忘记？','Tea for yourself, a place for someone else. Which do you often forget?'],
    apart:['给人留出从容吃饭的时间。你也有这样一段时间吗？','You left someone time for a meal. When do you give yourself the same?']
  }
] as const

const firstCup=['family','a traveler','myself']
export const together=(u:number,seat:Seat)=>questions[seat][setting(u)]
function both(zh:string,en:string){
  return `<span lang="zh-Hans">${zh}</span><span lang="en">${en}</span>`
}
export function atTea(u:number,seat?:Seat){
  const chosen=setting(u)
  const question=seat===undefined
    ?both('若换成一盏茶，这回你想先递给谁？','If it were tea, whom would you serve first?')
    :both(together(u,seat)[0],together(u,seat)[1])
  return `<aside class="meal-thread" data-link="${chosen}"><b>${both('从浣纱埠带来的一问','From the river steps')}</b>
    <p>${both(notes[chosen][0],notes[chosen][1])}</p><em>${question}</em></aside>`
}
export function mealEntry(u:number){
  const key=setting(u)
  return '我的摆法 · '+acts[key][0]
}
export function mealLeaf(u:number,seat?:Seat){
  return `<details class="meal-leaf">
    <summary>${seat===undefined?'浣纱埠 · 我的饭碗':'一茶一饭 · 两次选择'}</summary>
    <span>当代设想 · 浣纱埠</span><p>${notes[setting(u)][0]}</p>
    ${seat===undefined?`<button class="secondary" data-go="tea">去茶寮 · 再分一盏</button>`:
    `<span>临水茶寮 · 第一盏给${seats[seat]}</span>
      <p>${together(u,seat)[0]}</p>`}
  </details>${seat===undefined?'':`<button data-do="meal-print" class="secondary one-table">制成一页 · 中英对读笺</button>`}`
}
export type Prompt={u:number;expected:number|undefined;epoch:string|undefined}
export function placeInBook(sheet:HTMLDialogElement,p:Progress,answer?:Prompt,visit?:{paper:boolean;start:(en:boolean)=>void}){
  const u=answer?.u??p.data.meal
  if(u===undefined)return
  const source=sheet.querySelector('blockquote')
  if(!source)return
  source.insertAdjacentHTML('afterend',mealNote(setting(u)))
  const note=sheet.querySelector<HTMLElement>('.meal-note')!
  const seat=p.data.tea?.guest
  if(seat!==undefined){
    note.querySelector("em")?.remove()
    note.insertAdjacentHTML('beforeend',`<div class="meal-thread">${both(
      '第一盏茶，我先递给'+seats[seat]+'。'+together(u,seat)[0],
      'My first cup was for '+firstCup[seat]+'. '+together(u,seat)[1])}</div>`)
  }
  const box=document.createElement('div')
  box.className='meal-save'
  note.append(box)
  const snapshot=answer?answer.epoch:p.data.epoch
  let expected=answer?answer.expected:p.data.meal
  const show=(status:'offer'|'confirm'|'saved'|'session'|'changed'|'invalid')=>{
    box.dataset.state=status
    const problem=status==='invalid'||status==='changed'
    const action=problem?both('查看行记','View journal'):status==='session'?both('重试保存','Try saving again'):
      status==='confirm'?both('确认替换','Confirm replacement'):
      expected===undefined?both('记下这次摆法','Save my setting'):both('替换上次摆法','Replace saved setting')
    const message=status==='saved'?both('已存入本机行记','Saved in this browser'):
      status==='session'?both('仅在当前页面保留','Only on this page'):
      problem?both('行记已变，这次未覆盖','Journal changed. Nothing replaced.'):
      status==='confirm'&&expected!==undefined
        ?both('将替换上次的「'+acts[setting(expected)][0]+'」。','This replaces “'+acts[setting(expected)][1]+'”.'):
      both('只记碗的位置，保存在当前浏览器。','Only the bowl position is saved, in this browser.')
    box.innerHTML=`<small role="status">${message}</small>`
    note.querySelector('.visit-punt')?.remove()
    if(visit&&(status==='saved'||status==='session')){
      const next=document.createElement('button')
      next.className='visit-punt secondary'
      next.innerHTML=visit.paper?both('读船夫的回话 · 文字','Read the boatman’s reply'):both('沿岸去找船夫','Walk to the boatman')
      next.addEventListener('click',()=>{
        if(!next.isConnected||!sheet.open)return
        p.sync()
        if(snapshot!==p.data.epoch||u!==p.data.meal){show('changed');return}
        visit.start(!!sheet.querySelector('.tale[lang=en]'))
      })
      note.append(next)
    }
    if(status==='saved')return
    const save=document.createElement('button')
    save.className='secondary'
    save.innerHTML=action
    if(problem)save.dataset.journal='river'
    else save.addEventListener('click',()=>{
      if(!box.isConnected||!sheet.open)return
      if(status==='offer'&&expected!==undefined){show('confirm');box.querySelector('button')?.focus();return}
      const next=p.keepMeal(u,expected,snapshot)
      if(next==='session')expected=u
      show(next)
    })
    box.append(save)
  }
  const stale=snapshot!==p.data.epoch||expected!==p.data.meal&&u!==p.data.meal
  show(stale?'changed':u===p.data.meal?p.local&&!p.temporary?'saved':'session':'offer')
}
