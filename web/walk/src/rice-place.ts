import {clamp} from './places'

// The low table, the two bowls and the distance between them are a
// contemporary invitation. There is no canonical position for the visitor.
export const places=['beside','between','apart'] as const
export type Setting=typeof places[number]
export function setting(u:number):Setting{return u<1/3?'beside':u>2/3?'apart':'between'}
export const centres:Record<Setting,number>={beside:.078,between:.5,apart:.922}
export const at=(u:number)=>-.214+.766*clamp(u,0,1)
export function slideTo(u:number,direction:number){
  return places[clamp(places.indexOf(setting(u))+direction,0,2)]
}
export function isPlacement(value:unknown):value is number{
  return typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1
}
export type Placement={u:number;rest?:Setting}
export type Rail={left:number;top:number;right:number}
export class SettingTable {
  u=.906
  touched=false
  rest?:Setting
  get which(){return setting(this.u)}
  move(target:number){
    if(this.rest||!Number.isFinite(target))return
    this.touched=true
    this.u=clamp(target,0,1)
  }
  leave(){
    if(!this.touched||this.rest)return
    this.rest=this.which
  }
  rethink(){this.rest=undefined}
  get frame():Placement{return {u:this.u,rest:this.rest}}
}
