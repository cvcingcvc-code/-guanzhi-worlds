import {
  AgXToneMapping, Box3, Color, DirectionalLight, FogExp2, Group, HemisphereLight, InstancedMesh,
  MathUtils, Material, Mesh, MeshStandardMaterial, NoColorSpace, PerspectiveCamera,
  PointLight, Quaternion, Scene, ShaderChunk, ShaderMaterial, Texture, Vector3, WebGLRenderer,
} from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { cliffSky, paintCliff } from './cliff'

export type View = {
  key:string, title:string, caption:string, essay:string, layers?:string[],
  offsets?:[number,number,number][], notes?:string[],
  bounce?:[string,string], look?:number, saturation?:number, retreat?:number, drop?:number,
  sky:[string,string], fog:number, fill:number, exposure:number, travel?:[number,number,number],
  bytes:number, poster:string
}
export type Pose = { x:number, y:number, zoom:number, split:number, layer:number }
export const origin = ():Pose => ({x:0, y:0, zoom:0, split:0, layer:-1})
export const clamp = (value:number, low=-1, high=1) => MathUtils.clamp(value, low, high)

// S06 uses a different optical path on the near sand than on the two distant
// ranges. Mix in scene-linear space before AgX, leaving the caravan unaffected.
function atmosphere(mat:MeshStandardMaterial, values:[number,number,number]) {
  const baked=!!mat.userData.dh_sun
  mat.customProgramCacheKey = ()=>baked ? 'low-sun-3':'desert-v2'
  mat.onBeforeCompile = shader=>{
    shader.uniforms.dhAir = {value:new Vector3(...values)}
    shader.uniforms.dhLow = {value:new Vector3().fromArray(mat.userData.dh_bottom)}
    shader.uniforms.dhHigh = {value:new Vector3().fromArray(mat.userData.dh_top)}
    if (baked) {
      // Reuse the fixed lighting at the source frame. The second sun and diffuse
      // bounce are still evaluated in full under the caravan.
      const sample='getDirectionalLightInfo( directionalLight, directLight );'
      const lighting=ShaderChunk.lights_fragment_begin.replace(sample,sample+
        '\n#if UNROLLED_LOOP_INDEX == 0\n directLight.color *= dhSun;\n#endif\n')
      shader.vertexShader = 'attribute float _dh_sun; varying float dhSun;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n dhSun=_dh_sun;')
      shader.fragmentShader = 'varying float dhSun;\n'+shader.fragmentShader.replace(
        '#include <lights_fragment_begin>',lighting)
    }
    shader.fragmentShader = 'uniform vec3 dhAir, dhLow, dhHigh;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec3 p = cameraPosition - (vec4(vViewPosition, 0.)*viewMatrix).xyz;
        if(dhAir.z==0. && dhAir.x<25.) {
          float wave = 43.6*p.x+3.91*sin(-1.73*p.z+1.21*p.x)-1.475*cos(-3.15*p.z-.96*p.x);
          float fade = (1.-smoothstep(5.5,12.,length(vViewPosition)))*(1.-smoothstep(.7,3.,fwidth(wave)));
          outgoingLight *= 1.+fade*(.17*cos(wave)+.058*sin(2.*wave+.52));
        }
        ${baked?'outgoingLight *= mix(vec3(.6,.67,.85),vec3(1.),dhSun);':''}
        float depth = max(0.,length(vViewPosition) - dhAir.x);
        vec3 veil = mix(dhLow,dhHigh,clamp((p.y-2.8)/max(.01,dhAir.z-2.8),0.,1.)*step(1.,dhAir.z));
        outgoingLight = mix(outgoingLight,veil,1.-exp(-depth*dhAir.y));
        #include <opaque_fragment>
      `)
  }
}

function applyLook(mat:Material,power:number,saturation:number) {
  const key=mat.customProgramCacheKey()
  const customize=mat.onBeforeCompile.bind(mat)
  mat.customProgramCacheKey=()=>key+'-grade'
  mat.onBeforeCompile=(shader,renderer)=>{
    customize(shader,renderer)
    shader.uniforms.dhGrade={value:new Vector3(power,saturation,0)}
    shader.fragmentShader='uniform vec3 dhGrade;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
      #include <tonemapping_fragment>
      vec3 dhColor = pow(max(vec3(0.),gl_FragColor.rgb),vec3(dhGrade.x));
      float dhGray = dot(dhColor,vec3(.2126,.7152,.0722));
      gl_FragColor.rgb = max(vec3(0.),mix(vec3(dhGray),dhColor,dhGrade.y));
    `)
  }
}

