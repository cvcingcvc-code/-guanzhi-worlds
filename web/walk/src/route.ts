import {isLine} from './verse'
import type {Progress} from './progress'

export const routeId='snow-bell'
export const routeTitle='一场雪，一声钟，一句自己的诗'
export const stops=['boat','bell','catkin'] as const
export type Hearing='sound'|'silent'
const stages=['boat','board','bell','catkin','verse','finished'] as const
export type Stage=typeof stages[number]
type Log={phase?:Stage;paused?:boolean;heard?:Hearing;verse?:string;lines:string[]}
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
        const pos=stages.indexOf(raw.phase)
        if(pos<0)return changed
        if(pos>=1&&!progress.has('boat'))return changed
        const heard=raw.heard==='silent'||raw.heard==='sound'?raw.heard:undefined
        if(pos>=3&&(!heard||!progress.has('bell')))return changed
        if(pos>=4&&!progress.has('catkin'))return changed
        if(pos===5&&!this.state.lines.includes(raw.verse))return changed
        this.state.phase=stages[pos]
        this.state.paused=raw.paused===true
        if(pos>=2)this.state.heard=heard
        if(pos===5)this.state.verse=raw.verse
        if(earlier.some(line=>!lines.includes(line))&&this.state.lines.length)this.save()
      }
    }catch{this.local=false;this.damaged=true}
    return changed
  }
  get phase(){return this.state.phase}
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
    if(!this.phase||this.phase==='finished')this.state={phase:'boat',lines:this.state.lines}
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
    if(this.phase==='boat')this.state.phase='board'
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
    return this.save()
  }
}
