import {willowStem,type Stem} from './willow-form'
import {bank,bridgeHeight,bridges,floor,terraceWalls,parapets,firstPost,lastPost,props,type Land,type Point} from './places'

/** Metres. The occlusion envelope follows the architecture in river.ts and palace.ts.
 * Ray tests are independent of draw distance, trim LOD and the water reflection.
 * Leaves, transparent rain and thin latticework are deliberately not solid walls. */
export type Eye=Point&{y:number}
const arches=bridges.map(z=>[z-1.592,z+1.592])
function mass(land:Land,x:number,y:number,z:number,margin:number){
  const ax=Math.abs(x)
  if(land==='snow'){
    if(ax>16.23-margin||z< -18.1+margin||z>20.27-margin)return true
    const ground=floor(land,x,z)
    if(z< -7.9+margin&&z> -12.84-margin){
      for(const [l,r] of terraceWalls){
        if(ax<l-.035-margin||ax>r+.035+margin)continue
        if(y<2.03+margin||Math.abs(z+8.185)<.14+margin&&y<3.14+margin)return true
      }
      if(z< -8+margin&&z> -12.79-margin){
        const u=(z-firstPost)*4/(lastPost-firstPost)
        const crown=Math.abs(u-Math.round(u))<.142+margin
        for(const x0 of parapets)if(Math.abs(ax-x0)<.185+margin&&y<ground+(crown?1.17:.766)+margin)return true
      }
    }
    return y<ground+margin
  }
  if(ax<5.42){
    for(const [a,b] of arches){
      if(z<a-margin||z>b+margin)continue
      const arch=-.21+2.91*Math.sqrt(Math.max(0,1-(x/4.86)**2))
      if(y>arch-margin&&y<bridgeHeight(x)+margin)return true
    }
    return y<-.01
  }
  if(y<bank+margin)return true
  if(ax>8.52-margin&&y>3.65-margin&&y<4.29+margin)return true
  if(ax<9.67-margin)return false
  return x>0||x< -14.08+margin||z<.56+margin||z>6.19-margin||y>3.68-margin
}

type Obstacle={x:number;z:number;top:number;r:number;bottom?:number;stem?:Stem[]}
const furniture:Record<Land,Obstacle[]>={snow:[],river:[]}
const sizes={
  bamboo:[1.56,.31],lamp:[2.38,.39],tree:[3.71,.247],plum:[3.27,.218],pillar:[4.68,.275],
  basket:[1.16,.4],table:[.96,.58],vessel:[1.86,.599],
  lion:[1.95,.744],rock:[1.28,.7],stele:[2.36,.46]
}
for(const land of ['river','snow'] as const){
  for(const obj of props[land]){
    if(obj.kind==='tree'){
      const stem=willowStem(obj.z)
      furniture.river.push({x:obj.x,z:obj.z,top:bank+stem[stem.length-1].at[1],bottom:bank-.06,r:1.38,stem})
      continue
    }
    const [h,r]=sizes[obj.kind]
    furniture[land].push({x:obj.x,z:obj.z,top:floor(land,obj.x,obj.z)+h,r:Math.min(obj.r,r)})
  }
}
for(const a of [-1,1]){
  furniture.river.push({x:-9.151,z:3.38+2.19*a,top:3.99,r:.342,bottom:2.76})
}
function interiors(land:Land,x:number,y:number,z:number,m:number,endpoint?:Point){
  for(const o of furniture[land]){
    if(y>=o.top+m||o.bottom!==undefined&&y<o.bottom-m)continue
    let dx=x-o.x,dz=z-o.z,r=o.r
    if(Math.abs(dx)>r+m||Math.abs(dz)>r+m)continue
    if(endpoint&&Math.abs(endpoint.x-o.x)<.1&&Math.abs(endpoint.z-o.z)<.1)continue
    if(o.stem){
      const h=y-bank,sign=Math.sign(o.x)
      let j=1
      while(j<o.stem.length-1&&h>o.stem[j].at[1])j++
      const a=o.stem[j-1],b=o.stem[j]
      const f=Math.max(0,Math.min(1,(h-a.at[1])/(b.at[1]-a.at[1])))
      dx+=sign*(a.at[2]+f*(b.at[2]-a.at[2]))
      dz-=sign*(a.at[0]+f*(b.at[0]-a.at[0]))
      r=(a.r+f*(b.r-a.r))*1.05
    }
    if(dx*dx+dz*dz<(r+m)**2)return true
  }
  return false
}
export function cameraClear(land:Land,x:number,y:number,z:number){
  if(land==='river'){
    if(Math.abs(z)>27)return false
    if(Math.abs(x)<5.43&&bridges.some(b=>Math.abs(z-b)<1.78)&&y<bridgeHeight(x)+.91)return false
  }
  return !mass(land,x,y,z,.18)&&!interiors(land,x,y,z,.12)
}
export function unobstructed(land:Land,o:Eye,p:Point,y:number){
  const x=p.x-o.x,z=p.z-o.z,h=y-o.y
  const n=Math.ceil(Math.sqrt(x*x+z*z+h*h)/.13)
  for(let i=1;i<n;i++){
    const f=i/n,a=o.x+x*f,b=o.z+z*f,c=o.y+h*f
    if(mass(land,a,c,b,0)||interiors(land,a,c,b,0,p))return false
  }
  return true
}
export function groundTarget(land:Land,o:Eye,d:Eye,valid:(land:Land,x:number,z:number)=>boolean){
  // A tap must hit a visible walkable surface. A ray ending in the water,
  // a wall or an obstacle never goes on to seek ground behind it.
  for(let t=.14;t<51;t+=.075){
    const x=o.x+d.x*t,z=o.z+d.z*t,y=o.y+d.y*t
    if(y<0)return
    const clearance=y-floor(land,x,z)
    if(clearance<=0&&valid(land,x,z))return clearance>-.16?{x,z}:undefined
    if(mass(land,x,y,z,0)||interiors(land,x,y,z,0))return
  }
}
