import type {Tap} from './night'

// The moving rim is about 16.4 cm long. For a small hanging hoop the
// distance from hinge to centre of percussion is about 1.5 radii.
// The thicker bottom edge shifts that point slightly down.
const max=1.17
const gravity=9.81,length=.133,restitution=.21
export const rest=.21
export const lightLift=.48
export const rotate=(delta:number,span:number)=>Math.min(max,Math.max(0,delta/Math.max(78,span*.34))*max)
export function touch(angle:number):Tap|undefined{
  if(!Number.isFinite(angle)||angle<rest||angle>max)return
  return angle<.74?'light':'full'
}
// Quarter of a pendulum period with the first finite-amplitude correction.
// A single tiny rebound loses 96% of the energy, then the metal settles.
export function fall(angle:number){
  const strike=Math.PI*.5*Math.sqrt(length/gravity)*(1+angle*angle/16)
  const end=strike*3
  return {strike,end,force:Math.sin(angle*.5)/Math.sin(max*.5),
    at(seconds:number){
      if(seconds<=0)return angle
      if(seconds>=end)return 0
      const phase=Math.PI*.5*seconds/strike
      return Math.abs(Math.cos(phase))*angle*(seconds<strike?1:restitution)
    }
  }
}
