import {DataTexture,LinearFilter,RGBAFormat} from 'three'
import {type Glow} from './kit'
import {berth} from './punt-stroke'
import {type Land,props,floor} from './places'

/**
 * Rasterise the contact patches and warm pools only once per walk. RGB(A) channels
 * are contact density, light near ground, waist height, upper storey. This also keeps
 * lights consistent across the reflected and player cameras, even behind the viewer.
 */
export function illumination(land:Land){
  const dim=512,unit=dim/64
  const data=new Uint8Array(dim*dim*4)
  const map=new DataTexture(data,dim,dim,RGBAFormat)
  map.magFilter=map.minFilter=LinearFilter
  function patch(x:number,z:number,rx:number,rz:number,channel:number,amount:number,power=2){
    const cx=(x+32)*unit-.5,cy=(z+32)*unit-.5,sx=rx*unit,sy=rz*unit
    for(let b=Math.max(0,Math.ceil(cy-sy));b<=Math.min(dim-1,cy+sy);b++){
      const dy=((b-cy)/sy)**2
      for(let a=Math.max(0,Math.ceil(cx-sx));a<=Math.min(dim-1,cx+sx);a++){
        const f=1-dy-((a-cx)/sx)**2
        if(f<=0)continue
        const at=(b*dim+a)*4+channel
        data[at]=Math.min(255,data[at]+255*amount*f**power)
      }
    }
  }
  function build(lamps:Glow[]){
    for(const item of props[land]){
      const r=item.r
      if(item.kind==='vessel'||item.kind==='table'){
        patch(item.x,item.z,1.06,1.42,0,.77)
        for(const a of [-1,1])for(const b of [-1,1])patch(item.x+.32*a,item.z+.68*b,.18,.185,0,.55)
      }else if(item.kind==='basket'){
        // Only the small foot touches the ground. A tree-sized patch blackens
        // the contents when viewed above the handle.
        patch(item.x,item.z,.65,.65,0,.68)
      }else{
        patch(item.x,item.z,r*2.8+.29,r*2.8+.29,0,.53)
        patch(item.x,item.z,r*1.49+.18,r*1.49+.18,0,.92)
      }
    }
    for(const sign of [-1,1]){
      if(land==='river'){
        for(let i=-24;i<26;i++){
          const tea=sign<0&&i>0&&i<7
          patch(sign*(tea?14.38:10.12),i,1.83,1.51,0,.41)
          patch(sign*5.02,i,.58,1.2,0,.36)
        }
      }else{
        for(let i=-18;i<=20;i++){
          patch(sign*16.34,i,3.51,1.86,0,.39)
          patch(i,sign*19.25,1.77,4.15,0,.41)
          if(Math.abs(i)>4.1)patch(i,-8,1.51,.76,0,.35)
        }
      }
    }
    if(land==='river'){
      // Soft bounce from the lamp. Its pool includes the short stroke
      // at this mooring, so no extra light pass or field upload is needed.
      patch(berth.x+.115,berth.z+1.39,1.65,2.78,1,.609,1.63)
      patch(berth.x+.175,berth.z+1.09,1.63,2.89,2,.483,1.83)
    }
    for(const l of lamps){
      const [x,y,z]=l.position,r=Math.max(1.3,l.scale*1.47)
      const h=y-floor(land,x,z)
      for(let i=0;i<3;i++){
        const dh=h-[0,1.78,4.23][i]
        patch(x,z,r,r,i+1,1/(1.05+.83*dh*dh),2.5)
      }
    }
    map.needsUpdate=true
  }
  return {map,build}
}
