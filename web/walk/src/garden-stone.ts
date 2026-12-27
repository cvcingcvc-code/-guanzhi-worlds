import {Kit,type V,stone,snow,tint,seeded} from './kit'
import {TAU,clamp} from './places'

// The low rocks flank the galleries. Split one face, lean the exposed
// planes, and use exactly the same crown for the rock and the winter coat.
export function gardenStone(k:Kit,side:number){
  const count=24,rand=seeded(side===-1?519:215),phase=side===-1?.374:2.73
  const centre:V=[.169*side,side<0?.996:1.063,-.094]
  type Rim={x:number;z:number;crest:number;wash:number;cut:number;angle:number}
  const ring:Rim[]=Array.from({length:count},(_,i)=>{
    const a=TAU*i/count,n=a+phase
    const cut=.5+.5*Math.cos(n*5.08+1.17)
    const r=.606+.047*Math.cos(3*n+.43)+.036*Math.sin(7*n)-.062*cut**3+.038*(rand()-.4)
    const x=r*Math.sin(a),z=r*Math.cos(a)*.939
    const crest=.691+side*.462*x-.136*z+.112*Math.sin(4*n+.63)-.103*cut+.067*rand()
    return {x,z,crest,wash:.42+.41*Math.sin(3*n)+.14*rand(),cut,angle:a}
  })
  const band=(ri:number,h:number,jitter:number,depth=0)=>ring.map(({x,z,crest,cut,angle}):V=>{
    const fault=clamp(Math.sin(Math.PI*h),0,1)
    const split=Math.sin(3*angle+2*phase+3.8*h)
    const spread=ri+jitter*(rand()-.5)-depth*(.85*cut**3+.54*split)+fault*.036
    const level=h+fault*(.123*Math.sin(angle+phase)+.057*split+.028*Math.sin(9*angle+3*h))
    const u=spread*x+.081*fault*Math.sin(2.2*angle+h),v=spread*z-.031*fault*Math.sin(3.7*h)
    const scale=Math.min(1,.692/Math.hypot(u,v))
    return [u*scale,crest*level,v*scale]
  })
  const base=band(.929,-.151,.07)
  const bed=band(.974,.069,.076,.05),foot=band(.791,.298,.198,.165)
  const lip=band(.927,.43,.14,.112),gully=band(.903,.57,.116,.187)
  const shoulder=band(.939,.789,.096,.089)
  const ledge=ring.map(({x,z,crest}):V=>[x,crest,z])
  const join=(a:V[],b:V[],colour:number,kind=stone,variation=.13)=>{
    for(let i=0;i<count;i++){
      const j=(i+1)%count
      const v=1-variation*(ring[i].cut-.422+.44*(rand()-.5))
      k.quad(a[i],a[j],b[j],b[i],tint(colour,.95*v),kind,tint(colour,v))
    }
  }
  join(base,bed,0x414844)
  join(bed,foot,0x666a61)
  join(foot,lip,0x656969)
  join(lip,gully,0x686e6b)
  join(gully,shoulder,0x616869)
  join(shoulder,ledge,0x767a71)
  // Snow pockets caught at the foot of the stone. Both edges bury
  // themselves in the pavement. Leave some of the base exposed.
  const bank=(v:number)=>ring.map(({angle,wash}):V=>{
    const along=clamp(.44+.62*Math.cos(2*angle+phase)+.49*Math.sin(5*angle+phase)+.14*wash,0,1)
    const r=.384+(.274+.028*wash)*v
    return [r*Math.sin(angle),-.016+.114*Math.sin(v*Math.PI)*along,r*Math.cos(angle)]
  })
  const slopes=[0,.31,.572,.841,1].map(bank)
  for(let i=1;i<slopes.length;i++)join(slopes[i-1],slopes[i],i<3?0xb9c8d6:0xcbd7e0,snow,.044)
  const layers=[1,.952,.87,.744,.59,.43,.29,.149]
  const tops=layers.map((r,i)=>i===0?ledge:ring.map(({x,z,crest,cut}):V=>{
    const y=centre[1]+(crest-centre[1])*r**1.86
    const dent=r*(1-r)*(.117-.44*cut+.167*(rand()-.5)-.205*Math.cos(z*12+phase))
    return [x*r+centre[0]*(1-r),y+dent,z*r+centre[2]*(1-r)]
  }))
  const coat=tops.map((points,i)=>points.map(([x,y,z],j):V=>{
    const {wash,cut,crest}=ring[j],r=layers[i]
    // Thin the layer where the grey stone face is steep. Break the
    // edge up on the lee side and tuck it below the exposed rock lip.
    const veil=clamp((1-r)*5.64-1.16+r*(1.43*wash-.74*cut+1.19*(crest-.74)),0,1)
    const thickness=.078+r*(.032*(wash-.5)+.013*Math.sin(17*x+22*z)+.012*Math.cos(24*z-3*x))
    return [x,y+veil*thickness-(1-veil)*.028,z]
  }))
  for(let i=1;i<layers.length;i++){
    join(tops[i-1],tops[i],i===1?0x787e78:0x6c7272)
    join(coat[i-1],coat[i],i<2?0xb1bed3:i===2?0xc6d2e1:0xdce7ed,snow,.023)
  }
  for(let i=0;i<count;i++){
    const j=(i+1)%count
    const top=tops[tops.length-1],cap=coat[coat.length-1]
    k.tri(top[i],top[j],centre,0x65696c,stone)
    k.tri(cap[i],cap[j],[centre[0],centre[1]+.079,centre[2]],0xdce7ed,snow)
  }
}
