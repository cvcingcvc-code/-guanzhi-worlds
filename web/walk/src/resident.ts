import {type Point,type Land,clamp,distance,heading,wrap,blend,walkable,floor} from './places'
import {path,direct} from './navigation'
import {strideScale} from './gait'

export type Activity='walk'|'rest'|'watch'|'work'|'talk'|'give-way'|'recover'
type Stop=Point&{face:number;seconds:number;act:'watch'|'rest'|'work'}
type Passer=Point&{speed:number;face:number}
const street:Stop[]=[
  {x:-6.63,z:6.98,face:2.64,seconds:4,act:'watch'},
  {x:-7.58,z:3.27,face:-1.57,seconds:3.2,act:'work'},
  {x:-7.24,z:-4.53,face:1.57,seconds:0,act:'rest'},
  {x:.77,z:-4.62,face:3.01,seconds:5.25,act:'watch'},
  {x:7.02,z:-4.53,face:1.7,seconds:2,act:'rest'},
  {x:7.04,z:-1.84,face:2.61,seconds:3.8,act:'work'}
]
const avenue:Stop[]=[
  {x:.82,z:5.67,face:-2.235,seconds:6.2,act:'work'},
  {x:-5.7,z:2.32,face:-1.83,seconds:1.7,act:'watch'},
  {x:-5.64,z:-2.94,face:.623,seconds:5.45,act:'work'},
  {x:-1.48,z:-3.55,face:.14,seconds:2.9,act:'rest'},
  {x:4.31,z:-3.56,face:-1.68,seconds:6.97,act:'work'},
  {x:5.01,z:2.47,face:1.96,seconds:4.12,act:'work'},
  {x:2.31,z:3.89,face:-2.2,seconds:1.86,act:'watch'}
]
const distanceFrom=(q:Point,at:number,r:number)=>({x:q.x+Math.sin(at)*r,z:q.z-Math.cos(at)*r})

