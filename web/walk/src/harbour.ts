import {Kit,type V,wood,stone,wet,leaf,plaster,copper,shadePaper,tint,seeded} from './kit'
import {brass,tiles} from './craft'
import {TAU} from './places'

const sill=0x41372e,pine=0x2b4137,deck=0x685142
export const quayFace=28.54
export const quayTop=.516

// A return in the canal beyond the navigable water. Both ends need a
// continuous, opaque bank even in the widest orbit from the bridge.
export function embankment(k:Kit,side:number){
  k.at(0,0,side*quayFace,side>0?Math.PI:0,()=>{
    k.box(0,quayTop-.604,-12,86,1.208,24,0x505655,stone,0x88897a)
    // Continue underneath the near lanes where they meet the return.
    for(const a of [-1,1])k.box(a*23.915,.018,3.28,37.8,.888,6.6,0x4a5250,stone,0x7d7e71)
    for(let j=-7;j<=7;j++){
      k.box(1.33*j,.371,.077,1.304,.231,.196,tint(0x75766b,.963+.08*Math.cos(j*3.7)))
      k.box(1.33*j,.537,.027,1.32,.091,.49,tint(0x999884,.874+.12*Math.sin(j*1.3)),wet)
    }
    for(const i of [-1,1]){
      k.pole(i*1.965,-.184,.432,1.09,.119,sill,wood,6)
      k.pole(i*1.965,.721,.432,.092,.127,0xa79263,copper,6)
    }
    for(let i=0;i<4;i++)k.box(0,.492-.147*i,.121+.327*i,3.39,.237,.409,0x696c63,stone,0x90927e)
  })
  k.finish()
}

// Low relief on remote facades. Never place decorative planes inside
// the town. Near houses have opening depth, solid frames and shop signs.
function pane(k:Kit,x:number,y:number,z:number,w:number,h:number,c:number,kind=wood,top=c){
  k.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c,kind,top)
}
function house(k:Kit,h:number,n:number){
  const coat=tint(0xd2c8b5,.92+.051*Math.sin(4*n))
  k.box(0,h*.5,0,8.3,h,7.9,coat,plaster)
  tiles(k,h,9,9,2.1,false,0)
  k.box(0,h-.167,3.991,8.43,.306,.196,sill,wood)
  k.box(0,.315,3.986,8.43,.624,.17,0x5a5d55,stone)
  const up=h>5.24,mid=up?h-1.633:h*.563
  if(up){
    k.box(0,h-2.85,4.031,8.553,.213,.375,deck,wood)
    pane(k,0,h-3.01,3.967,8.27,.133,sill)
    const d=n%2?1.712:-1.712
    pane(k,d,(h-3.06)/2+.09,4.093,1.79,h-3.06,0x563629)
    for(const j of [-1,1]){
      pane(k,d+.412*j,.763,4.117,.648,.882,sill)
      pane(k,d+.147*j,1.097,4.13,.113,.157,brass,copper)
    }
    pane(k,d,(h-3.13)/2+.09,4.134,.062,h-3.13,sill)
    pane(k,-d,h-4.07,4.014,1.99,1.31,0x344142)
    for(let j=-2;j<=2;j++)pane(k,-d+.341*j,h-4.07,4.047,.081,1.31,sill)
  }
  const height=up?1.679:Math.min(1.96,h*.409)
  if(!up){
    const lintel=Math.min(h-.512,2.938)
    k.box(0,lintel*.5,4.123,1.784,lintel,.184,0x3a2b25,wood)
    for(const j of [-1,1]){
      pane(k,j*.396,lintel*.5,4.24,.735,lintel-.187,0x614334)
      pane(k,j*.396,lintel*.743,4.287,.587,lintel*.312,0x263432)
      for(const t of [-1,0,1])pane(k,j*.396+t*.151,lintel*.743,4.321,.036,lintel*.312,deck)
      pane(k,j*.396,.586,4.268,.544,.7,sill)
      k.box(j*.142,1.07,4.303,.084,.131,.117,brass,copper)
    }
    k.box(0,lintel+.039,4.288,2.292,.188,.763,sill,wood)
    k.box(0,.062,4.371,2.085,.177,.775,0x908170,stone)
  }
  for(let i=-1;i<=1;i++){
    if(!up&&i===0)continue
    const x=i*2.15,lit=(n*7+i+10)%4===0
    pane(k,x,mid,4,1.793,height+.191,sill)
    pane(k,x,mid,4.043,1.565,height,lit?0xf5a15b:0x394241,lit?shadePaper:wood,lit?0xaa5a35:0x273032)
    for(let j=-1;j<=1;j++)pane(k,x+j*.391,mid,4.118,j?.066:.098,height,sill)
    for(const j of [-1,1])pane(k,x,mid+j*.285*height,4.119,1.594,.064,sill)
    k.box(x,mid-.52*height,4.09,1.98,.119,.321,0x72594a,wood)
  }
  if(up||n%2===0)for(const i of [-3.48,-1.073,1.073,3.48])
    k.box(i,h*.5,4.018,.156,h,.207,deck,wood)
}

