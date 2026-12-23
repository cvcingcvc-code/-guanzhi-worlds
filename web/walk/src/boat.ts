import {type Point,props,clamp,blend,wrap} from './places'
import type {Passage} from './landing'

export type Pier='boat'|'canal'
export type Mooring=Pier|'bell'
export const docks:Record<Pier,Point>={
  boat:{x:-3.38,z:11.62},
  canal:{x:3.34,z:-16.28}
}
export const pierNames:Record<Pier,string>={boat:'乌篷渡',canal:'水驿碑'}
export const quay=(p:Pier):Point=>p==='boat'?{x:-6.22,z:10.07}:{x:6.19,z:-15.75}
export const otherPier=(p:Pier):Pier=>p==='boat'?'canal':'boat'
const bellZ=-4.5
const smooth=(a:number)=>{const v=clamp(a,0,1);return v*v*(3-2*v)}
const center=(z:number)=>docks.boat.x*smooth((z-1)/10.62)+docks.canal.x*smooth((-z-9.72)/6.56)
const direction=(z:number)=>Math.atan2(center(z-.5)-center(z+.5),1)
const destination=(m:Mooring)=>m==='bell'?bellZ+4.45:docks[m].z
/**
 * Real-time sculling. Distance along the canal and transverse drift are independent.
 * Close to the arch keep the full 8.46 m implement and hull clear of the stonework.
 * A scull can push or pull. Turning changes which bank the rower is travelling to,
 * without spinning a long hull in the narrow channel.
 */
export class Skiff implements Point{
  x:number;z:number
  yaw:number;pitch=.213;eyes=false
  speed=0;course=0;way:1|-1;phase=0;power=0
  passage?:Passage
  auto?:Mooring
  landed?:Pier
  stoppedAtBell=false
  looking=false
  drifting=0
  constructor(public start:Pier){
    this.x=docks[start].x;this.z=docks[start].z;this.landed=start
    this.way=start==='boat'?1:-1
    this.yaw=this.way>0?0:Math.PI
  }
  get goal():Pier{return this.way>0?'canal':'boat'}
  get remaining(){return Math.abs(this.z-destination(this.auto||this.goal))}
  get bell(){return this.z>=bellZ-5.55&&this.z<=bellZ+6.15}
  get forward(){return wrap(this.course+(this.way>0?0:Math.PI))}
  get crossing(){return Math.abs(this.z-bellZ)<6.22}
  stop(){this.auto=undefined;this.speed=0}
  turn(dx:number,dy:number){
    this.yaw=wrap(this.yaw+dx);this.pitch=clamp(this.pitch+dy,this.eyes?-.66:-.043,this.eyes?.74:.64)
    this.looking=true
  }
  face(direction:1|-1){
    this.way=direction;this.looking=false
  }
  reverse(){this.stop();this.face(this.way>0?-1:1)}
  sail(to:Mooring){
    if(to===this.landed)return
    this.face(destination(to)<this.z?1:-1);this.auto=to
    this.stoppedAtBell=false
  }
  update(dt:number,lateral:number,forward:number,quick=false){
    if(forward||lateral)this.auto=undefined
    if(forward>0&&this.landed&&this.goal===this.landed)this.face(this.way>0?-1:1)
    const speed=this.auto?3.5*this.way:clamp(forward,-1,1)*this.way*(quick?4.41:3.04)
    this.speed=blend(this.speed,speed,Math.abs(speed)>.05?4.16:6.5,dt)
    if(Math.abs(this.speed)<.016&&!speed)this.speed=0
    const old=this.z
    this.z=clamp(old-this.speed*dt,docks.canal.z,docks.boat.z)
    if(this.auto&&(destination(this.auto)-old)*(destination(this.auto)-this.z)<=0){
      this.z=destination(this.auto)
      this.stoppedAtBell=this.auto==='bell'
      this.stop()
    }
    if(Math.abs(this.z-old)>0)this.landed=undefined
    if(!this.bell)this.stoppedAtBell=false
    if(this.z===docks.boat.z||this.z===docks.canal.z){
      this.landed=this.z>0?'boat':'canal'
      this.speed=0;this.drifting=0
    }
    const width=smooth((Math.abs(this.z-bellZ)-5.9)/4.6)
    const limits=.415+width*1.76
    const edge=Math.min(smooth((this.z-docks.canal.z)/3.48),smooth((docks.boat.z-this.z)/3.48))
    if(this.auto)this.drifting=blend(this.drifting,0,2,dt)
    else this.drifting+=clamp(lateral,-1,1)*this.way*1.39*dt
    this.drifting=clamp(this.drifting,-limits*edge,limits*edge)
    const target=clamp(center(this.z)+this.drifting,-3.38,3.38)
    this.x=target
    const clearance=.065+.141*clamp((3.38-Math.abs(this.x))/.9,0,1)
    this.course=clamp(direction(this.z)*.24+lateral*.14*edge,-clearance,clearance)
    this.power=blend(this.power,Math.min(1,Math.abs(this.speed)*.37+Math.abs(lateral)*.42),4.36,dt)
    this.phase+=dt*(1.25+this.power*1.67)*(this.speed<0?-1:1)
    if(!this.looking){
      this.yaw=wrap(this.yaw+wrap(this.forward-this.yaw)*(1-Math.exp(-4.04*dt)))
      this.pitch=blend(this.pitch,this.eyes?.095:.213,4.51,dt)
    }
  }
}

