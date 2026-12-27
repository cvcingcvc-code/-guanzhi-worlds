import {hand,type Tap,type PassageNote,type Turn,type Wake,type Memory,isTurn,isThought,memory,parseNote} from './night'
import {isReach,type Reach} from './echo-bank'
import {isTrail,type Trail} from './poem-trail'
import {isLine} from './verse'
import type {Progress} from './progress'

export const routeId='snow-bell'
export const routeTitle='一场雪，一声钟，一句自己的诗'
export const stops=['boat','bell','catkin'] as const
export type Hearing='sound'|'silent'
const stages=['boat','board','bell','catkin','verse','finished'] as const
export type Stage=typeof stages[number]
type Reading={reach?:Reach;from?:Reach;trail?:Trail}
export type Edition=Reading&{verse:string;memory?:Memory}
function reading(row:Reading):Reading{
  const out:Reading={}
  if(isTrail(row.trail))out.trail=row.trail
  if(isReach(row.reach)){
    out.reach=row.reach
    if(out.trail&&isReach(row.from)&&row.from!==row.reach)out.from=row.from
  }
  return out
}
function editions(rows:unknown[],lines:readonly string[]):Edition[]{
  const available=new Set(lines),seen=new Set<string>(),bound=new Set<string>()
  const result:Edition[]=[]
  for(const raw of rows){
    if(!raw||typeof raw!=='object')continue
    const row=raw as Edition
    if(!available.has(row.verse))continue
    const echo=memory(row.memory)
    if(row.memory!==undefined&&!echo)continue
    const page:Edition=echo?{verse:row.verse,memory:echo}:{verse:row.verse}
    Object.assign(page,reading(row))
    const key=JSON.stringify(page)
    if(seen.has(key))continue
    seen.add(key);bound.add(row.verse)
    result.push(page)
  }
  for(const verse of lines)if(!bound.has(verse))result.push({verse})
  return result
}
type Log=Reading&{phase?:Stage;paused?:boolean;heard?:Hearing;verse?:string;lines:string[];night?:PassageNote;echo?:Memory;works?:Edition[]}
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
    if(this.progress.temporary)return false
    this.progress.sync()
    let value
    try{value=localStorage.getItem(journeyKey)??null}
    catch{this.local=false;return false}
    const progress=this.progress
    if(this.previous===value&&this.epoch===progress.data.epoch)return false
    const changed=this.previous!==undefined
    const earlier=this.epoch===progress.data.epoch?this.state.lines:[]
    const archive=this.epoch===progress.data.epoch?this.editions:[]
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
        // Read both older verse-only journals and the first snow-night
        // edition. One line may legitimately accompany several choices.
        const saved=Array.isArray(raw.works)?raw.works:Array.isArray(raw.imprints)?
          raw.imprints.map((row:{verse:string})=>({verse:row?.verse,memory:row})):[]
        this.state.works=editions([...saved,...archive],this.state.lines)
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
        if(isTrail(raw.trail))this.state.trail=raw.trail
        if(pos>=2&&heard)Object.assign(this.state,reading(raw))
        if(pos===5)this.state.verse=raw.verse
        if(earlier.some(line=>!lines.includes(line))&&this.state.lines.length)this.save()
      }
    }catch{this.local=false;this.damaged=true}
    return changed
  }
  get phase(){return this.state.phase}
  get night(){return this.state.night}
  get echo(){return this.state.echo}
  get editions():readonly Edition[]{return this.state.works||[]}
  impression(verse:string){return this.editions.find(row=>row.verse===verse)?.memory}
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
  choose(turn:Turn,tap?:Tap){
    this.sync()
    if(!this.active||this.night?.stage!=='ashore'||!isTurn(turn))return false
    const strike=hand(turn,this.night.paper,tap)
    if(tap!==undefined&&!strike.tap)return false
    this.state.night={stage:'chosen',paper:this.night.paper,turn,...strike}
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
    this.state.echo={turn:this.night.turn,paper:this.night.paper,thought:thought.trim(),...hand(this.night.turn,this.night.paper,this.night.tap)}
    delete this.state.night
    this.state.phase='bell'
    return this.save()
  }
  get trail(){return this.state.trail}
  get from(){return this.state.from}
  get reach(){return this.state.reach}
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
    if(this.progress.temporary)return true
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
    if(this.progress.temporary)return
    try{localStorage.removeItem(journeyKey);this.local=this.progress.local}catch{this.local=false}
  }
  start(trail?:Trail){
    this.sync()
    // Opening a different question in another tab cannot rewrite a trip.
    if(!this.phase||this.phase==='finished'){
      this.state={phase:'boat',lines:this.state.lines,works:this.state.works}
      if(isTrail(trail))this.state.trail=trail
    }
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
  listen(method:Hearing,atBridge:boolean,reach?:Reach,from?:Reach){
    this.sync()
    if(!this.active||this.phase!=='bell'||!atBridge||!['sound','silent'].includes(method))return false
    if(reach!==undefined){
      if(!isReach(reach)||from!==undefined&&(!isReach(from)||from===reach))return false
      this.state.reach=reach
      this.state.from=this.trail?from:undefined
    }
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
    this.state.lines=[verse,...this.state.lines.filter(id=>id!==verse)]
    this.state.works=editions([{verse,memory:this.echo,...reading(this.state)},...this.editions],this.state.lines)
    return this.save()
  }
}