// The embroidery is painted over each pleat. Multiplying RGB by the texture would
// turn the bare silk black. The source alpha also controls the gilding.
function embroidery(mat:MeshStandardMaterial, amount:number) {
  if (!mat.map) throw Error('绣线缺失')
  mat.map.anisotropy=4
  mat.customProgramCacheKey = ()=>'embroidered-silk-2'
  mat.onBeforeCompile = shader=>{
    shader.uniforms.dhGilding={value:amount}
    shader.fragmentShader = 'uniform float dhGilding;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','vec4 stitch = texture2D(map, vMapUv, -.35);')
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Unpainted texels in the original image contain transparent black.
        // Restore the thread colour in texels averaged across the fine gold edge.
        vec3 thread = stitch.rgb / clamp(stitch.a*1.52, .12, 1.);
        diffuseColor.rgb = mix(diffuseColor.rgb, thread, stitch.a);`)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor = stitch.a * dhGilding;')
  }
}

function plaster(mat:MeshStandardMaterial) {
  mat.color.multiplyScalar(.55)
  mat.customProgramCacheKey=()=>'fresco-area-lamps'
  mat.onBeforeCompile=shader=>{
    // The source has broad emitters. Keep a finite effective radius for
    // illumination of the nearby wall when viewing from farther back.
    const sample='getPointLightInfo( pointLight, geometryPosition, directLight );'
    const code=ShaderChunk.lights_fragment_begin.replace(sample,sample+
      '\n directLight.color *= smoothstep(.08,.66,length(pointLight.position-geometryPosition));\n')
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',code)
  }
}

export function release(group:Group) {
  const materials = new Set<Material>(), maps = new Set<Texture>()
  group.traverse(node=>{
    if (!(node instanceof Mesh)) return
    if (node instanceof InstancedMesh) node.dispose()
    node.geometry.dispose()
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) materials.add(m)
  })
  for (const mat of materials) {
    for (const v of Object.values(mat)) if (v instanceof Texture) maps.add(v)
    if (mat instanceof ShaderMaterial)
      for (const u of Object.values(mat.uniforms)) if (u.value instanceof Texture) maps.add(u.value)
    mat.dispose()
  }
  for (const map of maps) {
    map.dispose()
    if (typeof ImageBitmap !== 'undefined' && map.image instanceof ImageBitmap) map.image.close()
  }
}

export async function download(url:string, expected:number, signal:AbortSignal, update:(n:number)=>void) {
  const response = await fetch(url,{signal})
  if (!response.ok || !response.body) throw Error('无法读取模型')
  const bytes = new Uint8Array(expected)
  const reader = response.body.getReader()
  let offset = 0
  while (true) {
    const {done,value} = await reader.read()
    if (done) break
    bytes.set(value, offset)
    offset += value.length
    update(Math.floor(offset*100/expected))
  }
  if (offset !== expected) throw Error('模型文件长度有误')
  return bytes.buffer
}

/** One stable WebGL context, one owner per model. No motion unless something changes. */
export class Stage {
  readonly canvas = document.createElement('canvas')
  private renderer: WebGLRenderer
  private world = new Scene()
  private scene?: Group
  private light?: DirectionalLight
  private sky?: Mesh
  private face?: Vector3
  private camera = new PerspectiveCamera()
  private anchor = new PerspectiveCamera()
  private focus = 1
  private layers:Group['children'] = []
  private triangles:number[] = []
  private vegetation = 0
  private boxes:Box3[] = []
  private extent = 1
  private originalAngle = 0
  private originalElevation = 0
  private shadowPose = ''
  private disposed = false
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  private spent = 0
  private software = false
  private moving = false
  private key = ''
  private frames = 0

  constructor(private host:HTMLElement, onLoss:()=>void) {
    this.canvas.tabIndex = 0
    this.canvas.setAttribute('role','application')
    this.canvas.setAttribute('aria-label','可拖动的三维画面，方向键调整视角，加减号推拉，Home 复位')
    const options = {alpha:true, antialias:true, powerPreference:'low-power' as const}
    const gl = this.canvas.getContext('webgl2',options) as WebGL2RenderingContext | null
    if (!gl) throw Error('当前浏览器没有可用的 WebGL 2')
    const device = gl.getExtension('WEBGL_debug_renderer_info')
    this.software = !!device && /swiftshader|llvmpipe|software/i.test(gl.getParameter(device.UNMASKED_RENDERER_WEBGL))
    this.renderer = new WebGLRenderer({canvas:this.canvas, context:gl, ...options})
    this.renderer.toneMapping = AgXToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.autoUpdate = false
    this.canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      if (!this.disposed) onLoss()
    })
    this.host.replaceChildren(this.canvas)
    this.resize()
  }

  resize() {
    // Keep the original shot aperture. Only the separate study can use a taller viewport.
    const cap = this.software ? (this.moving?560:992) : (this.moving?1440:2048)
    const width = Math.max(16, Math.round(Math.min(cap, this.host.clientWidth*Math.min(2,devicePixelRatio))/16)*16)
    const ratio = this.layers.length>1 && this.host.clientHeight
      ? this.host.clientWidth/this.host.clientHeight : 16/9
    const height = Math.round(width/ratio)
    if (width !== this.canvas.width || height !== this.canvas.height) this.renderer.setSize(width,height,false)
    if (this.camera.aspect !== ratio) {
      this.camera.aspect = ratio
      this.camera.updateProjectionMatrix()
    }
  }

  async load(view:View, signal:AbortSignal, progress:(n:number)=>void) {
    this.clear()
    const bytes = await download('./assets/'+view.key+'.glb',view.bytes,signal,progress)
    if (signal.aborted) return false
    const gltf = await this.loader.parseAsync(bytes,'')
    if (signal.aborted || this.disposed) {
      release(gltf.scene)
      return false
    }
    try {
      this.place(view,gltf)
      this.key = view.key
      this.spent = bytes.byteLength
      this.draw(view, origin())
      return true
    } catch (error) {
      this.clear()
      throw error
    }
  }

  private place(view:View, gltf:GLTF) {
    const scene = this.scene = gltf.scene
    const source = gltf.cameras[0]
    if (!(source instanceof PerspectiveCamera) || gltf.cameras.length !== 1 || Math.abs(source.aspect-16/9)>.001)
      throw Error('透视机位不匹配')
    this.anchor.copy(source)
    this.camera.copy(source)
    if (scene.userData.face)
      this.face=new Vector3().fromArray(scene.userData.face).sub(source.position).applyQuaternion(source.quaternion.clone().invert())
    this.focus = source.userData.focus
    if (!(this.focus>0)) throw Error('焦点无效')
    this.layers = scene.children.filter(o=>Number.isInteger(o.userData.dh_layer))
    if (this.layers.length !== (view.layers?.length || 1) || this.layers.some((o,i)=>o.userData.dh_layer!==i))
      throw Error('分层与说明不匹配')
    this.boxes = this.layers.map(node=>new Box3().setFromObject(node))
    this.triangles = this.layers.map(node=>{
      let count = 0
      node.traverse(o=>{if(o instanceof Mesh) count+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3})
      return count
    })
    this.resize()
    const bounds = this.boxes.reduce((a,b)=>a.union(b),new Box3())
    this.extent = bounds.getSize(new Vector3()).length()
    if (!(this.extent>0)) throw Error('模型为空')
    const eye = source.position.clone().sub(bounds.getCenter(new Vector3())).normalize()
    this.originalAngle = Math.atan2(eye.x,eye.z)
    this.originalElevation = Math.asin(eye.y)
    this.renderer.toneMappingExposure = view.exposure
    // Local lamps cannot follow a roof that detaches from the columns. Light this
    // study from a distance to keep specular highlights off the exploded surfaces.
    const lamps = view.layers ? [] : scene.userData.lamps ?? []
    const sun = scene.userData.sun ?? {color:[1,.78,.54],energy:lamps.length ? 0 : 2.3,direction:[-.6,.62,.51]}
    const reach = view.layers ? this.extent*1.05 : this.focus*Math.tan(source.fov*Math.PI/360)*1.65
    const center = view.layers ? bounds.getCenter(new Vector3()) :
      source.getWorldDirection(new Vector3()).multiplyScalar(this.focus).add(source.position)
    const light = this.light = new DirectionalLight(new Color().fromArray(sun.color),sun.energy)
    light.target.position.copy(center)
    light.position.fromArray(sun.direction).normalize().multiplyScalar(reach*3.5).add(center)
    light.castShadow = sun.energy>0
    const resolution = this.software ? 1024 : 2048
    light.shadow.mapSize.set(resolution,resolution)
    light.shadow.normalBias = reach*.0018
    light.shadow.bias = -.00018
    light.shadow.radius = 1.65
    Object.assign(light.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:reach*.05,far:reach*8})
    light.shadow.camera.updateProjectionMatrix()
    const lit=new Set<Material>()
    scene.traverse(o=>{
      if (!(o instanceof Mesh)) return
      if (o instanceof InstancedMesh)
        this.vegetation += (o.geometry.index?.count ?? o.geometry.attributes.position.count)*o.count/3
      if (o.userData.dh_cliff_sky) {
        o.material.dispose()
        o.material = cliffSky(o.userData.dh_cliff_sky)
        this.sky=o
        return
      }
      if (o.userData.dh_sky) {
        if (!(o.material instanceof MeshStandardMaterial) || !o.material.map)
          throw Error('天幕纹理缺失')
        const field = o.material.map
        field.colorSpace = NoColorSpace
        o.material.dispose()
        o.material = new ShaderMaterial({
          uniforms:{field:{value:field}, gain:{value:o.userData.dh_sky}}, depthWrite:false,
          vertexShader:`
            varying vec3 direction;
            void main(){
              vec4 p = modelMatrix * vec4(position,1.);
              direction = p.xyz - cameraPosition;
              gl_Position = projectionMatrix * viewMatrix * p;
            }`,
          fragmentShader:`
            varying vec3 direction;
            uniform sampler2D field;
            uniform float gain;
            void main(){
              vec3 d = normalize(direction);
              vec2 v = vec2(.5+d.x/1.6,1.-(d.y+.22)/.8);
              vec3 radiance = texture2D(field,v).rgb;
              gl_FragColor = vec4(radiance*radiance*gain,1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`
        })
        this.sky = o
        return
      }
      const mat = o.material
      if (mat instanceof MeshStandardMaterial) paintCliff(mat,mat.userData.dh_pigment,mat.userData.dh_dust)
      // A point lamp illuminates the plaster even when its original rectangular
      // emitter faces the figure. Compensate for the excess bounce on the wall.
      if (this.face && mat instanceof MeshStandardMaterial && !lit.has(mat)) {
        if (mat.name==='画壁 · 丹青剥蚀') plaster(mat)
        if (mat.name==='飞天 · 彩塑细泥') mat.color.multiplyScalar(1.19)
        lit.add(mat)
      }
      if (mat instanceof MeshStandardMaterial && mat.userData.dh_haze) atmosphere(mat,mat.userData.dh_haze)
      if (mat instanceof MeshStandardMaterial && mat.userData.dh_embroidery) embroidery(mat,mat.userData.dh_embroidery)
      if (mat.userData.dh_sun && !o.geometry.attributes._dh_sun) throw Error('沙面日照缺失')
      o.castShadow = true
      o.receiveShadow = !mat.userData.dh_sun
    })
    if (view.look || view.saturation) {
      const materials=new Set<Material>()
      scene.traverse(o=>{if(o instanceof Mesh) materials.add(o.material)})
      for (const mat of materials) applyLook(mat,view.look??1,view.saturation??1)
    }
    if (this.vegetation!==(scene.userData.counts.vegetation ?? 0)) throw Error('实例与分组数量不一致')
    const tint=view.bounce ?? ['#d5e6fa','#ffdbaf']
    this.world.add(scene, light, light.target, new HemisphereLight(tint[0],tint[1],view.fill))
    for (const fill of scene.userData.fills ?? []) {
      const side = new DirectionalLight(new Color().fromArray(fill.color),fill.energy)
      side.position.fromArray(fill.direction)
      this.world.add(side)
    }
    if (view.layers) {
      const rim = new DirectionalLight(0xbdd7ef,1.65)
      rim.position.set(2,2,-3)
      const bounce = new DirectionalLight(0xffcf97,1.24)
      bounce.position.set(2,-1,2)
      this.world.add(rim,bounce)
    }
    // Approximate up to four of the original luminous sources with inverse-square falloff.
    for (const item of lamps.sort((a:{energy:number}, b:{energy:number})=>b.energy-a.energy).slice(0,4)) {
      const intensity = item.energy / (Math.PI * (item.type==='AREA' ? 2.5:4))
      const lamp = new PointLight(new Color().fromArray(item.color), intensity)
      lamp.position.fromArray(item.position)
      this.world.add(lamp)
    }
    this.host.style.background = view.layers ?
      'radial-gradient(ellipse at 50% 50%, '+view.sky[1]+', '+view.sky[0]+')' :
      'linear-gradient('+view.sky[0]+', '+view.sky[1]+' 64%)'
    this.world.fog = view.fog ? new FogExp2(view.sky[1],view.fog) : null
  }

  private look(view:View, pose:Pose) {
    const [x,y,z] = view.travel ?? [.06,.035,.12]
    const distance=pose.zoom<0 ? view.retreat??z : z
    const height=pose.y<0 ? view.drop??y : y
    const displacement = new Vector3(pose.x*x,pose.y*height,-pose.zoom*distance).multiplyScalar(this.focus)
    const target = new Vector3(0,0,-this.focus)
    if (this.face && pose.zoom>0) {
      // Ease towards the face in the original three-dimensional pose.
      const t=pose.zoom*pose.zoom*(3-2*pose.zoom)
      target.lerp(this.face,t*.84)
      target.x = this.face.x*t*.98
      displacement.x += this.face.x*t*.69
      displacement.y += this.face.y*t*.69
    }
    const facing = target.sub(displacement).normalize()
    const rotate = new Quaternion().setFromUnitVectors(new Vector3(0,0,-1), facing)
    this.camera.position.copy(this.anchor.position).add(displacement.applyQuaternion(this.anchor.quaternion))
    this.camera.quaternion.copy(this.anchor.quaternion).multiply(rotate)
  }

  private study(view:View,pose:Pose) {
    const visible = new Box3()
    const pieces:Box3[] = []
    this.layers.forEach((node,index)=>{
      node.visible = pose.layer<0 || pose.layer===index
      if (!node.visible) return
      const stagger = index / (this.layers.length-1) - .5
      const offset = view.offsets?.[index] ?? [0, stagger*this.extent*.7, 0]
      node.position.fromArray(offset).multiplyScalar(pose.layer<0 ? pose.split:0)
      const box = this.boxes[index].clone().translate(node.position)
      pieces.push(box)
      visible.union(box)
    })
    const center = visible.getCenter(new Vector3())
    const elevation = clamp(this.originalElevation+pose.y*1.7,-1.5,1.5)
    const angle = this.originalAngle+pose.x*Math.PI
    const dir = new Vector3(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation))
    // Fit each course separately. Including the empty corners between shifted groups
    // would make the fan of roof tiles and the two disconnected screens unnecessarily small.
    const right = new Vector3(dir.z,0,-dir.x).normalize()
    const up = new Vector3().crossVectors(dir,right)
    const tan = Math.tan(this.camera.fov*Math.PI/360)
    let distance = 0
    const p = new Vector3()
    for (const box of pieces) {
      for (let i=0;i<8;i++) {
        p.set((i&1?box.max:box.min).x,(i&2?box.max:box.min).y,(i&4?box.max:box.min).z).sub(center)
        const span = Math.max(Math.abs(p.dot(right))/this.camera.aspect,Math.abs(p.dot(up)))
        distance = Math.max(distance,p.dot(dir)+span*1.095/tan)
      }
    }
    this.camera.position.copy(dir).multiplyScalar(distance*Math.pow(2,-pose.zoom*.95)).add(center)
    this.camera.lookAt(center)
  }

  draw(view:View, pose:Pose, moving=false) {
    if (!this.scene || this.disposed || view.key!==this.key) return
    if (this.moving!==moving) {
      this.moving=moving
      this.resize()
    }
    if (view.layers) this.study(view,pose)
    else this.look(view,pose)
    this.sky?.position.copy(this.camera.position).sub(this.anchor.position)
    const shadow = pose.layer+'-'+pose.split
    this.renderer.shadowMap.needsUpdate = this.shadowPose!==shadow
    this.shadowPose = shadow
    this.renderer.render(this.world,this.camera)
    this.frames++
  }

  clear() {
    this.light?.shadow.dispose()
    this.light = undefined
    this.sky = undefined
    this.face = undefined
    if (this.scene) release(this.scene)
    this.world.clear()
    this.world.fog = null
    this.layers = []
    this.boxes = []
    this.triangles = []
    this.vegetation = 0
    this.scene = undefined
    this.shadowPose = this.key = ''
    this.frames = this.spent = 0
    this.renderer.renderLists.dispose()
  }

  // Project the same eight corners used for framing. Normalised coordinates make
  // clipping checks independent of both the display pixel ratio and motion cap.
  private studyBounds() {
    if (this.layers.length<2) return []
    const p=new Vector3()
    return this.layers.map((node,index)=>{
      if (!node.visible) return null
      const {min,max}=this.boxes[index]
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
      for (let i=0;i<8;i++) {
        p.set((i&1?max:min).x,(i&2?max:min).y,(i&4?max:min).z).add(node.position).project(this.camera)
        const x=.5+.5*p.x, y=.5-.5*p.y
        left=Math.min(left,x)
        right=Math.max(right,x)
        top=Math.min(top,y)
        bottom=Math.max(bottom,y)
      }
      return [left,top,right,bottom]
    })
  }

  stats() {
    const {memory, render} = this.renderer.info
    const triangles=this.layers.reduce((sum,o,i)=>sum+(o.visible ? this.triangles[i] : 0),0) +
      (this.sky?.geometry.index?.count ?? 0)/3 + this.vegetation
    const local = this.camera.position.clone().sub(this.anchor.position)
      .applyQuaternion(this.anchor.quaternion.clone().invert())
    const direction = this.camera.getWorldDirection(new Vector3())
      .applyQuaternion(this.anchor.quaternion.clone().invert())
    return {key:this.key, ...memory, bytes:this.spent, triangles, passes:this.scene ? render.triangles : 0,
            calls:this.scene ? render.calls : 0, canvas:[this.canvas.width,this.canvas.height],
            software:this.software, eye:this.camera.position.toArray(), frames:this.frames,
            camera:this.scene?{local:local.toArray(),focus:this.focus,verticalFov:this.camera.fov,
              clip:this.face?this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse).toArray():undefined,
              yaw:MathUtils.radToDeg(Math.atan2(direction.x,-direction.z)),
              pitch:MathUtils.radToDeg(Math.asin(clamp(direction.y)))}:null,
            bounds:this.studyBounds(), layers:this.layers.map(o=>o.visible ? o.position.y : null)}
  }

  destroy() {
    if (this.disposed) return
    this.disposed = true
    this.clear()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.canvas.remove()
  }
}
