import {
  ACESFilmicToneMapping, AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture,
  CatmullRomCurve3, RingGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, LatheGeometry, Material, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PointLight, Points,
  RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Texture,
  TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer
} from 'three'
import type {ObjectStudy, ModelViewer} from './practice'
import {clamp, TAU} from './places'
import {teaService} from './tea-service'
import {seeded} from './kit'

type XYZ=[number,number,number]
const at=(v:XYZ)=>new Vector3(...v)
const metal=(color:number,m=.32,r=.49)=>new MeshStandardMaterial({color,roughness:r,metalness:m,side:DoubleSide})

function makeMesh(g:Group,geo:BufferGeometry,mat:Material,x=0,y=0,z=0){
  const mesh=new Mesh(geo,mat)
  mesh.position.set(x,y,z)
  g.add(mesh)
  return mesh
}
function spin(g:Group,mat:Material,profile:[number,number][],n=80){
  return makeMesh(g,new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),n),mat)
}
function lip(g:Group,m:Material,y:number,r:number,wire=.016){
  const part=makeMesh(g,new TorusGeometry(r,wire,10,96),m,0,y,0)
  part.rotation.x=Math.PI/2
  return part
}
function curve(g:Group,mat:Material,r:number,...a:XYZ[]){
  const path=new CatmullRomCurve3(a.map(at))
  return makeMesh(g,new TubeGeometry(path,24,r,10),mat)
}
function stick(g:Group,m:Material,a:XYZ,b:XYZ,r:number,bottom=r){
  const diff=at(b).sub(at(a))
  const result=makeMesh(g,new CylinderGeometry(r,bottom,diff.length(),18),m)
  result.position.lerpVectors(at(a),at(b),.5)
  result.quaternion.setFromUnitVectors(new Vector3(0,1,0),diff.normalize())
  return result
}
// Kiln streaks, throwing rings and tooling marks. These objects are interpretive props.
function clay(bronze:boolean){
  const c=document.createElement('canvas'),w=c.width=512,h=c.height=256
  const ctx=c.getContext('2d')!,rng=seeded(38)
  const data=ctx.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=x/w*TAU,v=y/h,idx=(x+y*w)*4
    const mineral=Math.sin(a*9+v*15)*Math.cos(v*21+a*8)+.65*Math.sin(a*23+v*66)+.33*Math.cos(a*79-v*78)
    const noise=(bronze?35:47)*(rng()-.5)+(bronze?18:7)*mineral+(bronze?5:8)*Math.sin(v*558)
    const oxide=bronze?Math.max(mineral-.63,0)*.71:0
    const rgb=bronze?[81+noise-66*oxide,68+noise+52*oxide,57+noise+30*oxide]:
      [150+noise+15*v,72+noise*.74+v*10,47+noise*.5]
    data.data.set([rgb[0],rgb[1],rgb[2],255],idx)
  }
  ctx.putImageData(data,0,0)
  const map=new CanvasTexture(c)
  map.wrapS=RepeatWrapping;map.colorSpace=SRGBColorSpace
  return new MeshStandardMaterial({map,roughness:bronze?.48:.75,metalness:bronze?.48:.02,
    bumpMap:map,bumpScale:.021,side:DoubleSide})
}

function addBand(g:Group,y:number,top:number,bottom:number,height:number,bright:boolean){
  const c=document.createElement('canvas')
  c.width=768;c.height=96
  const p=c.getContext('2d')!
  p.fillStyle=bright?'#30483e':'#45231b';p.fillRect(0,0,c.width,96)
  p.lineWidth=3;p.strokeStyle=bright?'#d2a65f':'#d89b61'
  for(let x=-64;x<768;x+=64){
    p.beginPath()
    if(bright){
      p.moveTo(x,78);p.lineTo(x,20);p.lineTo(x+50,20);p.lineTo(x+50,64)
      p.lineTo(x+15,64);p.lineTo(x+15,34);p.lineTo(x+35,34);p.lineTo(x+35,49)
    }else{
      p.moveTo(x+32,16);p.lineTo(x+62,48);p.lineTo(x+32,80);p.lineTo(x+2,48)
      p.closePath();p.moveTo(x+32,30);p.lineTo(x+47,48);p.lineTo(x+32,66);p.lineTo(x+17,48);p.closePath()
    }
    p.stroke()
  }
  for(const v of [7,89]){p.beginPath();p.moveTo(0,v);p.lineTo(768,v);p.stroke()}
  const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace
  map.wrapS=RepeatWrapping;map.repeat.x=2;map.anisotropy=4
  makeMesh(g,new CylinderGeometry(top,bottom,height,96,1,true),
    new MeshStandardMaterial({map,roughness:.57,metalness:.23,side:DoubleSide}),0,y,0)
}

