import {byCode,type Entry} from './archive/knowledge'
import type {Lens} from './guide/signals'
import {familyOrders,type Bound} from './path-memory'
import {prompts,bridge} from './guide/words'
export type Site='tea'|'letter'|'terrace'
export const topics=Object.keys(familyOrders) as Lens[]
export const perspective=(id:Lens)=>prompts[id][0]
export const opening=(id:Lens)=>bridge[id][0]
export const visits=(lens:Lens)=>familyOrders[lens]
export const place=(id:Site)=>chapters[id].source.stage.name
export const lensLabel:Record<Lens,string>={succession:'接班与责任',effort:'前人的付出',practice:'一门手艺',gift:'留给后来人',freedom:'各自的选择'}
export const suggested:Record<Lens,string[]>={
  succession:['先听你想怎么参与','把责任分开谈，不急着交给谁'],
  effort:['把每个帮过忙的人写下来','能被看见的辛苦，也能被记得'],
  practice:['留下可以照着做的第一步','手艺活在愿意再试一遍的人手里'],
  gift:['先问你需要什么','把找得到的路留给你'],
  freedom:['你可以有自己的答案','不接手，也可以一起翻这本书']
}
type Triple=[string,string,string]
type Station={seal:string;name:string;source:Entry;mission:string;invitation:string;question:string;actions:Triple;choice:Triple;comment:Triple;meaning:string}
export const chapters:Record<Site,Station>={
  tea:{seal:'守',name:'匣中三册',source:byCode('fan.gossip')!,
    mission:'揭开匣盖，让三册书留在一起，或各有去处。',
    invitation:'你手里有三册家藏。先把盖子打开，看看里面有什么。',
    question:'这三册书，以后由谁照看？',
    actions:['一人守原本','各自守一册','合力守全套'],
    choice:['我愿请一人照看整套原本。','我愿让三册分到不同人手里。','我想让书留在一起，分担照看的事。'],
    comment:['守书的人若想改行，谁可以接过这个角色？','各自保管，也可以留一份共同的书目。','书不分，工作却可以分。如何让每个人都能说不？'],
    meaning:'全祖望在清代写明人范钦家事时用了“吾闻”。两字提醒我们，他把这件事作为听来的说法记录下来。并无范钦亲笔家训可据此展示。'},
  letter:{seal:'通',name:'两家互通',source:byCode('fan.letter')!,
    mission:'把两张书目合看，替对方找到缺的一项。',
    invitation:'两家各寄来一张书目。把它们合到一处，比较雨、梅、舟三种题签。题签与书信均为今人创作。',
    question:'看出缺项后，你愿意先寄什么？',
    actions:['只寄书目','寄一份抄本','邀对方共读'],
    choice:['我会先寄出书目，告诉对方有什么。','我愿亲手誊一份，让对方带回去。','我会邀对方来读，边翻边谈。'],
    comment:['把位置告诉对方，也给自己留下了原件。','抄写需要时间。谁来核对可能抄错的地方？','开门共读的门槛，该由谁来定？'],
    meaning:'王世贞在《答范司马》中赞同彼此出示书目、互补所缺的提议。仅凭这封回信，无法确认实际交换了哪本书。'},
  terrace:{seal:'理',name:'留一张题签',source:byCode('fan.sort')!,
    mission:'给三片散帖排次序，再替下一位读者加一条线索。',
    invitation:'三张散帖来自虚构的第一、二、三年。先按早晚归位。时代、图样都是本次练习的记号。',
    question:'若多留一行，你想补什么？',
    actions:['谁写的','何处所得','怎么查找'],
    choice:['我想把撰写的人记下来。','我会记下它从哪里来到手中。','我愿留下一条别人能照着走的查找办法。'],
    comment:['写一篇文字和把它写成字迹的，可能是两个人。','来历也许比一个好听的名字更能帮上忙。','顺序、题签和姓名，哪一个能让陌生人把它找出来？'],
    meaning:'钱大昕说，整理这批碑目时按时代排序，并记撰文和书写者的姓名，方便后来人查考。这段话讨论的是碑目。'}
}
export const identity=byCode('fan.identity')!
export function previous(lens:Lens,picks:readonly number[]){
  if(!picks.length)return opening(lens)
  const station=visits(lens)[picks.length-1]
  const n=picks.at(-1)!
  const transition={tea:'现在，把这个约定放到一匣书上。',letter:'这回，要不要让另一家也用上它？',terrace:'这回，想想陌生人能否找回来。'}
  return '上一站，你选了“'+chapters[station].actions[n]+'”。'+transition[visits(lens)[picks.length]]
}
export function address(work:Bound){
  return visits(work.lens!).map((id,i)=>chapters[id].choice[work.picks[i]]).join('')
}
export function finding(lens:Lens,personal:boolean){
  if(!personal)return '选择没有标准答案。看记载时，先辨认叙述者。'
  return ({
    succession:'把保管、交流与整理分开以后，你还希望由一个人接下所有事吗？',
    effort:'哪些看似平常的动作，值得让下一代看见？',
    practice:'传下去的是一件成品，还是别人也能学会的做法？',
    gift:'如果只能留一条线索，后来人最需要哪一条？',
    freedom:'家人有不同打算，还可以一起做哪件小事？'
  })[lens]
}
