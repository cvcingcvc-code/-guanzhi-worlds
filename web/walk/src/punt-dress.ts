import {type Kit,type V,complexion,robe,tint,wood,copper} from './kit'
import {visage} from './countenance'
import {TAU} from './places'

const skin=0xb77e58,beard=0x3a2e29,indigo=0x22333a,coat=0x3a565e
const flax=0xbca078,straw=0xb38148,bindings=0x754627,shoe=0x282422
export function boatman(k:Kit,near:boolean){
  if(near)visage(k,skin)
  else k.ball(0,1.584,.006,.106,.134,.134,skin,complexion,8,5)
  k.lathe(0,0,.016,[[1.645,.116],[1.667,.138],[1.728,.116],[1.749,0]],0x454340,robe,near?21:9,1.176)
  // A shallow, slightly tipped reed hat, its rim raised toward the face.
  const n=near?26:10
  const point=(y:number,r:number,a:number):V=>[r*Math.sin(a),y-.113*r*Math.cos(a),.014+r*Math.cos(a)]
  const hat=[[1.668,.131],[1.643,.305],[1.665,.321],[1.754,.166],[1.819,.056],[1.824,0]]
  // Clockwise viewed from above, bottom ring first.
  k.rings(n,hat.length,robe,(j,i)=>{
    const [y,r]=hat[j]
    return [point(y,r,TAU*i/n),tint(j<2?bindings:straw,.837+.23*Math.sin(2.74*i))]
  })
  if(!near)return
  for(let j=0;j<n;j++){
    const a=j*TAU/n,b=(j+1)*TAU/n
    k.bar(point(1.657,.317,a),point(1.657,.317,b),.008,bindings,robe,5)
    if(j%2===0)k.bar(point(1.668,.317,a),point(1.819,.056,a),.0037,0xd1a262,robe,4)
  }
  for(const [height,r] of [[1.702,.263],[1.798,.101]]){
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n
      const colour=r<.11?0x743c25:0x82552b
      k.bar(point(height,r,a),point(height,r,b),r<.11?.008:.0027,colour,robe,4)
    }
  }
  k.lathe(0,1.817,.014,[[0,.056],[.025,.04],[.029,0]],bindings,wood,12)
  // Split whiskers leave the mouth and lower lip visible.
  for(const sign of [-1,1]){
    k.bar([sign*.006,1.544,-.116],[sign*.052,1.525,-.099],.005,beard,robe,6,.011)
    k.bar([sign*.052,1.525,-.099],[sign*.065,1.482,-.087],.011,beard,robe,6,.0016)
  }
  k.rings(21,4,robe,(j,i)=>{
    const a=i*TAU/21,r=[.007,.034,.056,.057][j]
    const y=[1.424,1.447,1.484,1.502][j]-.009*Math.sin(3*a)
    return [[Math.sin(a)*r,y,-.092+.035*Math.cos(a)],tint(beard,i%4?1:1.54)]
  })
}