// Clay vessel and a single beater. The original source does not specify this silhouette.
function vessel(parent:Group){
  const g=new Group()
  parent.add(g)
  const body=clay(false),brown=metal(0x52261b,.08,.68),ochre=metal(0xdb934e,.12,.51)
  const jar=spin(g,body,[[0,-.92],[.395,-.92],[.404,-.857],[.47,-.784],[.588,-.612],[.712,-.364],
    [.778,-.119],[.794,.068],[.784,.181],[.748,.316],[.66,.475],[.517,.605],[.389,.667],
    [.358,.699],[.359,.757],[.402,.79],[.413,.826],[.406,.85],[.335,.859],[.319,.824],
    [.319,.739],[.371,.651],[.565,.489],[.681,.28],[.723,.031],[.5,-.494],[0,-.716]])
  // The opening admits little light to the inner clay and the foot is in shadow.
  const shading=[.16,.32,.57,.78,.85,.94,1,1,1,1,1,1,1,.88,.65,.94,1,1,1,.68,.34,.17,.076,.05,.03,.015,.015]
  const colors=Float32Array.from({length:jar.geometry.attributes.position.count*3},(_,i)=>shading[Math.floor(i/3)%shading.length])
  jar.geometry.setAttribute('color',new BufferAttribute(colors,3))
  jar.material=body.clone();jar.material.vertexColors=true
  lip(g,ochre,.84,.38,.032);lip(g,brown,.766,.373,.014)
  lip(g,brown,-.869,.398,.021)
  addBand(g,.121,.79,.8,.122,false)
  lip(g,ochre,.187,.787,.012);lip(g,ochre,.056,.795,.011)
  lip(g,brown,-.085,.787,.017);lip(g,brown,-.145,.777,.014)
  for(const s of [-1,1]){
    curve(g,body,.052,[s*.43,.613,0],[s*.609,.664,0],[s*.767,.575,0],[s*.746,.39,0],[s*.67,.302,0])
    for(const [x,y] of [[.49,.624],[.696,.372]])makeMesh(g,new SphereGeometry(.072,14,9),brown,x*s,y)
  }
  const beater=new Group();parent.add(beater)
  const stickWood=metal(0xa65824,.035,.42)
  stick(beater,stickWood,[0,0,0],[0,.93,0],.033,.048)
  for(const y of [.042,.096,.167,.683,.747])stick(beater,ochre,[0,y,0],[0,y+.022,0],.05)
  makeMesh(beater,new SphereGeometry(.088,20,13),brown,0,.977)
  const rings=[0,1,2].map(()=>lip(parent,new MeshBasicMaterial({color:0xedc278,transparent:true,depthWrite:false}),.07,.79,.005))
  return (_time:number,action:number)=>{
    const swing=action<.21?Math.sin(Math.PI*.5*action/.21):Math.max(0,1-(action-.21)/.58)**3
    beater.position.set(1.18,-.56,.46)
    beater.rotation.set(-.087,0,.175+.291*swing)
    const passed=action-.21
    g.rotation.z=passed>0&&passed<.8?.018*Math.sin(passed*43)*Math.exp(-6*passed):0
    for(let i=0;i<rings.length;i++){
      const r=rings[i],p=(passed-i*.116)/.71
      r.visible=p>=0&&p<=1
      if(r.visible){
        r.scale.setScalar(1.02+p*.713)
        r.material.opacity=(1-p)*.87
        r.position.y=.1+p*.087
      }
    }
  }
}

