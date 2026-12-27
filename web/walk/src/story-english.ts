import {inEnglish} from './rice-note'
import {places} from './rice-place'
import {practiceEn} from './archive/practice-english'
import {even,mixLine} from './tea-table'
export {practiceEn}
import {questions} from './archive/story-questions'
import {gameTexts,type GameKey} from './archive/game-texts'
import {englishStops} from './archive/stops'
import {stories} from './stories'
import type {Reading} from './tale-reader'

export function view(root:HTMLElement,sheet:HTMLDialogElement,step:Reading){
  if(!Object.hasOwn(questions,step.id))return
  const id=step.id as GameKey,s=stories[id],a=questions[id],g=gameTexts[id]
  const {review,choice,total}=step
  const answer=choice!==undefined||review
  const edits:((on:boolean)=>void)[]=[]
  // Replace text nodes, never controls. This keeps a pending sound,
  // keyboard focus and the expanded state of the source disclosure intact.
  function label(selector:string,text:string){
    const element=root.querySelector(selector)
    if(!element)return
    const node=Array.from(element.childNodes).find(n=>n.nodeType===3&&n.nodeValue?.trim())
    if(!node)return
    const zh=node.nodeValue
    edits.push(on=>{node.nodeValue=on?text:zh})
  }
  const close=sheet.querySelector('.close')
  const stop=root.querySelector<HTMLElement>('.art-place')!
  const chinesePlace=stop.textContent
  const original=root.querySelector('blockquote')
  if(original)original.lang='zh'
  for(const e of root.querySelectorAll<HTMLElement>('.seal,.tea-source'))e.lang='zh-Hans'
  label('.tag',a.time+' · '+a.kind)
  label('#heading',g.title)
  label('.listen span',id==='bell'?'Hear the bell':'Strike the jar')
  if(!answer||review)label('.prose',a.scene)
  if(!answer){
    label('.canal-entry b','Whose work was it?')
    label('.canal-entry small','Fill a canal · Assemble a boat')
    label('.bridge-entry b','See both sides of the bridge')
    label('.bridge-entry small','Rewind the scene · Imagined')
    label('.meal-entry b','Where would you put the rice?')
    label('.meal-entry small','Try placing the bowl · Imagined')
    label('.night-invitation b',step.resume?'Resume the night visit':'Try the night visit')
    label('.night-invitation small','Make your own choice · Chinese controls')
    label('.story-text h3',a.question)
    for(const i of [0,1]){
      label('[data-choice="'+i+'"] i',i?'B':'A')
      label('[data-choice="'+i+'"] span',a.answers[i])
    }
    label('[data-choice="2"]','Read the passage without guessing')
  }else{
    const result=review?'Read again':choice===2?'In the text':choice===s.key?'Your choice matches the text':'The text tells it differently'
    label('.verdict span',result)
    label('[data-reading-text]',a.reading)
    label('.story-text details summary','About the source and setting')
    label('.story-text details p',g.point)
    label('.story-text details p + p','The Chinese excerpt follows Kanripo with simplified characters and editorial punctuation. The English notes are modern readings awaiting review.')
    const refs=root.querySelectorAll('.story-text details:not(.tea-leaf) a')
    refs.forEach((link,index)=>{
      const zh=link.textContent
      edits.push(on=>link.textContent=on?'Source'+(refs.length===1?'':' '+(index+1))+' ↗':zh)
    })
    const meal=places.find(key=>key===root.querySelector<HTMLElement>('.meal-note')?.dataset.setting)
    if(id==='rice'&&meal){
      const {note,question}=inEnglish(meal)
      label('.meal-note b','My choice · Imagined today')
      label('.meal-note p',note)
      label('.meal-note em',question)
    }
    if(id==='tea'&&step.tea){
      const {order,guest}=step.tea
      const first=practiceEn.offering(guest)
      label('.tea-leaf summary',first+' · '+(even(order)?'Even froth':'Uneven froth'))
      label('.tea-leaf p','Six scoops in order. Each number shows the froth in one scoop.')
      order.forEach((seat,i)=>label('.tea-line span:nth-child('+(i+1)+')',practiceEn.seats[seat]))
      label('.tea-line + p','Family, traveler and me each received two scoops. Froth totals in that order · '+mixLine(order)+'. This was my choice in the game.')
      label('.tea-source + p',practiceEn.reflection[guest])
      label('.tea-leaf a',practiceEn.source)
    }
    label('.observation span',a.object)
    label('.observation small','Look closer · Chinese notes')
    label('.stamp-line',(total===5?'Keepsake unlocked':'Journal')+' · '+total+' / 5 stamps')
    label('.boarding[data-do="board"] b','Go by boat')
    label('.boarding[data-do="board"] small','Row past the bridge · Chinese controls')
    label('.study-entry b',id==='tea'?'Try the three boils':id==='drum'?'Strike and record':'Salt or willow fluff?')
    label('.study-entry small',id==='tea'?'Heat, pour and serve':id==='drum'?'Write the second record':'Chinese controls')
    label('.story-bottom [data-journal]','Journal')
    label('.story-bottom [data-go]','Return to the scene')
    label('.story-bottom [data-do=close]','Keep exploring')
    label('.story-bottom [data-card]','View keepsake')
    label('.story-bottom [data-do=next]','Next story')
  }
  return (on:boolean)=>{
    root.lang=on?'en':'zh-Hans'
    stop.textContent=on?englishStops[id]+' · Fictional':chinesePlace
    close?.setAttribute('aria-label',on?'Close':'关闭')
    for(const edit of edits)edit(on)
  }
}
