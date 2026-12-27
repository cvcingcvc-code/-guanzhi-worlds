import {Group,Quaternion,Vector3} from 'three'
import {type Kit,complexion,robe,wood,tint,type V} from './kit'
import {TAU} from './places'

const dark=0x222837,band=0x492824,straw=0xb87e3a
// A felt cap pulled over the ears, narrow turn-up and a short greying beard.
// Costume design for an invented caretaker, without marks of office or rank.
export function caretaker(k:Kit,near:boolean){
  const n=near?18:8
  k.lathe(0,0,.024,[[1.639,.145],[1.706,.146],[1.757,.126],[1.794,.068],[1.8,0]],dark,robe,n,1.19)
  k.lathe(0,0,.019,[[1.63,.107],[1.635,.151],[1.657,.154],[1.699,.152],[1.709,.135]],band,robe,n,1.21)
  if(!near)return
  k.lathe(0,0,.019,[[1.653,.155],[1.661,.156]],0x997244,robe,22,1.21)
  for(let j=0;j<10;j++){
    const angle=j*TAU/10
    const pt=(r:number,y:number):V=>[Math.sin(angle)*r,y,.024+Math.cos(angle)*r*1.19]
    k.bar(pt(.142,1.703),pt(.125,1.764),.0027,0x454149,robe,4)
    k.bar(pt(.125,1.764),pt(.049,1.798),.0027,0x454149,robe,4)
  }
  k.ball(0,1.795,.018,.025,.013,.025,band,robe)
  for(const sign of [-1,1]){
    k.ball(.118*sign,1.608,.082,.026,.105,.083,dark,robe,10,5)
    k.bar([.012*sign,1.542,-.115],[.052*sign,1.512,-.091],.006,0x433632,complexion,7,.012)
    k.bar([.052*sign,1.512,-.091],[.046*sign,1.49,-.1],.012,0x473b39,complexion,7,.005)
  }
  k.rings(24,5,robe,(j,i)=>{
    const a=TAU*i/24
    const shape=[.006,.024,.061,.071,.058][j]
    const h=[1.409,1.436,1.478,1.502,1.517][j]+.006*Math.sin(7*a)
    return [[Math.sin(a)*shape,h+.012*Math.sin(a)**2,-.093-shape*.48*Math.cos(a)],
      tint(i%4?0x463b3b:0x776961,.89+.085*Math.sin(a*5))]
  })
}

export function broomHead(k:Kit,near:boolean){
  const layers=near?3:1,stems=near?22:8
  for(let l=0;l<layers;l++)for(let i=0;i<stems;i++){
    const f=i/(stems-1)*2-1,tone=tint(straw,.74+.23*Math.sin(3.17*i+2.13*l)+l*.064)
    const z=layers===1?0:(l-1)*.023
    const h=Math.max(0,.004*Math.sin(i*4.6)+f*f*.006)
    const foot:V=[f*.21,h,z*1.48+.009*Math.sin(i*.73)]
    const stem:V=[f*.041,.312,z*.66]
    k.bar(foot,stem,near?.012:.033,tone,wood,near?4:3,near?.006:.017)
  }
  for(const y of [.197,.241,.267]){
    const x=.22-.54*y
    k.bar([-x,y,-.029],[x,y,-.029],.012,band,robe,5)
    if(near)k.bar([-x,y,.029],[x,y,.029],.012,band,robe,5)
  }
  k.pole(0,.272,0,.053,.044,band,robe,8,.027)
}
export function broomShaft(k:Kit,near:boolean){
  k.pole(0,0,0,1.516,.019,0x94482b,wood,near?9:5,.015)
  k.pole(0,1.436,0,.095,.019,band,wood,7,.024)
  if(near)for(const y of [.016,.033,.055,1.438,1.502])k.pole(0,y,0,.012,.021,straw,robe,7)
}

type Sleeve={upper:Group;lower:Group;hand:Group}
const up=new Vector3(0,1,0),down=new Vector3(0,-1,0)
const upper=.307,lower=.284
// Elbow pole in rig coordinates, not in screen coordinates. Resolve the
// two elbows independently to fixed grips along the same rigid handle.
export function fit(s:Sleeve,side:number){
  const base=new Vector3(),axis=new Vector3(),out=new Vector3()
  const parent=new Quaternion()
  function aim(joint:Group,direction:Vector3){
    joint.parent!.getWorldQuaternion(parent).invert()
    joint.quaternion.setFromUnitVectors(down,direction.normalize()).premultiply(parent)
  }
  return (target:Vector3)=>{
    s.upper.getWorldPosition(base)
    axis.subVectors(target,base)
    const d=axis.length()
    axis.normalize()
    const along=(d*d+upper*upper-lower*lower)/(2*d)
    const off=Math.sqrt(Math.max(0,upper*upper-along*along))
    out.set(side*.74,-1,.635)
    out.addScaledVector(axis,-axis.dot(out)).normalize().multiplyScalar(off).addScaledVector(axis,along)
    aim(s.upper,out)
    s.lower.getWorldPosition(base)
    aim(s.lower,out.subVectors(target,base))
  }
}
// Shared with snow impressions, so only the moving bundle, never the
// whole handle or an arbitrary circle beneath the man, brushes the ground.
export function bristles(clock:number,amount:number,swing:number){
  const t=clock*3.08,a=Math.sin(t),b=Math.cos(t)
  const lift=(1-amount)*(.192+.056*swing)+amount*.106*Math.max(0,-b)**2
  return {x:-.552+amount*(.159+.394*a),y:lift,z:-.503-.064*amount-.079*b*amount,angle:.21+.37*a*amount}
}
export function sweepPose(left:Sleeve,right:Sleeve,shaft:Group,brush:Group){
  const setLeft=fit(left,-1),setRight=fit(right,1)
  const low=new Vector3(),high=new Vector3(),axis=new Vector3()
  return (clock:number,amount:number,swing:number,rest=0)=>{
    const t=clock*3.08,a=Math.sin(t),b=Math.cos(t)
    // The back stroke lifts the bundle from the ground. While walking
    // carry it clear of the boots, with only a small counter-swing.
    const {x,y,z,angle}=bristles(clock,amount,swing)
    const lift=y*(1-rest)
    brush.position.set(x,lift,z)
    brush.rotation.y=angle
    shaft.position.copy(brush.position);shaft.position.y+=.302
    low.set(-.094+.062*amount*a,1.079-.03*amount+.013*swing,-.419-.069*amount-.031*b*amount)
    axis.subVectors(low,shaft.position).normalize()
    high.copy(low).addScaledVector(axis,.244)
    shaft.quaternion.setFromUnitVectors(up,axis)
    setLeft(low);setRight(high)
    return {low,high,lift}
  }
}
