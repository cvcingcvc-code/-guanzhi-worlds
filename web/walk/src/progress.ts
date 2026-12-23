import {type Land,landmarks,findPin} from './places'
import {type Pose} from './navigation'
import {type Pier} from './boat'
import {isLine} from './verse'
import {isStudy,type Study} from './practice'

type Save={land:Land; pier:Pier; found:string[]; studied:Study[]; verse?:string; saved:Partial<Record<Land,Pose>>}
const KEY='guanzhi.walk.v1'
const blank=():Save=>({land:'river',pier:'boat',found:[],studied:[],saved:{}})
export class Progress {
  data:Save=blank()
  local=true
  constructor(){
    try{
      const info=JSON.parse(localStorage.getItem(KEY)||'null')
      if(info&&typeof info==='object'){
        if(info.land==='snow')this.data.land='snow'
        if(info.pier==='canal')this.data.pier='canal'
        if(Array.isArray(info.found)){
          const ids:string[]=info.found.filter((v:unknown)=>typeof v==='string'&&findPin(v))
          this.data.found=Array.from(new Set(ids))
        }
        if(Array.isArray(info.studied)){
          this.data.studied=this.data.found.filter(isStudy).filter(id=>info.studied.includes(id)&&(id!=='catkin'||isLine(info.verse)))
          if(this.data.studied.includes('catkin'))this.data.verse=info.verse
        }
        for(const key of ['river','snow'] as const){
          const p=info?.saved?.[key]
          if(p&&typeof p==='object')this.data.saved[key]=p
        }
      }
      this.save()
    }catch{this.local=false}
  }
  save(){
    try{localStorage.setItem(KEY,JSON.stringify(this.data))}catch{this.local=false}
  }
  checkpoint(land:Land,pose:Pose){
    this.data.land=land;this.data.saved[land]=pose;this.save()
  }
  has(id:string){return this.data.found.includes(id)}
  award(id:string){
    if(!findPin(id)||this.has(id))return false
    this.data.found.push(id);this.save();return true
  }
  completeStudy(id:Study,verse?:string){
    if(!this.has(id)||id==='catkin'&&!isLine(verse))return false
    if(id==='catkin')this.data.verse=verse
    if(this.data.studied.includes(id)){if(id==='catkin')this.save();return false}
    this.data.studied.push(id);this.save();return true
  }
  next(land:Land,from?:string){
    const list=landmarks[land],start=list.findIndex(pin=>pin.id===from)+1
    return [...list.slice(start),...list.slice(0,start)].find(pin=>!this.has(pin.id))
  }
  total(land:Land){return landmarks[land].filter(p=>this.has(p.id)).length}
  clear(){this.data=blank();this.save()}
}