// An open cooking vessel keeps the changing water visible, unlike the table's closed pot.
function cauldron(parent:Group){
  const g=new Group()
  parent.add(g)
  const oxide=clay(true),brass=metal(0xc99752,.58,.41),dark=metal(0x302623,.37,.59)
  spin(g,oxide,[[0,-.501],[.351,-.473],[.55,-.386],[.766,-.22],[.884,-.033],[.926,.126],
    [.937,.239],[.913,.364],[.893,.427],[.964,.464],[.96,.494],[.847,.489],
    [.82,.438],[.853,.187],[.765,-.061],[.529,-.299],[0,-.351]])
  lip(g,brass,.476,.933,.031)
  lip(g,brass,.385,.902,.016)
  lip(g,dark,.097,.927,.023)
  addBand(g,.22,.94,.943,.158,true)
  for(const s of [-1,1]){
    curve(g,oxide,.065,[s*.884,.087,0],[s*1.12,.126,0],[s*1.188,.349,0],[s*1.097,.471,0],[s*.897,.378,0])
    for(const y of [.119,.375])makeMesh(g,new SphereGeometry(.079,14,10),brass,s*.902,y,0)
    curve(g,brass,.013,[s*.884,.087,.071],[s*1.12,.126,.061],[s*1.188,.349,.061],[s*1.097,.471,.061],[s*.897,.378,.065])
  }
  // Brazier, vents and coals below the rounded base.
  spin(g,dark,[[0,-.84],[.678,-.843],[.717,-.797],[.65,-.728],[.691,-.637],[.719,-.604],
    [.707,-.572],[.613,-.592],[.563,-.66],[0,-.668]])
  lip(g,brass,-.79,.7,.02);lip(g,oxide,-.567,.704,.045)
  for(let i=0;i<3;i++){
    const a=TAU*(i+.34)/3
    stick(g,dark,[.636*Math.cos(a),-.782,.636*Math.sin(a)],[.792*Math.cos(a),-.166,.792*Math.sin(a)],.064,.087)
  }
  const ember=[0xea4110,0xff8606,0x94250a,0x581a08].map(emissive=>new MeshStandardMaterial({color:0x331810,emissive,roughness:.72,flatShading:true}))
  const rnd=seeded(913)
  for(let i=0;i<29;i++){
    const t=i*TAU/29,r=.6+rnd()*.06
    const m=makeMesh(g,new IcosahedronGeometry(.059+rnd()*.057,0),ember[i%4],r*Math.cos(t),-.501,r*Math.sin(t))
    m.scale.set(.78,1,.87)
    m.rotation.set(t,.7*t,1.62*t)
  }
  const flame=new PointLight(0xff580d,2.5,2.1)
  flame.position.set(0,-.52,.53)
  g.add(flame)
  const clock={value:0},heat={value:1},plunge={value:0},infused={value:0}
  const surface=new ShaderMaterial({
    uniforms:{clock,heat,plunge,infused},side:DoubleSide,
    vertexShader:`uniform float clock,heat,plunge;
    varying vec2 at;
    varying float swell;
    void main(){
      at=position.xy;
      vec3 pt=position;
      float r=length(at);
      float x=sin(at.x*13.5+clock*5.+at.y*3.)*sin(at.y*15.-clock*6.15);
      float y=sin(length(at-vec2(-.7,.12))*24.-clock*5.);
      float waves=.58*x+.42*y;
      swell=waves*(.003+.006*step(1.5,heat)+.062*step(2.5,heat))
        +plunge*.04*sin(26.*r-6.*clock);
      pt.z+=swell*(1.-smoothstep(.69,.837,r));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
    }`,
    fragmentShader:`uniform float clock,heat,infused;
    varying vec2 at;
    varying float swell;
    void main(){
      float r=length(at);
      float t=clock*.58;
      float a=swell*.82+.0044*cos(42.*r-t)+.002*sin(66.*at.y+at.x*24.-t);
      float shade=sin(at.x*10.+a*95.+sin(at.y*9.+t)*.81+t)*.5+.5;
      vec3 jade=mix(vec3(.103,.226,.232),vec3(.204,.418,.404),shade*.42+.29);
      vec3 tea=mix(vec3(.233,.128,.043),vec3(.636,.413,.121),shade*.51+.08);
      jade=mix(jade,tea,min(1.,infused));
      float edge=.62+smoothstep(.57,.782,r)*.4;
      float caustic=.5+.5*cos(96.*a+at.y*6.+at.x*16.+sin(at.y*6.+t));
      float light=pow(caustic,9.)*smoothstep(.05,.47,at.y+.49);
      jade+=vec3(.56,.576,.477)*light*(.42+.27*max(0.,heat-1.))*(1.-.35*min(infused,1.));
      jade+=vec3(.68,.53,.246)*pow(max(0.,edge-.14),3.)*smoothstep(.1,.65,at.y+shade*.16);
      jade+=vec3(.62,.815,.87)*max(0.,swell)*4.;
      if(infused>1.5){
        // Drift the froth around a ribbon rather than covering the calmer surface.
        float along=at.x+.1*sin(t*.7+at.y*8.);
        float curve=.184*sin(6.*along+t*.32)-.065*cos(12.*along+.51*t);
        vec2 p=vec2(along,at.y-curve);
        float lace=sin(p.x*39.+t)*cos(p.y*31.-t)*.032+sin(p.x*61.-t*2.)*.023;
        float foam=(1.-smoothstep(.049,.19,abs(p.y)+lace))*(1.-smoothstep(.39,.62,abs(p.x)));
        vec2 cell=at*39.+.73*vec2(sin(at.y*21.+t*.39),cos(at.x*11.+t*.58));
        vec2 index=floor(cell);
        float seed=fract(52.982*fract(dot(index,vec2(.06711,.00584))));
        float sizes=.23+seed*.24;
        float glint=1.-smoothstep(sizes-.17,sizes,length(fract(cell)-.5));
        float fine=fract(49.128*fract(dot(floor(cell*2.1),vec2(.02171,.05111))));
        float edgeFoam=smoothstep(.657,.794,r)*(.67+.23*cos(22.*along+t));
        float density=clamp(foam+edgeFoam+.14*lace,0.,1.);
        jade=mix(jade,vec3(.974,.886,.627)+glint*.071,density*(.33+glint*.26+fine*.36));
      }
      jade*=1.-.4*smoothstep(.759,.844,r);
      gl_FragColor=vec4(jade,1.);
    }`
  })
  const water=makeMesh(g,new RingGeometry(0,.836,96,26),surface,0,.372,0)
  water.rotation.x=-Math.PI/2
  const bubbles=new InstancedMesh(new SphereGeometry(1,13,9),new ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec3 n;
    void main(){
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec3 n;
    void main(){
      vec3 dir=normalize(n);
      float shine=pow(max(0.,dot(dir,normalize(vec3(-.42,.64,.72)))),14.);
      float edge=pow(1.-max(0.,dir.z),1.45);
      vec3 color=mix(vec3(.27,.514,.49),vec3(.98,1.,.89),min(1.,edge*2.4+shine*2.));
      gl_FragColor=vec4(color,min(.94,.265+edge*1.22+shine));
    }`
  }),138)
  bubbles.frustumCulled=false
  g.add(bubbles)
  const sample=new Object3D()
  const data=Array.from({length:138},(_,i)=>({a:TAU*i/99+Math.sin(i*123.4)*.036,u:rnd(),w:rnd(),r:rnd()}))
  const vapor=new BufferGeometry()
  vapor.setAttribute('position',new BufferAttribute(Float32Array.from({length:220*3},rnd),3))
  const wisps=new Points(vapor,new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,heat},vertexShader:`uniform float clock,heat;
    varying float opacity;
    void main(){
      float seed=position.x;
      float t=fract(position.y+clock*(.22+.14*seed));
      vec3 p=vec3((seed-.5)*1.31+.125*t*sin(5.*seed+3.*t+clock),
        .4+t*(.59+.17*heat), (position.z-.5)*1.32+.05*cos(7.*t));
      opacity=(.008+.024*heat)*sin(t*3.14159);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=13.+19.*t;
    }`,fragmentShader:`varying float opacity;
    void main(){
      float r=distance(vec2(.5),gl_PointCoord);
      gl_FragColor=vec4(.913,.94,.92,opacity*(1.-smoothstep(0.,.5,r)));
    }`
  }))
  wisps.frustumCulled=false;g.add(wisps)
  const ladle=new Group()
  g.add(ladle)
  const maple=metal(0xba7137,.04,.46)
  spin(ladle,maple,[[0,-.141],[.119,-.101],[.179,-.041],[.193,0],[.17,.013],[.15,-.023],[.082,-.094],[0,-.101]],32)
  stick(ladle,maple,[.15,-.028,0],[.813,.274,.211],.043,.033)
  stick(ladle,brass,[.329,.051,.055],[.365,.068,.066],.038)
  const spoonful=makeMesh(ladle,new RingGeometry(0,.158,36),new MeshBasicMaterial({color:0x547b71}),0,-.015)
  spoonful.rotation.x=-Math.PI/2
  const stream=makeMesh(g,new CylinderGeometry(.024,.041,1,12),
    new MeshBasicMaterial({color:0xccf9e6,transparent:true,opacity:.77,depthWrite:false}))
  return (time:number,action:number,step:number,stage:number,pour:boolean)=>{
    clock.value=time
    const level=pour&&action<.83?3:step
    heat.value=level
    infused.value=pour&&action<.83?1:stage
    flame.intensity=(.54+.28*level)*(1+.073*Math.sin(time*8.5))
    ember.forEach((c,i)=>{c.emissiveIntensity=(.18+level*.395)*(.86+.141*Math.sin(i*8.3+time*7.8))})
    bubbles.count=infused.value===2?0:level===1?9:level===2?99:138
    for(let i=0;i<bubbles.count;i++){
      const b=data[i]
      const u=(time*(.51+level*.21+b.u*.61)+b.w)%1
      const pop=.45+.55*Math.sin(Math.PI*u)
      const a=level===2?b.a:b.a+TAU*b.w
      const radius=level===1?.12+.31*b.r:level===2?.777-.039*b.u:.786*Math.sqrt(b.r)
      const s=level===1?.049:level===2?.023+.021*b.w:.023+.053*b.w
      const high=level===3?.048*Math.sin(time*6.13+b.w*24):0
      sample.position.set(Math.cos(a)*radius,.364+high+s*(.16+u*.36),Math.sin(a)*radius)
      sample.scale.set(s*pop,s*.83*pop,s*pop)
      sample.updateMatrix()
      bubbles.setMatrixAt(i,sample.matrix)
    }
    bubbles.instanceMatrix.needsUpdate=true
    ladle.visible=action<1.79
    const dip=Math.sin(clamp(action/1.79,0,1)*Math.PI)
    plunge.value=dip
    stream.visible=false
    if(ladle.visible){
      if(pour){
        const tilt=clamp((dip-.53)*1.16,0,.50)
        ladle.position.set(1.28-.99*dip,.74-.122*dip,.11)
        ladle.rotation.z=tilt
        spoonful.visible=action<.624
        stream.visible=action>.651&&action<1.14
        stream.scale.y=ladle.position.y-.179*Math.sin(tilt)-.352
        stream.position.set(ladle.position.x-.181*Math.cos(tilt),.353+stream.scale.y*.5,.11)
      }else{
        ladle.position.set(1.42-dip*1.36,.937-.611*dip, .001+.257*Math.cos(action*1.78))
        ladle.rotation.z=.27-.3*dip
        spoonful.visible=action>.953
      }
    }
  }
}

function release(scene:Scene){
  const materials=new Set<Material>(),textures=new Set<Texture>()
  scene.traverse(el=>{
    if(!(el instanceof Mesh||el instanceof Points))return
    el.geometry.dispose()
    if(el instanceof InstancedMesh)el.dispose()
    for(const m of Array.isArray(el.material)?el.material:[el.material])materials.add(m)
  })
  for(const m of materials){
    if('map' in m&&m.map instanceof Texture)textures.add(m.map)
    if(m instanceof ShaderMaterial)for(const u of Object.values(m.uniforms))
      if(u.value instanceof Texture)textures.add(u.value)
    m.dispose()
  }
  for(const tex of textures)tex.dispose()
  scene.clear()
}

/** A separate, short-lived close-up. The walking camera and its state never move. */
export function specimen(canvas:HTMLCanvasElement,id:ObjectStudy,signal:AbortSignal,fail:()=>void):ModelViewer{
  const ctx=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'low-power'})
  if(!ctx)throw Error('WebGL unavailable')
  const renderer=new WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true})
  renderer.debug.onShaderError=()=>{throw Error('The object could not be rendered')}
  renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.36
  const scene=new Scene(),g=new Group()
  scene.add(g)
  const tea=id==='tea'
  const camera=new PerspectiveCamera(33,1,.1,20)
  const lighting=(color:number,intensity:number,x:number,y:number,z:number)=>{
    const light=new DirectionalLight(color,intensity)
    light.position.set(x,y,z);scene.add(light)
  }
  scene.add(new AmbientLight(0xffead5,.329),new HemisphereLight(0xffffed,0x7c4c36,1.28))
  lighting(0xffe9cd,3.11,-2.83,4,3.1)
  lighting(0x7dbce4,1.78,2.7,1,.9)
  lighting(0xffb15d,4.6,-.4,2,-3.1)
  g.position.x=tea?0:-.099
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let tick=0,dead=false,paused=false,last=0,time=.684,action=9,level=1,stage=0,pour=false
  let w=0,h=0,turn=tea?.165:-.112,pitch=tea?.626:.237
  const dispose=()=>{
    if(dead)return
    dead=true
    cancelAnimationFrame(tick)
    release(scene)
    renderer.dispose()
    if(!ctx.isContextLost())renderer.forceContextLoss()
  }
  try{
    const update=tea?cauldron(g):vessel(g)
    let service:ReturnType<typeof teaService>|undefined,flowing=false
    function size(){
      const x=Math.max(1,canvas.clientWidth),y=Math.max(1,canvas.clientHeight)
      if(x===w&&y===h)return
      w=x;h=y
      const px=Math.min(devicePixelRatio||1,2,Math.sqrt(730000/(x*y)))
      renderer.setPixelRatio(px);renderer.setSize(x,y,false)
      camera.aspect=x/y;camera.updateProjectionMatrix()
    }
    function paint(dt=0){
      if(dead||signal.aborted)return
      size()
      if(service?.root.visible){
        flowing=service.paint(camera,dt,reduced.matches)
        renderer.render(scene,camera)
        return
      }
      const distance=Math.max(tea?4.41:4.15,(tea?5.41:5.03)/camera.aspect)
      camera.position.set(0,distance*Math.sin(pitch),distance*Math.cos(pitch))
      camera.lookAt(0,tea?.021:-.013,0)
      g.rotation.y=turn
      update(time,action,level,stage,pour)
      renderer.render(scene,camera)
    }
    const interrupted=()=>{
      if(dead||signal.aborted)return
      dispose()
      fail()
    }
    const again=()=>{
      if(dead||paused||document.hidden||signal.aborted)return
      if(!tick)tick=requestAnimationFrame(loop)
    }
    function loop(ms:number){
      tick=0
      if(dead||paused||document.hidden||signal.aborted)return
      if(last&&ms-last<33){again();return}
      const dt=last?Math.min(.22,(ms-last)*.001):.016
      last=ms
      if(!reduced.matches){time+=dt;action+=dt}
      try{paint(dt)}catch{interrupted();return}
      if(!reduced.matches&&(service?.root.visible?flowing:tea||action<1.83))again()
    }
    const refresh=()=>{last=0;again()}
    canvas.addEventListener('webglcontextlost',interrupted,{signal})
    signal.addEventListener('abort',dispose,{once:true})
    document.addEventListener('visibilitychange',refresh,{signal})
    window.addEventListener('resize',refresh,{signal})
    paint();again()
    return {
      dispose,
      table(frame){
        if(!tea||dead)return
        try{
          if(frame){
            if(!service){service=teaService();scene.add(service.root)}
            service.set(frame)
          }
          g.visible=!frame
          if(service)service.root.visible=!!frame
          refresh()
        }catch{interrupted()}
      },
      phase(v,brew){
        level=v;stage=brew==='froth'?2:brew==='tea'?1:0
        action=9;pour=false
        refresh()
      },
      act(water=false){pour=water;action=reduced.matches?9:0;refresh()},
      aim(dx,dy){
        turn+=dx;pitch=clamp(pitch+dy,tea?.23:-.2,tea?1.245:.817)
        again()
      },
      pause(p){
        paused=p
        if(p){cancelAnimationFrame(tick);tick=0}
        else refresh()
      }
    }
  }catch(e){dispose();throw e}
}
