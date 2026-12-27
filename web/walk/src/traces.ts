import {DataTexture,RedFormat,LinearFilter,Vector2} from 'three'
import {type Footfall,cycle,walkingWidth,stanceOffset,stanceLead} from './gait'
import {type Point,clamp,distance,wrap} from './places'
import type {Resident} from './resident'
import {bristles} from './sweeper'

// A bounded, per-visit impression map in court metres. The same surface
// shader samples it across stones and uneven snow. No transparent footprint
// cards floating over stairs, no history saved and no footprint RPC.
// Keep just the near 12 metres in a re-centred mask (64 pixels / m).
// Marks are in world coordinates. A whole-metre shift keeps the texel phase.
const scale=64,width=12*scale,height=12*scale
const half=cycle*.5
type Track=Point&{paces:number;face:number;speed:number}
type Print=Point&{face:number;hand:number;time:number}
export function snowTraces(){
  const centre=new Vector2()
  const red=new Uint8Array(width*height).fill(128)
  const map=new DataTexture(red,width,height,RedFormat)
  map.magFilter=map.minFilter=LinearFilter;map.needsUpdate=true
  const marks:Print[]=[]
  let a:Track|undefined,b:Track|undefined,brush:Point|undefined
  let elapsed=0,lastUpload=-1,painted=-1,dirty=false
  function save(x:number,z:number,face:number,hand:number){
    if(Math.abs(x)>15.9||z< -7.83||z>18.85)return
    marks.push({x,z,face,hand,time:elapsed})
    if(marks.length>86)marks.shift()
    dirty=true
  }
  function shoe(old:Track|undefined,now:Footfall){
    const {x,z,face,paces,speed}=now
    if(old&&paces>old.paces&&paces-old.paces<2.7&&distance(now,old)<=paces-old.paces+.01){
      // The foot leaving the ground loads the snow at its last standing
      // position. For a short first step it is the only contact. Use the
      // stance from before the turn, not the new direction of motion.
      if(old.speed<=.025&&speed>.025){
        const side=old.paces%cycle<half?-1:1
        const offset=(walkingWidth+stanceOffset)*side,lead=stanceLead*side+.044
        const c=Math.cos(old.face),s=Math.sin(old.face)
        save(old.x+offset*c+lead*s,old.z+offset*s-lead*c,old.face,side)
      }
      // At mid-stance the planted shoe sits next to the pelvis. Interpolate
      // at every crossing, including a step missed by a slow animation frame.
      for(let i=Math.floor(old.paces/half+.5);(i+.5)*half<=paces;i++){
        const r=((i+.5)*half-old.paces)/(paces-old.paces)
        const heading=old.face+wrap(face-old.face)*r
        const side=i%2?-1:1,c=Math.cos(heading),s=Math.sin(heading)
        save(old.x+(x-old.x)*r+walkingWidth*side*c+.044*s,
          old.z+(z-old.z)*r+walkingWidth*side*s-.044*c,heading,side)
      }
    }
    if(!old)return {x,z,face,paces,speed}
    old.x=x;old.z=z;old.face=face;old.paces=paces;old.speed=speed
    return old
  }
  // Keep the path at movement cadence, even while a previous GPU frame
  // is outstanding. A frame can encompass several strides and a bend.
  // Only record contact. Painting and uploading remain in update().
  function contact(w:Footfall,p:Footfall){
    a=shoe(a,w);b=shoe(b,p)
  }
  function sweep(p:Resident){
    const edge=bristles(p.clock,p.working,0)
    if(edge.y>.007||p.working<.93){brush=undefined;return}
    const c=Math.cos(p.face),s=Math.sin(p.face)
    const x=p.x+c*edge.x-s*edge.z,z=p.z+s*edge.x+c*edge.z
    const travel=brush?distance({x,z},brush):0
    if(brush&&travel<.071)return
    const n=Math.min(6,Math.max(1,Math.ceil(travel/.083)))
    for(let i=1;i<=n;i++)save(x-(x-(brush?.x??x))*(1-i/n),z-(z-(brush?.z??z))*(1-i/n),p.face-edge.angle,0)
    brush={x,z}
  }
  function press(m:Print){
    const x0=(6+m.x-centre.x)*scale,z0=(6+m.z-centre.y)*scale
    const cap=m.hand?13:16
    const x1=Math.max(0,Math.floor(x0-cap)),x2=Math.min(width-1,Math.ceil(x0+cap))
    const z1=Math.max(0,Math.floor(z0-cap)),z2=Math.min(height-1,Math.ceil(z0+cap))
    const c=Math.cos(m.face)/scale,s=Math.sin(m.face)/scale
    const fade=clamp((32-(elapsed-m.time))/20,0,1)
    for(let j=z1;j<=z2;j++)for(let i=x1;i<=x2;i++){
      const a=i+.5-x0,b=j+.5-z0
      const u=a*c+b*s,v=a*s-b*c
      const index=j*width+i
      const noise=.91+.09*((i*1289^j*97)&15)/15
      if(!m.hand){
        // Fine streaks left by the sticks, and a slight pale lip.
        if(Math.abs(u)>.208||Math.abs(v)>.076)continue
        const lip=Math.abs(v)>.054
        const lift=lip?.216:-.526+.186*Math.sin(234*v+Math.cos(u*8))
        if(!lip||red[index]===128)red[index]=128+125*lift*noise*fade
      }else{
        const edge=m.hand*(.005-.011*Math.cos(19*v))
        const toe=((u-edge)/.077)**2+((v-.064)/.098)**2
        const heel=((u-.006*m.hand)/.063)**2+((v+.092)/.061)**2
        const arch=((u-.019*m.hand)/.049)**2+((v+.033)/.084)**2
        const shape=Math.min(toe,heel,arch)
        if(shape>1.48)continue
        const tread=heel<1?.827:toe<1?.79+.109*Math.sin(v*181):.38
        const lift=shape<.944?-tread:shape<1.08?-.27:.49-.19*Math.sin(7*u+3*v)
        red[index]=128+123*noise*fade*lift
      }
    }
  }
  function update(w:Footfall,p:Resident,dt:number,quiet:boolean){
    elapsed+=quiet?0:Math.max(0,Math.min(.38,dt))
    contact(w,p)
    if(!quiet)sweep(p)
    if(!dirty&&!marks.length)return
    const recenter=Math.abs(w.x-centre.x)>1.52||Math.abs(w.z-centre.y)>1.52
    if(!dirty&&!recenter&&Math.floor(elapsed)===painted)return
    if(!quiet&&elapsed-lastUpload<.107)return
    if(recenter)centre.set(Math.round(w.x),Math.round(w.z))
    while(marks.length&&elapsed-marks[0].time>=32)marks.shift()
    red.fill(128)
    for(const m of marks)press(m)
    painted=Math.floor(elapsed);lastUpload=elapsed;dirty=false
    map.needsUpdate=true
  }
  return {map,centre,contact,update,marks:()=>marks.length}
}
