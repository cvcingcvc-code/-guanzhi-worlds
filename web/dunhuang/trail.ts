import { AnimationClip, AnimationMixer, BufferAttribute, DynamicDrawUsage, MathUtils, Mesh, PerspectiveCamera, Quaternion, Vector3,
  type AnimationAction, type Object3D } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'

export type MotionPart = {
  name:string, node:number, vertices:number, peakM:number,
  method:'TRS'|'morph'|'static'|'skin'|'skin+morph', keys?:number, maxSampleErrorM?:number
}
export type Mural = {
  sky:[number,number,number], fps:number, trail:number[][], pigments:number,
  palette:string, motion:MotionPart[], toleranceM:number
  horizon?:{steps:[number,number,number,number][],scale:number,low:number,high:number}
  glow?:{near:number,far:number,tint:[number,number,number],samples:[number,number,number,number][],
    brightness:number[],petals:string[]}
  grains?:boolean
}
export type Subject = [frame:number,horizontal:number,velocity?:number]
export type Position = {at:number, pan:number, zoom:number, anchor?:number}
export const start = ():Position=>({at:0,pan:0,zoom:1})
export const bounded = (v:number, min=0, max=1)=>MathUtils.clamp(v,min,max)
export const ease = (t:number)=>t*t*(3-2*t)

// Subject positions are authored as fractions of the original widescreen frame.
// A horizontal gesture pins the current centre. Scrubbing never undoes this choice.
export function subjectAt(keys:Subject[]|undefined,frame:number) {
  if (!keys?.length) return .5
  if (frame<=keys[0][0]) return keys[0][1]
  for (let i=1;i<keys.length;i++) {
    const a=keys[i-1],b=keys[i]
    if (frame<=b[0]) {
      const span=b[0]-a[0],t=(frame-a[0])/span
      const v=span*t*(1-t)*((1-t)*(a[2]??0)-t*(b[2]??0))
      return bounded(MathUtils.lerp(a[1],b[1],ease(t))+v)
    }
  }
  return keys[keys.length-1][1]
}

export function gate(subject:number,width:number) {
  // Use a smaller adjustment as the viewport approaches 16:9. A full-width
  // view still uses exactly the source camera, including at all authored offsets.
  const span=bounded(width,0,.26)
  return bounded((subject-.5*span)/(1-span))
}

/** Free motion reverses at the ends. On a guided walk, gently regain the authored
 * relationship between the camera and the action without jumping poses. */
export class Playhead {
  time=0
  private speed=1
  seek(time:number) {
    this.time=time
    this.speed=1
    return time
  }
  advance(delta:number,duration:number,guide?:number) {
    if (guide!==undefined) {
      const step=delta*1.36
      this.time=bounded(bounded(guide)*duration,this.time-step,this.time+step)
      this.speed=1
    } else {
      const t=((this.speed>0?this.time:2*duration-this.time)+delta)%(2*duration)
      this.speed=t>duration?-1:1
      this.time=t>duration?2*duration-t:t
    }
    return this.time
  }
}

// Keep the birds, their wakes and wings, the opening lotus, the doe and the
// bridge procession at the position authored for the camera. A free-running
// clock would carry them out of frame while a visitor stops to look around.
const onPath=/^(绽|莲房|双游|回望|分波|丹顶|鹤羽|履|后帛|彩裙|远听|捧莲|持盖|执扇|团扇|白鹿|饮水)( · |\.|$)/

