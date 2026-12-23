import {Kit,stone,snow,wet,tint,type V,seeded} from './kit'
import {court,stoneHeight} from './places'
import {frost} from './craft'

// A swept court. The scattering on the verges has its own seed so that
// changing the joints cannot relocate a tree or change a single branch.
export function flags(k:Kit){
  const random=seeded(13518),end=1.441*1.5
  for(let j=-8;j<20;j++){
    // A running bond in broad stones, with a half stone on alternate courses.
    const joints=j%2?[-end,-1.434,0,1.434,end]:[-end,-.73,.73,end]
    for(let i=0;i<joints.length-1;i++){
      const tone=tint(0xb6ad9c,.936+.112*random())
      const l=joints[i]+.008,r=joints[i+1]-.008
      const f=j+.99,b=j+.01,h=court+random()*.003
      k.quad([l,h,f],[r,h,f],[r,h,b],[l,h,b],tone,wet,tint(tone,.976+random()*.042))
      k.detail(2,()=>{
        const edge=tint(tone,.74)
        k.quad([l,h-.009,f+.007],[r,h-.009,f+.007],[r,h,f],[l,h,f],edge,stone,tone)
        k.quad([l,h-.009,b-.007],[l,h-.009,f+.007],[l,h,f],[l,h,b],edge,stone,tone)
      })
    }
    if((j+1)%7===0)k.finish()
  }
}
export function steps(k:Kit,a:number){
  const w=a===0?8.43:3.84,n=a===0?5:3
  const random=seeded(Math.round(1463+100*a))
  for(let i=0;i<14;i++){
    const z=-8-(i+.5)*4.8/14,h=stoneHeight(z)+.046,front=z+.171
    const stoneColor=tint(0xafa796,.953+.099*k.random())
    const join=(j:number)=>a-w*.5+(j===0||j===n?j:j+(i%2?.238:-.137))*w/n
    // Keep the nosing and tread aligned to gait.support. Only the exposed
    // riser and the outer 13 mm of the bevel are lower than that surface.
    for(let j=0;j<n;j++){
      const l=join(j)+.004,r=join(j+1)-.004,tone=tint(stoneColor,.942+.133*random())
      k.quad([l,h-.132,front],[r,h-.132,front],[r,h-.013,front],[l,h-.013,front],tint(tone,.54),stone,tint(tone,.954))
      k.quad([l,h-.013,front],[r,h-.013,front],[r,h,front-.013],[l,h,front-.013],tint(tone,.97),stone,tint(tone,1.12))
      k.quad([l,h,front-.013],[r,h,front-.013],[r,h,z-.18],[l,h,z-.18],tone,wet,tint(tone,.73))
    }
    // Dark stone behind recessed joints, no sightline under the stairs.
    k.box(a,h-.113,z-.007,w,.19,.338,0x615d54)
    for(const side of [-1,1]){
      const x=a+side*w*.5,len=.15+random()**2*(a===0?.89:.643)
      let last:V=[x,h+.017,z+.136]
      let rim:V=[x,h+.031,z-.169]
      for(let m=1;m<=6;m++){
        const dx=x-side*len*m/6,f=m/6
        const depth=Math.sqrt(1-f)*(.221+.193*random())
        const p:V=[dx,h+.001,z-.164+Math.min(.29,depth)]
        const tip:V=[dx,h+.001+.029*(1-f),z-.169]
        k.quad(last,p,tip,rim,0x979897,snow,frost)
        last=p;rim=tip
      }
    }
  }
}
