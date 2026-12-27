import {Kit,wood,copper,type V,tint} from './kit'

// A dark, rising timber, cut from one continuous section. Facets keep
// the worn arrises distinct from the end grain in a raking close-up.
export function diagonal(k:Kit,size:number,colour:number,lip:number,red:number){
  const profile=[[-.62,-1],[.62,-1],[1,-.6],[1,.79],[.76,1],[-.76,1],[-1,.79],[-1,-.6]]
  const ring=(z:number,top:number,bottom:number,r:number)=>profile.map(([x,y]):V=>[x*r*size,((top+bottom)+y*(top-bottom))*.5*size,z*size])
  function close(section:V[],colour:number,front:boolean){
    const p=front?section:[...section].reverse()
    for(let i=1;i<p.length-1;i++)k.tri(p[0],p[i],p[i+1],colour,wood)
  }
  function skin(a:V[],b:V[],base:number,metal=false){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      const wash=i===0?.89:i===1||i===7?1.17:i===3||i===5?1.09:1
      k.quad(a[i],a[j],b[j],b[i],tint(base,wash),metal?copper:wood)
    }
  }
  const foot=ring(.13,-.379,-.463,.087),knee=ring(.572,-.16,-.342,.083)
  const seat=ring(.662,-.101,-.305,.081),head=ring(.84,-.098,-.257,.078)
  const fillet=ring(.854,-.103,-.252,.073),face=ring(.853,-.126,-.23,.051)
  close(foot,colour,false)
  skin(foot,knee,colour)
  skin(knee,seat,colour)
  skin(seat,head,colour)
  skin(head,fillet,tint(colour,1.42))
  skin(fillet,face,lip,true)
  close(face,red,true)
}

// A tapered bearing pad widens to meet the transverse beam. Keep a
// shallow overlap, including for the small galleries across the court.
export function pad(k:Kit,s:number,red:number){
  const section=(y:number,r:number,d:number):V[]=>[
    [-r*s,y,.881+d],[r*s,y,.881+d],[r*s,y,.881-d],[-r*s,y,.881-d]
  ]
  const sole=section(.127,.087,.08),neck=section(.204,.147,.141)
  const seat=section(.251,.147,.141)
  k.quad(sole[3],sole[2],sole[1],sole[0],red,wood)
  k.quad(seat[0],seat[1],seat[2],seat[3],red,wood)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    k.quad(sole[i],sole[j],neck[j],neck[i],tint(red,.74),wood,red)
    k.quad(neck[i],neck[j],seat[j],seat[i],tint(red,1.09),wood,tint(red,.89))
  }
}

// The underside rises in short cuts towards the ends of the arm,
// leaving the middle bearing flat on its pad.
export function crossarm(k:Kit,s:number,blue:number){
  const p=(x:number,y:number,front=true):V=>[x*s,y,front?.987:.799]
  const cuts=[[.143,.2485],[.211,.258],[.265,.2825],[.298,.322],[.3165,.334]]
  const r=.3165,h=.4035
  k.quad(p(-r,h),p(r,h),p(r,h,false),p(-r,h,false),blue,wood)
  k.quad(p(-.143,.2485,false),p(.143,.2485,false),p(.143,.2485),p(-.143,.2485),tint(blue,.72),wood)
  for(const sign of [-1,1]){
    const q=(x:number,y:number):V=>p(x*sign,y,sign>0)
    const back=(x:number,y:number):V=>p(x*sign,y,sign<0)
    const end=cuts.at(-1)![1]
    k.quad(q(r,end),back(r,end),back(r,h),q(r,h),tint(blue,.83),wood,blue)
    for(let i=1;i<cuts.length;i++){
      const [a,y]=cuts[i-1],[b,z]=cuts[i]
      k.quad(back(a,y),back(b,z),q(b,z),q(a,y),tint(blue,.68+.088*i),wood)
    }
  }
  for(const sign of [-1,1]){
    const q=(x:number,y:number):V=>p(sign*x,y,sign===1)
    const edge=cuts.slice().reverse().map(([x,y])=>[-x,y]).concat(cuts)
    for(let i=1;i<edge.length;i++){
      const [a,y]=edge[i-1],[b,z]=edge[i]
      k.quad(q(a,y),q(b,z),q(b,h),q(a,h),tint(blue,.81),wood,tint(blue,1.12))
    }
  }
}
