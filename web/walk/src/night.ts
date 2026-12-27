import {type Landmark,clamp,distance} from './places'
import {Skiff,docks} from './boat'

// An invented doorway on the existing east bank, never a map of Shan or
// a reconstruction of Dai's house. Match river.ts, row i = -3, bay 2.
export const doorstep=3.38-3*5.97-5.938*.24
export const threshold:Landmark={
  id:'lamplight',land:'river',name:'门前灯火',hint:'夜访借景',token:'灯',
  pos:{x:7.67,z:doorstep-.997},marker:{x:9.04,z:doorstep-.998},height:2.88,reach:.98
}
export const responses={
  knock:{name:'叩门',detail:'让朋友知道我来过',after:'门环轻响。门里没有回答，这一声已经传了进去。',bell:'门环声短，桥下的钟声又能传多远？'},
  wait:{name:'静候',detail:'留一点时间给对方',after:'灯光明灭。窗纸又暖了一层，门仍关着。',bell:'刚才在门外等候。现在，等一声钟来到船边。'},
  return:{name:'回船',detail:'就走到这里',after:'你转过身，船还在原处。再走几步便能重新掌橹。',bell:'你选择回船。在桥下停一停，听一听归途。'},
  roam:{name:'赏景',detail:'去岸边看看雪中的桥',after:'离开灯火，回望来时的桥。雪落进水里，化得真快。',bell:'看过沿途的雪，这一次，听一段看不见的距离。'}
} as const
export type Turn=keyof typeof responses
export const isTurn=(v:unknown):v is Turn=>typeof v==='string'&&Object.hasOwn(responses,v)
export const thoughts=['路上已有所得','我仍想见到那个人','也许下次再去','我想先留个问号']
export const isThought=(v:unknown):v is string=>typeof v==='string'&&Array.from(v).length<=24&&/^[\p{L}\p{N}，。？！、…“”‘’《》 ·,.!?-]+$/u.test(v)&&!!v.trim()
// How the player used the metal ring, never an assertion about the text.
export const taps={
  light:{label:'轻叩一声',after:'门环轻轻落下。门里仍是静的。',echo:'门前那一声很轻。你希望钟声也留在近处吗？'},
  full:{label:'高提再叩',after:'门环落下，一声清响。门里没有回答。',echo:'门前的声音传进了屋。你想让这一声钟传到哪里？'}
} as const
export type Tap=keyof typeof taps
export function hand(turn:Turn,paper:boolean,tap:unknown):{tap?:Tap}{
  return turn==='knock'&&!paper&&(tap==='light'||tap==='full')?{tap}:{}
}
export type Memory={turn:Turn;thought:string;paper:boolean;tap?:Tap}
export type Wake={z:number;drift:number;yaw:number;pitch:number;way:1|-1;eyes:boolean}
export type PassageNote={stage:'casting'|'sailing'|'ashore'|'chosen'|'read';paper:boolean;turn?:Turn;wake?:Wake;tap?:Tap}
export function memory(value:unknown):Memory|undefined{
  const o=value as Partial<Memory>|undefined
  if(o&&isTurn(o.turn)&&isThought(o.thought))return {turn:o.turn,thought:o.thought,paper:o.paper===true,...hand(o.turn,o.paper!==false,o.tap)}
}
export function parseNote(value:unknown):PassageNote|undefined{
  const o=value as Partial<PassageNote>|undefined
  if(!o||typeof o!=='object')return
  const paper=o.paper===true
  const stage=o.stage
  if(stage==='casting'||stage==='ashore')return {stage,paper}
  if((stage==='read'||stage==='chosen')&&isTurn(o.turn))return {stage,paper,turn:o.turn,...hand(o.turn,o.paper!==false,o.tap)}
  if(stage!=='sailing')return
  const p=o.wake
  const result:PassageNote={stage,paper}
  if(p&&[p.z,p.drift,p.yaw,p.pitch].every(Number.isFinite)&&p.z<=docks.boat.z&&p.z>=docks.canal.z)
    result.wake={z:p.z,drift:clamp(p.drift,-2.175,2.175),yaw:clamp(p.yaw,-Math.PI,Math.PI),pitch:clamp(p.pitch,-.66,.74),way:p.way===-1?-1:1,eyes:p.eyes===true}
  return result
}
export const closeToLight=(point:{x:number;z:number})=>distance(point,threshold.pos)<=threshold.reach
export function recordWake(v:Skiff):Wake{
  return {z:v.z,drift:v.drifting,yaw:v.yaw,pitch:v.pitch,way:v.way,eyes:v.eyes}
}
export function driftwood(p?:Wake){
  const v=new Skiff('boat')
  if(p){
    v.z=p.z;v.landed=undefined
    v.drifting=p.drift;v.way=p.way
    v.eyes=p.eyes
    v.turn(p.yaw-v.yaw,p.pitch-v.pitch)
    v.update(0,0,0)
    v.looking=false
  }
  return v
}
