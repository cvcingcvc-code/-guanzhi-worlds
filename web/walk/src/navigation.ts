import {
  type Land, type Point, type Landmark, clamp, distance, walkable, blend, heading, wrap, lands, floor, nearPin
} from './places'

import {strideScale} from './gait'

/** Foot travel only. A navigation edge is accepted by the same collision function as the player. */
const spacing=.42
const half=55, size=half*2+1
const cells=size*size
const vertex=(i:number):Point=>({x:((i%size)-half)*spacing,z:((i/size|0)-half)*spacing})
const key=(p:Point)=>(Math.round(p.z/spacing)+half)*size+Math.round(p.x/spacing)+half
export function direct(land:Land,p:Point,t:Point){
  const count=Math.ceil(distance(p,t)/.06)
  for(let i=1;i<=count;i++){
    if(!walkable(land,p.x+(t.x-p.x)*i/count,p.z+(t.z-p.z)*i/count)) return false
  }
  return true
}
function snap(land:Land,p:Point,links=true){
  const k=key(p)
  let best=-1,delta=Infinity
  for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++){
    const i=k+z*size+x
    if(i<0||i>=cells)continue
    const s=vertex(i),d=distance(p,s)
    if(d<delta&&walkable(land,s.x,s.z)&&(!links||direct(land,p,s))) {best=i;delta=d}
  }
  return best
}
export function path(land:Land,from:Point,goal:Point):Point[]{
  if(!walkable(land,from.x,from.z)||!Number.isFinite(goal.x+goal.z))return []
  let target=goal
  if(!walkable(land,goal.x,goal.z)){
    const k=snap(land,goal,false)
    if(k<0)return []
    target=vertex(k)
    if(distance(target,goal)>1.22)return []
  }
  if(direct(land,from,target))return [target]
  const begin=snap(land,from), end=snap(land,target)
  if(begin<0||end<0)return []
  const cost=new Float64Array(cells).fill(Infinity)
  const prev=new Int32Array(cells).fill(-1)
  const seen=new Uint8Array(cells), open=[begin]
  const score=new Float64Array(cells)
  cost[begin]=0
  while(open.length){
    let slot=0
    for(let i=1;i<open.length;i++)if(score[open[i]]<score[open[slot]])slot=i
    const id=open[slot]
    open[slot]=open[open.length-1];open.pop()
    if(id===end){
      const list:Point[]=[target]
      for(let i=end;i>=0;i=prev[i])list.push(vertex(i))
      list.push(from)
      const route:Point[]=[]
      for(let i=list.length-1;i>0;){
        let j=0
        while(j<i-1&&!direct(land,list[i],list[j]))j++
        route.push(list[j]);i=j
      }
      return route
    }
    seen[id]=1
    const a=vertex(id)
    for(const step of [-size,size,-1,1,-size+1,-size-1,size+1,size-1]){
      const next=id+step
      if(seen[next])continue
      const q=vertex(next),alt=cost[id]+distance(a,q)
      if(alt>=cost[next]||!walkable(land,q.x,q.z)||!direct(land,a,q))continue
      if(!Number.isFinite(cost[next]))open.push(next)
      prev[next]=id;cost[next]=alt
      score[next]=alt+distance(q,vertex(end))
    }
  }
  return []
}
export function walkingMetres(start:Point,route:Point[]){
  return Math.ceil(route.reduce((n,v,i)=>n+distance(v,i?route[i-1]:start),0))
}