function tower(k:Kit,side:number){
  k.at(side*7.36,4.3,side*41.8,side>0?Math.PI-.098:.098,()=>{
    k.box(0,-2.627,0,6.24,3.156,6.24,0x605744,stone)
    for(const t of [-1.382,-1.098])k.box(0,t,0,6.69,.269,6.69,0x766a50,stone)
    for(let i=0;i<5;i++){
      const r=5.7-i*.72,y=i*2.77
      k.box(0,y,0,r,3.04,r,0x853e2c,wood)
      k.box(0,y-.948,0,r+.78,.229,r+.78,0x403123,wood)
      for(let a=0;a<4;a++)k.at(0,y,0,a*Math.PI/2,()=>{
        // High openings have a lintel, mullions and a sill. Keep a
        // quiet sidescreen along the upper storeys of the timber shaft.
        const z=r/2
        pane(k,0,.052,z+.034,r*.646,1.64,0x402c25)
        for(const d of [-1,1]){
          const lit=(a+i+side+1)%3===0
          pane(k,d*r*.145,.087,z+.081,r*.23,1.327,lit?0xe39c53:0x2d3531,lit?shadePaper:wood,lit?0x86411d:0x242d29)
          pane(k,d*r*.145,.087,z+.116,.067,1.32,sill)
          pane(k,d*r*.422,.058,z+.026,.193,2.1,0xa25138)
        }
        pane(k,0,.781,z+.134,r*.643,.102,0x825330)
        pane(k,0,-.64,z+.127,r*.634,.126,0x9b6c3c)
        k.box(0,.907,z+.091,r+.16,.21,.4,0x2b4843,wood)
        k.box(0,-.807,z+.206,r+.589,.136,.37,0x88492e,wood)
      })
      tiles(k,y+1.15,r+3.14,r+3.14,1.69,false,0)
    }
    k.lathe(0,13.15,0,[[0,.346],[.421,.413],[.691,.23],[1.232,.201],[2.71,.158],[3.48,0]],brass,copper,7)
    for(let i=0;i<5;i++){
      const r=.556-.058*i
      k.pole(0,14.234+i*.283,0,.109,r,0xb78848,copper,8,r*.81)
    }
  })
  k.finish()
}

// Swept sprays overlap to form a crown, each with a different silhouette.
// A local seed keeps the upstream tea room and hanging lanterns stable.
export function shorePine(k:Kit,x:number,z:number,s:number,seed:number){
  const roll=seeded(seed),bark=0x493b31,lean=(roll()-.5)*s*.264
  const stem=(h:number):V=>[x+lean*h*h+.312*Math.sin(h*6),quayTop+s*h,z+.248*Math.sin(h*5)]
  for(let j=0;j<4;j++){
    const w=s*(.023-.0045*j)
    k.bar(stem(j*.2),stem(j*.2+.2),w,bark,wood,5,w-.0045*s)
  }
  for(let i=0;i<10;i++){
    const t=.263+.058*i,theta=seed*.517+i*2.489+roll()*.78
    const base=stem(t)
    const len=s*(.149+roll()*.108)*(1-.068*i)
    const axis=Math.cos(theta),across=Math.sin(theta)*.687
    const b:V=[base[0]+len*axis*.74,base[1]+len*.246,base[2]+len*across*.77]
    const m:V=[base[0]+len*axis,base[1]+len*.552,base[2]+len*across]
    k.bar(base,b,s*.008,bark,wood,4,.028)
    k.bar(b,m,.03,bark,wood,3,.018)
    const r=s*(.139-.0057*i),color=tint(pine,.975+.297*roll())
    // Several asymmetric tufts on one fork. The fine outer pairs are
    // for a view down the lane, not the reflection across the town.
    const tuft=(o:V,w:number,phase:number,detail:boolean)=>{
      const up:V=[o[0]+.23*w*axis,o[1]+w*(.207+.18*roll()),o[2]]
      const low:V=[o[0],o[1]-.183*w,o[2]]
      const points:V[]=[],n=detail?11:7
      for(let j=0;j<n;j++){
        const a=phase+TAU*(j+roll()*.29)/n
        const reach=w*(j%2?.693+.191*roll():.912+.21*roll())
        points.push([o[0]+reach*Math.cos(a),o[1]+w*(roll()-.507)*.351,o[2]+reach*Math.sin(a)*.85])
      }
      for(let j=0;j<n;j++){
        const u=points[j],v=points[(j+1)%n]
        k.tri(u,v,up,tint(color,.895+.23*roll()),leaf)
        k.tri(u,low,v,tint(color,.66+.19*roll()),leaf)
        if(detail&&j%2===0)k.detail(1,()=>{
          const dx=u[0]-o[0],dz=u[2]-o[2]
          const tip=tint(color,1.117)
          for(const a of [-.27,.051,.276]){
            const outer:V=[u[0]+.335*dx-dz*a,u[1]+w*(roll()-.791)*.385,u[2]+.335*dz+dx*a]
            k.tri(up,u,outer,tip,leaf)
            k.tri(low,outer,u,color,leaf)
          }
        })
      }
    }
    tuft(m,r*.863,theta,true)
    // In the outer arcades, only the top of a distant crown can rise
    // above the eaves. Keep a single continuous layer at that distance.
    if(Math.abs(x)>15)continue
    for(const sign of [-1,1]){
      const end:V=[m[0]+r*(axis*.402-sign*.663*Math.sin(theta)),
        m[1]+r*(roll()-.63)*.643,m[2]+r*(across*.503+sign*.687*axis)]
      tuft(end,r*(.566+.177*roll()),theta+.28*sign,false)
    }
  }
}

export function skyline(k:Kit){
  for(const side of [-1,1]){
    embankment(k,side)
    for(let j=0;j<9;j++){
      const x=(j-4)*8.48+3.64
      k.at(x,quayTop,side*(35.13+5.72*k.random()),side>0?Math.PI:0,
        ()=>house(k,3.27+k.random()*4.12,j+side))
      const z=side*(29.36+.88*k.random()),s=4+k.random()*7.42
      if(j!==4||side===1)shorePine(k,x+.96,z,s,1401+49*side+17*j)
      if(j%3===2)k.finish()
    }
    tower(k,side)
  }
}
