import {studio} from './studio.js'
import {Box3,CompressedCubeTexture,HalfFloatType,LinearSRGBColorSpace,LinearMipmapLinearFilter,LinearFilter,RGBAFormat,PCFShadowMap,NeutralToneMapping,DirectionalLight,Group,HemisphereLight,MeshStandardMaterial,
 OrthographicCamera,Scene,Vector3,WebGLRenderer} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'

export function previewBounds(rig,visible){
  const points=[]
  for(const [i,node] of rig.layers.entries()){
    if(visible!==null&&visible!==i)continue
    const {low,high}=node.userData
    for(let s=0;s<8;s++){
      const coord=low.map((a,j)=>(s&(1<<j))?high[j]-a:0)
      points.push(new Vector3(...coord).add(node.position))
    }
  }
  return points
}
export function moveLayers(rig,time){
  const step=Math.max(0,Math.min(47,time-1)),index=Math.floor(step),d=step-index
  for(const [i,node] of rig.layers.entries()){
    const values=rig.tracks[i].values
    const p=node.position
    for(let k=0;k<3;k++){
      const j=index*3+k
      p.setComponent(k,values[j]*(1-d)+values[j+3]*d)
    }
  }
}
export async function fetchStudy(url){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const {scene,animations}=await loader.loadAsync(url)
  const clip=animations[0],layers=scene.children,tracks=clip.tracks
  if(animations.length!==1||tracks.length!==layers.length||![7,8].includes(layers.length)||
     !scene.userData.eye||clip.duration!==2)throw Error('Unknown assembly')
  for(const [i,node] of layers.entries()){
    const track=tracks[i]
    if(track.name!==node.name+'.position'||!node.userData.label||track.times.length!==49||
      track.times.some((t,j)=>Math.abs(t-j/24)>1e-6))throw Error('Mismatched layer '+node.name)
  }
  const palette=new Map()
  scene.traverse(ob=>{if(ob.isMesh)palette.set(ob,ob.material)})
  const home=new Vector3(...scene.userData.eye).normalize()
  return {scene,layers,tracks,palette,home}
}

export function releaseStudy(rig){
  rig.scene.removeFromParent()
  for(const [mesh,m] of rig.palette){mesh.geometry.dispose();m.dispose()}
  rig.palette.clear()
}
// Cube mip levels use the roughness convention of the pinned Three.js r187.
export async function studioCache(url){
  if(!('DecompressionStream' in globalThis))return null
  try{
    const res=await fetch(url)
    if(!res.ok)throw Error('Missing prefiltered light')
    const bin=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    if(bin.byteLength!==262080)throw Error('Incomplete prefiltered light')
    let pos=0
    const faces=Array.from({length:6},()=>({
      width:64,height:64,mipmaps:[64,32,16,8,4,2].map(width=>{
        const data=new Uint16Array(bin,pos,width*width*4)
        pos+=data.byteLength
        return {width,height:width,data}
      })
    }))
    const map=new CompressedCubeTexture(faces,RGBAFormat,HalfFloatType)
    map.minFilter=LinearMipmapLinearFilter
    map.magFilter=LinearFilter
    map.colorSpace=LinearSRGBColorSpace
    map.isPMREMTexture=true
    map.needsUpdate=true
    return map
  }catch(e){
    console.warn(e)
    return null
  }
}

