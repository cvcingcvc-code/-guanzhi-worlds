import * as T from 'three'
import {raster} from './software'
import {skyLight} from './sky'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { projectBake } from './projection'
import { lightModel } from './shading'
import { precipitation } from './weather'
import { flight } from './flock'
import { assetStem, shots, type Level, type ShotId, type Pose } from './scenes'

type Lens = {mm:number; sensor:number; matrix:number[][]; clip:[number,number];focus:number;frame:number}
type Reference = {project:string; quality:string; camera:Lens; range:[number,number,number]}
const ASP=16/9

export type World = Awaited<ReturnType<typeof loadWorld>>
function checkCurrent(signal:AbortSignal) {
  if(signal.aborted)throw new DOMException('Camera request superseded','AbortError')
}

function release(root:T.Object3D) {
  const materials=new Set<T.Material>()
  const meshes=new Set<T.BufferGeometry>()
  root.traverse(m=>{
    if(!(m instanceof T.Mesh))return
    meshes.add(m.geometry)
    for(const mat of Array.isArray(m.material)?m.material:[m.material])materials.add(mat)
  })
  meshes.forEach(mesh=>mesh.dispose())
  materials.forEach(mat=>mat.dispose())
  root.removeFromParent()
  root.clear()
}

/** Decode before binding textures. Own any bitmap until the material has released it. */
async function decode(data:ArrayBuffer) {
  const blob=new Blob([data],{type:'image/webp'})
  if(typeof createImageBitmap==='function'){
    const image=await createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
    const texture=new T.Texture(image)
    texture.flipY=false
    texture.addEventListener('dispose',()=>image.close())
    return texture
  }
  const uri=URL.createObjectURL(blob)
  try{return await new T.TextureLoader().loadAsync(uri)}
  finally{URL.revokeObjectURL(uri)}
}

