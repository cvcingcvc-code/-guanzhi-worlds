import {clamp,wrap,blend,TAU,type Point} from './places'

// Top of each mooring post. Shared by the built quay and the bird's feet.
export const roosts=[{x:-4.87,z:10.965,y:1.61},{x:4.859,z:7.65,y:1.61}] as const
export type Post=0|1
const ease=(x:number)=>{const v=clamp(x,0,1);return v*v*(3-2*v)}
const span=3.32,coil=.31
export const landing=span+coil
const across=Math.atan2(roosts[0].x-roosts[1].x,roosts[0].z-roosts[1].z)
const bankTurn=1.397
// Four C1 cubic spans thread the two willow crowns and arc back
// before the stone bridge. The return trip uses the very same corridor.
const course=[
  [roosts[0].x,roosts[0].z],[-4.809,10.81],[-1.92,7.52],[-1.82,5],
  [-1.72,2.48],[-2.55,-1.64],[-.956,-1.64],
  [.638,-1.64],[1.78,.57],[2.3,2.9],
  [2.82,5.23],[4.694,7.5],[roosts[1].x,roosts[1].z]
]
function corridor(t:number){
  const v=(t-.34*Math.sin(2*TAU*t)/(2*TAU))*4
  const i=clamp(Math.floor(v),0,3),s=v-i,r=1-s
  const a=course[i*3],b=course[1+i*3],c=course[2+i*3],d=course[3+i*3]
  const at=(j:number)=>a[j]*r**3+3*b[j]*r*r*s+3*c[j]*r*s*s+d[j]*s**3
  const speed=(j:number)=>(b[j]-a[j])*r*r+2*(c[j]-b[j])*r*s+(d[j]-c[j])*s*s
  return {x:at(0),z:at(1),dx:speed(0),dz:speed(1)}
}
type Visitor=Point&{speed:number}

export function birdPath(from:Post,elapsed:number,clock:number,look:number,attention:number){
  const a=roosts[from],sign=from?-1:1
  const t=clamp((elapsed-coil)/span,0,1)
  const height=Math.sin(Math.PI*t),crouch=ease(elapsed/.254)*(1-ease((elapsed-.255)/.151))
  const settle=Math.sin(Math.PI*clamp((elapsed-landing+.02)/.39,0,1))**2
  const flow=corridor(from?1-t:t+.093*height**3.2)
  const opened=ease((elapsed-.162)/.32)*(1-ease((t-.84)/.126))
  const airborne=ease(t/.146)*(1-ease((t-.78)/.194))
  const phase=(t-.019)*TAU*8.5
  const beat=(.32+.68*(1-ease((t-.24)/.15))+.55*ease((t-.646)/.112))*(1-ease((t-.889)/.11))
  const clear=ease((t-.025)/.085)
  const lift=(.95*(1-clear)+(.22+.8*Math.cos(phase-.36)*beat)*clear)*opened
  const startTurn=bankTurn*(1-ease(t/.179))
  const restYaw=across+Math.PI*from-sign*(startTurn+(Math.PI-bankTurn)*ease((t-.748)/.244)+.185*Math.sin(TAU*t))
  // Lead the bow upstream, then bank back to the other post. Match
  // the heading to the horizontal tangent between launch and flare.
  const tangent=Math.atan2(-flow.dx*sign,-flow.dz*sign)
  const yaw=restYaw+wrap(tangent-restYaw)*ease((t-.031)/.194)*(1-ease((t-.764)/.194))
  const rest=1-opened
  return {
    x:flow.x,z:flow.z,
    y:a.y+3.14*height*(1-.673*height**1.68),
    yaw,opened,airborne,lift,phase,
    pitch:.095*rest+.272*(1-ease(t/.201))*opened+.31*ease((t-.83)/.149)*opened-.1*airborne,
    hips:.252-.062*crouch-.041*settle+.0023*Math.sin(clock*2.31)*rest-.015*lift*airborne,
    roll:sign*airborne*(.095*Math.sin(TAU*t)+.19*ease((t-.79)/.09)),
    study:((.5+.5*Math.cos(.91*clock))**4*(1-attention)+.17*attention)*rest,
    turn:rest*(look*(1-ease(t/.26))+(.093*Math.cos(clock*1.77)+.238*Math.sin(clock*.623))*(1-attention*(1-ease(t/.21)))),
    alert:attention*rest*(1-ease(t/.26)),wind:.06*Math.sin(clock*2.46)
  }
}
export type BirdPose=ReturnType<typeof birdPath>

export class Egret {
  post:Post=0
  age=0
  private since=-1
  private cooldown=0
  private watch=0
  private angle=0
  get flying(){return this.since>=0}
  advance(step:number,who:Visitor,onWater:boolean,reduced:boolean){
    const dt=clamp(step,0,.34)
    if(reduced){
      if(this.flying){
        if(this.since>=landing*.5)this.post=this.post?0:1
        this.since=-1;this.watch=this.angle=0;this.cooldown=3
      }
      return
    }
    this.age+=dt
    if(this.flying){
      this.since+=dt
      if(this.since>=landing+.46){
        this.since=-1
        this.post=this.post===1?0:1
        this.cooldown=3
        this.angle=this.watch=0
      }
    }else{
      this.cooldown=Math.max(0,this.cooldown-dt)
      const a=roosts[this.post],x=who.x-a.x,z=who.z-a.z
      const distance=Math.hypot(x,z)
      const interest=1-ease((distance-1.62)/2.22)
      const face=wrap(Math.atan2(-x,-z)-across-Math.PI*this.post+bankTurn*(this.post?-1:1))
      this.watch=blend(this.watch,interest,4.2,dt)
      this.angle=blend(this.angle,clamp(face,-1.12,1.12)*interest,3.42,dt)
      if(dt>0&&this.cooldown===0&&distance<(onWater?4.86:1.68)&&Math.abs(who.speed)>(onWater?.25:1.56)){
        this.since=0
      }
    }
  }
  update(step:number,who:Visitor,onWater:boolean,reduced:boolean){
    if(step>0)this.advance(step,who,onWater,reduced)
    return birdPath(this.post,this.since,this.age,this.angle,this.watch)
  }
}
