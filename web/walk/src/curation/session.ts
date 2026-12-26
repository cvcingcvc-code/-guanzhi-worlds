import {type Sheet,type Stop,target} from './schema'
import {distance,type Landmark,type Land,type Point} from '../places'
import {direct} from '../navigation'

export type Side='a'|'b'
export const ordered=(s:Stop)=>s.task==='order'||s.task==='reverse'
export function outcome(s:Stop,a:Side){
  return s.task==='open'||a===(s.task==='first'||s.task==='order'?'a':'b')
}
type Answer={first:Side;paper:boolean}

export class Itinerary{
  readonly answers:Answer[]=[]
  readonly pins:Landmark[]
  picked?:Side
  trial?:Side
  constructor(readonly sheet:Sheet){this.pins=sheet.stops.map(s=>target(s.spot))}
  get index(){return Math.min(this.total-1,this.answers.length)}
  get total(){return this.pins.length}
  get done(){return this.total===this.answers.length}
  get current(){return this.sheet.stops[this.index]}
  get pin(){return this.pins[this.index]}
  get order(){return ordered(this.current)}
  get valid(){return this.trial!==undefined&&outcome(this.current,this.trial)}
  reached(w:Point&{land:Land;route:Point[]}){
    return !this.done&&!w.route.length&&w.land===this.pin.land&&
      distance(w,this.pin.pos)<=this.pin.reach&&direct(w.land,w,this.pin.pos)
  }
  select(a:Side){
    if(this.done||this.trial||this.picked===a)return
    if(this.order&&!this.picked){this.picked=a;return}
    this.trial=this.picked??a
  }
  retry(){this.picked=this.trial=undefined}
  record(paper:boolean){
    if(this.done||!this.trial||!this.valid)return false
    this.answers.push({first:this.trial,paper})
    this.retry()
    return true
  }
  reset(){this.answers.length=0;this.retry()}
}