export class Stage{
  constructor(canvas,cached=null,software=null){
    this.software=software
    this.renderer=software??new WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
    this.scene=new Scene()
    this.renderer.toneMapping=NeutralToneMapping
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.autoUpdate=false
    this.renderer.shadowMap.type=PCFShadowMap
    this.shadowKey=null
    this.scene.environmentIntensity=.48
    const ext=this.renderer.extensions
    if(cached)this.scene.environment=cached
    else if(ext.has('EXT_color_buffer_float')&&ext.has('OES_texture_float_linear'))this.scene.environment=studio()
    this.camera=new OrthographicCamera(-1,1,1,-1,.05,230)
    this.clay=new MeshStandardMaterial({color:'#8c9697',roughness:.88,side:2,vertexColors:true})
    this.mount=new Group()
    this.scene.add(this.mount,new HemisphereLight(0xe0eeff,0xe0cbb8,this.scene.environment ? .45 : 1.55))
    const add=(color,power,...axis)=>{
      const lamp=new DirectionalLight(color,power)
      lamp.position.set(...axis)
      this.scene.add(lamp)
      return lamp
    }
    this.key=add(0xffedd7,3.05,5,7,4)
    this.key.castShadow=true
    this.scene.add(this.key.target)
    this.key.shadow.mapSize.setScalar(1536)
    this.key.shadow.radius=2.9
    this.key.shadow.bias=-.00018
    this.fill=add(0xe3eaff,.37,-4,1,2)
    add(0xe7edff,.83,-4,5,-5)
    this.width=0
    this.height=0
    this.mode='color'
  }
  install(rig){
    this.mount.clear()
    this.mount.add(rig.scene)
    const boat=rig.layers.length===7
    this.fill.position.set(...(boat?[4.4,3.5,2.65]:[-4,1,2]))
    this.fill.intensity=boat ? 2.3 : .37
    this.key.intensity=boat ? 2.25 : 3.05
    this.scene.environmentIntensity=boat ? .65 : .48
    this.rig=rig
    this.shadowKey=null
    for(const mesh of rig.palette.keys())mesh.castShadow=mesh.receiveShadow=true
    this.reset()
    this.show('color')
  }
  reset(){
    const {x,y,z}=this.rig.home
    this.yaw=Math.atan2(x,z)
    this.pitch=Math.asin(y)
    this.zoom=1
    this.panX=0
    this.panY=0
  }
  show(mode){
    this.mode=mode
    for(const [mesh,m] of this.rig.palette)mesh.material=mode==='clay'?this.clay:m
  }
  resize(width,height){
    width=Math.max(1,Math.round(width))
    height=Math.max(1,Math.round(height))
    if(this.width!==width||this.height!==height)this.renderer.setSize(width,height,false)
    this.width=width
    this.height=height
  }
  shadow(frame,visible,corners){
    const stamp=visible===null?'all:'+frame:'only:'+visible
    if(this.shadowKey===stamp)return
    const key=this.key,shadow=key.shadow,cam=shadow.camera
    const box=new Box3().setFromPoints(corners)
    const extent=box.getSize(new Vector3()).length()*.515
    box.getCenter(key.target.position)
    // Aim the key from the front of each of the two different studies.
    const dir=this.rig.layers.length===8?[4.4,5,4.8]:[3.4,4,-5]
    key.position.set(...dir).normalize().multiplyScalar(30).add(key.target.position)
    Object.assign(cam,{left:-extent,right:extent,top:extent,bottom:-extent,near:30-extent,far:30+extent})
    cam.updateProjectionMatrix()
    shadow.normalBias=extent*.0018
    this.renderer.shadowMap.needsUpdate=true
    this.shadowKey=stamp
  }
  draw(frame,visible=null){
    const {rig,camera,renderer}=this
    if(!rig||!this.width)return
    moveLayers(rig,frame)
    for(const [i,node] of rig.layers.entries())node.visible=visible===null||i===visible
    const ce=Math.cos(this.pitch)
    const view=new Vector3(ce*Math.sin(this.yaw),Math.sin(this.pitch),ce*Math.cos(this.yaw))
    const right=new Vector3().crossVectors(camera.up,view).normalize()
    const top=new Vector3().crossVectors(view,right)
    const box=new Box3()
    const corners=previewBounds(rig,visible)
    this.shadow(frame,visible,corners)
    for(const p of corners)box.expandByPoint(new Vector3(p.dot(right),p.dot(top),p.dot(view)))
    const v=box.getCenter(new Vector3()),extent=box.getSize(new Vector3())
    const aspect=this.width/this.height
    const unit=Math.max(extent.x/aspect,extent.y)*.55/this.zoom
    const centre=right.multiplyScalar(v.x+this.panX*unit*aspect).addScaledVector(top,v.y+this.panY*unit).addScaledVector(view,v.z)
    camera.position.copy(centre).addScaledVector(view,70)
    camera.lookAt(centre)
    camera.left=-unit*aspect
    camera.right=unit*aspect
    camera.bottom=-unit
    camera.top=unit
    camera.updateProjectionMatrix()
    if(this.software)this.software.draw(this,view,centre,unit)
    else renderer.render(this.scene,camera)
  }
  dispose(){
    this.mount.clear()
    this.key.shadow.dispose()
    this.clay.dispose()
    this.scene.environment?.dispose()
    this.renderer.dispose()
  }
}
export {software} from './solid.js'
