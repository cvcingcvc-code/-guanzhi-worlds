/** Stable phrase keys preserve the player's own choices on re-opening a
 * journal. The words are contemporary. Only closed sets can be combined. */
import {responses,type Turn} from './night'
import {reachText,type Reach} from './echo-bank'
import type {Trail} from './poem-trail'

export const beginnings=['千片梨花','一群白蝶','满天碎玉']
export const endings=['绕灯飞','落满阶','过朱门']
const original={id:'line',beginnings,endings,origin:''}
export type JourneyWords={trail:Trail;turn?:Turn;reach?:Reach}
const turns:Turn[]=['knock','wait','return','roam']
const reaches:Reach[]=['far','crossing','bow']
const snow=['满江飞雪','门前飞雪','灯下微雪','篷边细雪','岸边轻雪']
const sounds=['过长桥','随钟来','落清波','入舟中']
const directions={
  step:{id:'s',images:['一痕新月','两岸灯花'],movement:['伴归舟','照来程']},
  distance:{id:'d',images:['疏疏星影','数点渔灯'],movement:['也成诗','到谁家']}
}
function choices(trail:Trail,turn:number,sound:number){
  const task=directions[trail]
  const origin=[turn?responses[turns[turn-1]].name:'行舟',sound?reachText[reaches[sound-1]].tag+'听钟':'过桥'].join('和')
  return {origin,id:'path'+task.id+turn+sound,beginnings:[snow[turn],...task.images],endings:[sounds[sound],...task.movement]}
}
const legacy=/^line[0-2][0-2]$/
const custom=/^path[sd][0-4][0-3][0-2][0-2]$/
export const isPair=(key:unknown):key is string=>typeof key==='string'&&(legacy.test(key)||custom.test(key))
export function palette(trip?:JourneyWords,verse?:string){
  if(trip)return choices(trip.trail,trip.turn?1+turns.indexOf(trip.turn):0,trip.reach?1+reaches.indexOf(trip.reach):0)
  if(verse&&custom.test(verse))return choices(verse[4]==='s'?'step':'distance',+verse[5],+verse[6])
  return original
}
export const isInk=(key:unknown):key is string=>typeof key==='string'&&/^ink:[\p{Unified_Ideograph}〇]{5}(?:[\p{Unified_Ideograph}〇]{2})?$/u.test(key)
export const isLine=(key:unknown):key is string=>isPair(key)||isInk(key)
export function line(key:unknown){
  if(isInk(key))return key.slice(4)
  if(!isPair(key))return ''
  const words=palette(undefined,key)
  return words.beginnings[+key.slice(-2,-1)]+words.endings[+key.slice(-1)]
}
export const authorship='玩家选配 · 当代拟句'
export const creditFor=(key:string)=>isInk(key)?'玩家自题 · 当代拟句':authorship
