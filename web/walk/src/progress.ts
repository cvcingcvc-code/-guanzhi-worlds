import {type Land,landmarks,findPin} from './places'
import {type Pose} from './navigation'
import {type Pier} from './boat'
import {isLine} from './verse'
import {isLabour,type Labour} from './canal-note'
import {isHearing,type Hearing} from './bridge-note'
import {isPlacement} from './rice-place'
import {readNote,teaKey,type TeaNote,type TeaStatus} from './tea-table'
import {isStudy,type Study} from './practice'

import {isReach,type Reach} from './echo-bank'

type Save={labour?:Labour;hearing?:Hearing;meal?:number;reach?:Reach;tea?:TeaNote;land:Land; pier:Pier; found:string[]; studied:Study[]; verse?:string; saved:Partial<Record<Land,Pose>>; epoch?:string}
export const journalKey='guanzhi.walk.v1'
const blank=():Save=>({land:'river',pier:'boat',found:[],studied:[],saved:{}})

function unpack(raw:string|null):Save{
  const data=blank()
  if(raw===null)return data
  const info=JSON.parse(raw)
  if(!info||typeof info!=='object'||Array.isArray(info))throw Error('Unrecognised journal')
  if(isReach(info.reach))data.reach=info.reach
  if(info.land==='snow')data.land='snow'
  if(info.pier==='canal')data.pier='canal'
  if(typeof info.epoch==='string'&&/^[a-z0-9-]{1,64}$/.test(info.epoch))data.epoch=info.epoch
  if(Array.isArray(info.found)){
    const ids:string[]=info.found.filter((v:unknown)=>typeof v==='string'&&findPin(v))
    data.found=Array.from(new Set(ids))
  }
  if(data.found.includes('canal')&&isLabour(info.labour))data.labour=info.labour
  if(data.found.includes('law')&&isHearing(info.hearing))data.hearing=info.hearing
  if(data.found.includes('rice')&&isPlacement(info.meal))data.meal=info.meal
  if(Array.isArray(info.studied)){
    data.studied=data.found.filter(isStudy).filter(id=>info.studied.includes(id)&&(id!=='catkin'||isLine(info.verse)))
    if(data.studied.includes('catkin'))data.verse=info.verse
    if(data.studied.includes('tea')){
      const tea=readNote(info.tea)
      if(tea)data.tea=tea
    }
  }
  for(const key of ['river','snow'] as const){
    const p=info?.saved?.[key]
    if(!p||![p.x,p.z,p.yaw,p.face,p.pitch].every(Number.isFinite))continue
    const {x,z,yaw,face,pitch}=p
    data.saved[key]={x,z,yaw,face,pitch,eyes:p.eyes===true,framed:p.framed===true}
  }
  return data
}

/** A tab only owns its own movement. Older pages may add new discoveries to
 * this edition, never remove another page's stamps or undo an explicit reset. */
