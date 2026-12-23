import {
  AdditiveBlending,BufferGeometry,CanvasTexture,ClampToEdgeWrapping,DoubleSide,Float32BufferAttribute,Group,
  LinearFilter,Material,Mesh,MeshBasicMaterial,PerspectiveCamera,PlaneGeometry,Points,Raycaster,
  Scene,ShaderMaterial,Sprite,SpriteMaterial,SRGBColorSpace,Texture,Vector2,Vector3,WebGLRenderer
} from 'three'
import {Kit,type V,type Sign,seeded,studyModel} from './kit'
import {lighting,stream} from './light'
import {traveller} from './wanderer'
import {riverStage} from './river'
import {palaceStage} from './palace'
import {type Land,type Point,type Landmark,clamp,floor,walkable,props,bridges,distance,blend} from './places'
import {type Walker} from './navigation'

function decal(spec:Sign){
  const {width:w,height:h,angle,position,words,paper}=spec
  const canvas=document.createElement('canvas')
  const a=canvas.width=Math.max(128,Math.round(276*w)),b=canvas.height=Math.max(128,Math.round(276*h))
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle=paper?'#e4c689':'#302921';ctx.fillRect(0,0,a,b)
  ctx.fillStyle=ctx.strokeStyle=paper?'#71351e':'#f5cd84';ctx.lineWidth=3
  ctx.strokeRect(6,6,a-12,b-12);ctx.lineWidth=1.2;ctx.strokeRect(12,12,a-24,b-24)
  const tall=b>a,len=words.length
  ctx.font=`bold ${Math.round(Math.min((tall?a:b)*.71,(tall?b:a)*.77/len))}px "Noto Serif CJK SC","Songti SC",serif`
  ctx.textAlign='center';ctx.textBaseline='middle'
  ;[...words].forEach((l,i)=>{
    const t=.1+.8*(i+.5)/len
    ctx.fillText(l,tall?a*.5:a*t,tall?b*t:b*.5)
  })
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  const label=new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({map}))
  label.position.set(...position);label.rotation.y=angle
  return label
}
function halo(){
  const c=document.createElement('canvas');c.width=c.height=96
  const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(48,48,0,48,48,48)
  for(const [pos,a] of [[0,.93],[.15,.48],[.36,.185],[.65,.047],[1,0]])g.addColorStop(pos,`rgba(255,255,255,${a})`)
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  return new CanvasTexture(c)
}
function weather(winter:boolean){
  const g=new BufferGeometry(),r=seeded(53)
  const positions=Float32Array.from({length:(winter?2270:205)*3},r)
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  const mat=new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:{value:0},snow:{value:+winter},scale:{value:1}},
    vertexShader:`uniform float clock,snow,scale;varying float alpha;
    void main(){
      float t=clock,p=position.x*453.;
      vec3 v=position*vec3(37.,14.,47.)-vec3(18.5,0.,23.5);
      v.x+=sin(t*.5+p)*.68;
      v.z+=sin(t*.83+p*1.27)*.35;
      if(snow>.5)v.y=mod(v.y-t*(.58+position.z*.88),14.);
      else v.y=v.y*.35+.236*sin(t+p)+.526;
      vec4 q=viewMatrix*vec4(v,1.);
      gl_Position=projectionMatrix*q;
      alpha=smoothstep(.8,2.,-q.z)*(1.-smoothstep(11.,26.,-q.z))*(snow>.5?.78:.34+.3*sin(t*1.86+p));
      gl_PointSize=clamp((snow>.5?16.:23.)*scale/max(.3,-q.z),1.,8.);
    }`,
    fragmentShader:`varying float alpha;uniform float snow;void main(){
      float d=distance(gl_PointCoord,vec2(.5));
      gl_FragColor=vec4(mix(vec3(1.,.768,.321),vec3(.956,.976,1.),snow),alpha*(1.-smoothstep(.19,.5,d)));
    }`
  })
  const p=new Points(g,mat);p.frustumCulled=false
  return p
}
function free(scene:Scene){
  const materials=new Set<Material>()
  scene.traverse(o=>{
    if(o instanceof Mesh||o instanceof Sprite||o instanceof Points){
      o.geometry.dispose()
      for(const mat of Array.isArray(o.material)?o.material:[o.material])materials.add(mat)
    }
  })
  for(const m of materials){
    if('map' in m&&m.map instanceof Texture)m.map.dispose()
    m.dispose()
  }
  scene.clear()
}
function inside(land:Land,x:number,y:number,z:number){
  if(land==='snow')return Math.abs(x)<15.61&&z> -17.94&&z<19.61&&y>floor(land,x,z)+.32
  if(Math.abs(z)>27)return false
  if(x< -9.51)return x> -13.92&&z>.91&&z<5.87&&y<3.53
  if(x>9.51||y>3.26&&Math.abs(x)>8.49&&y<4.33)return false
  if(Math.abs(x)<5.43&&bridges.some(b=>Math.abs(z-b)<1.78)&&y<floor(land,x,z)+.89)return false
  return y>.92
}
export async function createView(canvas:HTMLCanvasElement,land:Land,signal:AbortSignal){
  const winter=land==='snow',small=canvas.clientWidth<850||Math.min(screen.width,screen.height)<800
  const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
  if(!context)throw Error('WebGL 2 unavailable')
  const renderer=new WebGLRenderer({canvas,context,alpha:false})
  const stage=new Scene(),camera=new PerspectiveCamera(53,1,.065,158)
  const sun=lighting(land,small)
  const kit=new Kit(sun.surface)
  const river=winter?undefined:stream(sun.uniforms,small)
  const dispose=()=>{
    free(stage);sun.dispose();river?.dispose();renderer.dispose()
  }
  try{
    const model=await studyModel(winter?'bay':'boat',sun.surface,signal)
    if(signal.aborted){model.geometry.dispose();throw Error('Cancelled')}
    if(winter){
      palaceStage(kit)
      model.scale.setScalar(.827)
      model.position.set(0,1.93,-19.11)
      kit.group.add(model)
    }else{
      riverStage(kit)
      model.position.set(-3.38,-.631,11.62)
      kit.glow(-4.224,1.12,8.96,2.36)
    }
    kit.finish()
    stage.add(kit.group)
    sun.bake(renderer,stage)
    if(river)stage.add(river.mesh,model)
    stage.add(sun.vault)
    for(const sign of kit.signs)stage.add(decal(sign))
    const glows=new Group(),map=halo()
    const lamps:Vector3[]=[]
    for(const light of kit.glows){
      const spot=new Sprite(new SpriteMaterial({map,blending:AdditiveBlending,color:light.color,opacity:.66,
        transparent:true,depthWrite:false,sizeAttenuation:true}))
      spot.position.set(...light.position);spot.scale.setScalar(light.scale)
      glows.add(spot);lamps.push(spot.position)
    }
    stage.add(glows)
    const char=traveller(sun.surface),flakes=weather(winter)
    stage.add(char.root,flakes)
    const ray=new Raycaster(),vector=new Vector3(),tgt=new Vector3()
    let frameBlend=0,settling=true
    let width=0,height=0,arm=6,pitch=0,yaw=0,time=0,currentPixel=1,ratio=1
    let yaw0=10,pitch0=10,lastMirror=-1,frame=0,lastX=0,lastZ=0
    let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    let slow=0, fast=0,low=false,late=0
    function resolution(){
      const px=Math.min(devicePixelRatio||1,1.7,Math.sqrt((small?1100000:2180000)/(width*height)))
      currentPixel=Math.max(.42,px*ratio)
      renderer.setPixelRatio(currentPixel);renderer.setSize(width,height,false)
      flakes.material.uniforms.scale.value=height*currentPixel/680
    }
    function resize(){
      width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight)
      camera.aspect=width/height;camera.fov=width/height<.78?67:59
      camera.updateProjectionMatrix();resolution()
      lastMirror=-1
    }
    resize()
    const draw=(w:Walker,dt:number,still=false)=>{
      if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize()
      if(!still&&!reduced)time+=Math.min(dt,.1)
      if(!still&&dt>0){
        if(dt>.046)slow++;else if(dt<.022)fast++
        late=dt>.115?late+1:0
        if(late===3&&ratio>.62){ratio=.62;low=true;resolution()}
        if(++frame%55===0){
          if(slow>22&&ratio>.54){ratio=Math.max(.53,ratio-.16);resolution()}
          else if(fast>47&&ratio<1){ratio=Math.min(1,ratio+.07);resolution()}
          low=ratio<.74;fast=slow=0
        }
      }
      yaw=w.yaw;pitch=w.pitch
      const follow=camera.aspect<.83?5.12:5.71
      const pose=w.framed&&!w.eyes?1:0
      frameBlend=dt>0?blend(frameBlend,pose,7,Math.min(.19,dt)):pose
      const reach=follow+(3.94-follow)*frameBlend
      const fwdX=Math.sin(yaw),fwdZ=-Math.cos(yaw)
      const dx=-fwdX*Math.cos(pitch),dy=Math.sin(pitch),dz=-fwdZ*Math.cos(pitch)
      const shoulder=(camera.aspect<.83?.49:.65)*frameBlend
      tgt.set(w.x+shoulder*Math.cos(yaw),w.y+(winter?1.611:1.488)-.12*frameBlend,w.z+shoulder*Math.sin(yaw))
      let clear=reach
      for(let t=.15;t<=reach;t+=.12){
        const x=tgt.x+dx*t,z=tgt.z+dz*t,y=tgt.y+dy*t
        if(!inside(land,x,y,z)||props[land].some(o=>o.kind!=='table'&&o.kind!=='basket'&&
          y<floor(land,o.x,o.z)+(o.kind==='lamp'?2.49:3.62)&&Math.hypot(o.x-x,o.z-z)<Math.min(o.r+.1,.48))){
          clear=Math.max(.01,t-.21);break
        }
      }
      arm=dt?Math.min(clear,blend(arm,clear,8,dt)):clear
      settling=Math.abs(arm-clear)>.01||Math.abs(frameBlend-pose)>.01
      const eyes=w.eyes||arm<1.95
      camera.position.copy(tgt)
      if(eyes){
        camera.position.y=w.y+1.596
        pitch=w.eyes?pitch:pitch*.42
      }else camera.position.addScaledVector(vector.set(dx,dy,dz),arm)
      camera.rotation.set(-pitch,-yaw,0,'YXZ')
      camera.updateMatrixWorld()
      char.animate(w,time,eyes)
      sun.uniforms.clock.value=time;sun.uniforms.hero.value.set(w.x,w.y,w.z)
      flakes.material.uniforms.clock.value=time
      lamps.sort((a,b)=>a.distanceToSquared(camera.position)-b.distanceToSquared(camera.position))
      sun.uniforms.lights.value.forEach((p,i)=>p.copy(lamps[i]))
      if(river){
        model.position.y=-.617+.024*Math.sin(time*1.57)
        model.rotation.z=.012*Math.sin(time*1.38)
        const moved=Math.abs(yaw-yaw0)+Math.abs(pitch-pitch0)+.12*(Math.abs(w.x-lastX)+Math.abs(w.z-lastZ))
        if(lastMirror<0||moved>(low?.108:.043)||time-lastMirror>(low?.51:.16)){
          flakes.visible=false;river.draw(renderer,stage,camera);flakes.visible=true
          yaw0=yaw;pitch0=pitch;lastMirror=time;lastX=w.x;lastZ=w.z
        }
      }
      renderer.render(stage,camera)
    }
    function project(p:Point,altitude:number){
      vector.set(p.x,altitude,p.z).project(camera)
      if(vector.z>1||vector.z< -1)return null
      return {x:(vector.x+1)*width/2,y:(1-vector.y)*height/2}
    }
    function ground(x:number,y:number):Point|undefined {
      ray.setFromCamera(new Vector2(x/width*2-1,1-y/height*2),camera)
      const {direction:d,origin:o}=ray.ray
      for(let t=.2;t<49;t+=.079){
        const a=o.x+d.x*t,b=o.z+d.z*t,h=o.y+d.y*t
        if(h<-.1)return
        if(h<floor(land,a,b)&&walkable(land,a,b))return {x:a,z:b}
      }
    }
    return {draw,project,ground,dispose,resize,animating:()=>!reduced||settling}
  }catch(err){dispose();throw err}
}
export type View=Awaited<ReturnType<typeof createView>>