export function jacket(k:Kit,near:boolean){
  const n=near?16:7
  const cut=[[.907,.201],[1.009,.193],[1.112,.189],[1.302,.219],[1.395,.214],[1.453,.079]]
  if(near){
    k.rings(32,cut.length,robe,(j,i)=>{
      const [y,r]=cut[j],a=TAU*i/32
      const fold=Math.sin(9*a+.49*j)+.41*Math.sin(13*a)
      return [[Math.sin(a)*(r+fold*.006),y,.746*Math.cos(a)*(r+fold*.005)],
        tint(coat,.948+.071*fold-.107*Math.max(0,j-3))]
    })
  }else k.lathe(0,0,0,cut,coat,robe,6,.75)
  k.lathe(0,0,0,[[1.392,.077],[1.477,.079],[1.525,.066]],skin,complexion,n)
  k.lathe(0,0,0,[[1.398,.149],[1.453,.103],[1.464,.088]],indigo,robe,n)
  k.lathe(0,0,0,[[.955,.212],[1.013,.209]],bindings,robe,n,.791)
  // The facing follows the chest radius down to the right seam. A
  // straight diagonal tube disappeared into the convex chest in profile.
  function strip(c:number,start:number,end:number,y:number,h:number,width:number,z:number){
    const count=near?12:4
    const edge=(i:number,side:number):V=>{
      const t=i/count,level=y+(h-y)*t
      const x=start+(end-start)*t+side*width
      let j=1
      while(j+1<cut.length&&cut[j][0]<level)j++
      const [base,r]=cut[j-1],[top,u]=cut[j]
      const rad=r+(u-r)*(level-base)/(top-base)+.009
      const front=Math.max(level>1.389?.102:0,.75*Math.sqrt(Math.max(0,rad*rad-x*x)))
      return [x,level,-front-z]
    }
    for(let i=0;i<count;i++)k.quad(edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),c,robe)
  }
  strip(flax,.068,0,1.444,1.292,.018,.007)
  strip(indigo,.107,.024,1.428,1.268,.02,.008)
  strip(flax,-.071,.155,1.444,1.191,.016,.013)
  strip(indigo,-.117,.123,1.427,1.165,.023,.014)
  if(near){
    k.bar([.132,1.221,-.148],[.157,1.219,-.119],.007,0xb08b5f,copper,7)
    k.lathe(0,0,0,[[.969,.214],[.989,.216]],0xb28149,robe,18,.794)
    k.ball(-.126,.982,-.141,.044,.036,.026,0x885333,robe)
  }
  const strands=near?29:9
  for(let i=0;i<strands;i++){
    const a=(i/(strands-1)-.5)*4.007
    const x=Math.sin(a),z=Math.cos(a)
    const p:V=[.107*x,1.444,.097*z+.026]
    const q:V=[.318*x,1.349,.218*z+.025]
    const end:V=[.337*x,1.267-.137*z+.032*Math.cos(i*1.517),.267*z+.008]
    const c=tint(straw,.759+.237*Math.sin(i*3.71))
    k.bar(p,q,near?.017:.05,c,robe,near?4:3,near?.027:.073)
    k.bar(q,end,near?.027:.071,c,robe,near?4:3,near?.011:.035)
  }
}
export function stance(k:Kit,near:boolean){
  const n=near?10:5
  k.lathe(0,0,0,[[.703,.235],[.826,.207],[.976,.194]],indigo,robe,n,.771)
  if(near)k.lathe(0,0,0,[[.704,.241],[.728,.238]],0x6e7167,robe,n,.788)
  for(const s of [-1,1]){
    const x=.205*s,z=.102*s
    k.bar([x,.089,z],[s*.158,.442,z-.058],.065,indigo,robe,n,.083)
    k.bar([s*.158,.398,z-.058],[s*.107,.83,0],.097,indigo,robe,n,.115)
    k.bar([x,.105,z],[s*.166,.37,z-.049],.071,0x756550,robe,n,.081)
    if(near)for(let i=0;i<6;i++){
      const f=i/6
      k.bar([x*(1-.19*f),.129+.229*f,z-.049*f],[x*(1-.19*f),.14+.229*f,z-.049*f],.075+.008*f,flax,robe,n)
    }
    k.at(x,0,z,-s*.26,()=>{
      k.lathe(0,0,-.044,[[0,.062],[.015,.073],[.041,.071]],0x927049,robe,n,2.02)
      k.lathe(0,0,-.044,[[.036,.071],[.086,.07],[.129,.053],[.149,0]],shoe,robe,n,1.94)
    })
  }
}
export function sleeve(k:Kit,near:boolean,lower:boolean){
  const n=near?10:5
  if(!lower)k.lathe(0,0,0,[[-.313,.088],[-.207,.107],[-.081,.112],[.029,.081],[.064,0]],coat,robe,n)
  else{
    k.ball(0,0,0,.094,.086,.095,coat,robe,n,4)
    k.lathe(0,0,0,[[-.276,.041],[-.207,.043],[-.067,.065]],skin,complexion,n)
    k.lathe(0,0,0,[[-.156,.071],[-.094,.092],[.015,.092]],indigo,robe,n)
    k.lathe(0,0,0,[[-.153,.071],[-.134,.084],[-.107,.089]],flax,robe,n)
    if(near)k.lathe(0,0,0,[[-.238,.047],[-.209,.048]],bindings,robe,n)
  }
}
export function grasp(k:Kit,s:number,near:boolean){
  k.ball(.018*s,0,.008,.043,.066,.049,skin,complexion,near?8:5,4)
  if(!near)return
  for(let i=0;i<4;i++)k.ball(-.013*s,.026-i*.018,-.022,.033,.011,.021,skin,complexion,7,4)
  k.ball(-.008*s,.032,.018,.034,.021,.025,skin,complexion,7,4)
}
