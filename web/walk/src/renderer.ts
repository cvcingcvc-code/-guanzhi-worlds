import {
  AdditiveBlending,CanvasTexture,Group,
  Material,Mesh,MeshBasicMaterial,PerspectiveCamera,PlaneGeometry,Points,Raycaster,
  Scene,Sprite,SpriteMaterial,SRGBColorSpace,Texture,Vector2,Vector3,WebGLRenderer,WebGLRenderTarget
} from 'three'
import {counterLight} from './counter-light'
import {teaKeeper} from './tea-keeper'
import {egret} from './egret'
import {punt} from './punt'
import type {listeningLens} from './echo-lens'
import type {setOut} from './rice-table'
import type {Placement} from './rice-place'
import type {Ripple} from './echo-bank'
import {neighbour} from './neighbour'
import {frameSpeaker,pairBearing} from './speaker-view'
import type {Gesture} from './directions'
import {doorway} from './doorway'
import {doorHinge} from './knockers'
import type {PassageNote} from './night'
import {weather} from './weather'
import {graphics} from './context'
import {Kit,type Sign,studyModel} from './kit'
import {lighting,stream} from './light'
import {motionPixels,type Quality} from './quality'
import {trail} from './trail'
import {Pace} from './pacing'
import {heldView,stepScale} from './held-view'
import {traveller} from './wanderer'
import {gangway} from './jetty'
import {transit,edge} from './landing'
import {stern} from './scull'
import {followBoat,seatView,docks,type Pier,type Skiff} from './boat'
import {riverStage} from './river'
import {palaceStage} from './palace'
import {type Land,type Point,walkable,blend,distance} from './places'
import type {Observation} from './culture'
import type {ModelSource} from './assets'
import type {Hour} from './hour'
import {cameraClear,unobstructed,groundTarget} from './sight'
import {type Walker,streetAngle} from './navigation'
export type Frame={
  yaw:number; pitch:number; zoom:number; figure:boolean
  x:number;y:number;width:number;height:number
  viewport?:{width:number;height:number}
}