// One actor per district. The player never waits for a crossing resident.
// The resident keeps the original destination while taking a short detour.
export class Resident {
  readonly stops:Stop[]
  x:number
  z:number
  face:number
  speed=0
  steps=0
  paces=0
  clock=0
  activity:Activity
  working=0
  glance=0
  invited=false
  private index=0
  private direction=1
  private rest:number
  private detour?:Point
  private progress=0
  private start=true
  constructor(readonly land:Land='river'){
    this.stops=land==='snow'?avenue:street
    const start=this.stop
    this.x=start.x;this.z=start.z;this.face=start.face
    this.activity=start.act;this.rest=start.seconds
    if(land==='snow')this.working=1
  }
  get y(){return floor(this.land,this.x,this.z)}
  get stop(){return this.stops[this.index]}
  private onward(){
    if(this.index+this.direction>=this.stops.length||this.index+this.direction<0)this.direction*=-1
    this.index+=this.direction
    this.detour=undefined
    this.rest=0
    this.progress=0
    this.activity='walk'
  }
  settle(w:Point){
    // A saved position can coincide with the very first mark. Choose an
    // unoccupied mark before the scene is shown, never respawn mid-walk.
    if(!this.start)return
    this.start=false
    if(distance(w,this)<1.69){
      this.index=this.stops.findIndex(p=>distance(w,p)>2.8)
      const stop=this.stop
      this.x=stop.x;this.z=stop.z;this.face=stop.face
      this.activity=stop.act;this.rest=stop.seconds
      this.working=+(stop.act==='work'&&this.land==='snow')
    }
  }
  private turn(toward:number,dt:number){
    const d=wrap(toward-this.face)
    this.face=wrap(this.face+clamp(d*(1-Math.exp(-dt*7)),-dt*3.4,dt*3.4))
    return Math.max(0,Math.cos(d))
  }
  private take(to:Point,step:number){
    const s=distance(this,to)
    if(s<1e-6||step<=0)return 0
    const f=Math.min(1,step/s)
    const x=this.x+(to.x-this.x)*f,z=this.z+(to.z-this.z)*f
    if(!walkable(this.land,x,z))return 0
    const d=f*s
    this.steps+=d;this.paces+=d/strideScale(this)
    this.x=x;this.z=z
    return d
  }
  // Try the near side of the pedestrian first, then the other side.
  private bypass(p:Point,goal:Point){
    const theta=heading(this,goal)
    const offset=Math.cos(theta)*(p.x-this.x)+Math.sin(theta)*(p.z-this.z)
    const side=offset<0?1:-1
    for(const r of [1.12,.98,.88]){
      for(const dir of [side,-side]){
        const q=distanceFrom(p,theta+dir*Math.PI*.5,r)
        if(direct(this.land,this,q)&&direct(this.land,q,goal))return q
      }
    }
  }
  private approach(dt:number,w:Passer){
    const d=distance(this,w)
    const to=heading(this,w)
    // Step out of an approaching player's line before physical contact.
    if(d<.91){
      this.activity='give-way'
      this.detour=undefined
      const hand=wrap(w.face-to)>0?-1:1
      for(const offset of [0,.45,-.45,.91,-.91,1.39,-1.39,1.69,-1.69]){
        const q=distanceFrom(this,to+Math.PI+offset*hand,.31)
        if(!direct(this.land,this,q))continue
        const shift=this.take(q,Math.min(.945-d,dt*4.94))
        this.turn(to,dt)
        return shift
      }
      return 0
    }
    if(this.invited){
      this.activity='talk'
      this.turn(to,dt)
      return 0
    }
    if(this.rest>0){
      this.rest=Math.max(0,this.rest-dt)
      this.activity=this.stop.act
      this.turn(this.stop.face,dt)
      if(!this.rest)this.onward()
      return 0
    }
    const goal=this.stop
    const away=distance(this,goal)
    if(away<.028){
      this.rest=goal.seconds
      this.activity=goal.act
      if(!this.rest)this.onward()
      return 0
    }
    if(this.detour&&(distance(this,this.detour)<.1||d>2.7))this.detour=undefined
    const angle=wrap(heading(this,goal)-to)
    if(!this.detour&&d<2.38&&Math.cos(angle)>0&&Math.abs(Math.sin(angle))*d<.96){
      if(distance(w,goal)<1.04&&away<1.37){
        this.onward()
        return 0
      }
      if(d*Math.cos(angle)<away+.14)this.detour=this.bypass(w,goal)
    }
    let target=this.detour??goal
    const stopped=this.activity==='give-way'
    this.activity=this.detour?'give-way':stopped||this.activity==='recover'?'recover':'walk'
    if(this.activity==='recover'&&d>2.8)this.activity='walk'
    if(this.progress>.55||!walkable(this.land,...ahead(this,target))){
      target=path(this.land,this,goal)[0]??goal
      this.detour=target
      this.activity='recover';this.progress=0
    }
    const direction=heading(this,target)
    const facing=this.turn(direction,dt)
    const scale=strideScale(this)
    const max=1.31*scale*Math.min(1,.31+away*1.85)*facing
    const speed=Math.min(max,blend(this.speed,max,6,dt))
    const moved=this.take(target,dt*speed)
    this.progress=moved<.001&&facing>.85?this.progress+dt:0
    return moved
  }
  update(dt:number,w:Passer,reduced=false){
    this.settle(w)
    for(let remaining=Math.min(.4,dt);remaining>1e-7;remaining-=.035){
      const h=Math.min(remaining,.035)
      const paused=reduced&&distance(this,w)>=.91
      if(!reduced)this.clock+=h
      const d=paused?0:this.approach(h,w)
      if(paused&&this.invited){this.face=heading(this,w);this.activity='talk'}
      this.speed=paused?0:blend(this.speed,d/h,18,h)
      const looking=this.activity==='watch'?Math.sin(this.clock*1.32)*.58:0
      this.glance=reduced?0:blend(this.glance,looking,4,h)
      this.working=reduced?+(this.land==='snow'&&this.activity==='work'):blend(this.working,+(this.activity==='work'),3,h)
    }
  }
}
function ahead(start:Point,end:Point):[number,number]{
  const q=distanceFrom(start,heading(start,end),Math.min(.13,distance(start,end)))
  return [q.x,q.z]
}
