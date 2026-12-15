import * as T from 'three'
import type { projectBake } from './projection'

/** The colour-only GLB remains useful as a standalone model. Render its geometry in world space here. */
export function lightModel(root:T.Object3D,camera:T.PerspectiveCamera,river:boolean,bake?:ReturnType<typeof projectBake>) {
  const fogSettings=camera.far<850?new T.Vector3(5.86,.01854,49.66)
      :camera.getFocalLength()>60?new T.Vector3(453,.00278,146)
      :camera.position.y>40?new T.Vector3(157,.00478,201):new T.Vector3(2.4,.003279,87)
  const uniforms={
    uCut:{value:fogSettings},
    uClock:{value:0},uRiver:{value:river?1:0},uWeather:{value:1},
    uEye:{value:camera.position.clone()},...bake?.uniforms
  }
  const replaced=new Set<T.Material>()
  const shared=new Map<number,T.ShaderMaterial>()
  root.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    const kind=node.name==='water'?1:node.name==='lantern'?2:node.name==='hills'?3:node.name==='winter'?4:node.name==='geese'?5:0
    const prev=Array.isArray(node.material)?node.material:[node.material]
    prev.forEach(mat=>replaced.add(mat))
    const back=!!bake?.fill&&!bake.fill.includes(node.name)
    const key=kind+(back?10:0)
    if(!shared.has(key))shared.set(key,new T.ShaderMaterial({
      defines:bake?{HAS_PLATE:1,HAS_FILL:back?1:0}:{},vertexColors:true,side:T.DoubleSide,uniforms:{...uniforms,uKind:{value:kind}},
      vertexShader:`
        #ifdef HAS_PLATE
        varying vec4 uvz;
        uniform mat4 uVP;
        #endif
        varying vec3 paint;
        varying vec3 world;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          world=p.xyz;
          #ifdef HAS_PLATE
          uvz=uVP*p;
          #endif
          paint=color;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        uniform float uRiver,uWeather,uClock,uKind;
        uniform vec3 uEye,uCut;
        #ifdef HAS_PLATE
        varying vec4 uvz;
        uniform sampler2D uPlate,uZ;
        #if HAS_FILL == 1
        uniform sampler2D uBack,uBackZ;
        uniform float uBackScale;
        #endif
        uniform float uNear,uFar;
        #endif
        varying vec3 paint;
        varying vec3 world;
        float fog(float d){
          float a=max(d-uCut.x,0.);
          return 1.-exp(-uCut.y*a*a/(a+uCut.z));
        }
        void main(){
          vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
          float elevation=max(normal.y,0.);
          bool river=uRiver>.5;
          vec3 sun=river?normalize(vec3(-.48,.475,-.765)):normalize(vec3(-.874,.311,.41));
          float key=max(dot(sun,normal),0.);
          float yard=smoothstep(-.7,3.68,world.y);
          vec3 fill=river?vec3(.33,.392,.45)*(.407+.61*yard):vec3(.44,.531,.71);
          fill*=.477+.523*elevation;
          float d=distance(world,cameraPosition);
          vec3 lit=paint*(fill+vec3(1.12,.82,.562)*key);
          float window=smoothstep(.68,.97,paint.r)*smoothstep(.27,.58,paint.g);
          if(paint.r>paint.b*1.19 || uKind==2.)lit=mix(lit,vec3(1.,.507,.264),window);
          if(uKind==1.){
            vec2 p=world.xz;
            float streak=sin(p.y*32.1+2.9*uClock+1.3*cos(7.1*p.x))*.031+sin(p.y*6.62+sin(3.*p.x)-uClock)*.051;
            float reflection=exp(-.41*abs(p.x-.92));
            lit=vec3(.007,.025,.026)+reflection*(.059+streak)*vec3(.453,.754,.899);
          }
          if(river)lit=mix(lit,vec3(.447,.584,.625),fog(d)*(.51+.49*uWeather));
          else {
            bool storm=uCut.x>100.&&uCut.x<200.;
            vec3 ambient=storm?vec3(.189,.245,.362):vec3(.14,.196,.31);
            vec3 ray=storm?vec3(.102,.14,.198):vec3(.64,.39,.184);
            vec3 fogColor=storm?vec3(.31,.434,.591):vec3(.549,.475,.429);
            ambient*=.527+.473*elevation;
            if(uKind==4.)ray*=.46;
            lit=paint*(ambient+ray*key);
            if(uKind==5.)lit=paint*.219;
            lit=mix(lit,fogColor,fog(d)*(.65+.35*uWeather));
          }
          #ifdef HAS_PLATE
          vec3 coord=uvz.xyz/uvz.w*.5+.5;
          vec2 bounds=min(coord.xy,1.-coord.xy);
          float inside=smoothstep(.0,.015,min(bounds.x,bounds.y))*step(.0,uvz.w);
          float z=texture2D(uZ,coord.xy).r;
          float gap=abs(coord.z-z)/max(.00001,1.-coord.z+uNear/(uFar-uNear));
          float mask=inside*(1.-smoothstep(.004,.019,gap));
          vec3 art=texture2D(uPlate,coord.xy).rgb;
          #if HAS_FILL == 1
          vec2 secondary=(coord.xy-.5)*uBackScale+.5;
          vec2 pad=min(secondary,1.-secondary);
          float delta=abs(coord.z-texture2D(uBackZ,secondary).r)/max(.00001,1.-coord.z+uNear/(uFar-uNear));
          float secondaryMatch=smoothstep(.0,.012,min(pad.x,pad.y))*step(.0,uvz.w)*(1.-smoothstep(.006,.028,delta));
          // Dilation catches the sub-pixel rim of nearer occluders, which the single centre sample misses.
          vec2 pixel=vec2(1.45)/vec2(textureSize(uZ,0));
          vec2 opposite=pixel*vec2(1.,-1.);
          float edgeZ=min(min(texture2D(uZ,coord.xy+pixel).r,texture2D(uZ,coord.xy-pixel).r),
                          min(texture2D(uZ,coord.xy+opposite).r,texture2D(uZ,coord.xy-opposite).r));
          float hidden=(coord.z-edgeZ)/max(.00001,1.-coord.z+uNear/(uFar-uNear));
          mask*=1.-smoothstep(.062,.122,hidden)*secondaryMatch;
          lit=mix(lit,texture2D(uBack,secondary).rgb,secondaryMatch);
          #endif
          lit=mix(lit,art,mask);
          #endif
          gl_FragColor=vec4(lit,1.);
          #include <colorspace_fragment>
        }`
    }))
    node.material=shared.get(key)!
  })
  replaced.forEach(mat=>mat.dispose())
  return uniforms
}
