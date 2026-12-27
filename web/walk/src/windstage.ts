import {
  AdditiveBlending,BufferGeometry,CanvasTexture,DoubleSide,DynamicDrawUsage,Float32BufferAttribute,
  Mesh,PerspectiveCamera,Points,Scene,ShaderMaterial,Sprite,SpriteMaterial,WebGLRenderer
} from 'three'
import {Kit,type V,seeded,mix,stone,wood,fire,snow,leaf,roof,copper,plaster,tint} from './kit'
import {brass,ink,frost,dark,lantern} from './craft'
import {TAU} from './places'
import type {Breeze} from './breeze'

function courtyard(k:Kit){
  // A separate imagined view through a moon window, with the same tile, rib and
  // lantern construction as the courtyard in the walk.
  const paint=0x8b3225
  const s=seeded(631)
  k.slab(0,-.02,-1,20,16,0xbed1df,snow)
  for(let i=-12;i<12;i++)for(let j=0;j<5;j++){
    const x=i*.592+(j%2)*.296,z=-.75+.66*j
    k.slab(x,.002,z,.585,.65,tint(0xbacddd,.92+.1*s()),snow)
    if(s()<.62||j===0)k.ball(x,.021,z,.46,.061+.14*s(),.41,0xe4edf4,snow,8,4)
    if(s()<.24)k.ball(x+.28,.089,z,.068,.03,.049,0xc33d52,leaf,6,3)
  }
  const cx=.20,cy=1.67
  function band(r:number,s:number,z:number,w:number,c:number,m=stone){
    const at=(a:number,d:number,t:number):V=>[cx+d*Math.cos(a),cy+d*Math.sin(a),t]
    for(let i=0;i<96;i++){
      const a=TAU*i/96,b=TAU*(i+1)/96
      k.quad(at(a,r,z),at(b,r,z),at(b,s,w),at(a,s,w),c,m)
    }
  }
  band(1.33,8,-1.53,-1.53,paint,plaster)
  band(1.21,1.21,-1.72,-1.32,0x393f45)
  band(1.21,1.25,-1.32,-1.31,0xb4b7b0)
  band(1.25,1.34,-1.31,-1.34,0x6b7170)
  band(1.34,1.36,-1.34,-1.31,0xceb680)
  band(1.36,1.43,-1.31,-1.54,0x535a59)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)k.box(s*(1.89+i*.147),1.66,-1.49,.035,2.73,.062,0x791e1c,wood)
    k.box(s*2.66,1.67,-1.4,.23,3.48,.19,0x58211d,wood)
    for(let i=0;i<7;i++)k.box(s*(1.33+i*.655),.145,-1.31,.65,.3,.412,0x575c63)
  }
  for(let i=-10;i<11;i++){
    k.box(i*.687,.139,-1.253,.68,.284,.486,tint(0x626571,.92+.26*s()))
    k.ball(i*.675,.357,-1.234,.6,.026+s()*.052,.29,frost,snow,8,5)
  }
  k.box(0,.316,-1.242,9,.073,.59,frost,snow)
  for(let i=0;i<3;i++)k.box(0,3.16+i*.12,-1.42+i*.14,11,.143,.45,i===1?0x85614b:ink,wood)
  for(let i=-21;i<=21;i++)k.bar([i*.21,3.56,-1.61],[i*.21,3.40,-.76],.104,ink,roof,9)
  k.box(0,3.52,-1.16,10,.09,1.02,frost,snow)
  // Silhouettes, a small pavilion and warm lattices at three different depths.
  k.quad([-13,-3,-13],[13,-3,-13],[13,11,-13],[-13,11,-13],0xb4c9cc,6,0x293f57)
  k.ball(-1.09,3.52,-11.61,.482,.482,.15,0xfff7d7,fire,28,18)
  const r=seeded(871)
  for(let layer=0;layer<2;layer++){
    const z=-10+layer
    for(let i=0;i<42;i++){
      const x=(r()-.5)*11,h=r()*.97+1.48
      const c=layer?0x496474:0x607886
      for(let j=0;j<5;j++)k.lathe(x,h*.135*j,z,[[0,.42-.056*j],[.47,0]],c,wood,5)
    }
  }
  k.box(.85,.432,-6,6.7,.86,1.08,0x4b2731,wood)
  for(let i=-5;i<=5;i++){
    const x=i*.67+.82
    k.box(x,.64,-5.454,.42,.34,.06,i%3===0?0xffb555:0x965538,fire)
    for(let j=-2;j<=2;j++)k.box(x+.093*j,.64,-5.418,.018,.361,.03,0x4c2926,wood)
    k.box(x,.667,-5.406,.47,.019,.036,0x4c2926,wood)
  }
  function roofline(x:number,y:number,z:number,w:number,h:number){
    for(let i=-23;i<23;i++){
      const a=i*w/23,b=(i+1)*w/23
      const edge=(n:number)=>y+.21*(n/w)**6
      const l:V=[x+a,edge(a),z+.6],q:V=[x+b,edge(b),z+.6]
      k.quad(l,q,[x+b*.74,y+h,z-.24],[x+a*.74,y+h,z-.24],0x243544,roof)
      k.bar(l,q,.036,0x303637,roof,5)
      k.bar([x+a,edge(a)+.05,z+.6],[x+b,edge(b)+.05,z+.6],.042,0xaabac1,snow,5)
      if(!(i%2))k.bar(l,[x+a*.74,y+h,z-.21],.015,0x5e6d7a,roof,4)
    }
    k.box(x,y+h,z-.19,w*1.52,.077,.13,ink,roof)
  }
  roofline(.63,.86,-5.92,3.76,.49)
  for(let i=-2;i<=2;i++)k.box(1.14+i*.46,1.62,-5.94,.078,1,.078,0x5c2420,wood)
  k.box(1.15,1.76,-5.965,1.34,.64,.24,0x493333,wood)
  k.box(1.14,1.91,-5.89,2.69,.118,.59,0x513324,wood)
  k.box(1.14,1.37,-5.65,2.42,.095,.86,0x634337,wood)
  k.box(1.14,1.54,-5.28,2.53,.032,.05,brass,wood)
  for(let i=-9;i<=9;i++){
    k.pole(1.14+i*.126,1.37,-5.28,.212,.014,dark,wood,4)
    if(i%3===0)k.ball(1.14+i*.126,1.59,-5.28,.03,.04,.03,brass,copper,6,3)
  }
  for(const x of [.74,1.14,1.54]){
    k.box(x,1.693,-5.83,.294,.358,.058,0xff9b40,fire)
    for(let i=-1;i<=1;i++)k.box(x+i*.085,1.693,-5.79,.022,.36,.03,0x512e1c,wood)
    for(let i=-1;i<=1;i++)k.box(x,1.693+i*.118,-5.79,.31,.02,.03,0x512e1c,wood)
  }
  roofline(1.14,1.986,-5.91,1.46,.62)
  k.pole(1.14,2.59,-6.11,.231,.047,brass,copper,8,.02)
  for(const a of [-1,1])lantern(k,1.14+a*.96,1.79,-5.39,.079,true)
  k.finish()
}
function plum(k:Kit){
  const r=seeded(23)
  function flower(p:V,size:number){
    const base=r()*TAU
    for(let i=0;i<5;i++){
      const t=base+TAU*i/5
      const c=r()>.52?0xe34756:0xff8891
      k.ball(p[0]+.62*size*Math.cos(t),p[1]+.62*size*Math.sin(t),p[2],size*.59,size*.58,size*.32,c,leaf,6,3)
    }
    k.ball(p[0],p[1],p[2]+.31*size,.24*size,.24*size,.24*size,0xffcf6f,copper,6,3)
  }
  function shoot(branch:V[],thick:number){
    for(let i=1;i<branch.length;i++){
      const a=branch[i-1],b=branch[i],s=thick*(1-.7*i/branch.length)
      k.bar(a,b,s,0x39242a,wood,7,s*.74)
      if(s>.027)k.bar([a[0],a[1]+s*.68,a[2]],[b[0],b[1]+s*.57,b[2]],s*.49,0xd4dfe2,snow,5,s*.33)
      if(thick>.037)for(let j=0;j<3;j++){
        const f=mix(a,b,(j+r()*.9)/3),x=f[0],y=f[1],z=f[2]
        const mid:V=[x-r()*.23,y+r()*.24,z+.033]
        const end:V=[mid[0]-r()*.33,mid[1]+.38*r()-.105,z+.083]
        shoot([f,mid,end],s*.19)
        for(let l=0;l<3;l++){
          const p=mix(mid,end,l*.44+r()*.12)
          if(r()<.38)k.ball(...p,.027,.037,.027,tint(0xc42237,.84+r()*.36),leaf,6,3)
          else flower(p,.028+r()*.038)
        }
      }
    }
  }
  shoot([[3.3,.45,.11],[2.26,1.67,.13],[2.12,2.28,.08],[1.01,2.55,.08],[.67,2.89,.19],[-.31,3.05,.03]],.112)
  shoot([[2.23,1.78,.13],[1.96,1.73,.18],[1.73,2.03,.19],[1.27,2.17,.22],[.92,2.07,.32]],.049)
  shoot([[2.14,2.26,.1],[1.83,2.91,.04],[1.69,3.66,.14]],.069)
  k.finish()
}

