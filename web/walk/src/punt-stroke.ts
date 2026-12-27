import {Vector3} from 'three'
import type {Kit} from './kit'
import {clamp,TAU} from './places'

// A small working punt waiting out the current. Coordinates in the rig
// have -Z toward the east bank, X along the hull and Y above the deck.
export const berth={x:3.41,z:12.98,deck:.31},length=2.52
export const footing=.106
export function guardPunt(kit:Kit){
  const {x,z}=berth
  // Reserve the stroke, the crown of the hat and the two ends of the
  // punt. Both foot and skiff camera arms use these same capsules.
  kit.trackLimb([x,.26,z-1.92],[x,.26,z+1.92],.55)
  kit.trackLimb([x+.13,.38,z],[x+.13,2.15,z],.49)
  kit.trackLimb([x+.86,.23,z],[x+.36,2.54,z],.29)
}
export class Stroke{
  readonly foot=new Vector3()
  readonly axis=new Vector3()
  readonly low=new Vector3()
  readonly high=new Vector3()
  water=0
  heave=0
  surge=0
  sway=0
  breath=0
  effort=0
  sample(clock:number,watch:number,time=clock){
    const t=clock*TAU/5.8,a=Math.sin(t),b=Math.cos(t)
    // The first half-stroke is loaded. During recovery the bamboo clears
    // the surface and moves round the outside of the hull, never through it.
    const swing=Math.max(0,-a),lift=swing*swing
    this.breath=Math.sin(time*1.72)
    this.heave=.016*Math.sin(1.42*time)
    this.surge=-.164*b
    this.sway=.024*Math.cos(1.11*time)
    this.effort=Math.max(0,a)*(1-watch)
    this.water=-berth.deck-this.heave
    // Cancel drift in the planted half so that the end of the pole
    // stays fixed in the riverbed while the gunwale moves past.
    this.foot.set(-this.surge-.088*swing,this.water-.232+.455*lift,-.643+this.sway-.071*swing)
    this.low.set(-.065-.026*b,1.111+.121*lift+.025*watch-.028*this.effort,-.498-.007*this.effort-.004*watch)
    this.axis.subVectors(this.low,this.foot).normalize()
    this.high.copy(this.low).addScaledVector(this.axis,.269)
    return this
  }
  get depth(){return clamp(this.water-this.foot.y,0,.26)}
}