// Software WebGL drivers can spend a long time compiling a separate shader
// for every number of cloth targets. Evaluate those same glTF coefficients
// once on the CPU, then use the shared position buffer for both camera passes.
function cloth(mesh:Mesh) {
  const g=mesh.geometry
  const weights=mesh.morphTargetInfluences
  const positions=g.morphAttributes.position
  const original=g.attributes.position
  if (!weights || !positions || positions.length<7 || !g.morphTargetsRelative ||
      Object.keys(g.morphAttributes).length!==1 || !(original instanceof BufferAttribute) ||
      !positions.every(p=>p instanceof BufferAttribute && p.count===original.count)) return
  const arrays=positions.map(p=>p.array)
  const target=new Float32Array(original.array)
  const buffer=new BufferAttribute(target,3).setUsage(DynamicDrawUsage)
  const previous=new Float64Array(weights.length).fill(NaN)
  const sum=new Float64Array(target.length)
  g.setAttribute('_dh_rest',original)
  g.setAttribute('position',buffer)
  delete g.morphAttributes.position
  mesh.frustumCulled=false
  return ()=>{
    if (weights.every((v,i)=>v===previous[i])) return
    previous.set(weights)
    sum.fill(0)
    for (let i=0;i<weights.length;i++) {
      const w=weights[i]
      if (!w) continue
      const delta=arrays[i]
      for(let j=0;j<target.length;j++) sum[j]+=w*delta[j]
    }
    for(let j=0;j<target.length;j++) target[j]=original.array[j]+sum[j]
    buffer.needsUpdate=true
  }
}

/** Use the same explicit clip time in the browser and the offline vertex checks.
 * Paused actions stay enabled, including when the last pose is visited twice. */
export class Poses {
  private mixer:AnimationMixer
  private deform:(()=>void)[]=[]
  get cpuCloth(){return this.deform.length}
  private actions:{clip:AnimationAction,route:boolean}[]=[]
  readonly linked=new Set<Object3D>()
  readonly moving:boolean
  readonly pathTracks:number
  constructor({scene,animations,parser}:GLTF,software=false) {
    this.mixer=new AnimationMixer(scene)
    const mural:Mural=scene.userData.mural
    const ids=new Set(mural.motion.filter(p=>onPath.test(p.name) ||
      /^触水 · |^(莲灯|心焰) · 掌中莲/.test(p.name)).map(p=>p.node))
    const names=new Set<string>()
    scene.traverse(node=>{
      if(software && node instanceof Mesh) {
        const update=cloth(node)
        if(update) this.deform.push(update)
      }
      const id=parser.associations.get(node)?.nodes
      if(id===undefined || !ids.has(id)) return
      this.linked.add(node)
      names.add(node.name)
    })
    const tied=(name:string)=>names.has(name.slice(0,name.lastIndexOf('.')))
    let count=0
    for (const source of animations) for (const route of [false,true]) {
      const tracks=source.tracks.filter(t=>tied(t.name)===route)
      if (!tracks.length) continue
      if (route) count+=tracks.length
      const clip=this.mixer.clipAction(new AnimationClip(source.name,source.duration,tracks)).play()
      clip.paused=true
      this.actions.push({clip,route})
    }
    this.pathTracks=count
    this.moving=this.actions.some(a=>!a.route)
    if(ids.size && (names.size!==ids.size || !count)) throw Error('行进动作有缺失')
    this.setTime(0)
  }
  setTime(time:number,path=time) {
    for (const {clip,route} of this.actions) clip.time=bounded(route?path:time,0,clip.getClip().duration)
    this.mixer.update(0)
    for (const update of this.deform) update()
  }
  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.mixer.getRoot())
    this.linked.clear()
    this.deform.length=0
    this.actions=[]
  }
}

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

  subject(position:Position,subjects?:Subject[]) {
    const frame = this.first+(this.last-this.first)*bounded(position.at)
    return position.anchor??subjectAt(subjects,frame)
  }

  set(camera:PerspectiveCamera, position:Position, aspect:number, subjects?:Subject[],minimumWidth=0) {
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
    // A complete stage can open the vertical aperture for a lute held across
    // the dancer's shoulders. Reduced sets always stay inside the source gate.
    const width = MathUtils.clamp(900*aspect,1600*minimumWidth,1600)/bounded(position.zoom,1,1.8)
    const height = width/aspect
    const target = gate(this.subject(position,subjects),width/1600)
    const x = pan>=0 ? target+pan*(1-target) : target*(1+pan)
    camera.setViewOffset(1600,900,(1600-width)*x,(900-height)*.5,width,height)
    camera.updateMatrixWorld()
    return frame
  }
}
