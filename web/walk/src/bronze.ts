import {Kit,stone,snow,copper,type V} from './kit'
import {marble,frost} from './craft'
import {TAU} from './places'

// Original lidded court vessel. Decorative object in the invented
// throne court, with no provenance or ceremonial use attributed to it.
const patina=0x4d665c,rim=0x907348,bright=0xb09258,recess=0x302f29
const ringX=.665,ringY=1.145,ringR=.128
const segments=24
function grip(k:Kit,side:number){
  // Two open centres in perpendicular planes. The ear sits in the
  // shoulder mount and passes through the hanging ring at its top.
  const loop=(ear:boolean,i:number,j:number):V=>{
    const a=TAU*i/(ear?12:20),b=TAU*j/6
    const tube=ear?.016:.019
    const r=(ear?.052:ringR)+Math.cos(b)*tube
    const d=tube*Math.sin(b)
    return ear?[side*(ringX+Math.sin(a)*r),ringY+ringR+Math.cos(a)*r,d]:
      [side*(ringX+d),ringY+Math.cos(a)*r,Math.sin(a)*r]
  }
  for(const ear of [false,true])for(let i=0;i<(ear?12:20);i++)for(let j=0;j<6;j++){
    k.quad(loop(ear,i,j),loop(ear,i+1,j),loop(ear,i+1,j+1),loop(ear,i,j+1),
      j===2||j===3?rim:bright,copper)
  }
  k.detail(2,()=>{
    // Recessed, beaded mounting plate. Tilt the brow back into the shell.
    for(let i=0;i<18;i++){
      const a=TAU*i/18
      k.ball(side*(.615-.016*Math.cos(a)),1.274+.078*Math.cos(a),.093*Math.sin(a),.012,.012,.012,bright,copper,6,3)
    }
    for(const a of [-1,1]){
      k.bar([side*.612,1.284,.082*a],[side*.635,1.276,.025*a],.011,bright,copper,6)
      k.bar([side*.615,1.261,.078*a],[side*.631,1.237,.034*a],.007,recess,copper,5)
    }
  })
}
function cap(k:Kit,side:number){
  // A thaw line over the sloping lid. The lip stays exposed. Variation
  // changes the depth along the slope and ends inside the bronze skin.
  const at=(i:number,lane:number):V=>{
    const angle=i*TAU/segments
    const depth=.41+.049*Math.sin(3*angle)+.02*Math.sin(7*angle)+side*.053*Math.cos(angle)
    const r=lane===0?depth:lane===1?depth-.028:lane===2?.215:.099
    const y=1.607+.191*(.54-r)+[-.009,.021,.047,.029][lane]+.006*Math.sin(5*angle)
    return [Math.sin(angle)*r,y,Math.cos(angle)*r]
  }
  for(let i=0;i<segments;i++)for(let lane=0;lane<3;lane++){
    k.quad(at(i,lane),at(i+1,lane),at(i+1,lane+1),at(i,lane+1),
      lane===0?0xa2b0bf:0xdbe6ef,snow,frost)
  }
}
function drift(k:Kit,side:number){
  // The capstone catches the snow carried along one long edge. Let a
  // little wrap around the corner and break up on its sheltered side.
  for(const sign of [-1,1]){
    const count=13,outer=side===sign,length=outer?.858:.497
    const land=(i:number,v:number):V=>{
      const t=i/count,curve=Math.sin(t*Math.PI)
      const width=(outer?.161:.09)*curve*(1+.237*Math.cos(t*11)+.219*Math.sin(t*22))
      const z=.61-.023*Math.cos(13*t)-v*width
      const h=.492+Math.sin(v*Math.PI)*curve*(outer?.036:.019)
      return [side*(length*t-.63),h,sign*z]
    }
    for(let i=0;i<count;i++)for(let j=0;j<2;j++){
      const a=j/2,b=a+.5
      k.quad(land(i,a),land(i+1,a),land(i+1,b),land(i,b),0xc4d3e0,snow,frost)
    }
  }
}
export function bronze(k:Kit,side:number){
  // A foot under the bowl, a collar under the lid and a visible grip.
  k.box(0,.073,0,1.358,.155,1.245,0x8f8779,stone,marble)
  k.box(0,.271,0,1.215,.249,1.126,0xa0988b,stone)
  k.box(0,.438,0,1.382,.114,1.26,0x969189,stone,marble)
  k.detail(1,()=>{
    k.box(0,.176,0,1.302,.061,1.18,0x938980,stone,marble)
    k.box(0,.374,0,1.315,.047,1.183,0x8a8176,stone)
    drift(k,side)
  })
  k.lathe(0,0,0,[[.494,.42],[.522,.445],[.568,.433],[.602,.367],[.662,.337]],patina,copper,segments)
  k.turned([[.662,.337],[.704,.367],[.778,.461],[.906,.552],[1.051,.601],[1.193,.603],
    [1.29,.583],[1.382,.549],[1.443,.5],[1.503,.49]],patina,copper,segments)
  k.lathe(0,0,0,[[1.503,.49],[1.532,.558],[1.569,.561],[1.575,.54],[1.585,.54]],rim,copper,segments)
  k.lathe(0,0,0,[[1.585,.54],[1.607,.54],[1.685,.13],[1.714,.112]],patina,copper,segments)
  k.lathe(0,0,0,[[1.711,.116],[1.741,.137],[1.764,.091],[1.827,.084],[1.855,.101],[1.884,.064],[1.906,0]],rim,copper,16)
  cap(k,side)
  for(const sign of [-1,1]){
    k.ball(sign*.568,1.274,0,.065,.113,.136,rim,copper,10,6)
    k.detail(1,()=>grip(k,sign))
  }
  k.detail(1,()=>{
    for(const [h,r] of [[.51,.446],[1.175,.611],[1.378,.556],[1.537,.568],[1.713,.125]]){
      k.lathe(0,h,0,[[-.011,r-.013],[-.006,r],[.007,r],[.011,r-.016]],bright,copper,segments)
    }
    k.lathe(0,1.574,0,[[-.006,.559],[.009,.548],[.012,.536]],recess,copper,segments)
  })
  k.detail(2,()=>{
    for(let i=0;i<segments;i+=2){
      const a=i*TAU/segments
      if(Math.abs(Math.cos(a))<.2)continue
      k.ball(.58*Math.sin(a),1.28,.58*Math.cos(a),.02,.02,.02,bright,copper,8,4)
    }
  })
}
