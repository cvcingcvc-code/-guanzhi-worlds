import {Kit,type V,wood,stone,copper,tint} from './kit'
import {pad,crossarm} from './cantilever'

type RoofPoint=(u:number,t:number,dy?:number)=>V
const recess=0x1e3535,ochre=0xa87b44,vermilion=0x873725,malachite=0x2c605d

/** Timber under a snowy roof. A straight chord across the curved upper
 * skin would expose snow underneath. Use the same break lines in pitch
 * and close the hip returns. Distant detail retains the entire soffit. */
export function soffit(k:Kit,p:RoofPoint,w:number,front:boolean,steps:number){
  const fields=Math.ceil(w/.79)
  for(let i=0;i<fields;i++){
    const a=2*i/fields-1,b=2*(i+1)/fields-1
    for(let j=0;j<steps;j++){
      const v=j/steps,q=(j+1)/steps
      k.quad(p(a,q,-.208),p(a,v,-.208),p(b,v,-.208),p(b,q,-.208),
        j===steps-1?0x50332b:recess,wood,j===steps-1?0x412b29:recess)
    }
    k.quad(p(a,1,-.256),p(b,1,-.256),p(b,1,-.185),p(a,1,-.185),0x762e23,wood,0xaf4b27)
    if(!front)continue
    k.detail(1,()=>{
      const edge=(u:number,dy:number):V=>{
        const [x,y,z]=p(u,1,dy)
        return [x,y,z+.008]
      }
      k.quad(edge(a,-.224),edge(b,-.224),edge(b,-.202),edge(a,-.202),ochre,copper)
      k.quad(p(a,.747,-.34),p(b,.747,-.34),p(b,.747,-.167),p(a,.747,-.167),malachite,wood,recess)
      k.quad(p(a,.708,-.344),p(a,.747,-.34),p(b,.747,-.34),p(b,.708,-.344),malachite,wood)
    })
  }
  if(!front)return
  // Keep the lower faces of the rafters perceptible at medium distance.
  // Only a close view needs the cheeks, painted end grain and gold line.
  const count=Math.ceil(w/.351),du=.127/w
  for(let i=0;i<count;i++){
    const u=(i+.5)*2/count-1
    const left=u-du,right=u+du
    const color=tint(malachite,i%3===0?1.012:.91)
    for(const [v,q] of [[.5,.75],[.75,.993]]){
      const a=p(left,v,-.327),b=p(right,v,-.327),c=p(right,q,-.327),d=p(left,q,-.327)
      k.detail(1,()=>k.quad(a,b,c,d,color,wood,malachite))
      k.detail(2,()=>{
        k.quad(a,d,p(left,q,-.179),p(left,v,-.179),recess,wood,color)
        k.quad(b,c,p(right,q,-.179),p(right,v,-.179),recess,wood,color)
      })
    }
    k.detail(2,()=>{
      k.quad(p(left,.993,-.332),p(right,.993,-.332),p(right,.993,-.204),p(left,.993,-.204),vermilion,wood)
      k.quad(p(left,.966,-.331),p(right,.966,-.331),p(right,.972,-.331),p(left,.972,-.331),ochre,copper)
      k.quad(p(u,.994,-.309),p(u+du*.69,.994,-.274),p(u,.994,-.24),p(u-du*.69,.994,-.274),ochre,copper)
    })
  }
}

// A short connecting bay between the existing model (set well back)
// and the two wings. The paired lamps and plaque hang from a real beam.
export function gateway(k:Kit){
  const ink=0x153b43,teal=0x285657
  k.box(0,6.817,-.841,6.49,1.65,3.665,recess,wood)
  k.box(0,6.011,1.231,6.768,.258,.805,teal,wood)
  k.box(0,6.159,1.154,6.84,.104,.914,ink,wood)
  k.box(0,6.069,1.65,6.77,.039,.048,ochre,copper)
  for(const sign of [-1,1]){
    // Tie the .827 scale study's sill (x=±2.556) into the wings
    // (x=±3.19). This return runs down to the podium, over its edge.
    k.box(sign*2.871,.108,-1.982,.706,.27,1.479,0x999690,stone)
    k.box(sign*2.871,3.133,-2.197,.706,5.793,1.094,0x581918,wood)
    k.box(sign*2.982,4.605,-1.27,.554,3.08,1.613,vermilion,wood)
    k.box(sign*1.196,5.87,1.463,.152,.332,.17,0x7a3320,wood)
    k.box(sign*1.552,5.832,1.044,.171,.164,.253,0x902d1d,wood)
    k.pole(sign*1.56,5.235,1.07,.546,.022,0x352420,wood)
    // The outward-facing ledger bears the crosspieces above the plaque.
    k.box(sign*1.772,6.909,1.078,.199,1.492,.362,0x962f20,wood)
    for(const n of [0,1,2]){
      const x=sign*1.772,h=6.266+n*.46,z=1.463+n*.179
      k.box(x,h,z,.32,.19,.915,teal,wood)
      k.box(x,h-.062,z+.407,.387,.104,.147,0xb24e29,wood)
      k.box(x,h+.135,z+.286,.858,.132,.19,ink,wood)
      for(const d of [-1,1])k.box(x+d*.32,h+.249,z+.292,.17,.095,.206,ochre,wood)
    }
  }
  k.detail(1,()=>{
    for(let j=-2;j<=2;j++){
      const x=1.08*j
      k.slab(x,5.991,-.614,.99,2.669,0x402d2b,wood)
      for(const d of [-1,1])k.box(x+d*.516,5.947,-.619,.064,.143,2.952,teal,wood)
      k.box(x,5.966,-.585,.964,.064,.11,0x93442d,wood)
    }
    for(let j=-4;j<=4;j++){
      const x=.331*j
      k.box(x,6.872,1.074,.105,1.45,.23,j%2?teal:ink,wood)
      for(const h of [6.363,7.136])k.box(x,h,1.199,.153,.154,.061,0x9a4730,wood)
    }
    k.box(0,7.418,1.536,4.721,.289,1.465,teal,wood)
    k.box(0,7.357,2.293,4.78,.048,.101,ochre,copper)
  })
}

// Let the end of each cantilever remain visible in front of the purlin.
// Use a shared proportional course for the court and its side galleries.
export function bearing(k:Kit,x:number,z:number,h:number,r:number){
  const blue=0x244858
  k.box(x,h-.185,z,r*2.38,.185,r*2.15,blue,wood)
  k.box(x,h-.011,z+.164,r*3.92,.17,r*1.49,malachite,wood)
  k.box(x,h+.226,z+.594,r*5.48,.184,.418,blue,wood)
  const scale=r/.37
  for(const d of [-1,1]){
    const q=x+d*1.47*r
    k.box(q,h+.089,z+.544,.206*scale,.158,1.186,blue,wood)
    k.detail(1,()=>{
      k.at(q,h,z,0,()=>{
        pad(k,scale,vermilion)
        crossarm(k,scale,malachite)
      })
      k.box(q,h+.093,z+1.14,.169*scale,.117,.031,ochre,wood)
    })
    k.detail(2,()=>{
      for(const s of [-1,1])k.box(q+s*.235*scale,h+.421,z+.87,.14*scale,.05,.231,ochre,wood)
      k.box(q,h+.093,z+1.159,.083*scale,.053,.016,0x78231c,wood)
    })
  }
}
