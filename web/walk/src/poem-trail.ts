// Public reading prompts for the poem journey. A prompt can be chosen by
// anyone. No original question, role or personal history accompanies it.
import type {Reach} from './echo-bank'
export const trails={
  step:{
    name:'再出发',prompt:'下一步，从哪走起？',
    stops:['看门前灯火，自己定下一步。','先听船边，再把目光推向桥外。','看雪落下，风起时再看一次。'],
    reflection:'下一次启程，你想留下什么，又想带走什么？',
    ideas:['我想换一种走法','先停一晚再打算','这一路没有白走','仍想叩这扇门'],
    bell:'先从船边听起，试试把钟声留在更远的地方。',
    start:'从船边听向桥外，也可自己选。',first:'bow',next:'far',
    write:'从眼前的一步写起。什么会随你再出发？',
    last:'隔一阵子读这句诗，你还想从同一步出发吗？'
  },
  distance:{
    name:'何为抵达',prompt:'走到哪儿才算到了？',
    stops:['沿水寻灯，在门前做个决定。','从桥外听起，钟声到了哪里？','留意盐与飞絮，哪一个走得远？'],
    reflection:'如果这一夜只留下一个画面，你想记住哪里？',
    ideas:['我想记住过桥时','能见上一面才好','门前就是此行终点','还是想看沿岸的雪'],
    bell:'试从桥外听到船边。声音落在哪一处，你才觉得它到了？',
    start:'从桥外听回船边，也可自己选。',first:'far',next:'bow',
    write:'你会把雪写在它出发的地方，还是落下的地方？',
    last:'回看自己题的这一句，有没有写到当初心里的终点？'
  }
} as const
export type Trail=keyof typeof trails
export function isTrail(key:unknown):key is Trail{
  return typeof key==='string'&&Object.hasOwn(trails,key)
}
export function comparison(from:Reach,to:Reach){
  const index={far:0,crossing:1,bow:2}
  return index[from]<index[to]?'钟声由远到近':'钟声由近及远'
}
