// An interpretive tabletop exercise. The three guests, the number and
// order of scoops, the coloured glazes and the units are game conventions.
export const seats=['家人','过客','自己'] as const
export type Seat=0|1|2
export type Draw=readonly Seat[]
export const positions=['左','中','右'] as const
export const foam=[3,1,2,2,1,3] as const
export type TableFrame={order:Draw; focus:Seat|null; offer:Seat|null}
export const isSeat=(v:unknown):v is Seat=>v===0||v===1||v===2
export function portion(draw:Draw,seat:Seat){
  let flower=0,water=0
  for(let i=0;i<draw.length;i++)if(draw[i]===seat){
    water++;flower+=foam[i]
  }
  return {water,flower}
}
export const ready=(draw:Draw)=>draw.length===foam.length
export const even=(draw:Draw)=>ready(draw)&&seats.every((_,i)=>portion(draw,i as Seat).flower===4)
export function addScoop(draw:Draw,seat:Seat):Draw{
  return !isSeat(seat)||ready(draw)||portion(draw,seat).water===2?draw:[...draw,seat]
}
// Replay a small, closed set of actions for the diary. Counts and the
// reading of the result are derived afresh, never accepted from a save.
export function readDraw(input:unknown):Draw|undefined{
  if(!Array.isArray(input)||input.length!==foam.length)return
  let draw:Draw=[]
  for(const seat of input){
    if(!isSeat(seat))return
    draw=addScoop(draw,seat)
  }
  return ready(draw)?draw:undefined
}
export const mixLine=(draw:Draw)=>seats.map((_,i)=>portion(draw,i as Seat).flower).join(' · ')
export const reflection=[
  '留给家人的那一盏，想和谁慢慢喝完？',
  '如果只同路一小段，你会问这位过客什么？',
  '平常忙着照顾别人，你会给自己留一盏热茶吗？'
] as const

export type TeaNote={order:Draw;guest:Seat}
export type TeaStatus='saved'|'session'|'changed'|'invalid'
export type TeaBook={
  current:()=>TeaNote|undefined
  write:(note:TeaNote,expected:string)=>TeaStatus
  local:()=>boolean
}
export const teaKey=(note?:TeaNote)=>note?note.order.join('')+'/'+note.guest:''
export function readNote(value:unknown):TeaNote|undefined{
  if(!value||typeof value!=='object'||Array.isArray(value))return
  const raw=value as Record<string,unknown>
  const order=readDraw(raw.order)
  if(order&&isSeat(raw.guest))return {order,guest:raw.guest}
}
export const servingLine=(note:TeaNote)=>'先给'+seats[note.guest]+' · '+(even(note.order)?'汤花匀':'汤花各异')
