import type {TeaStatus} from './tea-table'

// Two orders × three personal questions. Keep one of six codes, never
// arbitrary prose, an inferred intention or a value judgment.
export const steps=['below','road'] as const
export type Side=typeof steps[number]
export const asks=['time','fear','rule'] as const
export type Ask=typeof asks[number]
export type Hearing=`${Side}-${Ask}`
export function isHearing(value:unknown):value is Hearing{
  return typeof value==='string'&&steps.some(s=>asks.some(a=>value===s+'-'+a))
}
export const titles={
  below:['桥下','Under the bridge'],
  road:['车上','In the carriage']
}
export const questions={
  time:['他为什么走出来？','Why did the man step out?'],
  fear:['文帝担心什么？','What did the emperor fear?'],
  rule:['能因担心而加罚吗？','Should fear change a fine?']
}
export function orderOf(code:Hearing){return code.startsWith('below-')?'below':'road'}
export function questionOf(code:Hearing){return asks.find(key=>code.endsWith('-'+key))!}
export function bridgeEntry(code:Hearing){
  return '先看'+titles[orderOf(code)][0]+' · '+questions[questionOf(code)][0]
}
const response={
  time:['若不给对方解释的机会，会漏掉什么？','What would be lost if no one heard his explanation?'],
  fear:['你担心的后果，和已经发生的事，差在哪里？','How does a feared outcome differ from what happened?'],
  rule:['如果换一个人受惊，你会怎样拿捏分寸？','What if someone less powerful had been frightened?']
}
// Simplified, with editorial punctuation. Same fixed passage as stories.law.
// Keep both quotations together with the existing provenance disclosure.
export const account={
  below:['桥下人的陈述','The man’s account','久之，以为行已过，即出。','他以为车驾已经过去。','He thought the procession had passed.'],
  road:['文帝设问','The emperor’s question','令他马，固不败伤我乎？','文帝担心换一匹马，自己会受伤。文中没有说他摔伤了。','He imagines a different horse. The text does not say he was hurt.']
}
const read=(cn:string,en:string)=>`<span lang="zh-Hans">${cn}</span><span lang="en">${en}</span>`
export function bridgeNote(code:Hearing,status?:TeaStatus){
  const first=orderOf(code),ask=questionOf(code)
  const saved=status==='saved'?read('已写入本机行记','Saved in this browser'):
    status==='session'?read('仅本页保留','Kept on this page only'):
    status?read('另一页已改动，本次未覆盖','The journal changed. Your earlier entry is safe.'):''
  const both=[first,first==='below'?'road':'below'] as const
  return `<div class="bridge-note" data-witness="${code}" data-status="${status??'review'}">
    <b>${read('我先看'+titles[first][0]+'，想问','I looked '+(first==='below'?'under the bridge':'from the carriage')+' first')}</b>
    <p>${read(questions[ask][0],questions[ask][1])}</p>
    ${both.map(side=>{
      const [who,speaker,line,reading,comment]=account[side]
      return `<div><small>${read(who,speaker)}</small><q lang="zh-Hans">${line}</q><span>${read(reading,comment)}</span></div>`
    }).join('')}
    <em>${read('今天的追问　'+response[ask][0],response[ask][1])}</em>
    <small>${read('两句均引上文《史记》同篇，字形转简，标点为编者所加。','Both excerpts follow the passage cited above. Characters are simplified. Punctuation is editorial.')}</small>
    ${saved?`<small role="status">${saved}</small>`:''}
  </div>`
}
