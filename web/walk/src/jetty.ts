import {type Material} from 'three'
import {Kit,wood,copper,tint} from './kit'
import {docks,type Pier} from './boat'
import {slip,boardTop,edge,rim} from './landing'

/** Two underslung rails support close-set boards. They only span the gap
 * while the hull is stationary, so they cannot clip the bow as it turns. */
export function gangway(material:Material,port:Pier){
  const k=new Kit(material),end=Math.abs(docks[port].x)+rim
  const run=5.34-end,z=slip(port).z,s=edge(port)
  k.at(s*(5.34+end)*.5,boardTop,z,0,()=>{
    for(const side of [-1,1]){
      k.box(0,-.082,side*.232,run,.069,.083,0x563523,wood)
      k.box(0,-.024,side*.341,run,.067,.043,0x875126,wood)
    }
    const n=10
    for(let i=0;i<n;i++){
      const x=(i+.5-n*.5)*run/n
      k.box(x,-.026,0,run/n-.006,.052,.654,tint(0xa87346,.88+.2*k.random()),wood)
      for(const side of [-1,1])k.pole(x,-.001,side*.231,.004,.012,0x583d24,copper,6)
    }
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const x=side*(run*.5-.068)-side*j*.018
      k.bar([x,.007,-.332],[x,.007,.332],.008,0xd6b07a,wood,6)
    }
  })
  k.finish()
  return k.group
}
