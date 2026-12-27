import {type Kit,type V,robe,wood,fire,copper,tint} from './kit'
import {TAU} from './places'

const beam=0x512c1c,plank=0x9a5f35,reed=0xc59658,cord=0x4e2920
// All planks are cut from the same stations. Their upper and lower edges
// share the sheer at the two ends, including the simplified silhouette.
export function flatboat(k:Kit,near:boolean){
  const length=2.047,n=near?19:8
  const rise=(t:number)=>Math.pow(Math.abs(t),3)*.23
  const radius=(t:number)=>.564*(1-.89*t*t*t*t)
  const frame=(t:number,y:number,s:number):V=>[t*length,y+rise(t),s*radius(t)]
  const bands=near?[
    [-.51,.48,beam],[-.315,.81,0x522e20],[-.223,.89,0x74412a],[-.206,.905,beam],
    [-.11,.96,0x875132],[-.097,.965,beam],[.021,.992,0x864c2c],[.054,1,0x633523],[.071,1,0xc58f50]
  ]:[[-.51,.48,beam],[-.21,.92,0x663e26],[.026,1,0x86532e],[.071,1,0xd2a461]]
  for(let j=0;j<n;j++){
    const a=2*j/n-1,b=2*(j+1)/n-1
    for(const side of [-1,1]){
      const rail=(y:number,r:number,c:number,size:number)=>{
        const start=frame(a,y,side*r),end=frame(b,y,side*r)
        k.bar(start,end,size,c,wood,near?6:4)
      }
      for(let m=1;m<bands.length;m++){
        const [lo,q]=bands[m-1],[hi,r,c]=bands[m]
        const p=frame(a,lo,side*q),v=frame(b,lo,side*q),u=frame(b,hi,side*r),w=frame(a,hi,side*r)
        if(side>0)k.quad(p,v,u,w,c,wood)
        else k.quad(v,p,w,u,c,wood)
      }
      if(near){
        rail(.077,.974,beam,.026)
        rail(-.11,.976,0xbb8051,.012)
        k.quad(frame(a,.072,side),frame(b,.072,side),frame(b,-.046,.836*side),frame(a,-.046,.836*side),0x6e4129,wood)
      }
    }
    const c=tint(plank,.77+.237*Math.sin(j*2.231))
    // The dry central footboard is level, even when the ends turn up.
    const board=(t:number,r:number):V=>[t*length,rise(t)*Math.max(0,Math.abs(t)*2-1)-.032,r*radius(t)*.979]
    k.quad(board(a,-1),board(a,1),board(b,1),board(b,-1),c,wood)
    if(near&&j>0)k.bar(board(a,-.957),board(a,.957),.006,beam,wood,4)
  }
  k.box(0,-.041,0,1.19,.068,1.024,beam,wood,0x956036)
  if(near){
    // Vary the grain along the slats. The feet stay planted at these
    // points, so bake their soft contact into the moving footboard.
    const plankTone=(x:number,z:number)=>{
      const s=x<0?-1:1
      const along=z-.102*s+.052
      const side=x-.205*s+.026*s
      const footprint=along*along*42+side*side*117
      return tint(0xa0693f,1-.72*Math.exp(-footprint)-.16*Math.exp(-5*(x*x+z*z)))
    }
    const nx=15,nz=10
    for(let j=0;j<nx;j++)for(let i=0;i<nz;i++){
      const x=(j/nx-.5)*1.19,u=((j+1)/nx-.5)*1.19
      const z=(i/nz-.5)*1.024,v=((i+1)/nz-.5)*1.024
      k.quad([x,-.002,v],[u,-.002,v],[u,-.002,z],[x,-.002,z],plankTone(.5*(x+u),v),wood,plankTone(.5*(x+u),z))
    }
  }
  for(const s of [-1,1]){
    k.box(s*2.047,.053,0,.088,.52,.129,beam,wood,0xbd8150)
    k.box(s*1.911,.226,0,.286,.087,.348,0x5b392b,wood,0xad7b44)
    if(near){
      k.box(s*.737,-.006,0,.15,.063,1.02,0x562d1a,wood,0xb0773c)
      for(let i=0;i<5;i++)k.bar([s*(1.83+.02*i),.263,-.154],[s*(1.83+.02*i),.263,.154],.012,tint(reed,.85+.058*i),robe,6)
      k.pole(s*1.684,.041,0,.244,.043,beam,wood)
      k.pole(s*1.684,.267,0,.059,.057,0x976135,wood)
    }
  }
  if(near)for(let j=0;j<5;j++)k.box((j-2)*.236,.0001,0,.008,.001,1.008,0x543425,wood)
  burden(k,near)
}
function burden(k:Kit,near:boolean){
  // Woven creel, lid tied down, a smaller upturned scoop at the bow.
  const n=near?15:6
  k.at(-1.161,-.059,0,0,()=>{
    k.lathe(0,.026,0,[[0,.20],[.099,.28],[.346,.312],[.414,.298],[.461,.233],[.48,0]],0xa77138,wood,n)
    k.lathe(0,.026,0,[[.393,.323],[.438,.321],[.468,.276],[.501,.142],[.502,0]],0xd2a65d,wood,n)
    if(near){
      for(let i=0;i<15;i++){
        const a=TAU*i/15,p=(h:number,r:number):V=>[r*Math.sin(a),h,r*Math.cos(a)]
        k.bar(p(.096,.26),p(.39,.31),.008,0x76522d,wood,4)
      }
      for(let i=0;i<9;i++)k.lathe(0,.135+.029*i,0,[[0,.286+.0038*i],[.009,.288+.0038*i]],i%3?0xc2934d:0x6f492a,wood,n)
      for(const s of [-1,1]){
        k.bar([0,.547,0],[0,.476,s*.32],.011,cord,robe)
        k.bar([0,.476,s*.32],[0,.105,s*.294],.011,cord,robe)
      }
    }
  })
  if(near){
    k.lathe(1.251,-.018,.189,[[0,.119],[.092,.181],[.131,.185],[.133,.169],[.034,.117],[.033,0]],0xbb8952,wood,16)
    for(let j=0;j<3;j++){
      const ring=(i:number):V=>[1.048+(.244-.012*j)*Math.cos(TAU*i/13),-.008+.021*j,(-.106+.191*Math.sin(TAU*i/13))]
      for(let i=0;i<13;i++)k.bar(ring(i),ring(i+1),.015,tint(reed,.78+.046*j),robe,4)
    }
  }
  // A hooded oil light with an arched wire handle. Its placement leaves
  // the pole stroke clear of both the lamp and the passenger channel.
  const x=1.531,z=-.093
  k.pole(x,.012,z,.149,.114,beam,wood,n)
  k.lathe(x,.143,z,[[.008,.056],[.081,.096],[.206,.089],[.254,.061]],0xffc772,fire,n)
  k.lathe(x,.132,z,[[.255,.118],[.282,.118],[.336,.054],[.358,.039],[.359,0]],0x553321,copper,n)
  if(near){
    for(const side of [-1,1])k.bar([x+side*.089,.128,z],[x+side*.097,.394,z],.011,0x2d221a,copper)
    const wire=(i:number):V=>[x+.107*Math.cos(i*Math.PI/12),.393+.211*Math.sin(i*Math.PI/12),z]
    for(let i=0;i<12;i++)k.bar(wire(i),wire(i+1),.007,0x483225,copper,5)
  }
}
