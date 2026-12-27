import {clamp,distance,findPin,heading,wrap,type Point} from './places'
import {path,walkingMetres,type Walker} from './navigation'

export type Directions={
  id:string
  route:Point[]
  metres:number
  first:string
  bearing:number
}
export type Gesture={way:Directions;amount:number}

// A reply previews the very first walkable leg. A straight line to a
// sign over a canal or through a wall would give the wrong instruction.
export function directions(w:Walker,id:string):Directions|undefined{
  if(!['tea','bell','drum','catkin'].includes(id))return
  const pin=findPin(id)
  if(!pin||pin.land!==w.land)return
  const route=path(w.land,w,pin.pos)
  if(!route.length)return
  const metres=walkingMetres(w,route)
  const first=route.find(p=>distance(w,p)>.02)
  const bearing=heading(w,first||pin.marker)
  const compass=['北','东北','东','东南','南','西南','西','西北']
  return {id,route,metres,bearing,first:compass[(Math.round(bearing*4/Math.PI)+8)%8]}
}

function ease(t:number){
  const k=clamp(t,0,1)
  return k*k*(3-2*k)
}
// Angles follow the same clockwise-from-north convention as the player.
// Two short steps precede the arm. Only the pose changes, never the
// actor's coordinates, destination, patrol clock or the player's route.
export function indication(face:number,hand:Gesture){
  const {way,amount:t}=hand
  const angle=wrap(way.bearing-face),side=angle<0?-1:1
  const arc=side*clamp((Math.abs(angle)-.91)*.61,0,1.36)
  const first=arc*ease((t-.054)/.334)
  const last=arc*ease((t-.399)/.334)
  const turn=(first+last)*.5
  const left=(side===1?last:first)-turn
  const gaze=clamp(angle-turn,-.93,.93)*ease(t/.37)
  // Turn the eyes back towards the visitor once the arm has settled.
  const gazeBack=ease((t-.65)/.35)
  const lift=(u:number)=>Math.sin(Math.PI*u)**2*Math.min(1,Math.abs(arc)*2.7)*.078
  return {
    side,turn,left,right:-left,
    upFront:lift(clamp((t-.054)/.334,0,1)),upBack:lift(clamp((t-.399)/.334,0,1)),
    torso:gaze*.32,look:gaze*.68*(1-gazeBack)-side*Math.min(.82,.68*Math.abs(turn+gaze*.32))*gazeBack,
    arm:ease((t-.36)/.56),
    // Leave the elbow outside the body when the path is almost head on.
    aim:side*clamp(Math.abs(angle-arc),.12,1.83)
  }
}
export type Indication=ReturnType<typeof indication>
