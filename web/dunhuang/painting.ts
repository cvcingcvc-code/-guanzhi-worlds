import {
  Color, Data3DTexture, Group, LinearFilter, LinearMipmapLinearFilter,
  Matrix4, Mesh, MeshBasicMaterial, NoToneMapping, PerspectiveCamera, RedFormat, RepeatWrapping,
  BackSide, Scene, ShaderMaterial, SkinnedMesh, SphereGeometry, Vector2, Vector3, Vector4, WebGLRenderer, WebGLRenderTarget
} from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { download, release } from './stage'
import { Playhead, Poses, Trail, type Mural, type Position, type Subject } from './trail'

export type Painting = {
  key:string, title:string, caption:string, essay:string, poster:string, opening:number, at:number, arrival?:string,
  bytes:number, subjects?:Subject[], minimumWidth?:number, travelSeconds?:number, waterTint?:[number,number,number]
}

// A small tileable field sampled at physical scale on the underlying geometry.
// The coordinates stay attached to the brush strokes while the camera moves.
function pigment() {
  const n=64
  const bytes = new Uint8Array(n*n*n)
  let seed = 407
  for(let i=0;i<bytes.length;i++) {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    bytes[i] = seed & 255
  }
  const t = new Data3DTexture(bytes,n,n,n)
  t.format=RedFormat
  t.wrapS=t.wrapT=t.wrapR=RepeatWrapping
  t.magFilter=LinearFilter
  t.minFilter=LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return t
}

// Re-render the scene from the reflected eye. The offscreen render never sees
// the pool mesh itself. A cached reflection may survive several still-camera
// animation frames on a CPU renderer, but never a change of viewpoint.
class Pool {
  target = new WebGLRenderTarget(640,360)
  private eye = new PerspectiveCamera()
  private previous = new Matrix4()
  private time = -Infinity
  private active = false
  private here = new Vector3()
  readonly projection = new Matrix4()
  readonly mirror = {value:false}
  readonly surface:Mesh
  readonly tint:Vector3
  readonly light=new Vector4(0,0,0,0)
  readonly pigment=new Vector3()
  readonly falloff=new Vector2(0,1)
  readonly brightness={value:1}
  private glow?:Mural['glow']
  private end=new Vector4()
  constructor(surface:Mesh,tint:[number,number,number]=[.234,.31,.286],glow?:Mural['glow']) {
    this.surface=surface
    this.tint=new Vector3(...tint)
    if (glow) {
      this.glow=glow
      this.pigment.fromArray(glow.tint)
      this.falloff.set(glow.near,glow.far)
    }
  }
  get hasLamp() {return !!this.glow}
  lamp(index:number) {
    if (!this.glow) return
    const values=this.glow.samples
    const i=Math.min(values.length-2,Math.floor(index))
    this.light.fromArray(values[i]).lerp(this.end.fromArray(values[i+1]),index-i)
    const levels=this.glow.brightness
    this.brightness.value=levels[i]+(index-i)*(levels[i+1]-levels[i])
  }
  update(renderer:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,time:number,software:boolean) {
    const image = new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if (this.active && image.equals(this.previous) && Math.abs(time-this.time)<(software?1:.09)) return
    this.previous.copy(image)
    this.active=true
    this.time=time
    const h = software ? 216:512
    const aspect = renderer.domElement.width/renderer.domElement.height
    this.target.setSize(Math.max(96,Math.min(1024,Math.round(h*aspect))),h)
    const eye = this.eye
    eye.position.copy(camera.position)
    eye.position.y*=-1
    const direction = camera.getWorldDirection(this.here)
    direction.y*=-1
    eye.up.set(0,1,0).applyQuaternion(camera.quaternion)
    eye.up.y*=-1
    eye.lookAt(direction.add(eye.position))
    eye.projectionMatrix.copy(camera.projectionMatrix)
    eye.projectionMatrix.elements[8]*=-1
    eye.projectionMatrix.elements[12]*=-1
    // Keep a margin around the reflected image for waves and off-centre views.
    // Scaling both clip-space rows keeps the virtual viewpoint unchanged.
    for (const i of [0,1,4,5,8,9,12,13]) eye.projectionMatrix.elements[i]*=.9
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    eye.updateMatrixWorld()
    this.projection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    const last = renderer.getRenderTarget()
    this.surface.visible = false
    this.mirror.value=true
    try {
      renderer.setRenderTarget(this.target)
      renderer.render(scene,eye)
    } finally {
      renderer.setRenderTarget(last)
      this.surface.visible = true
      this.mirror.value=false
    }
  }
}

