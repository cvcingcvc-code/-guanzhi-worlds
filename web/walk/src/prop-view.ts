import {
  ACESFilmicToneMapping,DirectionalLight,Group,HemisphereLight,Material,Mesh,
  PerspectiveCamera,Scene,Texture,Vector3,WebGLRenderer
} from 'three'
import {clamp} from './places'
import type {ModelViewer} from './practice'

type Framing={
  yaw:number;pitch:number;turn:number;low:number;high:number
  width:number;height:number;speed:number;max:number
  followBounds?:boolean
  register?:(root:Group,camera:PerspectiveCamera)=>void
  pose:(root:Group)=>(position:number,dt:number)=>boolean|void
}

// For hinged or moving props, a fixed portrait camera can crop the open lid.
// Measure the visible cuboids after posing, keeping a margin even at the near edge.
export function fitObject(model:Group,eye:PerspectiveCamera,minDepth:number){
  const v=new Vector3(),t=Math.tan(eye.fov*Math.PI/360)*.909
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
  model.updateMatrixWorld(true)
  model.traverseVisible(item=>{
    if(!(item instanceof Mesh)||item.material.transparent)return
    const geo=item.geometry
    if(!geo.boundingBox)geo.computeBoundingBox()
    const {min,max}=geo.boundingBox
    for(let k=0;k<8;k++){
      v.set(k&1?max.x:min.x,k&2?max.y:min.y,k&4?max.z:min.z).applyMatrix4(item.matrixWorld)
      // |point - centre| <= (depth - z) * t in each axis.
      minX=Math.min(minX,v.x-v.z*t*eye.aspect);maxX=Math.max(maxX,v.x+v.z*t*eye.aspect)
      minY=Math.min(minY,v.y-v.z*t);maxY=Math.max(maxY,v.y+v.z*t)
    }
  })
  if(!Number.isFinite(minX))return
  const depth=Math.max(minDepth,(maxX-minX)*.5/(t*eye.aspect),(maxY-minY)*.5/t)
  eye.position.set((minX+maxX)*.5,(minY+maxY)*.5,depth)
}

// Each study owns one disposable surface. Draw on input, settling or resize,
// with no perpetual loop once the user stops arranging the objects.
export function propView(canvas:HTMLCanvasElement,signal:AbortSignal,broken:()=>void,spec:Framing):ModelViewer{
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl)throw Error('No 3-D object view')
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const scene=new Scene(),group=new Group(),camera=new PerspectiveCamera(30,1,.1,50)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let raf=0,paused=false,dead=false,prior=0
  let {yaw,pitch}=spec,setpoint=0,position=0,animating=false
  function dispose(){
    if(dead)return
    dead=true
    cancelAnimationFrame(raf)
    const mats=new Set<Material>()
    scene.traverse(node=>{
      if(node instanceof Mesh){
        node.geometry.dispose();mats.add(node.material)
      }
    })
    for(const m of mats){
      if('map' in m&&m.map instanceof Texture)m.map.dispose()
      m.dispose()
    }
    scene.clear();renderer.dispose()
    if(!gl!.isContextLost())renderer.forceContextLoss()
  }
  function lost(){
    if(dead)return
    dispose()
    if(!signal.aborted)broken()
  }
  try{
    renderer.toneMapping=ACESFilmicToneMapping
    renderer.toneMappingExposure=1.17
    renderer.debug.onShaderError=()=>{throw Error('Model shader failed')}
    scene.add(group)
    const sun=new DirectionalLight(0xffe1a7,3.1)
    const rim=new DirectionalLight(0x9fc7ff,2.12)
    const blush=new DirectionalLight(0xffbd67,3.6)
    sun.position.set(-3,5,4.1)
    rim.position.set(4,2.5,1.5)
    blush.position.set(-2,1,-4.5)
    scene.add(sun,rim,blush,new HemisphereLight(0xfff3db,0xb2936e,1.34))
    const pose=spec.pose(group)
    spec.register?.(group,camera)
    const refresh=()=>{if(!dead&&!paused&&!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
    let w=0,h=0
    function paint(dt=0){
      const width=canvas.clientWidth||1,height=canvas.clientHeight||1
      if(w!==width||h!==height){
        w=width;h=height
        const dpr=Math.min(2,devicePixelRatio||1,880/Math.max(w,h))
        renderer.setSize(Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr)),false)
        camera.aspect=w/h
        camera.updateProjectionMatrix()
      }
      animating=!!pose(position,reduced.matches?0:dt)
      group.rotation.set(pitch,yaw,0,'YXZ')
      if(spec.followBounds)fitObject(group,camera,Math.max(spec.height,spec.width/camera.aspect))
      else camera.position.set(0,0,Math.max(spec.height,spec.width/camera.aspect))
      renderer.render(scene,camera)
    }
    function draw(ms:number){
      raf=0
      if(dead||paused||document.hidden)return
      const dt=prior?Math.min(.109,(ms-prior)*.001):.02
      prior=ms
      position+=Math.sign(setpoint-position)*Math.min(Math.abs(setpoint-position),dt*spec.speed)
      if(reduced.matches||Math.abs(setpoint-position)<.001)position=setpoint
      try{paint(dt)}catch{lost();return}
      if(setpoint!==position||animating)refresh()
      else prior=0
    }
    canvas.addEventListener('webglcontextlost',lost,{signal})
    signal.addEventListener('abort',dispose,{once:true})
    window.addEventListener('resize',refresh,{signal})
    document.addEventListener('visibilitychange',refresh,{signal})
    paint()
    return {
      dispose,phase(n){setpoint=clamp(n,0,spec.max);refresh()},act(){refresh()},
      aim(x,y){
        yaw=clamp(yaw+x,-spec.turn,spec.turn)
        pitch=clamp(pitch+y,spec.low,spec.high)
        refresh()
      },
      pause(value){
        paused=value
        if(value){cancelAnimationFrame(raf);raf=prior=0}
        else refresh()
      }
    }
  }catch(e){dispose();throw e}
}
