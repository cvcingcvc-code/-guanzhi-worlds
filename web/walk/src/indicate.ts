import {Quaternion,Vector3,type Group} from 'three'
import {type Foot,stride} from './gait'
import type {Resident} from './resident'
import type {Indication} from './directions'
import {fit} from './sweeper'

// Each foot has its own world-space yaw and height throughout the turn.
// In the rig frame the two bearings are offsets from the pelvis angle.
export function stance(actor:Resident,p:Indication){
  const step=(side:number,angle:number,lift:number):Foot=>{
    const face=actor.face+p.turn+angle
    const {x,y,z,land,speed,paces,steps}=actor
    const frame=stride({x,y,z,land,speed,paces,steps,face})
    const sole=side<0?frame.left:frame.right
    const c=Math.cos(angle),s=Math.sin(angle)
    return {...sole,x:c*sole.x-s*sole.z,z:s*sole.x+c*sole.z,y:sole.y+lift,lift:sole.lift+lift}
  }
  const left=step(-1,p.left,p.side<0?p.upFront:p.upBack)
  const right=step(1,p.right,p.side>0?p.upFront:p.upBack)
  return {...stride(actor),left,right,weight:(left.lift-right.lift)*6.3}
}

type Arm={upper:Group;lower:Group;hand:Group}
export function showWay(left:Arm,right:Arm,winter:boolean){
  const leftHand=fit(left,-1),rightHand=fit(right,1)
  const from=new Quaternion(),elbow=new Quaternion(),target=new Vector3()
  return (sign:Indication)=>{
    if(!sign.arm)return
    const palm=sign.side<0?left:right
    const aim=sign.side<0?leftHand:rightHand
    const umbrella=!winter&&sign.side>0
    const length=umbrella?.414:.548
    // In winter the opposite hand stays on the handle. In summer the
    // right grip carries the parasol along, without releasing its shaft.
    palm.upper.getWorldPosition(target)
    target.x+=Math.sin(sign.aim)*length
    target.z-=Math.cos(sign.aim)*length
    target.y-=umbrella?.154:.063
    from.copy(palm.upper.quaternion)
    elbow.copy(palm.lower.quaternion)
    aim(target)
    palm.upper.quaternion.slerp(from,1-sign.arm)
    palm.lower.quaternion.slerp(elbow,1-sign.arm)
  }
}