export const streetAngle=.773
export type Pose=Point&{yaw:number; pitch:number; face:number; eyes:boolean; framed?:boolean}
export class Walker implements Pose {
  x:number;z:number;yaw:number;pitch=.22;face:number;eyes=false
  steps=0
  paces=0
  speed=0
  private drive=0
  route:Point[]=[]
  target?:Landmark
  turning=false
  framed=false
  blocked=0
  arrived?:Landmark
  constructor(public land:Land, saved?:Pose){
    const place=lands[land]
    this.x=place.spawn.x;this.z=place.spawn.z
    this.yaw=this.face=place.yaw;this.pitch=land==='river'?.139:.042
    if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.z)&&!walkable(land,saved.x,saved.z)){
      // Old saves could be just inside a new wall or bench. Recover on the
      // adjacent walkable tile, never jump across water to another district.
      const near=snap(land,saved,false)
      if(near>=0&&distance(vertex(near),saved)<1.36)saved={...saved,...vertex(near),framed:false}
    }
    if(saved&&walkable(land,saved.x,saved.z)&&[saved.face,saved.yaw,saved.pitch].every(Number.isFinite)){
      this.x=saved.x;this.z=saved.z;this.yaw=wrap(saved.yaw);this.face=wrap(saved.face)
      this.eyes=!!saved.eyes
      this.pitch=clamp(saved.pitch,-.8,1.04)
      const pin=saved.framed===true?nearPin(land,this):undefined
      if(pin&&distance(pin.pos,this)<.02){
        this.framed=true;this.arrived=pin;this.turning=true
      }
    }
  }
  pose():Pose { const {x,z,face,pitch,yaw,eyes}=this;return {x,z,face,pitch,yaw,eyes,framed:this.framed} }
  get y(){return floor(this.land,this.x,this.z)}
  get destination(){return this.route.at(-1)}
  cancel(){
    this.route=[];this.target=undefined;this.arrived=undefined;this.turning=false;this.framed=false;this.blocked=0
  }
  go(point:Point,marker?:Landmark){
    this.cancel()
    this.route=path(this.land,this,point)
    if(!this.route.length)return false
    this.target=marker;this.turning=!!marker||this.eyes
    return true
  }
  turn(dx:number,dy:number){
    this.turning=false;this.framed=false
    this.yaw=wrap(this.yaw+dx)
    this.pitch=clamp(this.pitch+dy,this.eyes?-.95:-.2,1.03)
  }
  toggleEyes(){
    this.eyes=!this.eyes
    if(this.framed&&this.arrived){
      const {focus,pitch}=this.composition(heading(this,this.arrived.marker))
      this.yaw=wrap(focus);this.pitch=pitch
      return
    }
    this.turn(0,0)
    this.pitch=this.eyes?.022:.163
  }
  private composition(direction:number){
    const item=this.arrived?.id
    const framing=this.framed&&!this.eyes
    // Stand clear of the tea room lantern. The observer's eye points to
    // the object itself instead of inheriting the shoulder offset.
    const offset=item==='street-call'?streetAngle:item==='snow-bank'?.136:item==='back-to-boat'?.23:item==='lamplight'?.069:item==='tea'?.49:item==='boat'||item==='terrace'?.34:.597
    // At the door, look between the lantern and the left knocker.
    // An exact bearing to the lamp hid both rings on portrait phones.
    const focus=direction-(framing?offset:0)+(item==='lamplight'&&this.eyes?.12:0)
    const lookDown=item==='street-call'?.051:item==='lamplight'?.009:item==='rice'||item==='letter'||item==='tea'?.395:item==='drum'?.306:item==='bell'?.275:.141
    const eyePitch=item==='punt-call'?.239:item==='street-call'?.119:item==='lamplight'?-.018:item==='tea'?.37:item==='letter'?.365:item==='catkin'?-.195:lookDown*.63
    const pitch=this.eyes?this.arrived?eyePitch:.049:this.arrived?lookDown:.206
    return {focus,pitch}
  }
  private move(x:number,z:number){
    if(walkable(this.land,this.x+x,this.z+z)){this.x+=x;this.z+=z}
    else if(walkable(this.land,this.x+x,this.z))this.x+=x
    else if(walkable(this.land,this.x,this.z+z))this.z+=z
  }
  update(delta:number,lateral:number,forward:number,sprint=false){
    const dt=clamp(delta,0,.15)
    const manual=Math.hypot(lateral,forward)
    if(manual>0)this.cancel()
    const rate=sprint?4.85:3.15,scale=strideScale(this)
    const approach=this.route.length===1?Math.min(1,.18+distance(this,this.route[0])*1.4):1
    const desired=manual?Math.min(manual,1)*rate:this.route.length?4.65*approach:0
    // Accelerate into a stride. Releasing a stick/key or aborting a route has
    // no residual displacement, even on a slope or across a frame boundary.
    this.drive=desired?Math.min(desired,blend(this.drive,desired,18,dt)):0
    let walk=dt*this.drive*scale
    let covered=0,direction=this.face
    while(walk>.00001){
      const next=this.route[0]
      if(!manual&&!next)break
      const length=next?distance(this,next):Infinity
      direction=next?heading(this,next):this.yaw+Math.atan2(lateral,forward)
      const step=Math.min(.06,walk,length)
      const x=this.x,z=this.z
      this.move(Math.sin(direction)*step,-Math.cos(direction)*step)
      walk-=step
      covered+=Math.hypot(this.x-x,this.z-z)
      if(next&&length<=step+.00001){
        this.route.shift()
        if(!this.route.length){
          this.arrived=this.target;this.target=undefined;this.framed=!!this.arrived&&this.turning
          if(!this.arrived)this.turning=false
        }
      }
    }
    if(!manual&&this.route.length&&covered<.001){
      this.blocked+=dt
      if(this.blocked>.4)this.cancel()
    }else this.blocked=0
    this.speed=blend(this.speed,dt>0?covered/dt:0,14,dt)
    this.steps+=covered
    this.paces+=covered/scale
    if(this.arrived&&this.turning)direction=heading(this,this.arrived.marker)
    if(covered||this.turning)this.face=wrap(this.face+wrap(direction-this.face)*(1-Math.exp(-dt*13)))
    if(this.turning){
      // When a landmark comes into view, offset it from the traveller's silhouette.
      const {focus,pitch}=this.composition(direction)
      this.yaw=wrap(this.yaw+wrap(focus-this.yaw)*(1-Math.exp(-dt*5.6)))
      this.pitch=blend(this.pitch,pitch,5,dt)
      if(this.arrived&&Math.abs(wrap(focus-this.yaw))<.002&&Math.abs(pitch-this.pitch)<.002&&Math.abs(wrap(direction-this.face))<.003){
        this.face=wrap(direction);this.yaw=wrap(focus);this.pitch=pitch
        this.turning=false
      }
    }
    return covered
  }
}