const surface=()=>new ShaderMaterial({
  side:DoubleSide,
  vertexShader:`attribute vec4 ink; varying vec4 color; varying vec3 p;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;color=vec4(ink.rgb,mod(floor(ink.a*255.+.5),16.)/255.);
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:`varying vec4 color;varying vec3 p;
    void main(){
      float k=floor(color.w*255.+.5);
      if(k==12.)k=2.;
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      vec3 light=vec3(-1.41,2.26,.31)-p;
      float d=length(light),soft=1./(.38+dot(light,light));
      float ambient=.47+.37*max(0.,dot(n,normalize(vec3(.3,1.,.42))));
      float grain=fract(sin(dot(floor(p.xy*125.),vec2(12.919,78.23)))*16445.5);
      vec3 c=color.rgb*(ambient*vec3(.86,.97,1.2)+vec3(.45,.22,.07)*soft);
      if(k==3.){
        c=color.rgb*(.82+.14*n.y)*vec3(.88,.95,1.);
        c+=vec3(.17,.067,.02)*exp(-.83*(p.x+1.27)*(p.x+1.27)-.34*(p.z-.22)*(p.z-.22));
      }
      if(k==4.)c=color.rgb*(.91+.12*n.y);
      if(k==6.){
        if(p.z< -10.)c=color.rgb+vec3(.19,.17,.1)*exp(-.53*dot(p.xy-vec2(-1.1,3.5),p.xy-vec2(-1.1,3.5)));
        else{
          if(p.y>3.53)discard;
          float rim=length(p.xy-vec2(.20,1.67));
          float ao=(.56+.44*smoothstep(1.39,1.77,rim))*(1.-.61*smoothstep(2.21,3.26,p.y));
          c=color.rgb*(.92-.068*p.y)*(.944+.086*grain)*ao;
        }
      }
      if(k==2.)c=color.rgb*vec3(1.19,1.18,1.04)+vec3(.3,.31,.17)*max(0.,1.-d*2.);
      if(k==7.)c+=.043*grain;
      if(p.z> -2.&&p.y<4.&&k!=2.){
        float halo=exp(-.85*dot(p.xy-vec2(-1.36,2.26),p.xy-vec2(-1.36,2.26)));
        c+=vec3(.44,.166,.032)*halo;
        c*=.74+.26*smoothstep(0.,.39,abs(p.y-.36));
      }
      c+=vec3(.048,.013,.004)*soft;
      if(p.z< -4.5&&p.z> -11.&&k!=2.)c=mix(c,vec3(.53,.7,.85),min(.4,.138+.047*(-p.z-5.)));
      gl_FragColor=vec4(c,1.);
    }`
})
function flakes(){
  const geometry=new BufferGeometry()
  const pos=new Float32BufferAttribute(new Float32Array(370*3),3).setUsage(DynamicDrawUsage)
  const spec=new Float32BufferAttribute(new Float32Array(370*4),4).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position',pos);geometry.setAttribute('detail',spec)
  const material=new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{size:{value:1}},
    vertexShader:`attribute vec4 detail;varying vec4 d;uniform float size;
      void main(){
        d=detail;
        vec4 q=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(detail.x*size/max(.1,-q.z),1.4,116.);
      }`,
    fragmentShader:`varying vec4 d;
      void main(){
        vec2 q=gl_PointCoord-.5;
        q=mat2(cos(d.y),sin(d.y),-sin(d.y),cos(d.y))*q;
        float r=length(q),a=0.;
        vec3 c=vec3(1.);
        if(d.z<.5){
          a=.83*(1.-smoothstep(.18,.5,r));c=vec3(.87,.94,1.);
        }else if(d.z<1.5){
          a=1.-smoothstep(.31,.45,max(abs(q.x),abs(q.y)));
          c=mix(vec3(.78,.87,.96),vec3(1.,.99,.85),step(0.,q.x+q.y));
        }else{
          q=vec2(q.x,q.y*1.82);
          r=length(q);
          float t=atan(q.y+.0001,q.x);
          float fuzz=.51+.13*sin(11.*t+9.*r)+.15*sin(16.*t+2.)+.093*sin(24.*t);
          vec2 u=vec2(q.x+.08,.58*q.y-.024);
          a=(1.-smoothstep(.1,.49,r))*fuzz+.83*exp(-119.*dot(u,u));
          a+=.79*(1.-smoothstep(.002,.021,abs(q.y-.13*sin(q.x*4.))))*(1.-smoothstep(.06,.32,abs(q.x)));
          c=vec3(1.,.976,.871);
        }
        gl_FragColor=vec4(c,clamp(a*d.w,0.,1.));
      }`
  })
  const group=new Points(geometry,material)
  group.frustumCulled=false;group.renderOrder=2
  function update(model:Breeze,s:number){
    let count=0
    for(const g of model.grains){
      if(g.life<=g.age)continue
      const kind=g.kind==='snow'?0:g.kind==='salt'?1:2
      pos.setXYZ(count,g.x,g.y,g.z)
      spec.setXYZW(count,g.r,g.angle,kind,Math.min(1,(g.life-g.age)*2.5))
      count++
    }
    material.uniforms.size.value=s
    geometry.setDrawRange(0,count)
    pos.needsUpdate=spec.needsUpdate=true
  }
  return {group,update}
}
function glow(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d')!,grad=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [t,a] of [[0,1],[.22,.64],[.55,.14],[1,0]])grad.addColorStop(t,'rgba(255,165,68,'+a+')')
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
  const map=new CanvasTexture(c)
  const light=new Sprite(new SpriteMaterial({map,blending:AdditiveBlending,depthWrite:false,opacity:.55,transparent:true}))
  light.scale.setScalar(1.63)
  return light
}

export function windstage(canvas:HTMLCanvasElement){
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false})
  if(!context)throw Error('No context')
  const renderer=new WebGLRenderer({canvas,context})
  const scene=new Scene(),camera=new PerspectiveCamera(33,1,.09,30)
  camera.position.set(0,1.55,5.6)
  const mat=surface(),k=new Kit(mat),swing=new Kit(mat)
  courtyard(k);plum(k)
  swing.pole(0,-.53,0,.57,.014,dark,wood)
  lantern(swing,0,-.8,0,.232,true)
  for(let i=-4;i<=4;i++)swing.bar([0,-1.14,0],[.008*i,-1.49,.005],.006,0xc24431,wood,4)
  const light=glow()
  light.position.set(0,-.8,.25)
  swing.finish()
  swing.group.add(light)
  swing.group.position.set(-1.33,3.06,.31)
  const snow=flakes()
  scene.add(k.group,swing.group,snow.group)
  let w=0,h=0
  function paint(model:Breeze){
    const x=canvas.clientWidth,y=canvas.clientHeight
    if(!x||!y)return
    if(x!==w||y!==h){
      w=x;h=y
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(680000/w/h)))
      renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.fov=Math.max(32,Math.atan(1.985/camera.aspect/5.6)*360/Math.PI)
      camera.updateProjectionMatrix()
    }
    camera.position.x=-.107*model.angle
    camera.lookAt(.065,1.54,0)
    swing.group.rotation.z=model.angle+.015*Math.sin(model.time*1.4)
    light.material.opacity=.52+.048*Math.sin(model.time*3)
    snow.update(model,canvas.height*camera.projectionMatrix.elements[5]/2)
    renderer.render(scene,camera)
  }
  function dispose(){
    scene.traverse(obj=>{if(obj instanceof Mesh)obj.geometry.dispose()})
    mat.dispose();light.material.map?.dispose();light.material.dispose()
    snow.group.material.dispose();snow.group.geometry.dispose()
    renderer.dispose();renderer.forceContextLoss()
  }
  return {paint,dispose}
}
