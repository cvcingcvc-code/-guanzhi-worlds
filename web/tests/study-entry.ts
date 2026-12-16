import * as T from 'three'
import { precipitation } from '../src/weather'
import { flight } from '../src/flock'
import { projectBake } from '../src/projection'
import { lightModel } from '../src/shading'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer'

async function render() {
  const params=new URLSearchParams(location.search)
  const width=Number(params.get('width')??1024), height=width*9/16
  const gpu = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer:true })
  gpu.setPixelRatio(1)
  gpu.setSize(width,height)
  document.body.append(gpu.domElement)
  const gl = gpu.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info')
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const asset=await loader.loadAsync('/world.glb')
  const spec=asset.parser.json.asset.extras, ref=spec.camera
  const model=asset.scene
  const view=new T.Scene()
  view.add(model)
  view.background=new T.Color(0xd6d5cc)
  const camera=new T.PerspectiveCamera(T.MathUtils.radToDeg(2*Math.atan(ref.sensor*height/width/ref.mm/2)),width/height,...ref.clip)
  new T.Matrix4().set(...ref.matrix.flat() as Parameters<T.Matrix4['set']>).decompose(camera.position,camera.quaternion,camera.scale)
  camera.updateMatrixWorld(true)
  if(!camera.matrixWorld.elements.every(Number.isFinite))throw new Error("Non-finite reference pose")
  const mode=params.get('mode')
  const texture=new T.TextureLoader()
  const wet=mode==='rain'||mode==='snow'
  const layered=mode==='layered'||mode==='flight'||wet
  const extra=layered?await fetch('/fill.json').then(r=>r.json()):undefined
  const fill=extra?{texture:await texture.loadAsync('/fill.webp'),scale:extra.scale,omitted:extra.hidden}:undefined
  const bake=(mode==='art'||layered)?projectBake(gpu,view,camera,await texture.loadAsync('/art.webp'),1536,fill):undefined
  const river=spec.project.startsWith('J')
  const lights=mode!=='palette'?lightModel(model,camera,river,bake):undefined
  const weather=wet?precipitation(camera,river,'standard',ref.focus):undefined
  if(weather)view.add(weather.mesh)
  const birds=mode==='flight'?flight(await (await fetch('/flock.bin')).arrayBuffer()):undefined
  if(birds){
    model.getObjectByName('geese')!.visible=false
    view.add(birds.flock)
  }
  const pivot=camera.position.clone().addScaledVector(camera.getWorldDirection(new T.Vector3()),ref.focus)
  const start=camera.position.clone()
  const poses=wet?[[0,0,0],[0,0,0],[0,0,0]]:[[0,0,0],[-.89,.47,.43],[.89,-.64,-.69]]
  const shots=[]
  for(const p of poses) {
    const u=new T.Vector3(p[0]*spec.range[0],p[1]*spec.range[1],p[2]*spec.range[2])
    u.transformDirection(new T.Matrix4().fromArray(new T.Matrix4().set(...ref.matrix.flat() as Parameters<T.Matrix4['set']>).elements)).multiplyScalar(Math.hypot(p[0]*spec.range[0],p[1]*spec.range[1],p[2]*spec.range[2]))
    camera.position.copy(start).add(u)
    if(p[0]) camera.lookAt(pivot)
    const clock:number=shots.length*.65
    if(wet&&lights&&weather){
      const amount=[0.,.52,.98][shots.length]
      weather.update(clock,amount,height)
      lights.uClock.value=clock
      lights.uWeather.value=amount
    }
    birds?.position(p[0]*1.45)
    gpu.render(view,camera)
    shots.push({p,clock:wet?clock:undefined,weather:wet?lights!.uWeather.value:undefined,flightSeconds:birds?p[0]*1.45:undefined,image:gpu.domElement.toDataURL(),calls:gpu.info.render.calls,triangles:gpu.info.render.triangles})
  }
  weather?.dispose()
  birds?.dispose()
  return { gpu:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'masked',three:T.REVISION,source:spec.source,
    width,height,shader:params.get('mode'),shots }
}
Object.assign(window,{study:render()})
