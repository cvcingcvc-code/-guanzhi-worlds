import {TAU,floor,clamp,court,stoneHeight,type Land} from './places'
import type {Walker} from './navigation'

export type Footfall=Pick<Walker,'x'|'y'|'z'|'land'|'face'|'speed'|'paces'|'steps'>

// One cycle per two steps. During stance the sole moves backwards in the
// traveller's local frame by the distance the pelvis travels in world space.
export const cycle=1.434
export const walkingWidth=.097,stanceOffset=.01,stanceLead=.048
const tread=4.8/14
export function strideScale(p:Footfall){
  if(p.land==='snow'){
    const d=clamp(Math.min(-7.35-p.z,p.z+13.45)/.6,0,1)
    return 1-d*.239
  }
  if(Math.abs(p.x)>5.92)return 1
  const d=Math.abs(floor(p.land,p.x+.47,p.z)-floor(p.land,p.x-.47,p.z))
  return 1-clamp(d*.72,0,.49)
}
export function support(land:Land,x:number,z:number){
  if(land==='snow'&&z< -8&&z>= -12.8){
    const i=clamp(Math.floor((-z-8)/tread),0,13)
    return stoneHeight(-8-(i+.5)*tread)+.046
  }
  if(land==='snow'&&z>=-8)return court
  return floor(land,x,z)
}
export function stride(w:Footfall){
  const intensity=clamp(w.speed/1.67,0,1)
  const phase=(w.paces||w.steps)/cycle
  const scale=strideScale(w)
  const c=Math.cos(w.face),s=Math.sin(w.face)
  const step=w.land==='snow'&&w.z< -7.52&&w.z> -13.2
  const base=w.y
  const foot=(side:number)=>{
    const f=(phase+(side===1?0:.5))%1
    const u=Math.max(0,f*2-1)
    const swing=Math.sin(Math.PI*u)**2
    const reach=cycle*.25*(u===0?1-4*f:2*u*u*(3-2*u)-1-.25*Math.sin(TAU*u))
    const x=side*(walkingWidth+stanceOffset*(1-intensity))
    const forward=reach*intensity*scale+side*stanceLead*(1-intensity)
    const ground=(off:number)=>support(w.land,w.x+c*x+s*(forward+off),w.z+s*x-c*(forward+off))-base
    const low=ground(-.071),mid=ground(.035),high=ground(.166)
    const pitch=step?0:clamp(Math.atan2(high-low,.237),-.65,.65)
    const rise=step?Math.max(low,mid,high):Math.max(mid-.035*Math.tan(pitch),low+.071*Math.tan(pitch),high-.166*Math.tan(pitch))
    const lift=swing*intensity*(step?.163:.116)
    return {x,y:rise+lift+.002,z:-forward,pitch:pitch+Math.sin(TAU*u)*.172*intensity,lift}
  }
  const left=foot(-1),right=foot(1)
  // Keep the planted knee flexed, especially when the trailing foot is one riser below.
  const joint=(p:typeof left)=>p.y+.105*Math.cos(p.pitch)+
    Math.sqrt(Math.max(.16,.862**2-(p.z+.105*Math.sin(p.pitch))**2))
  const bob=(.024*Math.sin(TAU*phase)**2-.021)*intensity
  const hips=clamp(Math.min(.863+bob,joint(left),joint(right)),.703,.881)
  return {hips,left,right,swing:Math.cos(TAU*phase)*intensity,weight:Math.sin(TAU*phase)*intensity,
    intensity,grade:clamp((left.y-left.lift-right.y+right.lift)*Math.sign(right.z-left.z),-.19,.19)}
}

export type Foot=ReturnType<typeof stride>['left']
/** The knee points forwards in local -Z. Limb lengths remain equal. */
export function bend(hip:number,foot:Foot,segment=.431){
  const y=foot.y+.105*Math.cos(foot.pitch),z=foot.z+.105*Math.sin(foot.pitch)
  const down=hip-y,reach=Math.max(.1,Math.hypot(z,down))
  const angle=Math.atan2(-z,down),half=Math.acos(Math.min(1,reach/(segment*2)))
  const length=Math.max(segment,.5*reach)
  return {y,z,thigh:angle+half,calf:angle-half,length}
}
