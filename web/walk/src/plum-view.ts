import type {Observation} from './culture'
import {clamp} from './places'

// A short lateral track on the clear path east of the poetry plum.
// Aim at the paper behind the stone rim. Match the opening's projected
// height so the two compositions compare a change of viewpoint.
export const lastView=12
export const moon:[number,number,number]=[-16.41,2.31,15.16133]
export function plumView(step:number):Observation{
  const z=8.02+clamp(step,0,lastView)*.385,x=-10.18,y=1.95
  const span=Math.hypot(x-moon[0],y-moon[1],z-moon[2])
  return {name:'移步看梅',cue:'月窗不动，梅枝往哪边走？',from:[x,y,z],aim:moon,fov:360/Math.PI*Math.atan(2.02/span)}
}

// Trace the actual blossom centres through both ends of the moon
// window's reveal. Use some inset: a petal brushing the rim is not a
// blossom centred against the paper. Counts need not be shown as scores.
export function flowersInWindow(step:number,flowers:readonly (readonly [number,number,number])[]){
  const {from:[x,y,z]}=plumView(step)
  return flowers.filter(([a,b,c])=>{
    if(a>=x||a<=-16.12)return false
    for(const plane of [-16.12,-16.42]){
      const t=(plane-x)/(a-x)
      if(Math.hypot(y+t*(b-y)-moon[1],z+t*(c-z)-moon[2])>1.214)return false
    }
    return true
  }).length
}