export class Progress {
  data:Save=blank()
  local=true
  damaged=false
  private previous:string|null=null
  private lastPose=''
  private otherPage=false
  constructor(readonly temporary=false){
    if(temporary)return
    try{
      this.previous=localStorage.getItem(journalKey)??null
      try{this.data=unpack(this.previous)}
      catch{this.local=false;this.damaged=true;return}
      this.commit()
    }catch{this.local=false}
  }
  private commit(){
    if(this.temporary||this.damaged)return
    try{
      const raw=JSON.stringify(this.data)
      if(raw===this.previous)return
      localStorage.setItem(journalKey,raw)
      this.previous=raw;this.local=true
    }catch{this.local=false}
  }
  sync(){
    if(this.temporary)return
    let raw
    try{raw=localStorage.getItem(journalKey)??null}
    catch{this.local=false;return}
    if(raw===this.previous)return
    let disk:Save
    try{disk=unpack(raw)}
    catch{this.local=false;this.damaged=true;return}
    const mine=this.data
    const reset=raw===null||mine.epoch!==disk.epoch
    this.previous=raw;this.damaged=false;this.local=true
    this.data=disk
    this.otherPage=true
    if(reset){this.lastPose='';return 'reset'}
    // The most recently saved line and position win. A checkpoint in the
    // other world still belongs to its original traveller.
    const found=Array.from(new Set([...disk.found,...mine.found]))
    const studied=Array.from(new Set([...disk.studied,...mine.studied]))
    const added=found.length!==disk.found.length||studied.length!==disk.studied.length
    disk.found=found;disk.studied=studied
    disk.verse??=mine.verse
    disk.tea??=mine.tea
    disk.meal??=mine.meal
    disk.hearing??=mine.hearing
    disk.labour??=mine.labour
    for(const land of ['river','snow'] as const)disk.saved[land]??=mine.saved[land]
    if(added)this.commit()
    if(mine.labour!==disk.labour||mine.hearing!==disk.hearing||mine.meal!==disk.meal||teaKey(mine.tea)!==teaKey(disk.tea)||mine.reach!==disk.reach||mine.pier!==disk.pier||mine.verse!==disk.verse||mine.found.length!==found.length||
      mine.studied.length!==studied.length)return 'collection'
    return 'location'
  }
  save(){if(this.sync()!=='reset')this.commit()}
  checkpoint(land:Land,pose:Pose,passive=false){
    if(this.sync()==='reset'||passive&&this.otherPage)return
    const sample=land+JSON.stringify(pose)
    if(this.lastPose===sample)return
    this.otherPage=false
    this.lastPose=sample
    this.data.land=land;this.data.saved[land]=pose;this.commit()
  }
  setPier(pier:Pier){
    if(this.sync()==='reset'||this.data.pier===pier)return
    this.data.pier=pier;this.commit()
  }
  // Write only on an explicit request. A table opened before a reset or
  // a different choice in a second tab cannot silently replace that entry.
  keepTea(input:TeaNote,expected:string,epoch:string|undefined):TeaStatus{
    const note=readNote(input)
    if(this.sync()==='reset'||this.data.epoch!==epoch||!note||!this.data.studied.includes('tea'))return 'invalid'
    const prior=teaKey(this.data.tea)
    if(prior!==expected&&prior!==teaKey(note))return 'changed'
    this.data.tea=note
    this.commit()
    return this.local&&!this.temporary?'saved':'session'
  }
  keepLabour(code:Labour,expected:Labour|undefined,epoch:string|undefined):TeaStatus{
    if(this.sync()==='reset'||epoch!==this.data.epoch||!this.has('canal')||!isLabour(code))return 'invalid'
    if(this.data.labour!==expected&&this.data.labour!==code)return 'changed'
    this.data.labour=code
    this.commit()
    return this.local&&!this.temporary?'saved':'session'
  }
  keepHearing(code:Hearing,expected:Hearing|undefined,epoch:string|undefined):TeaStatus{
    if(this.sync()==='reset'||epoch!==this.data.epoch||!this.has('law')||!isHearing(code))return 'invalid'
    if(this.data.hearing!==expected&&this.data.hearing!==code)return 'changed'
    this.data.hearing=code
    this.commit()
    return this.local&&!this.temporary?'saved':'session'
  }
  // Retain one normalized place on the table. Never accept a caption,
  // pixels, a point on the map or an instruction from the journal.
  keepMeal(u:number,expected:number|undefined,epoch:string|undefined):TeaStatus{
    if(this.sync()==='reset'||epoch!==this.data.epoch||!this.has('rice')||!isPlacement(u))return 'invalid'
    if(this.data.meal!==expected&&this.data.meal!==u)return 'changed'
    this.data.meal=u
    this.commit()
    return this.local&&!this.temporary?'saved':'session'
  }
  keepSound(reach:Reach){
    if(this.sync()==='reset'||!isReach(reach))return false
    this.data.reach=reach
    this.commit()
    return true
  }
  has(id:string){return this.data.found.includes(id)}
  award(id:string){
    if(this.sync()==='reset'||!findPin(id)||this.has(id))return false
    this.data.found.push(id);this.commit();return true
  }
  completeStudy(id:Study,verse?:string){
    if(this.sync()==='reset'||!this.has(id)||id==='catkin'&&!isLine(verse))return false
    if(id==='catkin')this.data.verse=verse
    if(this.data.studied.includes(id)){if(id==='catkin')this.commit();return false}
    this.data.studied.push(id);this.commit();return true
  }
  next(land:Land,from?:string){
    const list=landmarks[land],start=list.findIndex(pin=>pin.id===from)+1
    return [...list.slice(start),...list.slice(0,start)].find(pin=>!this.has(pin.id))
  }
  total(land:Land){return landmarks[land].filter(p=>this.has(p.id)).length}
  clear(){
    this.damaged=false;this.lastPose='';this.otherPage=false
    this.data={...blank(),epoch:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
    this.commit()
  }
}

// Read-only guard for a deferred image write. An old tab cannot recreate
// a snapshot after another tab has reset the journal or changed its order.
export function matchesPrint(land:Land,epoch:string|undefined,ids:string){
  try{
    const disk=unpack(localStorage.getItem(journalKey))
    return disk.epoch===epoch&&disk.found.filter(id=>findPin(id)?.land===land).join('/')===ids
  }catch{return false}
}
