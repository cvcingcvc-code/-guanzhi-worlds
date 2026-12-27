// A question travels only when its author asks to take it along.
// Both readings survive in the existing journal. The connection itself
// lasts for one walk and never enters a URL, a save or a host message.
import {labourFirst,labourRole,who,type Labour,type Role} from './canal-note'
import {questionOf,questions,type Hearing,type Ask} from './bridge-note'
import type {Progress} from './progress'

export type Across=({to:'canal';hearing:Hearing}|{to:'law';labour:Labour})&{epoch?:string}
type Two=[string,string]
const words=([zh,en]:readonly string[])=>`<span lang="zh-Hans">${zh}</span><span lang="en">${en}</span>`
const task:Record<Role|Ask,Two>={
  hands:['这一段记下开渠的人数，没写姓名。桥下这位无名的人，留下了怎样的解释？','We have a count of workers. What do we hear from the unnamed man at the bridge?'],
  makers:['想过木料怎样变成船，再看有人怎样从桥下走出。哪一步让马受惊？','You traced timber into a boat. Now trace a few steps. When does the horse shy?'],
  both:['你想两边都写。换到桥边，两个人看到的经过一样吗？','You included both groups. Do the two people at the bridge see the same thing?'],
  time:['桥下人解释了自己的脚步。再读开渠一段，能听到出力的人自己说话吗？','The man explained why he stepped out. Can we hear the diggers in their own words?'],
  fear:['文帝设想了另一种后果。再看造船，哪些写在书里，哪些只是眼前模型的设计？','The emperor imagined an outcome. Which details of this boat are in the text, and which are design choices?'],
  rule:['你问能否加罚。再看这条水路，谁发出命令，谁承担劳作？','You asked about a penalty. Here, who gives an order, and who does the work?']
}
const prompts:Record<Role,Record<Ask,Two>>={
  hands:{
    time:['桥下人说了自己的缘由。如果也能请一位开渠人开口，你会问什么？','The man at the bridge gave his reasons. What would you ask a digger?'],
    fear:['文帝的担忧记下来了。开渠人担忧什么，这两段文字能回答吗？','The emperor’s fears were recorded. Can these lines tell us what a worker feared?'],
    rule:['一处记人数，一处论一人。给许多人做决定时，怎样听到一个人的处境？','A count in one text, one person in the other. How can a decision for many take one life into account?']
  },
  makers:{
    time:['从采木到造船，从走出到马惊。哪段记载还缺了中间的步骤？','From tree to boat, from a step to a startled horse. Where is a step missing in the record?'],
    fear:['我们给船配了桨，文帝设想换匹马。怎样让听众分清设计、设问和记载？','We supplied an oar. The emperor imagined another horse. How would you distinguish a design, a question and a recorded event?'],
    rule:['采木的命令和处罚的依据，书中各是怎样写的？','How is the order for timber recorded? How is the penalty justified?']
  },
  both:{
    time:['你把两处劳作都写进来。若删去桥下人的解释，读者会怎样理解惊马？','You named both kinds of work. How would the incident read without the man’s explanation?'],
    fear:['谁在开渠，谁在采木，谁曾受惊？三种处境中，哪一种写得最具体？','Who dug, who cut timber, who was alarmed? Whose experience is described most closely?'],
    rule:['给一次共同任务分工和定规矩时，你会先听谁的意见？','When setting roles and rules for a shared task, whom would you hear first?']
  }
}
export function carryFrom(sheet:HTMLElement,id:string,p:Progress):Across|undefined{
  const note=sheet.querySelector<HTMLElement>('.bridge-note')
  if(!note||!['saved','review','session'].includes(note.dataset.status||''))return
  const {labour,hearing,epoch}=p.data
  if(id==='law'&&hearing&&note.dataset.witness===hearing)return {to:'canal',hearing,epoch}
  if(id==='canal'&&labour&&note.dataset.labour===labour)return {to:'law',labour,epoch}
}
export function applicable(q:Across|undefined,id:string,p:Progress){
  if(q&&q.to===id&&q.epoch===p.data.epoch&&
     (q.to==='law'?q.labour===p.data.labour:q.hearing===p.data.hearing))return q
}
export function firstView(code:Labour){
  const focus=labourRole(code)
  return focus==='hands'||focus==='both'&&labourFirst(code)==='cut'?'below':'road'
}
export const firstTask=(code:Hearing)=>questionOf(code)==='fear'?'ship':'cut'