function skywash(field:Data3DTexture, horizon:NonNullable<Mural['horizon']>) {
  const paint=new ShaderMaterial({
    side:BackSide,depthWrite:false,toneMapped:false,
    uniforms:{
      dhStops:{value:horizon.steps.map(p=>new Vector4(...p))},
      dhWash:{value:new Vector3(horizon.low,horizon.high,horizon.scale)},
      dhField:{value:field}
    },
    vertexShader:`
      varying vec3 ray;
      void main() {
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }
    `,
    fragmentShader:`
      varying vec3 ray;
      uniform vec4 dhStops[5];
      uniform highp sampler3D dhField;
      uniform vec3 dhWash;
      void main() {
        vec3 direction=normalize(ray);
        vec3 p=direction*(dhWash.z/64.);
        float n=.54*texture(dhField,p).r+.26*texture(dhField,p*2.+.25).r
               +.133*texture(dhField,p*4.+.325).r+.067*texture(dhField,p*8.+.612).r;
        vec3 tint=dhStops[0].yzw;
        for (int i=1;i<5;i++) {
          float t=(direction.y-dhStops[i-1].x)/(dhStops[i].x-dhStops[i-1].x);
          tint=mix(tint,dhStops[i].yzw,clamp(t,0.,1.));
        }
        gl_FragColor=vec4(tint*mix(dhWash.x,dhWash.y,n),1.);
        #include <colorspace_fragment>
      }
    `
  })
  const sky=new Mesh(new SphereGeometry(1,24,16),paint)
  sky.frustumCulled=false
  sky.renderOrder=-1
  return sky
}

