import {isThought} from './night'
import type {Progress} from './progress'
import type {Lens} from './guide/signals'

// A short authored journey has its own notebook. Visiting a story in free
// play must never tick off a situated action, even at exactly the same pin.
export const recording={id:'history',title:'如果由你来记录历史',stops:['drum','letter','terrace'],options:[3,3,3]} as const
export const familyOrders={
  succession:['tea','letter','terrace'],effort:['terrace','tea','letter'],
  practice:['letter','terrace','tea'],gift:['letter','tea','terrace'],freedom:['tea','terrace','letter']
} as const satisfies Record<Lens,readonly string[]>
export const isLens=(value:unknown):value is Lens=>typeof value==='string'&&Object.hasOwn(familyOrders,value)
export const heritage={id:'family',title:'一个家族，究竟应该传承什么',stops:familyOrders.succession,options:[3,3,3],orders:familyOrders} as const
export type PathSpec={id:string;title:string;stops:readonly string[];options:readonly number[];orders?:typeof familyOrders}
export type Bound={picks:number[];paper:boolean;line:string;lens?:Lens}
type Draft=Omit<Bound,'line'>&{pending?:number}
type Store={draft?:Draft;works:Bound[]}
const valid=(n:unknown,count:number):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<count

export function unpackPath(raw:string|null,epoch:string|undefined,spec:PathSpec):Store{
  const empty:Store={works:[]}
  if(!raw)return empty
  const value=JSON.parse(raw)
  if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==1||!Array.isArray(value.works))throw Error('Unrecognised trail journal')
  if(value.epoch!==epoch)return empty
  const {options}=spec
  const parsed=(v:Draft)=>{
    if(!v||typeof v!=='object'||!Array.isArray(v.picks)||v.picks.length>options.length||
      typeof v.paper!=='boolean'||!v.picks.every((pick,i)=>valid(pick,options[i])))throw Error('Invalid trail decisions')
    if(spec.orders?!isLens(v.lens):v.lens!==undefined)throw Error('Invalid journey view')
    return {picks:[...v.picks],paper:v.paper,...(v.lens?{lens:v.lens}:{})}
  }
  const works=value.works.map((w:Bound)=>{
    const part=parsed(w)
    if(!isThought(w.line)||part.picks.length!==options.length)throw Error('Invalid trail edition')
    return {...part,line:w.line}
  })
  if(value.draft===undefined)return {works}
  const draft:Draft=parsed(value.draft)
  const pending=value.draft.pending
  if(pending!==undefined){
    if(!valid(pending,options[draft.picks.length]))throw Error('Invalid pending choice')
    draft.pending=pending
  }
  return {works,draft}
}

export class PathMemory{
  private data:Store={works:[]}
  private previous:string|null|undefined
  private epoch?:string
  readonly key:string
  local=true
  damaged=false
  active=false
  constructor(readonly spec:PathSpec,private book:Progress){
    this.key='guanzhi.walk.paths.'+spec.id+'.v1'
    this.sync()
  }
  get draft(){return this.data.draft}
  get works():readonly Bound[]{return this.data.works}
  get index(){return this.draft?.picks.length??0}
  get pending(){return this.draft?.pending}
  get complete(){return this.index===this.spec.stops.length}
  get stops(){return this.draft?.lens&&this.spec.orders?this.spec.orders[this.draft.lens]:this.spec.stops}
  get pin(){return this.draft&&this.stops[this.index]}
  sync(){
    if(this.book.temporary)return false
    this.book.sync()
    const epoch=this.book.data.epoch,changed=this.epoch!==epoch
    let raw:string|null
    try{raw=localStorage.getItem(this.key)}
    catch{
      this.local=false
      if(changed){this.epoch=epoch;this.data={works:[]};this.active=false}
      return changed
    }
    if(!changed&&raw===this.previous)return false
    const invalidate=this.previous!==undefined||changed
    this.previous=raw;this.epoch=epoch;this.active=false
    this.local=this.book.local;this.damaged=false
    try{this.data=unpackPath(raw,epoch,this.spec)}
    catch{this.local=false;this.damaged=true;this.data={works:[]}}
    return invalidate
  }
  private save(){
    if(this.book.temporary)return
    if(this.damaged||!this.book.local){this.local=false;return}
    try{
      const raw=JSON.stringify({...this.data,version:1,epoch:this.epoch})
      localStorage.setItem(this.key,raw)
      this.previous=raw;this.local=true
    }catch{this.local=false}
  }
  resume(paper:boolean,lens?:Lens,restart=false){
    if(this.sync()||this.spec.orders&&(!isLens(lens)&&(!this.draft||restart))||!this.spec.orders&&lens!==undefined)return false
    if(this.draft&&lens&&this.draft.lens!==lens&&!restart)return false
    if(!this.draft||restart)this.data.draft={picks:[],paper,...(lens?{lens}:{})}
    this.active=true;this.save();return true
  }
  pause(){this.active=false}
  seal(index:number,pick:number,paper:boolean){
    if(this.sync()||!this.active||!this.draft||this.index!==index||this.pending!==undefined||
      !valid(pick,this.spec.options[index]))return false
    this.draft.paper||=paper
    this.draft.pending=pick
    this.save();return true
  }
  reconsider(index:number){
    if(this.sync()||!this.active||!this.draft||this.index!==index||this.pending===undefined)return false
    delete this.draft.pending
    this.save();return true
  }
  accept(index:number){
    if(this.sync()||!this.active||!this.draft||this.index!==index||this.pending===undefined)return false
    this.draft.picks.push(this.pending)
    delete this.draft.pending
    this.save();return true
  }
  finish(line:string){
    if(this.sync()||!this.active||!this.draft||!this.complete||!isThought(line))return false
    const work:Bound={...this.draft,line}
    const key=JSON.stringify(work)
    this.data.works=[work,...this.data.works.filter(w=>JSON.stringify(w)!==key)]
    delete this.data.draft
    this.active=false;this.save();return true
  }
  clear(){
    this.data={works:[]};this.active=false;this.epoch=this.book.data.epoch
    this.previous=null;this.damaged=false
    if(this.book.temporary)return
    try{localStorage.removeItem(this.key);this.local=this.book.local}catch{this.local=false}
  }
}
