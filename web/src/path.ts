import type {Pose} from './world'
import type {ShotId} from './scenes'

const paths:Record<ShotId,readonly [number,number,number,number]>={
  axis:[39,.41,.38,.61],
  gallery:[31,-.72,.29,.58],
  lantern:[32,.72,-.19,-.52],
  stern:[27,-.65,.26,-.74],
  arch:[37,.46,-.23,.68],
  tea:[41,.72,.18,-.43]
}
/** Smoothly enter a closed path from the current manual pose. No camera cuts. */
export function dolly(id:ShotId,t:number,start:Pose):Pose {
  const [period,a,b,c]=paths[id]
  const angle=t*2*Math.PI/period
  const w=Math.min(1,t/4.5)
  const hold=1-w*w*(3-2*w)
  return {
    x:start.x*hold+a*Math.sin(angle)*(1-hold),
    y:start.y*hold+b*Math.sin(2*angle+.19)*(1-hold),
    z:start.z*hold+c*Math.sin(angle-Math.PI*.5)*(1-hold)
  }
}
export function limit(v:number) {
  if(!Number.isFinite(v))throw new TypeError('Expected a finite value')
  return Math.max(-1,Math.min(1,v))
}
