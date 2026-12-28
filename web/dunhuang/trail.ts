import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'

export type MotionPart = {
  name:string, node:number, vertices:number, peakM:number,
  method:'TRS'|'morph'|'static'|'skin'|'skin+morph', keys?:number, maxSampleErrorM?:number
}
export type Mural = {
  sky:[number,number,number], fps:number, trail:number[][], pigments:number,
  palette:string, motion:MotionPart[], toleranceM:number
  horizon?:{steps:[number,number,number,number][],scale:number,low:number,high:number}
  grains?:boolean
}
export type Position = {at:number, pan:number, zoom:number}
export const start = ():Position=>({at:0,pan:0,zoom:1})
export const bounded = (v:number, min=0, max=1)=>MathUtils.clamp(v,min,max)

type Stop = {frame:number,eye:Vector3,rotation:Quaternion,fov:number,focus:number}

/** The path and the drawings are in the same metric coordinate system. */
export class Trail {
  readonly first:number
  readonly last:number
  readonly seconds:number
  private keys:Stop[]

  constructor(mural:Mural) {
    if (!mural || !(mural.fps>0) || mural.trail.length<2) throw Error('镜头轨迹缺失')
    this.keys = mural.trail.map((p,i)=>{
      if (p.length!==10 || !p.every(Number.isFinite) || (i>0 && mural.trail[i-1][0]>=p[0]) ||
          p[8]<=0 || p[8]>=Math.PI || p[9]<=0) throw Error('镜头轨迹异常')
      const rotation = new Quaternion().fromArray(p,4)
      if (Math.abs(rotation.lengthSq()-1)>1e-5) throw Error('无效的摄影机方向')
      return {frame:p[0],eye:new Vector3().fromArray(p,1),rotation:rotation.normalize(),
        fov:MathUtils.radToDeg(p[8]),focus:p[9]}
    })
    this.first = this.keys[0].frame
    this.last = this.keys[this.keys.length-1].frame
    this.seconds = (this.last-this.first)/mural.fps
  }

  set(camera:PerspectiveCamera, position:Position, aspect:number, centre=.5) {
    const frame = this.first+(this.last-this.first)*bounded(position.at)
    let lo=0,hi=this.keys.length-1
    while (lo+1<hi) {
      const mid = (lo+hi)>>1
      if (this.keys[mid].frame<frame) lo=mid
      else hi=mid
    }
    const a=this.keys[lo], b=this.keys[hi]
    const t = (frame-a.frame)/(b.frame-a.frame)
    const d = MathUtils.lerp(a.focus,b.focus,t)
    camera.position.lerpVectors(a.eye,b.eye,t)
    camera.quaternion.slerpQuaternions(a.rotation,b.rotation,t)
    camera.fov=MathUtils.lerp(a.fov,b.fov,t)
    const pan=bounded(position.pan,-1,1)
    // Slide the actual camera along its right vector. Look back towards the
    // focus plane so foreground ink and distant architecture move at different rates.
    const offset = pan*Math.min(.28,d*.016)
    camera.translateX(offset)
    camera.rotateY(Math.atan2(offset,d))

    // Crop the camera gate, never scale a finished picture. A portrait frame can
    // pan from one edge of the original field of view to the other.
    const width = Math.min(1600,900*aspect)/bounded(position.zoom,1,1.8)
    const height = width/aspect
    const target = bounded(centre)
    const x = pan>=0 ? target+pan*(1-target) : target*(1+pan)
    camera.setViewOffset(1600,900,(1600-width)*x,(900-height)*.5,width,height)
    camera.updateMatrixWorld()
    return frame
  }
}