function mineral(mat:MeshBasicMaterial, field:Data3DTexture, pool:Pool|undefined, water:boolean, portrait:boolean, grains:boolean, drape:boolean, CPU:boolean) {
  mat.toneMapped = false
  const dusk=!!pool?.hasLamp
  mat.customProgramCacheKey=()=>'mineral-'+water+'-'+portrait+'-'+!!pool+'-'+grains+'-'+drape+'-'+dusk+'-'+CPU
  mat.onBeforeCompile=shader=>{
    shader.uniforms.dhField={value:field}
    shader.uniforms.dhBelow=pool?.mirror ?? {value:false}
    if (pool?.hasLamp) shader.uniforms.dhBrightness=pool.brightness
    if (water && pool) {
      shader.uniforms.dhReflection={value:pool.target.texture}
      shader.uniforms.dhPlane={value:pool.projection}
      shader.uniforms.dhTint={value:pool.tint}
      shader.uniforms.dhLight={value:pool.light}
      shader.uniforms.dhHue={value:pool.pigment}
      shader.uniforms.dhFade={value:pool.falloff}
    }
    const fields=`
      varying vec3 dhWorld;
      varying vec3 dhLocal;
      varying float dhWash;
      ${dusk?'varying float dhLit;':''}
      ${portrait?'varying vec3 dhNormal; varying vec4 dhEdge;':''}
    `
    shader.vertexShader = fields+`
      attribute float _dh_wash;
      ${CPU?'attribute vec3 _dh_rest;':''}
      ${dusk?'attribute float _dh_glow;':''}
      ${portrait?'attribute vec4 _dh_ink;':''}
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      dhWorld=(modelMatrix*vec4(transformed,1.)).xyz;
      dhLocal=${CPU?'_dh_rest':'position'};
      dhWash=_dh_wash;
      ${dusk?'dhLit=_dh_glow;':''}
      ${portrait?`
        #ifdef USE_SKINNING
          dhNormal=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);
        #else
          dhNormal=normalize(mat3(modelMatrix)*normal);
        #endif
        dhEdge=_dh_ink;
      `:''}
    `)
    shader.fragmentShader = fields+`
      uniform highp sampler3D dhField;
      uniform bool dhBelow;
      ${dusk?'uniform float dhBrightness;':''}
      ${drape?`
      // Reorient the smooth bind normal using the same surface patch before
      // and after deformation. No precomputed screen-space edge is used.
      mat3 clothFrame(vec3 p) {
        vec3 s=dFdx(p);
        vec3 face=cross(s,dFdy(p));
        if(dot(s,s)<1.e-24 || dot(face,face)<1.e-28) return mat3(1.);
        s=normalize(s);
        face=normalize(face);
        return mat3(s,cross(face,s),face);
      }
      `:''}
      ${water?'uniform sampler2D dhReflection; uniform mat4 dhPlane; uniform vec3 dhTint; uniform vec4 dhLight; uniform vec3 dhHue; uniform vec2 dhFade;':''}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      ${dusk?'if (dhLit>.5) diffuseColor.rgb*=dhBrightness;':''}
      if (dhBelow && dhWorld.y<0.) discard;
      if (dhWash!=0.) {
        vec3 p=dhLocal*((dhWash < 0. ? 2.56 : 2.24)/64.);
        float n=.515*texture(dhField,p).r+.269*texture(dhField,p*2.+.34).r
               +.149*texture(dhField,p*4.+.615).r+.067*texture(dhField,p*8.+.132).r;
        ${grains?`
        if (dhWash>0.) {
          vec3 dust=dhLocal*(43.8/64.);
          float fleck=.53*texture(dhField,dust).r+.29*texture(dhField,dust*2.+.37).r+.18*texture(dhField,dust*4.+.12).r;
          vec3 colour=diffuseColor.rgb;
          vec3 wash=mix(vec3(.571,.262,.122),colour*.793,smoothstep(.254,.317,fleck));
          wash=mix(wash,colour,smoothstep(.317,.536,fleck));
          wash=mix(wash,colour*1.182,smoothstep(.536,.712,fleck));
          diffuseColor.rgb=mix(wash,vec3(.847,.624,.305),smoothstep(.712,.766,fleck));
        }
        `:''}
        diffuseColor.rgb*=dhWash < 0. ? mix(.627,1.327,n) : dhWash*mix(.57,1.32,n);
      }
      ${portrait?`
      vec3 dhSurface=dhNormal;
      ${drape?'dhSurface=clothFrame(dhWorld)*transpose(clothFrame(dhLocal))*dhSurface;':''}
      if (dhEdge.x>0.) {
        vec3 n=normalize(dhSurface);
        if (!gl_FrontFacing) n=-n;
        vec3 view=normalize(cameraPosition-dhWorld);
        float direct=.5+.5*dot(n,vec3(-.482,.684,.548));
        vec3 tint=mix(vec3(.63,.445,.399),vec3(.822,.66,.583),smoothstep(0.,.467,direct));
        tint=mix(tint,vec3(.935,.889,.841),smoothstep(.467,.529,direct));
        tint=mix(tint,vec3(1.044,1.028,.98),smoothstep(.529,.91,direct));
        float begin=dhEdge.w<dhEdge.x ? dhEdge.w : .72*dhEdge.x;
        float stroke=smoothstep(begin,dhEdge.x,abs(dot(n,view)));
        diffuseColor.rgb=mix(vec3(.04667,.01444,.01444),diffuseColor.rgb*mix(vec3(1.),tint,dhEdge.y),stroke);
        if (!gl_FrontFacing && dhEdge.z>.5) diffuseColor.rgb*=vec3(.395,.278,.236);
      }
      `:''}
      ${water?`
        vec4 w=dhPlane*vec4(dhWorld.x,0.,dhWorld.z,1.);
        vec2 v=w.xy/w.w*.5+.5;
        vec3 slope=normalize(cross(dFdx(dhWorld),dFdy(dhWorld)));
        v+=vec2(slope.x,-slope.z)*.35;
        vec2 limit=smoothstep(vec2(0.),vec2(.024),min(v,1.-v));
        vec3 reflection=texture2D(dhReflection,clamp(v,.001,.999)).rgb;
        diffuseColor.rgb+=reflection*dhTint*limit.x*limit.y;
        if (dhLight.w>0.) {
          float s=distance(dhWorld,dhLight.xyz);
          diffuseColor.rgb+=dhHue*dhLight.w*(1.-smoothstep(dhFade.x,dhFade.y,s));
        }
      `:''}
    `)
  }
}