export function incoming(sheet:HTMLElement,q:Across){
  const law=q.to==='law'
  const label:Two=law?['带着隋代的提问，回望西汉','From the Sui to the earlier Western Han']:
    ['带着西汉的提问，翻到隋代','From the Western Han to the Sui']
  const pick=law?labourRole(q.labour):questionOf(q.hearing)
  sheet.querySelector('.story-text .prose')?.insertAdjacentHTML('beforebegin',
    `<div class="across" data-from="${pick}"><b>${words(label)}</b>${words(task[pick])}</div>`)
}
export function afterStudy(sheet:HTMLElement,id:string,p:Progress,prior:Across|undefined,theme:boolean){
  const taking=carryFrom(sheet,id,p)
  if(!taking)return
  const incoming=applicable(prior,id,p)
  const notes=sheet.querySelector<HTMLElement>('.bridge-note')!
  if(prior&&!incoming){
    checkReading(sheet,id,p,prior)
    return
  }
  if(incoming&&p.data.labour&&p.data.hearing){
    const role=labourRole(p.data.labour),which=questionOf(p.data.hearing)
    const canal=words(who[role]),law=words(questions[which])
    notes.insertAdjacentHTML('afterend',`<aside class="across together" data-reading="${role}-${which}">
      <b>${words(['今人对读 · 两篇各有时地','Reading across two places and periods'])}</b>
      <div>${id==='law'?canal+'　›　'+law:law+'　›　'+canal}</div>
      ${words(prompts[role][which])}</aside>`)
  }else if(!theme){
    const turn:Two=id==='canal'?['带这一问去御道','Take this to the imperial road']:['带这一问去水驿碑','Take this to the canal stele']
    notes.insertAdjacentHTML('beforeend',`<button class="carry-next" data-carry="${taking.to}">${words(turn)}<i aria-hidden="true">›</i></button>`)
  }
}

// A neighbour can edit either choice while this reader is still looking
// at a passage. Leave the quoted text in place, retire only the connection.
export function checkReading(sheet:HTMLElement,id:string,p:Progress,q:Across|undefined){
  if(id!=='canal'&&id!=='law')return
  const note=sheet.querySelector<HTMLElement>('.bridge-note')
  const link=sheet.querySelector<HTMLElement>('[data-from],.together')
  const changedHere=note&&note.dataset.status!=='changed'&&!carryFrom(sheet,id,p)
  const changedBefore=q&&q.to===id&&!applicable(q,id,p)
  if(!changedHere&&!changedBefore)return
  const warning=sheet.querySelector('[data-old-reading]')
  if(warning&&!changedHere)return
  warning?.remove()
  const copy:Two=['行记已在另一页修改。可继续读原文，重新打开行记可看新选择。','Your journal changed in another tab. Keep reading or reopen your journal to see the new choice.']
  const message=`<small class="across" role="status" data-old-reading>${words(copy)}</small>`
  if(changedHere){
    note.dataset.status='changed'
    note.querySelector('[role=status]')?.remove()
    note.querySelector('[data-carry]')?.remove()
    const peer=sheet.querySelector<HTMLButtonElement>('button[data-peer][data-plain]')
    if(peer){
      peer.querySelector('[data-take]')?.remove()
      peer.setAttribute('aria-label',peer.dataset.plain!)
      delete peer.dataset.plain
    }
    note.insertAdjacentHTML('beforeend',message)
  }else if(link)link.insertAdjacentHTML('beforebegin',message)
  else sheet.querySelector('.story-text .prose')?.insertAdjacentHTML('beforebegin',message)
  link?.remove()
}