export async function loadWorld(renderer:T.WebGLRenderer|CanvasRenderingContext2D,assets:URL,id:ShotId,level:Level,signal:AbortSignal,
                                progress:(value:number)=>void) {
  const start=performance.now()
  const milestones:Record<string,number>={}
  const mark=(key:string)=>{milestones[key]=performance.now()-start}
  const meta=shots[id],stem=assetStem(id)
  const small=level==='light'
  const variant=small?'-light':''
  const files=[stem+variant+'.glb',stem+'-front'+variant+'.webp',stem+'-back'+variant+'.webp']
  if(id==='axis')files.push('snow/flock.bin')
  const detailIndex=meta.detail?files.push(stem+'-detail'+variant+'.webp')-1:-1
  const skyIndex=meta.clouds?files.push(stem+'-sky.webp')-1:-1
  const owned:Array<()=>void>=[]
  function dispose(){
    for(const fn of owned.splice(0).reverse())fn()
  }
  try{
    let received=0
    const data=await Promise.all(files.map(async key=>{
      const result=await fetch(new URL(key,assets),{signal,credentials:'same-origin'})
      if(!result.ok)throw new Error(key+' HTTP '+result.status)
      const bytes=await result.arrayBuffer()
      if(!bytes.byteLength)throw new Error('Empty asset '+key)
      checkCurrent(signal)
      progress(++received/files.length*.63)
      return bytes
    }))
    checkCurrent(signal)
    mark('fetch')
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const asset=await loader.parseAsync(data[0],'')
    mark('parseMesh')
    const model=asset.scene
    owned.push(()=>release(model))
    checkCurrent(signal)
    const info=asset.parser.json.asset.extras as Reference
    if(info?.project!==meta.source||info.quality!==(small?'light':'fine')||info.camera?.frame!==84)
      throw new Error('This camera and mesh were built from different shots')
    const ref=info.camera
    if(!(ref.focus>0&&ref.mm>0&&ref.sensor>0)||!info.range.every(Number.isFinite))throw new Error('Invalid lens')
    const view=new T.Scene()
    view.background=new T.Color(meta.sky)
    view.add(model)
    const lens=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(ref.sensor/ASP/ref.mm/2)),ASP,meta.near,ref.clip[1])
    new T.Matrix4().set(...ref.matrix.flat() as Parameters<T.Matrix4['set']>).decompose(lens.position,lens.quaternion,lens.scale)
    lens.updateMatrixWorld(true)
    if(!lens.matrixWorld.elements.every(Number.isFinite))throw new Error('Invalid reference transform')
    progress(.72)
    const clouds=skyIndex>=0?await decode(data[skyIndex]):undefined
    if(clouds)owned.push(()=>clouds.dispose())
    checkCurrent(signal)
    const primary=await decode(data[1])
    owned.push(()=>primary.dispose())
    checkCurrent(signal)
    const secondary=await decode(data[2])
    owned.push(()=>secondary.dispose())
    checkCurrent(signal)
    const detail=detailIndex>=0?await decode(data[detailIndex]):undefined
    if(detail)owned.push(()=>detail.dispose())
    mark('decodeMaps')
    progress(.83)
    checkCurrent(signal)
    const water=meta.scene==='river'
    const gpu=renderer instanceof T.WebGLRenderer?renderer:null
    let material:ReturnType<typeof lightModel>|undefined
    if(gpu){
      // projectBake takes ownership of the textures, even if target creation fails.
      owned.splice(detail?-3:-2)
      const bake=projectBake(gpu,view,lens,primary,small?960:1536,{texture:secondary,omitted:meta.hidden,
        scale:meta.scale,detail:detail?{names:meta.detail!,texture:detail}:undefined})
      owned.push(()=>bake.dispose())
      material=lightModel(model,lens,water,bake,meta.fog,small)
      const sky=skyLight(bake,clouds)
      view.add(sky.screen)
      owned.push(()=>sky.dispose())
    }
    const weather=precipitation(lens,water,level,ref.focus)
    owned.push(()=>weather.dispose())
    view.add(weather.mesh)
    const actors=id==='axis'?flight(data[3]):null
    if(actors){
      owned.push(()=>actors.dispose())
      const standIn=model.getObjectByName('geese')
      if(!standIn)throw new Error('Missing flock reference')
      standIn.visible=false
      view.add(actors.flock)
    }
    const cpu=renderer instanceof T.WebGLRenderer?null:await raster(renderer,model,lens,primary,secondary,meta,weather,actors,detail,clouds)
    if(cpu){
      primary.dispose()
      secondary.dispose()
      detail?.dispose()
      clouds?.dispose()
      owned.splice(1,(detail?3:2)+(clouds?1:0))
    }
    mark('prepareDepth')
    const camera=lens.clone()
    const delta=new T.Vector3()
    const range=new T.Vector3(...info.range).multiply(new T.Vector3(...meta.travel))
    const target=lens.position.clone().addScaledVector(lens.getWorldDirection(new T.Vector3()),ref.focus)
    const bytes=data.reduce((sum,d)=>sum+d.byteLength,0)
    const frame=(time:number,amount:number,pose:Pose,still=false)=>{
      delta.set(pose.x,pose.y,pose.z).clampScalar(-1,1).multiply(range).applyQuaternion(lens.quaternion)
      camera.position.copy(lens.position).add(delta)
      if(pose.x||pose.y)camera.lookAt(target)
      else camera.quaternion.copy(lens.quaternion)
      actors?.position(time)
      if(gpu&&material){
        material.uLevel.value=Math.max(0,Math.log2(1024/gpu.domElement.width)-.47)
        material.uClock.value=time
        material.uWeather.value=amount
        weather.update(time,amount,gpu.domElement.height)
        gpu.render(view,camera)
      }else if(cpu){
        weather.update(time,amount,(renderer as CanvasRenderingContext2D).canvas.height)
        cpu.frame(camera,time,amount,still)
      }
    }
    progress(.94)
    checkCurrent(signal)
    mark('setup')
    return {frame,dispose,id,level,bytes,camera,milestones,software:cpu?.metrics}
  } catch(e) {
    dispose()
    throw e
  }
}