function discard(group:Group) {
  group.traverse(o=>{if(o instanceof SkinnedMesh) o.skeleton.dispose()})
  release(group)
}

export class Gallery {
  readonly canvas = document.createElement('canvas')
  readonly software:boolean
  private host:HTMLElement
  private renderer:WebGLRenderer
  private loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  private scene=new Scene()
  private camera=new PerspectiveCamera()
  private field=pigment()
  private work?:Group
  private track?:Trail
  private pool?:Pool
  private sky?:Mesh<SphereGeometry,ShaderMaterial>
  private mixer?:Poses
  private playhead=new Playhead()
  private key=''
  private bytes=0
  private triangles=0
  private count=0
  private frame=0
  private time=0
  private path=0
  private disposed=false

  constructor(host:HTMLElement, onLoss:()=>void) {
    this.host=host
    this.canvas.tabIndex=0
    this.canvas.setAttribute('role','application')
    this.canvas.setAttribute('aria-label','三维画卷。上下键前行或回退，左右键环顾，加减键推拉，H 隐藏题记。')
    const options={alpha:false,antialias:true,powerPreference:'low-power' as const}
    const gl=this.canvas.getContext('webgl2',options) as WebGL2RenderingContext | null
    if (!gl) throw Error('浏览器未提供 WebGL 2')
    const device=gl.getExtension('WEBGL_debug_renderer_info')
    this.software=!!device && /swiftshader|llvmpipe|software/i.test(gl.getParameter(device.UNMASKED_RENDERER_WEBGL))
    this.renderer=new WebGLRenderer({canvas:this.canvas,context:gl,...options})
    this.renderer.toneMapping=NoToneMapping
    this.renderer.info.autoReset=false
    this.canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      if(!this.disposed) onLoss()
    })
    host.replaceChildren(this.canvas)
  }

  async load(painting:Painting, signal:AbortSignal, progress:(n:number)=>void) {
    this.clear()
    const bytes=await download('./assets/'+painting.key+'.glb',painting.bytes,signal,progress)
    if(signal.aborted) return false
    const gltf=await this.loader.parseAsync(bytes,'')
    if (signal.aborted || this.disposed) {
      discard(gltf.scene)
      return false
    }
    try {
      this.place(gltf,painting)
      this.key=painting.key
      this.bytes=bytes.byteLength
      return true
    } catch (error) {
      this.clear()
      throw error
    }
  }

  private place(gltf:GLTF,painting:Painting) {
    this.work=gltf.scene
    const source=gltf.cameras[0]
    if (!(source instanceof PerspectiveCamera) || gltf.cameras.length!==1) throw Error('画卷缺少透视相机')
    this.camera.copy(source)
    const mural:Mural=this.work.userData.mural
    this.track=new Trail(mural)
    this.scene.background=new Color().fromArray(mural.sky)
    this.scene.add(this.work)
    if(mural.horizon) this.scene.add(this.sky=skywash(this.field,mural.horizon))
    this.work.traverse(node=>{
      if (node instanceof Mesh && node.userData.dh_water) this.pool=new Pool(node,painting.waterTint,mural.glow)
    })
    if (gltf.animations.length) this.mixer=new Poses(gltf,this.software)
    const palettes=new Map<string,MeshBasicMaterial>()
    this.work.traverse(node=>{
      if (!(node instanceof Mesh)) return
      if (!(node.material instanceof MeshBasicMaterial) || !node.geometry.attributes.color || !node.geometry.attributes._dh_wash)
        throw Error('缺少矿彩或勾线')
      if(mural.glow && !node.geometry.attributes._dh_glow) throw Error('缺少灯色')
      this.triangles+=node.geometry.index!.count/3
      const water=node===this.pool?.surface, portrait=!!node.geometry.attributes._dh_ink
      const CPU=!!node.geometry.attributes._dh_rest
      const drape=portrait && (CPU || !!node.geometry.morphAttributes.position) && !(node instanceof SkinnedMesh)
      const signature=[water,portrait,drape,CPU].join('-')
      let mat=palettes.get(signature)
      if (!mat) {
        mat=node.material.clone() as MeshBasicMaterial
        mineral(mat,this.field,this.pool,water,portrait,!!mural.grains,drape,CPU)
        palettes.set(signature,mat)
      }
      node.material=mat
    })
    if (this.triangles!==this.work.userData.counts.triangles) throw Error('网格不完整')
  }

  get seconds(){return this.track?.seconds ?? 1}
  get motion(){return !!this.mixer?.moving}
  subject(painting:Painting,position:Position) {
    return this.track?.subject(position,painting.subjects)??.5
  }

  draw(painting:Painting,position:Position,delta:number,travelling:boolean,guided=false) {
    if(this.disposed || !this.track || this.key!==painting.key) return
    const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight)
    const cap=this.software?(travelling?608:1016):(travelling?1600:2304)
    const ratio=Math.min(devicePixelRatio,2,cap/Math.max(w,h))
    const width=Math.max(1,Math.round(w*ratio)), height=Math.max(1,Math.round(h*ratio))
    if(this.canvas.width!==width || this.canvas.height!==height) this.renderer.setSize(width,height,false)
    this.frame=this.track.set(this.camera,position,w/h,painting.subjects,painting.minimumWidth)
    if(this.mixer && (delta>0 || this.path!==position.at*this.track.seconds)) {
      this.time+=delta
      const score=this.count===0 || (painting.key==='revel' &&
        this.path!==position.at*this.track.seconds && (!guided || !delta))
      this.path=position.at*this.track.seconds
      // Scrubbing the dance follows the score exactly, even with reduced motion.
      // When the visitor rests, the musician can keep playing in the same spot.
      this.mixer.setTime(score?this.playhead.seek(this.path):
        this.playhead.advance(delta,this.track.seconds,guided?position.at:undefined),this.path)
    }
    this.renderer.info.reset()
    this.pool?.lamp(this.frame-this.track.first)
    this.pool?.update(this.renderer,this.scene,this.camera,this.time,this.software)
    this.renderer.render(this.scene,this.camera)
    this.count++
  }

  clear() {
    this.sky?.geometry.dispose()
    this.sky?.material.dispose()
    this.sky=undefined
    this.pool?.target.dispose()
    this.pool=undefined
    this.mixer?.dispose()
    this.playhead=new Playhead()
    if(this.work) discard(this.work)
    this.field.dispose()
    this.field=pigment()
    this.mixer=undefined
    this.work=undefined
    this.track=undefined
    this.scene.clear()
    this.scene.background=null
    this.renderer.renderLists.dispose()
    this.key=''
    this.path=this.time=this.frame=this.count=this.bytes=this.triangles=0
  }

  stats() {
    const {memory,render}=this.renderer.info
    return {key:this.key,bytes:this.bytes,triangles:this.triangles,...memory,draws:this.count,
      visiblePasses:this.work?render.triangles:0,eye:this.camera.position.toArray(),time:this.time,
      frame:this.frame,poseSeconds:this.playhead.time,pathSeconds:this.path,pathTracks:this.mixer?.pathTracks??0,
      seconds:this.seconds,motion:this.motion,water:!!this.pool,
      software:this.software,cpuCloth:this.mixer?.cpuCloth??0,canvas:[this.canvas.width,this.canvas.height]}
  }
  destroy() {
    if(this.disposed) return
    this.disposed=true
    this.clear()
    this.field.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.canvas.remove()
  }
}