function decal(spec:Sign){
  const {width:w,height:h,angle,position,words,paper}=spec
  const canvas=document.createElement('canvas')
  const a=canvas.width=spec.onDesk?768:Math.max(128,Math.round(276*w)),b=canvas.height=spec.onDesk?492:Math.max(128,Math.round(276*h))
  const ctx=canvas.getContext('2d')!
  if(spec.onDesk){
    const shade=ctx.createLinearGradient(0,0,a,0)
    for(const [i,c] of ['#847864','#c1b49d','#cbbea5','#c4b69d','#756655'].entries())shade.addColorStop([0,.082,.5,.918,1][i],c)
    ctx.fillStyle=shade;ctx.fillRect(0,0,a,b)
    const columns=Math.ceil(words.length/8)
    ctx.strokeStyle='#a88051';ctx.lineWidth=1.85;ctx.strokeRect(60,32,a-120,b-64)
    ctx.fillStyle='#382d22';ctx.font='600 41px "Noto Serif CJK SC","Songti SC",serif'
    ctx.textAlign='center';ctx.textBaseline='middle'
    Array.from(words).forEach((letter,i)=>ctx.fillText(letter,a-74-(Math.floor(i/8)+.5)*(a-148)/columns,69+i%8*50))
  }else{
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
  }
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  const label=new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({map}))
  label.position.set(...position);label.rotation.set(spec.onDesk?-Math.PI/2:0,angle,0,'YXZ')
  return label
}
function halo(){
  const c=document.createElement('canvas');c.width=c.height=96
  const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(48,48,0,48,48,48)
  for(const [pos,a] of [[0,.93],[.15,.48],[.36,.185],[.65,.047],[1,0]])g.addColorStop(pos,`rgba(255,255,255,${a})`)
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  return new CanvasTexture(c)
}
function fromBoat(camera:PerspectiveCamera,v:Skiff,time:number,kit:Kit){
  const bob=.024*Math.sin(time*1.57)
  if(v.eyes){
    const eye=seatView(v,bob)
    camera.position.set(eye.x,eye.y,eye.z)
    camera.rotation.set(-v.pitch,-v.yaw,.007*Math.sin(time*1.38),'YXZ')
    return
  }
  const {ex,ey,ez,x,y,z}=followBoat(v,camera.aspect,bob,kit)
  camera.position.set(ex,ey,ez)
  camera.lookAt(x,y,z)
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
// The GPU belongs to the canvas. Geometry, render targets, weather and
// materials belong to a single visit. Keep those lifetimes separate.
export function createDevice(canvas:HTMLCanvasElement,context=graphics(canvas)){
  let renderer:WebGLRenderer
  try{renderer=new WebGLRenderer({canvas,context,alpha:false})}
  catch(error){
    if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()
    throw error
  }
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    console.error('Unable to render this stage',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs))
    throw Error('Shader compilation failed')
  }
  return {renderer,context,region:{width:0,height:0},close(){
    renderer.dispose()
    if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext()
  }}
}
export type Device=ReturnType<typeof createDevice>
export async function createView(canvas:HTMLCanvasElement,land:Land,source:ModelSource,signal:AbortSignal,quality:Quality='auto',hour:Hour='scene',device?:Device){
  const winter=land==='snow',small=canvas.clientWidth<850||Math.min(screen.width,screen.height)<800
  const {renderer,context,region}=device||createDevice(canvas)
  if(context.canvas!==canvas||context.isContextLost())throw Error('Graphics device unavailable')
  const stage=new Scene(),camera=new PerspectiveCamera(53,1,.065,158)
  const sun=lighting(land,small)
  const kit=new Kit(sun.surface,12,sun.closed)
  const river=winter?undefined:stream(sun.uniforms,small)
  const held=heldView(canvas,renderer,region)
  const dispose=()=>{
    held.normal()
    free(stage);sun.dispose();river?.dispose()
    if(!device)renderer.dispose()
    else if(!context.isContextLost()){
      renderer.setRenderTarget(null)
      renderer.renderLists.dispose()
      renderer.resetState()
    }
  }
  try{
    const model=studyModel(source,sun.surface)
    if(signal.aborted){model.geometry.dispose();throw Error('Cancelled')}
    if(winter){
      palaceStage(kit)
      model.scale.setScalar(.827)
      model.position.set(0,1.93,-19.11)
      kit.group.add(model)
    }else{
      riverStage(kit)
    }
    kit.finish()
    const shadowStage=new Scene()
    let painted:Hour|undefined
    function relight(next:Hour){
      if(painted===next)return
      sun.hour(next)
      model.geometry.setDrawRange(0,source.full)
      kit.shadows()
      shadowStage.add(kit.group)
      try{sun.bake(renderer,shadowStage)}
      finally{stage.add(kit.group)}
      painted=next
      canvas.dataset.light=next
    }
    const boat=new Group()
    const gangways=river?{boat:gangway(sun.surface,'boat'),canal:gangway(sun.surface,'canal')}:undefined
    if(gangways)stage.add(gangways.boat,gangways.canal)
    if(river){model.position.set(0,0,0);boat.add(model);stage.add(river.mesh,boat)}
    stage.add(sun.vault)
    for(const sign of kit.signs)stage.add(decal(sign))
    const glows=new Group(),map=halo()
    sun.light(kit.glows)
    if(river){
      const cabin=new Sprite(new SpriteMaterial({map,blending:AdditiveBlending,color:0xff9a43,opacity:.83,transparent:true,depthWrite:false}))
      cabin.position.set(-.844,1.74,-2.666);cabin.scale.setScalar(2.34);boat.add(cabin)
    }
    for(const light of kit.glows){
      const spot=new Sprite(new SpriteMaterial({map,blending:AdditiveBlending,color:light.color,opacity:.66,
        transparent:true,depthWrite:false,sizeAttenuation:true}))
      spot.position.set(...light.position);spot.scale.setScalar(light.scale)
      glows.add(spot)
    }
    stage.add(glows)
    const char=traveller(sun.surface),flakes=weather()
    const resident=neighbour(sun.surface,land)
    stage.add(resident.group)
    const keeper=river?teaKeeper(counterLight(sun.uniforms)):undefined
    delete canvas.dataset.keeper
    if(keeper)stage.add(keeper.group)
    const wader=river?egret(sun.surface):undefined
    delete canvas.dataset.egret
    if(wader)stage.add(wader.group)
    const worker=river?punt(sun.surface):undefined
    delete canvas.dataset.punt
    if(worker)stage.add(worker.group)
    const port=new Vector3(),starboard=new Vector3()
    const guide=trail(land)
    stage.add(char.root,flakes,guide.strip)
    const ray=new Raycaster(),vector=new Vector3(),tgt=new Vector3()
    let frameBlend=0,trailBlend=0,returnYaw=0,returnInset=0,settling=true
    let lensScale=1,targetScale=1,gateLens=1
    function dolly(factor:number){
      targetScale=factor===0?1:Math.max(.74,Math.min(2.3,targetScale*factor))
      canvas.dataset.zoom=targetScale.toFixed(3)
      settling=true
      return targetScale
    }
    let width=0,height=0,arm=6,pitch=0,yaw=0,time=0,currentPixel=1,ratio=1
    let yaw0=10,pitch0=10,lastMirror=-1,frame=0,lastX=0,lastZ=0
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    let slow=0,fast=0,low=false,late=0,wasMoving=false,restored=false,overloaded=false,idle=0
    const detail=()=>quality==='fine'?1.34:low&&wasMoving?.39:quality==='smooth'?.71:1
    const simplified=source.indices.length-source.full
    const focus=(eye:PerspectiveCamera,range:number,mirror=false,capture=false)=>{
      const quick=low&&wasMoving&&!capture
      sun.pass(mirror?quality!=='fine'&&!capture?1:0:quick?2:0)
      kit.focus(eye,range,mirror)
      worker?.focus(eye,range,mirror)
      const origin=winter?model.position:boat.position
      const far=eye.position.distanceToSquared(origin)>(winter?12*12:5*5)
      if(simplified&&(mirror&&quality!=='fine'&&!capture||quick&&far)){
        model.geometry.setDrawRange(source.full,simplified)
      }else model.geometry.setDrawRange(0,source.full)
    }
    const reflected=(eye:PerspectiveCamera)=>focus(eye,detail(),true,true)
    const waterView=(eye:PerspectiveCamera)=>focus(eye,detail(),true)
    let skips=0,lastEconomy=false,frozenMirror=''
    let farewell:Gesture|undefined
    // The browser may accept multiple frames before presenting the first one.
    // One outstanding frame is enough under pressure. Test without ever
    // waiting on a GPU fence from the input handler.
    const gl=context
    const pace=new Pace()
    let pending:WebGLSync|null=null,submitted=0,ambient=false
    function release(){
      if(pending)gl.deleteSync(pending)
      pending=null
    }
    function busy(ms:number,measure=true,retain=false){
      if(!pending)return false
      const cost=Math.max(0,ms-submitted)
      if((retain||cost<2300)&&gl.clientWaitSync(pending,0,0)===gl.TIMEOUT_EXPIRED)return true
      release()
      if(measure)pace.sample(cost,ms,ambient)
      return false
    }
    function resume(){
      release();pace.resume(performance.now())
    }
    function setQuality(q:Quality){
      frozenMirror=''
      quality=q;canvas.dataset.quality=quality
      release();pace.reset()
      slow=fast=frame=late=0
      overloaded=false
      low=q==='smooth'
      ratio=low?.78:1
      lastMirror=-1;restored=false
      if(width)resolution(true)
    }
    function setHour(h:Hour){
      hour=h;lastMirror=-1;frozenMirror=''
    }
    setQuality(quality)
    let needsSize=true
    function resolution(full=false){
      needsSize=false
      currentPixel=motionPixels(quality,small,width,height,devicePixelRatio,full?1:ratio,!full&&overloaded)
      // A pixel-ratio change also resizes the surface. When the logical
      // size changes too, never allocate the previous orientation at the
      // new scale in between the two sizes.
      if(renderer.getPixelRatio()!==currentPixel||canvas.width!==Math.floor(width*currentPixel)||canvas.height!==Math.floor(height*currentPixel))
        renderer.setDrawingBufferSize(width,height,currentPixel)
      flakes.material.uniforms.scale.value=height*currentPixel/680
    }
    function sizeCamera(){
      needsSize=true;frozenMirror=''
      width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight)
      camera.aspect=width/height;camera.fov=width/height<.78?67:59
      camera.updateProjectionMatrix()
      lastMirror=-1;restored=false
    }
    function resize(){sizeCamera();resolution()}
    // Select the real first pass (standing, walking or a restored
    // composition) before allocating the canvas, including after rotation.
    sizeCamera()
    let lamp:ReturnType<typeof doorway>|undefined
    const draw=(w:Walker,dt:number,still=false,v?:Skiff,pier:Pier='boat',movement:boolean|'hold'=false,episode?:PassageNote,conversation:boolean|'punt'=false,gesture?:Gesture)=>{
      release()
      frozenMirror=''
      // With a missing animation callback, switching programs or
      // reallocating the drawing buffer here can stall the input clock.
      // Reuse the active pass until the regular render loop resumes.
      const hold=movement==='hold',moving=hold?wasMoving:movement
      const started=still?performance.now():0
      if(width!==canvas.clientWidth||height!==canvas.clientHeight)sizeCamera()
      // In landscape the reply is at the right. Shift the projection,
      // keeping both feet and the same camera position in the world.
      const sideReply=conversation&&width>=960&&height>520&&width>=1.25*height
      const eyesReply=conversation&&w.eyes
      if(eyesReply){
        lastMirror=-1
      }else if(sideReply){
        camera.setViewOffset(width,height,width*.177,0,width,height)
        lastMirror=-1
      }else if(conversation&&height<=520&&width>=540){
        camera.setViewOffset(width,height,width*.223,0,width,height)
        lastMirror=-1
      }else if(conversation&&width<height*.8&&!w.eyes){
        // Leave room for the lifted umbrella and the beginning of the path.
        camera.setViewOffset(width,height,width*.027,-height*.014,width*1.13,height*1.13)
        lastMirror=-1
      }else if(camera.view?.enabled){
        camera.clearViewOffset()
        lastMirror=-1
      }
      if(!still&&!reduced.matches)time+=Math.min(dt,.1)
      if(!moving)late=0
      if(moving&&!wasMoving&&(still||pace.constrained)&&quality!=='fine'){
        low=true
        ratio=Math.min(ratio,stepScale(quality))
      }
      if(!hold&&!still&&moving&&wasMoving&&dt>0&&quality!=='fine'){
        // Idle animation is intentionally capped at 20 Hz. Only sample continuous
        // input when adapting quality so that the cap, menus and pauses are not GPU stalls.
        if(dt>.046)slow++;else if(dt<.022)fast++
        late=dt>.115?late+1:0
        if(late===2&&!overloaded){
          // Require consecutive slow movement frames. Loading a new
          // world or standing still in a heavy view cannot trigger this.
          ratio=Math.min(ratio,stepScale(quality))
          overloaded=low=needsSize=true
        }
        if(++frame%55===0){
          if(slow>22&&ratio>.54){ratio=Math.max(.53,ratio-.16);needsSize=true}
          else if(fast>47&&ratio<1){overloaded=false;ratio=Math.min(1,ratio+.07);needsSize=true}
          low=ratio<.74||quality==='smooth';fast=slow=0
        }
      }
      // Movement may temporarily lower resolution on slower devices. Never leave a
      // settled composition at the walking resolution just because snow is falling.
      idle=hold||moving?0:idle+dt
      if(moving&&(restored||!wasMoving&&ratio<1)){restored=false;needsSize=true}
      if(!hold&&!moving&&!restored&&ratio<1&&(reduced.matches||idle>=.64||w.arrived?.id==='street-call')){
        restored=needsSize=true;lastMirror=-1
      }
      if(needsSize)resolution(restored)
      wasMoving=moving
      const scale0=lensScale
      lensScale=reduced.matches||!dt?targetScale:blend(lensScale,targetScale,15,dt)
      if(Math.abs(lensScale-targetScale)<.001)lensScale=targetScale
      const framing=conversation?1:lensScale
      const push=v||w.eyes?1:Math.pow(framing,.63)
      const passage=v?.passage
      // Opening the field avoids cropping the hanging lantern on a
      // portrait display. The visitor's focal-length control is relative
      // to this view. A manual pan blends back to the usual first person.
      const atGate=!!episode&&w.eyes&&w.framed&&w.arrived?.id==='lamplight'&&!v&&!conversation
      const gateTarget=atGate?(camera.aspect<.78?.736:.691):1
      // The cut from shoulder to eyes starts from the real standing
      // position, even when there is only time for one frame.
      if(atGate){frameBlend=0;trailBlend=0}
      gateLens=atGate||!dt||reduced.matches||!w.eyes||v||conversation?gateTarget:blend(gateLens,gateTarget,10,Math.min(dt,.15))
      if(Math.abs(gateLens-gateTarget)<.004)gateLens=gateTarget
      const optics=passage?1:framing*gateLens/push
      if(camera.zoom!==optics){
        camera.zoom=optics;camera.updateProjectionMatrix()
        lastMirror=-1
      }
      const pos=v||docks[pier]
      const visit=!!episode&&!winter
      if(visit&&!lamp){lamp=doorway(sun.surface,map);stage.add(lamp.group)}
      if(lamp){
        lamp.group.visible=visit
        if(visit)lamp.update(episode?.turn,dt,reduced.matches,!!episode?.tap)
      }
      const aft=!!v||visit,light:Hour=aft?'night':hour,u=sun.uniforms
      if(painted!==light){lastMirror=-1;relight(light)}
      if(gangways){
        gangways.boat.visible=passage?.port==='boat'
        gangways.canal.visible=passage?.port==='canal'
      }
      // Bake once on boarding. Interpolate sky and lamplight while crossing
      // instead of re-rendering the static shadow map every animation frame.
      const dark=visit?1:passage?passage.night:Number(aft)
      u.night.value=hour==='night'?1:dark
      u.morning.value=hour==='dawn'?1-dark:0
      u.evening.value=hour==='dusk'?1-dark:0
      u.pressure.value.set(0,0,0,0)
      u.rowing.value=v?.power||0
      u.ferry.value.set(pos.x,pos.z,v?.course||0)
      u.stroke.value=passage?passage.stroke:v?Math.sin(v.phase)*v.power*.19:0
      boat.position.set(pos.x,-.617+.024*Math.sin(time*1.57),pos.z)
      boat.rotation.set(0,-(v?.course||0),.012*Math.sin(time*1.38),'YXZ')
      const shower=!winter&&!aft&&(hour==='scene'||hour==='dawn')
      const density=low&&wasMoving?.42:1
      const weather=flakes.material.uniforms
      const count=winter?2270:aft?2270*dark:shower?1126:hour==='night'?137:0
      flakes.geometry.setDrawRange(0,Math.round(count*density))
      weather.snow.value=+(winter||aft)
      weather.court.value=+winter
      u.snowfall.value=dark
      u.shower.value=weather.shower.value=+(shower&&!reduced.matches)
      if(shower&&reduced.matches)flakes.geometry.setDrawRange(0,0)
      u.way.value=v&&v.speed<0?-1:1
      if(passage&&v){
        if(char.root.parent!==stage)stage.add(char.root)
        const point=boat.localToWorld(vector.set(...stern))
        const pose=transit(passage,point.y,point.x-v.x,point.z-v.z)
        char.animate(w,time,false,pose)
        const {left,right}=pose.gait,c=Math.cos(pose.face),s=Math.sin(pose.face)
        u.shoes.value.set(pose.x+c*left.x-s*(left.z-.046),pose.z+s*left.x+c*(left.z-.046),
          pose.x+c*right.x-s*(right.z-.046),pose.z+s*right.x+c*(right.z-.046))
        u.pressure.value.set(Math.max(0,1-left.lift*8),Math.max(0,1-right.lift*8),pose.y+left.y,pose.y+right.y)
        u.hero.value.set(pose.x,pose.y,pose.z)
        const side=edge(passage.port),n=passage.night
        const narrow=camera.aspect<.78
        const target=side*4.41+(narrow?.72:.44)*(pose.x-side*4.41)
        camera.position.set(target-side*(narrow?1.54:1.11),2.07+.25*n,v.z+(narrow?5.1:4.61))
        camera.lookAt(target,1.59,v.z+1.17)
        yaw=-camera.rotation.y;pitch=-camera.rotation.x;settling=false
      }else if(v){
        if(char.root.parent!==boat)boat.add(char.root)
        char.scull(time,u.stroke.value,v.power)
        fromBoat(camera,v,time,kit)
        char.root.getWorldPosition(u.hero.value)
        char.root.localToWorld(port.set(-.132,0,-.19))
        char.root.localToWorld(starboard.set(.132,0,.1))
        u.shoes.value.set(port.x,port.z,starboard.x,starboard.z)
        u.pressure.value.set(1,1,port.y,starboard.y)
        yaw=v.yaw;pitch=v.pitch;settling=false
      }else{
        if(char.root.parent!==stage)stage.add(char.root)
        yaw=w.yaw;pitch=w.pitch
        const portrait=camera.aspect<.83
        const guiding=w.turning&&w.route.length&&!w.eyes?1:0
        trailBlend=dt&&!reduced.matches?blend(trailBlend,guiding,5.5,Math.min(.19,dt)):guiding
        if(Math.abs(trailBlend-guiding)<.009)trailBlend=guiding
        // Look past the traveller's right shoulder during guided travel. The centre of
        // the lane remains visible, including on portrait screens. Dragging takes over.
        yaw-=(portrait?.226:.254)*trailBlend
        pitch+=.15*trailBlend
        const follow=portrait?5.12:5.71
        const pose=w.framed&&!w.eyes?1:0
        frameBlend=dt>0&&!reduced.matches?blend(frameBlend,pose,7,Math.min(.19,dt)):pose
        if(Math.abs(frameBlend-pose)<.009)frameBlend=pose
        const tea=w.arrived?.id==='tea'
        const bell=w.arrived?.id==='bell'
        const gate=w.arrived?.id==='lamplight'
        const framingDistance=sideReply?3.18:gate?2.92:tea?3.34:bell?3.56:3.94
        const reach=(follow+(framingDistance-follow)*frameBlend)/push
        const side=gate?(portrait?.61:.92):portrait?.49:tea?.74:.65
        const focus=!conversation&&pose&&w.arrived?.id==='street-call'
          ?pairBearing(reach,camera.aspect*Math.tan(camera.fov*Math.PI/360)/optics,
            distance(w,w.arrived.marker),side,streetAngle):undefined
        const shift=focus?.yaw??0,inset=focus?.inset??0
        const ease=dt&&!reduced.matches&&!conversation&&!w.eyes
        returnYaw=ease?blend(returnYaw,shift,12,dt):shift
        returnInset=ease?blend(returnInset,inset,12,dt):inset
        if(Math.abs(returnYaw-shift)<.002)returnYaw=shift
        if(Math.abs(returnInset-inset)<.002)returnInset=inset
        yaw+=returnYaw
        const fwdX=Math.sin(yaw),fwdZ=-Math.cos(yaw)
        const dx=-fwdX*Math.cos(pitch),dy=Math.sin(pitch),dz=-fwdZ*Math.cos(pitch)
        const shoulder=(side-returnInset)*frameBlend+(portrait?.52:.65)*trailBlend
        tgt.set(w.x+shoulder*Math.cos(yaw),w.y+(winter?1.611:1.488)+(bell?.13:-.12)*frameBlend,w.z+shoulder*Math.sin(yaw))
        let clear=kit.safeReach(tgt,dx,dy,dz,reach)
        for(let t=.15;t<=clear;t+=.12){
          const x=tgt.x+dx*t,z=tgt.z+dz*t,y=tgt.y+dy*t
          if(!cameraClear(land,x,y,z)){
            clear=Math.max(.01,t-.21);break
          }
        }
        arm=dt&&!reduced.matches?Math.min(clear,blend(arm,clear,8,dt)):clear
        if(Math.abs(arm-clear)<.009)arm=clear
        settling=returnYaw!==shift||returnInset!==inset||Math.abs(arm-clear)>.01||Math.abs(frameBlend-pose)>.01||Math.abs(trailBlend-guiding)>.01
        const eyes=w.eyes||arm<1.95
        camera.position.copy(tgt)
        if(eyes){
          camera.position.y=w.y+1.596
          pitch=w.eyes?pitch:pitch*.42
        }else camera.position.addScaledVector(vector.set(dx,dy,dz),arm)
        camera.rotation.set(-pitch,-yaw,0,'YXZ')
        const gait=char.animate(w,time,eyes)
        if(gait){
          const c=Math.cos(w.face),s=Math.sin(w.face),{left,right}=gait
          u.shoes.value.set(w.x+c*left.x-s*(left.z-.046),w.z+s*left.x+c*(left.z-.046),
            w.x+c*right.x-s*(right.z-.046),w.z+s*right.x+c*(right.z-.046))
          u.pressure.value.set(Math.max(0,1-left.lift*8),Math.max(0,1-right.lift*8),w.y+left.y,w.y+right.y)
        }
        u.hero.value.set(w.x,w.y,w.z)
      }
      if(char.root.visible)char.lamp(u.carried.value).sub(u.hero.value)
      else u.carried.value.set(.12,.77,-.12)
      settling=settling||scale0!==lensScale||targetScale!==lensScale||gateTarget!==gateLens
      camera.updateMatrixWorld()
      if(eyesReply){
        if(conversation==='punt'&&worker){
          frameSpeaker(camera,vector.set(worker.caller.x,1.57,worker.caller.z),width,height,342)
        }else{
          const p=resident.actor
          frameSpeaker(camera,vector.set(p.x,p.y+1.36,p.z),width,height)
        }
      }
      if(conversation||reduced.matches||visit||v){
        farewell=conversation&&gesture&&!reduced.matches?{...gesture}:undefined
      }else if(farewell){
        farewell.amount-=Math.max(0,dt)/.68
        if(farewell.amount<=0)farewell=undefined
      }
      resident.show(camera,w,!visit,conversation?gesture:farewell)
      if(keeper){
        const label=keeper.show(camera,w,!visit&&!v,dt,reduced.matches).pose
        if(canvas.dataset.keeper!==label)canvas.dataset.keeper=label
      }
      if(wader){
        wader.show(camera,v||w,!!v,0,reduced.matches)
        const label=wader.bird.flying?'air':wader.bird.post?'east':'west'
        if(canvas.dataset.egret!==label)canvas.dataset.egret=label
      }
      if(worker&&river){
        const label=worker.update(time,v||w,!visit&&!v,reduced.matches,dt)
        if(canvas.dataset.punt!==label)canvas.dataset.punt=label
        worker.wake(river.puntAt,river.boatmanWake)
      }
      sun.traces?.update(w,resident.actor,dt,reduced.matches)
      u.clock.value=time
      flakes.material.uniforms.clock.value=time
      guide.strip.visible=false
      if(river){
        const focal=v||w
        const moved=Math.abs(yaw-yaw0)+Math.abs(pitch-pitch0)+.12*(Math.abs(focal.x-lastX)+Math.abs(focal.z-lastZ))
        const economy=low&&moving
        // Only reuse a frame while the reflected texture is still projected
        // with its original matrix. Render immediately on rest or lens change.
        const refresh=lastMirror<0||economy!==lastEconomy||!moving&&moved>.009
        if(refresh||moved>(low?.123:.043)||time-lastMirror>(low?.42:.18)){
          if(!refresh&&economy&&skips<2)skips++
          else{
            skips=0
            flakes.visible=false
            const painted=river.draw(renderer,stage,camera,waterView,economy)
            flakes.visible=true
            yaw0=yaw;pitch0=pitch;lastMirror=painted?time:-1;lastX=focal.x;lastZ=focal.z
            lastEconomy=economy
          }
        }
      }
      focus(camera,detail())
      if(!v)guide.follow(w,gesture?.way.route??w.route,time)
      held.submit(stage,camera,quality,small,width,height,hold&&pace.calm&&!moving,flakes.material.uniforms.scale)
      if(hold||quality!=='fine'&&(!moving||low)){
        ambient=!hold&&!moving
        pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
        submitted=performance.now()
        if(still)pace.arrive(submitted-started,submitted)
      }
    }
    const lens=new PerspectiveCamera()
    // Offscreen captures never resize the visible canvas. Queue the read
    // now, then release the target only after Three has copied its pixels.
    async function plate(eye:PerspectiveCamera,w:number,h:number){
      const target=new WebGLRenderTarget(w,h),pixels=new Uint8Array(w*h*4)
      try{
        try{
          renderer.setRenderTarget(target)
          renderer.render(stage,eye)
        }finally{renderer.setRenderTarget(null)}
        // Some drivers block even an asynchronous pixel-pack request on
        // large renders. Give the GPU a chance to finish without tying up
        // the main thread. Restore the default target before yielding.
        if(w*h>740000){
          const done=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
          if(done){
            try{
              gl.flush()
              const start=performance.now()
              while(gl.clientWaitSync(done,0,0)===gl.TIMEOUT_EXPIRED){
                if(signal.aborted||gl.isContextLost())throw Error('The stage has changed')
                if(performance.now()-start>11000)break
                await new Promise<void>(resolve=>setTimeout(resolve,12))
              }
            }finally{gl.deleteSync(done)}
          }
        }
        if(signal.aborted||gl.isContextLost())throw Error('The stage has changed')
        await renderer.readRenderTargetPixelsAsync(target,0,0,w,h,pixels)
      }finally{target.dispose()}
      if(signal.aborted||context?.isContextLost())throw Error('The stage has changed')
      const picture=document.createElement('canvas')
      picture.width=w;picture.height=h
      const ctx=picture.getContext('2d',{alpha:false})
      if(!ctx)throw Error('No print canvas')
      const image=ctx.createImageData(w,h)
      for(let y=0;y<h;y++)image.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4)
      ctx.putImageData(image,0,0)
      return picture
    }
    // Use a separate camera. The actor, the skiff and the player's own
    // view do not change during composition. Only pixels inside the finder
    // are needed for a print, including when the phone is on its side.
    function photograph(f:Frame,expose:true):Promise<HTMLCanvasElement>
    function photograph(f:Frame,expose?:false):void
    function photograph(f:Frame,expose=false){
      if(signal.aborted||!context||context.isContextLost())throw Error('The stage has changed')
      if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize()
      const vw=f.viewport?.width||width,vh=f.viewport?.height||height
      const visible=char.root.visible,hero=sun.uniforms.hero.value.clone()
      const path=guide.strip.visible,rain=flakes.visible,size=flakes.material.uniforms.scale.value
      try{
        lens.copy(camera)
        lens.aspect=vw/vh
        lens.fov=lens.aspect<.78?67:59
        lens.rotation.reorder('YXZ')
        lens.rotation.y-=f.yaw
        lens.rotation.x=Math.min(1.365,Math.max(-1.365,lens.rotation.x-f.pitch))
        lens.zoom=camera.zoom*f.zoom*Math.min(1,1.24*f.height/vh)
        lens.updateProjectionMatrix();lens.updateMatrixWorld()
        guide.strip.visible=false
        if(!f.figure){char.root.visible=false;sun.uniforms.hero.value.set(100,0,100)}
        if(river){
          // The finder freezes the simulation. A matching exposure
          // can sample the very same reflected texture and matrix.
          const projection=[vw,vh,f.yaw,f.pitch,lens.zoom,+f.figure].join('/')
          if(frozenMirror!==projection){
            frozenMirror=''
            flakes.visible=false
            if(river.draw(renderer,stage,lens,reflected))frozenMirror=projection
            flakes.visible=rain
          }
        }
        if(expose){
          if(f.width<1||f.height<1)throw Error('Empty viewfinder')
          const scale=Math.min(3,Math.sqrt(2480000/(vw*vh)),4096/Math.max(vw,vh),
            Math.max(currentPixel,1480/Math.max(f.width,f.height)))
          // Match the old full-canvas calculation exactly, including
          // the WebGL buffer's integer dimensions on fractional DPR.
          const w=Math.round(f.width*Math.floor(vw*scale)/vw)
          const h=Math.round(f.height*Math.floor(vh*scale)/vh)
          lens.setViewOffset(vw,vh,f.x,f.y,f.width,f.height)
          flakes.material.uniforms.scale.value=vh*scale/680
          focus(lens,Math.max(1.15,detail()),false,true)
          return plate(lens,w,h)
        }
        // The frame is the only visible part of the preview. Restrict
        // both the frustum and rasterisation to it without resampling it.
        if(f.viewport)lens.setViewOffset(vw,vh,f.x,f.y,f.width,f.height)
        focus(lens,Math.max(1.15,detail()),false,true)
        try{
          if(f.viewport)renderer.setViewport(f.x,vh-f.y-f.height,f.width,f.height)
          held.normal()
          renderer.render(stage,lens)
          if(f.viewport&&quality!=='fine'){
            release()
            pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
            submitted=performance.now();ambient=false
          }
        }finally{if(f.viewport)renderer.setViewport(0,0,width,height)}
      }finally{
        char.root.visible=visible;guide.strip.visible=path;flakes.visible=rain
        sun.uniforms.hero.value.copy(hero);flakes.material.uniforms.scale.value=size
        lastMirror=-1
      }
    }
    // The observation lens and a handheld photo share a readback path.
    function studyEye(frame:Observation,aspect:number){
      const eye=new PerspectiveCamera(frame.fov,aspect,.034,115)
      eye.position.set(...frame.from);eye.lookAt(...frame.aim);eye.updateMatrixWorld()
      return eye
    }
    function studyPoint(frame:Observation,point:[number,number,number]){
      const p=new Vector3(...point).project(studyEye(frame,4/3))
      return {x:(1+p.x)/2,y:(1-p.y)/2}
    }
    function detailView(frame:Observation,format?:'plum'|'motion'|'study'){
      if(signal.aborted||context?.isContextLost())throw Error('The stage has changed')
      frozenMirror=''
      const width=format==='motion'?400:quality==='smooth'?640:896
      const height=width*(format?3/4:9/16)
      const eye=studyEye(frame,width/height)
      const hero=char.root.visible,path=guide.strip.visible,air=flakes.visible
      const u=sun.uniforms,person=u.hero.value.clone(),size=flakes.material.uniforms.scale.value
      try{
        char.root.visible=guide.strip.visible=flakes.visible=false
        u.hero.value.set(300,0,300)
        river?.draw(renderer,stage,eye,reflected)
        focus(eye,1.48,false,true)
        flakes.visible=air;flakes.material.uniforms.scale.value=height/680
        return plate(eye,width,height)
      }finally{
        char.root.visible=hero;guide.strip.visible=path;flakes.visible=air
        u.hero.value.copy(person);flakes.material.uniforms.scale.value=size
        lastMirror=-1
      }
    }
    // A fixed observation point on the existing skiff. Render the
    // same river and restore the player's own lens on closing. Only
    // refresh the mirror when the viewport changes, never for ripples.
    function soundView(lens:ReturnType<typeof listeningLens>){
      if(!river)throw Error('The river is not available')
      const sky=river
      stage.add(lens.wave)
      let w=0,h=0
      const render=(pulse:Ripple)=>{
        if(signal.aborted||gl.isContextLost())throw Error('Stage unavailable')
        if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize()
        const reframe=w!==width||h!==height
        if(!reframe&&busy(performance.now(),false))return
        const eye=lens.camera,hero=char.root.visible,path=guide.strip.visible,air=flakes.visible
        const u=sun.uniforms,person=u.hero.value.clone(),before=u.clock.value
        release()
        try{
          char.root.visible=guide.strip.visible=lens.wave.visible=flakes.visible=false
          u.hero.value.set(300,0,300)
          if(reframe){
            w=width;h=height;lens.aim(w/h)
            sky.draw(renderer,stage,eye,waterView)
            focus(eye,detail())
          }
          lens.place(pulse)
          flakes.visible=air
          u.clock.value=before+(pulse.still?0:pulse.seconds)
          held.normal()
          renderer.render(stage,eye)
          pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
          submitted=performance.now();ambient=false
          return lens.marks
        }finally{
          char.root.visible=hero;guide.strip.visible=path;flakes.visible=air
          u.hero.value.copy(person);u.clock.value=before
          lastMirror=-1;frozenMirror=''
        }
      }
      return {render,dispose(){release();lens.dispose();lastMirror=-1}}
    }
    // This lens borrows the very same door, its LOD and hinge uniform.
    // The player's body and the walking camera never move. The field
    // of view follows the real space between the text and the controls.
    function ringView(){
      if(!river||!lamp?.group.visible)throw Error('No door in this scene')
      const entry=lamp,eye=new PerspectiveCamera(35,1,.035,38)
      const hinge=doorHinge
      let refresh=true
      function aim(top:number,bottom:number){
        if(width!==canvas.clientWidth||height!==canvas.clientHeight)sizeCamera()
        resolution(true);restored=true;refresh=true
        const available=Math.max(74,height-top-bottom)
        const span=Math.min(available*.78,width*.96)
        eye.clearViewOffset()
        eye.aspect=width/height
        eye.position.set(hinge.x-.65,hinge.y+.094,hinge.z-.258)
        eye.lookAt(hinge.x,hinge.y-.046,hinge.z)
        eye.fov=2*Math.atan(.164*height/(.71*span))*180/Math.PI
        eye.setViewOffset(width,height,0,(bottom-top)*.5,width,height)
        eye.updateMatrixWorld()
        const dot=new Vector3(hinge.x,hinge.y-.092,hinge.z).project(eye)
        return {x:width*.5*(dot.x+1),y:height*.5*(1-dot.y),span}
      }
      function show(angle:number){
        if(signal.aborted||gl.isContextLost())throw Error('Stage unavailable')
        if(!refresh&&busy(performance.now(),false))return false
        const hero=char.root.visible,path=guide.strip.visible,air=flakes.visible
        const u=sun.uniforms,person=u.hero.value.clone()
        release()
        try{
          char.root.visible=guide.strip.visible=flakes.visible=false
          u.hero.value.set(300,0,300)
          if(refresh){
            focus(eye,1.48,false,true)
            refresh=false
          }
          entry.swing.value=angle
          held.normal()
          renderer.render(stage,eye)
          pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
          submitted=performance.now();ambient=false
          return true
        }finally{
          char.root.visible=hero;guide.strip.visible=path;flakes.visible=air
          u.hero.value.copy(person)
          lastMirror=-1;frozenMirror=''
        }
      }
      return {aim,show,dispose(){entry.swing.value=0;release()}}
    }
    // The table is borrowed for this conversation only. Keep the river's
    // water, sky, light, basket and buildings, even at the closest setting.
    function mealView(make:typeof setOut){
      if(!river)throw Error('A riverside view is required')
      const lens=make(sun.surface),eye=lens.camera,water=river
      lens.table.visible=false;stage.add(lens.table)
      let refresh=true,last=''
      function aim(above:number,below:number){
        if(width!==canvas.clientWidth||height!==canvas.clientHeight)sizeCamera()
        const framing=[width,height,above,below].join('/')
        if(framing!==last){refresh=true;last=framing;resolution(true);restored=true}
        return lens.aim(width,height,above,below)
      }
      function render(frame:Placement){
        if(signal.aborted||gl.isContextLost())throw Error('Stage unavailable')
        if(!refresh&&busy(performance.now(),false))return false
        const u=sun.uniforms,person=u.hero.value.clone()
        const hero=char.root.visible,path=guide.strip.visible,air=flakes.visible
        release()
        try{
          char.root.visible=guide.strip.visible=flakes.visible=false
          u.hero.value.set(300,0,300)
          if(refresh){
            water.draw(renderer,stage,eye,waterView)
            focus(eye,detail(),false,true)
            refresh=false
          }
          lens.place(frame)
          lens.table.visible=true
          held.normal()
          renderer.render(stage,eye)
          pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
          submitted=performance.now();ambient=false
          return true
        }finally{
          lens.table.visible=false
          char.root.visible=hero;guide.strip.visible=path;flakes.visible=air
          u.hero.value.copy(person)
          lastMirror=-1;frozenMirror=''
        }
      }
      return {aim,render,dispose(){release();lens.dispose()}}
    }
    // A fresh view of the player's chosen setting, never a screenshot
    // or a change to their walking position. Submit before restoring.
    function mealPicture(make:typeof setOut,frame:Placement){
      if(!river||signal.aborted||gl.isContextLost())throw Error('River unavailable')
      const lens=make(sun.surface)
      const u=sun.uniforms,person=u.hero.value.clone()
      const hero=char.root.visible,path=guide.strip.visible,air=flakes.visible
      try{
        char.root.visible=guide.strip.visible=flakes.visible=false
        u.hero.value.set(300,0,300)
        lens.aim(1080,464,0,0)
        lens.place(frame)
        river.draw(renderer,stage,lens.camera,reflected)
        focus(lens.camera,1.48,false,true)
        stage.add(lens.table)
        return plate(lens.camera,1080,464)
      }finally{
        lens.dispose()
        char.root.visible=hero;guide.strip.visible=path;flakes.visible=air
        u.hero.value.copy(person);lastMirror=-1;frozenMirror=''
      }
    }
    function project(p:Point,altitude:number){
      vector.set(p.x,altitude,p.z).project(camera)
      if(vector.z>1||vector.z< -1||!unobstructed(land,camera.position,p,altitude))return null
      return {x:(vector.x+1)*width/2,y:(1-vector.y)*height/2}
    }
    function ground(x:number,y:number):Point|undefined {
      ray.setFromCamera(new Vector2(x/width*2-1,1-y/height*2),camera)
      return groundTarget(land,ray.ray.origin,ray.ray.direction,walkable)
    }
    // Only decorative animation may wait. A zoom, a view change, steering
    // and the resting redraw at full resolution bypass the idle delay.
    function ambientDue(ms:number,elapsed:number){
      if(farewell||settling||keeper?.serving||wader&&(wader.bird.flying||canvas.dataset.egret==='air'))return true
      if(!restored&&ratio<1)return elapsed>50
      if(reduced.matches)return false
      return (worker?.answering()||pace.ready(ms))&&elapsed>(low?124:50)
    }
    return {contact:sun.traces?.contact,setQuality,setHour,keeper,boatman:worker?.caller,dolly,draw,soundView,mealView,mealPicture,ringView,
      ringPoint:()=>project(doorHinge,doorHinge.y-.085),busy,resume,resident,egret:wader?.bird,
      lensScale:(factor:number)=>{canvas.style.scale=factor>1?String(factor):''},ambientDue,project,detailView,studyPoint,ground,
      intent:()=>pace.intent(performance.now()),calm:()=>pace.calm,blossoms:kit.blossoms,dispose:()=>{release();dispose()},resize,photograph,figureVisible:()=>char.root.visible,settling:()=>settling}
  }catch(err){dispose();throw err}
}
export type View=Awaited<ReturnType<typeof createView>>
