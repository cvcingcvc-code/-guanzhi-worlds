import {Box3,Frustum,Group,Matrix4,Vector3,type Vector2,type Vector4,type Material,type PerspectiveCamera} from 'three'
import {type Point,blend,clamp} from './places'
import {puppet} from './puppet'
import {fit} from './sweeper'
import {flatboat} from './flatboat'
import {boatman,grasp,jacket,sleeve,stance} from './punt-dress'
import {berth,footing,length,Stroke} from './punt-stroke'
import {wood,robe} from './kit'

const up=new Vector3(0,1,0)
const center=new Vector3(berth.x,1.2,berth.z)
export function vessel(material:Material,near:boolean){
  const {rig,joint,mount,bind}=puppet(material)
  mount([0,0,footing],k=>flatboat(k,near))
  mount([0,0,0],k=>stance(k,near))
  const spine=joint(rig,[0,.958,0])
  const chest=joint(spine,[0,-.958,0],k=>jacket(k,near))
  const neck=joint(chest,[0,1.456,0])
  joint(neck,[0,-1.456,0],k=>boatman(k,near))
  function arm(s:number){
    const upper=joint(chest,[s*.207,1.356,0],k=>sleeve(k,near,false))
    const lower=joint(upper,[0,-.307,0],k=>sleeve(k,near,true))
    const hand=joint(lower,[0,-.284,0],k=>grasp(k,s,near))
    const bend=fit({upper,lower,hand},s),parent=upper.quaternion.clone()
    const reach=(p:Vector3,axis:Vector3)=>{
      bend(p)
      lower.getWorldQuaternion(parent).invert()
      hand.quaternion.setFromUnitVectors(up,axis).premultiply(parent)
    }
    return {hand,upper,lower,reach}
  }
  const left=arm(-1),right=arm(1)
  const pole=joint(rig,[0,0,0],k=>{
    k.pole(0,0,0,length,.027,0xae7539,wood,near?8:5,.019)
    if(near){
      for(let j=1;j<=9;j++)k.pole(0,j*.256,0,.019,.03-j*.0009,0x76452a,wood,7)
      k.pole(0,0,0,.182,.029,0x46382d,wood,7)
      k.pole(0,length-.147,0,.106,.023,0x752a1c,robe,8)
    }
  })
  const {mesh,sync}=bind()
  mesh.name=near?'Punt on the east bank':'Distant punt'
  mesh.rotation.y=-Math.PI/2
  // Include the high end of the shaft and both raised tips of the hull.
  mesh.geometry.boundingSphere!.center.set(0,.88,0)
  mesh.geometry.boundingSphere!.radius=2.56
  function pose(m:Stroke,look:number,yaw:number){
    spine.rotation.set(-.057-.058*m.effort+.014*m.breath,.073*m.surge-.062*look,-.152*m.surge,'YXZ')
    const nod=Math.sin(Math.PI*look)
    neck.rotation.set(.021+.105*look-.087*m.effort-.138*nod,yaw*look,.022*m.breath,'YXZ')
    pole.position.copy(m.foot)
    pole.quaternion.setFromUnitVectors(up,m.axis)
    left.reach(m.low,m.axis)
    right.reach(m.high,m.axis)
    mesh.position.set(berth.x+footing+m.sway,berth.deck+m.heave,berth.z+m.surge)
    sync()
  }
  return {mesh,pose,pole,left,right,neck}
}

export const envelope=new Box3(new Vector3(berth.x-.656,-.28,berth.z-2.35),
  new Vector3(berth.x+1.09,2.79,berth.z+2.35))
export function punt(material:Material){
  const group=new Group()
  const m=new Stroke(),cone=new Frustum(),clip=new Matrix4()
  let detail:ReturnType<typeof vessel>|undefined,simple:typeof detail
  let watch=0,gaze=0,clock=0,working=true,close=false,lastTime=-1
  let frame=0,nearFrame=-1,farFrame=-1,seen=false,responding=false
  function update(time:number,player:Point,opening:boolean,reduced:boolean,elapsed=0){
    const waterStep=lastTime<0?0:clamp(time-lastTime,0,.1)
    lastTime=time
    const dx=player.x-berth.x-footing,dz=player.z-berth.z
    const side=opening&&dx>0&&dx*dx+dz*dz<(seen?16:13.72)
    seen=side
    responding=false
    if(reduced&&frame)return 'still'
    // Slow idle views deliberately advance ripples by at most 100 ms.
    // Acknowledging a visitor is a short interaction, not a ripple.
    const dt=side?Math.max(waterStep,clamp(elapsed,0,.34)):waterStep
    // Finish the current push before pausing, with the bamboo planted.
    if(!reduced){
      watch=blend(watch,+side,3.12,dt)
      if(!side)working=true
      if(working){
        const prev=clock
        clock+=dt*(side&&prev>2.9?1.64:1)
        if(side&&prev<=2.9&&watch>.54){clock=Math.min(2.9,clock);working=false}
        else if(clock>=5.8){clock=0;working=!side}
      }
      gaze=blend(gaze,side?clamp(Math.atan2(-dz,dx),-.886,.886):0,4,dt)
    }else{
      clock=0;watch=gaze=0;working=true
    }
    m.sample(clock,watch,time)
    responding=side&&working&&!reduced
    frame++
    return reduced?'still':!working?'watch':side?'notice':m.depth?'push':'recover'
  }
  function focus(eye:PerspectiveCamera,quality:number,mirror:boolean){
    if(detail)detail.mesh.visible=false
    if(simple)simple.mesh.visible=false
    cone.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
    if(!cone.intersectsBox(envelope))return
    const d=eye.position.distanceToSquared(center)
    if(d>34*34)return
    const limit=(close?8.6:7.3)*Math.max(.61,quality)
    const fine=!mirror&&d<limit*limit
    if(!mirror)close=fine
    if(fine){
      if(!detail){detail=vessel(material,true);group.add(detail.mesh)}
      if(nearFrame!==frame){detail.pose(m,watch,gaze);nearFrame=frame}
      detail.mesh.visible=true
    }else{
      if(!simple){simple=vessel(material,false);group.add(simple.mesh)}
      if(farFrame!==frame){simple.pose(m,watch,gaze);farFrame=frame}
      simple.mesh.visible=true
    }
  }
  function wake(at:Vector2,ring:Vector4){
    const depth=m.depth/m.axis.y
    at.set(berth.x+m.sway,berth.z+m.surge)
    ring.set(at.x+footing-m.foot.z-depth*m.axis.z,at.y+m.foot.x+depth*m.axis.x,
      clamp(m.depth*7,0,1)*(.16+.84*m.effort)*(1-watch),clock*13)
  }
  function answering(){return responding&&(detail?.mesh.visible||simple?.mesh.visible)}
  const caller={x:berth.x+footing,z:berth.z}
  return {group,caller,update,focus,wake,answering}
}
