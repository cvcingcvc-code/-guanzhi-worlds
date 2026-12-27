import {Kit,type V,stone,wet,tint,seeded} from './kit'
import {bridgeHeight} from './places'

export const bridgeHalfWidth=1.53
const w=bridgeHalfWidth,span=4.86,rise=2.91,spring=-.21
// Split the ring by angle. Extrados joints open outwards, perpendicular to
// the curve of the intrados. The opening is also tested against the boat.
function radial(angle:number){
  const x=span*Math.sin(angle),y=spring+rise*Math.cos(angle)
  const dx=rise*Math.sin(angle),dy=span*Math.cos(angle)
  const s=Math.hypot(dx,dy),nx=dx/s,ny=dy/s
  let depth=.363
  for(let i=0;i<4;i++){
    const clearance=bridgeHeight(x+depth*nx)-.063-(y+depth*ny)
    if(clearance>=0)break
    depth=Math.max(.139,depth+clearance*.669)
  }
  return (part:number,z:number):V=>[x+nx*part*depth,y+ny*part*depth,z]
}
export function archRing(k:Kit,important:boolean){
  const random=seeded(important?9213:261)
  const n=important?35:29
  const angle=(i:number)=>Math.PI*(i/n-.5)
  for(let i=0;i<n;i++){
    const a=angle(i),b=angle(i+1)
    const left=radial(a),right=radial(b)
    const l=radial(a+.0021),r=radial(b-.0021)
    const voussoir=tint(0xb0a28a,.91+.153*random())
    const damp=tint(0x536552,.85+.147*random())
    const tone=i===(n-1)/2?0xc2b49b:Math.abs(a)>1.31?damp:voussoir
    // The soffit, including the centre of the span, is visible from the skiff.
    k.quad(left(0,-w),right(0,-w),right(0,w),left(0,w),tint(tone,.696),stone)
    k.detail(1,()=>{
      for(const s of [-1,1]){
        k.quad(left(-.011,s*w),l(-.011,s*w),l(-.011,0),left(-.011,0),0x424541,stone)
        k.quad(l(-.011,s*.55),r(-.011,s*.55),r(-.011,s*.568),l(-.011,s*.568),tint(tone,.468),stone)
      }
    })
    for(const sign of [-1,1]){
      const z=w*sign,front=z+sign*.061,inner=z+sign*.041
      const top=(point:V):V=>[point[0],bridgeHeight(point[0]),z]
      k.quad(left(0,z),right(0,z),top(right(0,z)),top(left(0,z)),0x736d60,stone,0x978a77)
      // Closed returns on all four sides. Mortar remains visible in the gap.
      k.quad(left(0,z),right(0,z),right(0,inner),left(0,inner),tint(tone,.73),stone)
      k.quad(left(0,inner),right(0,inner),right(1,inner),left(1,inner),0x454641,stone)
      k.quad(l(.046,front),r(.046,front),r(1,front),l(1,front),tint(tone,.938),stone,tone)
      k.quad(l(0,inner),r(0,inner),r(.046,front),l(.046,front),tint(tone,.81),stone)
      k.quad(l(1,front),r(1,front),r(1,z),l(1,z),tint(tone,.821),stone)
      k.detail(2,()=>{
        for(const end of [l,r])k.quad(end(.046,inner),end(.046,front),end(1,front),end(1,inner),tint(tone,.637),stone)
        // A shallow arris breaks the silhouette under raking light.
        k.quad(l(.928,front+.002*sign),r(.928,front+.002*sign),r(.98,front+.003*sign),l(.98,front+.003*sign),tint(tone,1.076),stone)
      })
    }
  }
  for(const side of [-1,1]){
    for(const sign of [-1,1]){
      const z=w*sign
      k.quad([span*side,spring,z],[5.41*side,spring,z],[5.41*side,bridgeHeight(5.41),z],[span*side,bridgeHeight(span),z],0x4e6051,stone,0x948878)
    }
    k.box(side*5.133,.173,0,.538,.706,3.06,0x696451)
  }
}

// The runner rises with the existing walking surface. Tread joints are
// shallow recesses and do not change the route or the height of the boot.
export function deckStone(k:Kit,a:number,b:number,i:number,c:number){
  const h=bridgeHeight
  const p=(x:number,z:number,d=0):V=>[x,h(x)+d,z]
  const tone=tint(c,i%5===1?1.069:1.013)
  k.quad(p(a,w),p(b,w),p(b,-w),p(a,-w),tone,wet,tint(tone,1.021))
  k.detail(1,()=>{
    for(const d of [-1,1]){
      const edge=d*1.064
      k.quad(p(a,edge,.002),p(b,edge,.002),p(b,d*1.451,.002),p(a,d*1.451,.002),tint(c,.906),wet,tint(c,.683))
      k.quad(p(a,edge,.003),p(b,edge,.003),p(b,d*1.081,.003),p(a,d*1.081,.003),0x585952,stone)
      const z=d*w,f=z+d*.038
      k.quad([a,h(a)-.13,f],[b,h(b)-.13,f],[b,h(b)-.065,f],[a,h(a)-.065,f],0x706756,stone,0xa99c81)
    }
    if(i%2===1)k.quad(p(a,-1.05,.003),p(a+.012,-1.05,.003),p(a+.012,1.05,.003),p(a,1.05,.003),tint(c,.645),stone)
  })
}

// A perforated stone panel. Walkers see the river through the opening;
// shoot from the opposite bank to see the reverse without a second mesh.
export function pierced(k:Kit,x:number,z:number){
  const n=16
  const at=(i:number,band:number,face:number):V=>{
    const t=i*Math.PI*2/n,s=Math.sin(t),c=Math.cos(t)
    const outer=1/Math.max(Math.abs(s),Math.abs(c))
    const f=.802+.096*Math.cos(4*t)
    const u=band===2?.38*outer:(.322+.038*band)*f
    const v=band===2?.293*outer:(.207+.032*band)*f
    const p=x+u*c
    return [p,bridgeHeight(p)+.347+v*s,z+.064*face]
  }
  for(let i=0;i<n;i++){
    const j=i+1
    k.quad(at(i,0,-1),at(j,0,-1),at(j,0,1),at(i,0,1),0x6f6a61,stone)
    for(const f of [-1,1]){
      k.quad(at(i,0,f),at(j,0,f),at(j,2,f),at(i,2,f),0x897f72,stone,0xb6a995)
      k.detail(2,()=>k.quad(at(i,0,f*1.04),at(j,0,f*1.04),at(j,1,f*1.11),at(i,1,f*1.11),0xc1b4a2,stone,0x897d6c))
    }
  }
}
