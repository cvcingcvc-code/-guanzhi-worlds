import {Kit,seeded,tint,wet,type V} from './kit'
import {bank} from './places'

// The long seams follow the water. Break the cross joints between rows
// including at a batch boundary. Keep every height relative to the walk
// plane and the two ends of a course independent of the camera's LOD.
const courses=[5.338,5.99,6.824,7.642,8.369,9.233,10.399]
const slabs=[5,4,4,4,4,5]
const phase=[.16,.77,.24,.87,.21,.713]
const colors=[0x817e71,0x79796e,0x817e74,0x78786e,0x777869,0x838073]
export const stretch=5.39
export const middle=(j:number)=>j*stretch-27.24

function flag(k:Kit,left:number,right:number,start:number,end:number,random:()=>number,color:number){
  const h=bank+random()*.004-.002
  const seam=.003+.003*random()
  const wear=.006+.009*random()
  const edge=seam+wear
  const top=tint(color,.89+.21*random())
  const cut=(d:number,y:number):V[]=>[
    [left+d,y,end-d],[right-d,y,end-d],[right-d,y,start+d],[left+d,y,start+d]
  ]
  const plane=cut(edge,h)
  k.quad(plane[0],plane[1],plane[2],plane[3],top,wet)
  // Reserve chipped edges for walking distance. With just the upper
  // faces the bed still fills the joints, also in the mirror.
  k.detail(2,()=>{
    const lip=cut(seam,bank-.006)
    for(let i=0;i<4;i++){
      const next=(i+1)%4
      k.quad(lip[i],lip[next],plane[next],plane[i],tint(top,.79),wet,tint(top,1.07))
    }
  })
}
export function paving(k:Kit,side:number,j:number){
  const z=middle(j)
  const random=seeded(11473+j*5927+side*991)
  k.slab(side*7.853,bank-.007,z,5.158,stretch,0x504e47)
  // Emit the same number of random samples as the original 5 by 6
  // grid. Shops, signs and trees share the river's procedural stream.
  for(let i=0;i<30;i++)k.random()
  for(let r=0;r<slabs.length;r++){
    const a=side*courses[r],b=side*courses[r+1]
    const pitch=stretch/slabs[r]
    const joint=(i:number)=>z-stretch/2+(i+phase[r])*pitch+(i>0&&i<slabs[r]?(random()-.5)*.275:0)
    let start=joint(0)
    for(let i=1;i<=slabs[r];i++){
      const end=joint(i)
      flag(k,Math.min(a,b),Math.max(a,b),start,end,random,colors[r])
      start=end
    }
  }
}