/** Return the camera as well as its target so the full line of sight can be checked. */
const obstacles=props.river.filter(o=>o.kind==='tree'||o.kind==='lamp')
export function followBoat(v:Skiff,aspect:number,bob:number){
  const dist=aspect<.83?6.77:7.61
  const bridge=Math.abs(v.z+4.5)
  // Follow the hull through the opening, easing down below the soffit before crossing.
  const easing=clamp((bridge-1.24)/9.46,0,1)
  const t=easing*easing*(3-2*easing)
  const span=dist*(.82+.18*t)
  const x=v.x+.13
  const z=v.z-.7
  const targetY=1.33+bob
  let ex=x-span*Math.sin(v.yaw)*Math.cos(v.pitch),ez=z+span*Math.cos(v.yaw)*Math.cos(v.pitch)
  let ey=Math.max(1.046,targetY+span*Math.sin(v.pitch))
  const cross=Math.min(Math.abs(ez+4.5),Math.abs(z+4.5))
  const straddle=(ez+4.5)*(z+4.5)<=0
  if(cross<4.82||straddle){
    const damp=straddle?0:clamp((cross-1.81)/2.97,0,1)
    ey=Math.min(ey,2.136+damp*4.5)
    if(Math.abs(ez+4.5)<4.86||straddle){
      const reach=2.16+damp*5.55
      ex=clamp(ex,-reach,reach)
    }
  }
  ex=clamp(ex,-7.95,7.95)
  ez=Math.min(ez,16.38)
  // Pull the camera in when the bank passes between the hull and the player.
  // Ease the arm over the outer margin of the trunk before the line can cut into it.
  const dx=ex-x,dz=ez-z,len=Math.hypot(dx,dz)
  let arm=1
  for(const item of obstacles){
    const u=item.x-x,r=item.z-z
    const along=(dx*u+dz*r)/len
    if(along<=0||along>=len+1.1)continue
    const side=Math.abs(dx*r-dz*u)/len
    const inner=item.kind==='tree'?.63:.42
    if(side>inner+1.26)continue
    const h=targetY+(ey-targetY)*along/len
    const top=item.kind==='tree'?4.56:3.04
    const pull=(1-smooth((side-inner)/1.26))*(1-smooth((h-top)/.62))
    const short=clamp((along-.77)/len,.14,1)
    arm=Math.min(arm,1-(1-short)*pull)
  }
  ex=x+dx*arm;ez=z+dz*arm
  ey=targetY+(ey-targetY)*arm+(1-arm)*1.19
  return {ex,ey,ez,x,y:targetY,z}
}
