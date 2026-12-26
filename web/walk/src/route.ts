import {type PassageNote,type Turn,type Wake,type Memory,isTurn,isThought,memory,parseNote} from './night'
import {isLine} from './verse'
import type {Progress} from './progress'

export const routeId='snow-bell'
export const routeTitle='一场雪，一声钟，一句自己的诗'
export const stops=['boat','bell','catkin'] as const
export type Hearing='sound'|'silent'
const stages=['boat','board','bell','catkin','verse','finished'] as const
export type Stage=typeof stages[number]
type Log={phase?:Stage;paused?:boolean;heard?:Hearing;verse?:string;lines:string[];night?:PassageNote;echo?:Memory;imprints?:(Memory&{verse:string})[]}
export const journeyKey='guanzhi.walk.snow-bell.v1'

/** A stamp records a single reading. The curated route needs a second, independent
 * record. Past readings, a journal review or an unrelated photograph never skip a stop. */
export class SnowBell {
  private state:Log={lines:[]}
  local=true
  private previous?:string|null
  private epoch?:string
  damaged=false
  constructor(private progress:Progress){this.sync()}
  sync(){
    this.progress.sync()
    let value
    try{value=localStorage.getItem(journeyKey)??null}
    catch{this.local=false;return false}
    const progress=this.progress
    if(this.previous===value&&this.epoch===progress.data.epoch)return false
    const changed=this.previous!==undefined
    const earlier=this.epoch===progress.data.epoch?this.state.lines:[]
    this.previous=value
    this.epoch=progress.data.epoch
    this.local=progress.local
    this.damaged=false
    this.state={lines:[]}
    try{
      if(value===null)return changed
      const raw=JSON.parse(value)
      if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Unrecognised route')
      if(raw.epoch===this.epoch){
        const lines:string[]=Array.isArray(raw.lines)?raw.lines.filter(isLine):[]
        if(progress.data.studied.includes('catkin')&&stops.every(id=>progress.has(id)))
          this.state.lines=Array.from(new Set([...lines,...earlier]))
        if(Array.isArray(raw.imprints))this.state.imprints=raw.imprints.flatMap((row:unknown)=>{
          const echo=memory(row),verse=(row as {verse?:string})?.verse
          return echo&&verse&&this.state.lines.includes(verse)?[{...echo,verse}]:[]
        }).slice(0,this.state.lines.length)
        const pos=stages.indexOf(raw.phase)
        if(pos<0)return changed
        if(pos>=1&&!progress.has('boat'))return changed
        const heard=raw.heard==='silent'||raw.heard==='sound'?raw.heard:undefined
        if(pos>=3&&(!heard||!progress.has('bell')))return changed
        if(pos>=4&&!progress.has('catkin'))return changed
        if(pos===5&&!this.state.lines.includes(raw.verse))return changed
        this.state.phase=stages[pos]
        if(pos===0){
          this.state.night=parseNote(raw.night)
          if(this.state.night?.stage==='read'&&!progress.has('boat'))this.state.night.stage='chosen'
        }else if(pos>=2)this.state.echo=memory(raw.echo)
        this.state.paused=raw.paused===true
        if(pos>=2)this.state.heard=heard
        if(pos===5)this.state.verse=raw.verse
        if(earlier.some(line=>!lines.includes(line))&&this.state.lines.length)this.save()
      }
    }catch{this.local=false;this.damaged=true}
    return changed
  }
  get phase(){return this.state.phase}
  get night(){return this.state.night}
  get echo(){return this.state.echo}
  impression(verse:string){return this.state.imprints?.find(row=>row.verse===verse)}
  embark(paper:boolean){
    this.sync()
    if(this.night||this.phase&&this.phase!=='boat'&&this.phase!=='finished')return false
    this.start()
    this.state.night={stage:'casting',paper}
    return this.save()
  }
  launch(){
    this.sync()
    if(!this.active||this.night?.stage!=='casting')return false
    this.night.stage='sailing'
    return this.save()
  }
  anchor(wake:Wake){
    this.sync()
    if(!this.active||this.night?.stage!=='sailing')return false
    this.night.wake=wake
    return this.save()
  }
  alight(){
    this.sync()
    if(!this.active||this.night?.stage!=='sailing')return false
    this.state.night={stage:'ashore',paper:this.night.paper}
    return this.save()
  }
  choose(turn:Turn){
    this.sync()
    if(!this.active||this.night?.stage!=='ashore'||!isTurn(turn))return false
    this.night.turn=turn;this.night.stage='chosen'
    return this.save()
  }
  compare(){
    this.sync()
    if(!this.active||!this.night?.turn||this.night.stage!=='chosen'||!this.progress.has('boat'))return false
    this.night.stage='read'
    return this.save()
  }
  reconsider(){
    this.sync()
    if(!this.active||!this.night?.turn)return false
    this.state.night={stage:'ashore',paper:this.night.paper}
    return this.save()
  }
  reflect(thought:string){
    this.sync()
    if(!this.active||!this.night?.turn||this.night.stage!=='read'||!isThought(thought)||!this.progress.has('boat'))return false
    this.state.echo={turn:this.night.turn,paper:this.night.paper,thought:thought.trim()}
    delete this.state.night
    this.state.phase='bell'
    return this.save()
  }
  get hearing(){return this.state.heard}
  get verse(){return this.state.verse}
  get lines():readonly string[]{return this.state.lines}
  get paused(){return !!this.state.paused}
  get active(){return !!this.phase&&this.phase!=='finished'&&!this.paused}
  get target(){
    if(!this.active)return
    return this.phase==='board'?'boat':this.phase==='verse'?'catkin':this.phase
  }
  get index(){
    return this.phase==='finished'?3:this.phase==='verse'||this.phase==='catkin'?2:this.phase==='bell'?1:0
  }
  private save(){
    if(this.damaged||this.progress.damaged){this.local=false;return true}
    try{
      const value=JSON.stringify({...this.state,epoch:this.epoch})
      localStorage.setItem(journeyKey,value)
      this.previous=value;this.local=this.progress.local
    }
    catch{this.local=false}
    return true
  }
  clear(){
    this.state={lines:[]}
    this.epoch=this.progress.data.epoch;this.damaged=false;this.previous=null
    try{localStorage.removeItem(journeyKey);this.local=this.progress.local}catch{this.local=false}
  }
  start(){
    this.sync()
    if(!this.phase||this.phase==='finished')this.state={phase:'boat',lines:this.state.lines,imprints:this.state.imprints}
    this.state.paused=false
    this.save()
  }
  pause(){
    this.sync()
    if(!this.active)return
    this.state.paused=true
    this.save()
  }
  board(pier:string){
    this.sync()
    if(!this.active||this.phase!=='board'||pier!=='boat')return false
    this.state.phase='bell'
    return this.save()
  }
  listen(method:Hearing,atBridge:boolean){
    this.sync()
    if(!this.active||this.phase!=='bell'||!atBridge)return false
    this.state.heard=method
    return this.save()
  }
  read(id:string,choice:number,atBridge:boolean){
    this.sync()
    if(!this.active||id!==this.phase||!this.progress.has(id)||!(choice===0||choice===1))return false
    if(this.phase==='boat'){
      if(this.night)return false
      this.state.phase='board'
      delete this.state.night
    }
    else if(this.phase==='bell'&&atBridge&&this.hearing)this.state.phase='catkin'
    else if(this.phase==='catkin')this.state.phase='verse'
    else return false
    return this.save()
  }
  finish(verse:string,revision=false){
    this.sync()
    const eligible=this.active&&this.phase==='verse'||revision&&this.phase==='finished'
    if(!eligible||!isLine(verse)||this.progress.data.verse!==verse||
      !this.progress.data.studied.includes('catkin'))return false
    this.state.phase='finished'
    this.state.verse=verse
    const previous=this.state.imprints?.filter(e=>e.verse!==verse)||[]
    this.state.imprints=this.echo?[{...this.echo,verse},...previous]:previous
    this.state.lines=[verse,...this.state.lines.filter(id=>id!==verse)]
    return this.save()
  }
}
