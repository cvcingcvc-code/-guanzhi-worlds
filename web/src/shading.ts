import * as T from 'three'
import type { projectBake } from './projection'

/** The colour-only GLB remains useful as a standalone model. Render its geometry in world space here. */
export function lightModel(root:T.Object3D,camera:T.PerspectiveCamera,river:boolean,bake?:ReturnType<typeof projectBake>,fog?:[number,number,number],light=false) {
  const fogSettings=camera.far<850?new T.Vector3(5.86,.01854,49.66)
      :camera.getFocalLength()>60?new T.Vector3(453,.00278,146)
      :camera.position.y>40?new T.Vector3(157,.00478,201):new T.Vector3(2.4,.003279,87)
  const uniforms={
    uCut:{value:fog?new T.Vector3(...fog):fogSettings},
    uLevel:{value:0},uClock:{value:0},uRiver:{value:river?1:0},uWeather:{value:1},
    uEye:{value:camera.position.clone()},...bake?.uniforms
  }
  const replaced=new Set<T.Material>()
  const shared=new Map<number,T.ShaderMaterial>()
  root.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    const kind=node.name==='water'?1:node.name==='lantern'?2:node.name==='hills'?3:node.name==='winter'?4:node.name==='geese'?5:node.name==='boat'?6:node.name==='willow'?7:node.name==='arcade'?9:0
    const prev=Array.isArray(node.material)?node.material:[node.material]
    prev.forEach(mat=>replaced.add(mat))
    // Only the exposed near mesh needs the extra projection. Its fragments
    // still sample at most two depth maps, regardless of how many we built.
    const restored=bake?.detail?.names.includes(node.name)?bake.detail.maps:undefined
    const override=restored?{uBack:{value:restored.texture},uBackZ:{value:restored.rt.depthTexture}}:{}
    const back=!!restored||!!bake?.fill&&!bake.fill.includes(node.name)
    const key=kind+(restored?20:back?10:0)
    if(!shared.has(key))shared.set(key,new T.ShaderMaterial({
      defines:bake?{HAS_PLATE:1,PAPER:kind===2&&bake.detail?.names.includes('coping')?1:0,HAS_FILL:back?1:0,IS_BANK:river&&back&&kind===0&&bake.detail?.names.includes('bridge')?1:0,QUICK:light&&kind!==1?1:0}:{},vertexColors:true,side:T.DoubleSide,uniforms:{...uniforms,...override,uKind:{value:kind}},
      vertexShader:`
        #ifdef HAS_PLATE
        varying vec4 uvz;
        uniform mat4 uVP;
        uniform float uKind,uClock,uWeather;
        #endif
        varying vec3 paint;
        varying vec3 world;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          world=p.xyz;
          #ifdef HAS_PLATE
          // Keep light coordinates in the rest pose; move the mesh itself below.
          uvz=uVP*p;
          if(uKind==1.){
            p.y+=.0057*sin(2.35*p.x+1.85*p.z-2.53*uClock)+.0032*sin(-2.15*p.x+3.96*p.z+2.05*uClock);
          } else if(uKind==6.){
            float roll=.0031*sin(1.59*uClock);
            p.y+=.011*sin(1.27*uClock)+roll*p.x;
            p.x+=.014*sin(.741*uClock)-roll*p.y;
            p.z+=.021*sin(.59*uClock);
          } else if(uKind==7.){
            float breeze=(.013+.015*uWeather)*(.64*sin(uClock*1.52+world.y*.93)+.35*cos(uClock*2.01+world.x));
            p.x+=breeze;
            p.z+=.27*breeze;
          }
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
        uniform float uNear,uFar,uLevel;
        // Reciprocal camera distance is affine over a projected triangle. At grazing angles
        // its change within half a texel can exceed the entire occlusion threshold.
        vec2 planeSlope(vec3 c){
          vec3 x=dFdx(c),y=dFdy(c);
          float det=x.x*y.y-x.y*y.x;
          return abs(det)<1.e-12?vec2(0.):vec2(y.y*x.z-x.y*y.z,x.x*y.z-y.x*x.z)/det;
        }
        float atCentre(vec2 coord,ivec2 size,vec2 slope){
          vec2 n=vec2(size);
          return dot((.5-fract(coord*n))/n,slope);
        }
        // A fragment behind a rim must never sample the rim's radiance.
        float nearestDelta(vec3 c,float divisor){
          vec2 p=vec2(1.6)/vec2(textureSize(uZ,0));
          vec2 q=p*vec2(1.,-1.);
          float nearZ=min(min(textureLod(uZ,c.xy+p,0.).r,textureLod(uZ,c.xy-p,0.).r),
                          min(textureLod(uZ,c.xy+q,0.).r,textureLod(uZ,c.xy-q,0.).r));
          if(uvz.w<3.23){
            vec2 m=vec2(p.x*.6,0.),n=vec2(0.,p.y*.6);
            nearZ=min(nearZ,min(min(textureLod(uZ,c.xy+m,0.).r,textureLod(uZ,c.xy-m,0.).r),
                                min(textureLod(uZ,c.xy+n,0.).r,textureLod(uZ,c.xy-n,0.).r)));
          }
          return (c.z-nearZ)/divisor;
        }
        bool neighbour(sampler2D depthMap,sampler2D plate,float level,vec3 c,float divisor,out vec3 colour){
          // Only reached on disocclusions or on a close object passing over its own shadow.
          const vec2 axis[8]=vec2[8](vec2(1.,0.),vec2(-1.,0.),vec2(0.,1.),vec2(0.,-1.),
                                       vec2(1.),vec2(-1.),vec2(-1.,1.),vec2(1.,-1.));
          const float radius[5]=float[5](2.,3.,5.,8.,13.);
          vec2 pixel=1./vec2(textureSize(depthMap,0));
          for(int i=0;i<5;i++){
            for(int j=0;j<8;j++){
              vec2 at=c.xy+axis[j]*pixel*radius[i];
              vec2 bound=min(at,1.-at);
              if(min(bound.x,bound.y)<.001)continue;
              if(abs(textureLod(depthMap,at,0.).r-c.z)/divisor<.0085+.0018*radius[i]){
                // Reject a second mixed footprint at the far edge of the same occlusion.
                vec2 m=vec2(pixel.x,0.),n=vec2(0.,pixel.y);
                float spread=max(abs(textureLod(depthMap,at+m,0.).r-textureLod(depthMap,at-m,0.).r),
                                 abs(textureLod(depthMap,at+n,0.).r-textureLod(depthMap,at-n,0.).r));
                if(spread<.028*divisor){
                  colour=textureLod(plate,at,level).rgb;return true;
                }
              }
            }
          }
          return false;
        }
        bool onSurface(vec3 c,float divisor,out vec3 colour){
          #if HAS_FILL == 1
          if(uvz.w>=3.23){
            vec3 wide=vec3((c.xy-.5)*uBackScale+.5,c.z);
            if(neighbour(uBackZ,uBack,max(0.,uLevel-.55),wide,divisor,colour))return true;
          }
          #endif
          return neighbour(uZ,uPlate,uLevel,c,divisor,colour);
        }
        #endif
        varying vec3 paint;
        varying vec3 world;
        float rainRing(vec2 p,float distanceToEye){
          vec2 cell=floor(p);
          vec3 jitter=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
          jitter+=dot(jitter,jitter.yzx+19.19);
          jitter=fract((jitter.xxy+jitter.yzz)*jitter.zyx);
          float t=fract((.875+.4*jitter.y)*uClock+jitter.z);
          vec2 delta=fract(p)-.5-(jitter.xy-.5)*.38;
          float d=length(delta)-(.146+.096*jitter.y)*sqrt(t);
          float band=clamp(.0056*distanceToEye,.033,.064);
          float outer=1.-smoothstep(0.,band,abs(d));
          float inner=1.-smoothstep(0.,band,abs(d+.063));
          float envelope=smoothstep(.009,.135,t)*(1.-smoothstep(.25,.94,t));
          float sparse=smoothstep(.21,.56,jitter.x);
          float light=.63+.37*sin(15.7*delta.x+6.2*delta.y+21.5*jitter.z);
          return (outer-.09*inner)*envelope*sparse*light;
        }
        float fog(float d){
          float a=max(d-uCut.x,0.);
          return 1.-exp(-uCut.y*a*a/(a+uCut.z));
        }
        // The background in this canal has a measured blue veil. A dark foreground
        // silhouette in its texel cannot be the radiant colour of a fogged wall.
        #if IS_BANK == 1
        float spillWeight(vec3 linearRGB){
          if(uvz.w<=33.)return 0.;
          float air=fog(uvz.w);
          float luma=dot(linearRGB,vec3(.213,.715,.072));
          return smoothstep(33.,50.,uvz.w)*(1.-smoothstep(.286*air,.574*air,luma));
        }
        #endif
        void main(){
          float transfer=uKind==9.?smoothstep(1.61,2.32,world.y):1.;
          #if QUICK == 1
          // The primary camera sees almost every centre fragment. Read the clean lens only across occlusions.
          vec3 coord=uvz.xyz/uvz.w*.5+.5;
          vec2 bounds=min(coord.xy,1.-coord.xy);
          float farZ=max(.00001,1.-coord.z+uNear/(uFar-uNear));
          float gap=abs(coord.z-textureLod(uZ,coord.xy,0.).r);
          vec3 lit;
          bool inside=min(bounds.x,bounds.y)>.0003&&uvz.w>0.;
          bool occludedPost=uKind==9.&&gap>=.017*farZ;
          if(transfer>0.&&inside&&gap>.017*farZ){
            // Recover thin parapets and sloping tiles on either side of the depth discontinuity.
            ivec2 size=textureSize(uZ,0);
            ivec2 at=ivec2(coord.xy*vec2(size));
            if(all(greaterThan(at,ivec2(0)))&&all(lessThan(at,size-1))){
              vec4 z=vec4(texelFetchOffset(uZ,at,0,ivec2(1,0)).r,texelFetchOffset(uZ,at,0,ivec2(-1,0)).r,
                          texelFetchOffset(uZ,at,0,ivec2(0,1)).r,texelFetchOffset(uZ,at,0,ivec2(0,-1)).r);
              if(any(lessThan(abs(z-coord.z),vec4(.019*farZ))))gap=0.;
            }
          }
          bool local=uvz.w<3.23;
          bool blocked=inside&&nearestDelta(coord,farZ)>(local?.047:.16);
          bool primary=inside&&gap<.017*farZ&&!blocked;
          float spill=0.;
          vec3 original=vec3(0.);
          // A blocked pixel with the same centre depth can also fall back
          // to the hero when the clean map sees a different surface.
          #if IS_BANK == 1
          if(inside&&gap<.017*farZ){
            original=textureLod(uPlate,coord.xy,uLevel).rgb;
            lit=original;spill=spillWeight(original);
          }
          #else
          if(primary)lit=textureLod(uPlate,coord.xy,uLevel).rgb;
          #endif
          if(!primary||spill>0.){
            vec3 mist=uRiver>.5?vec3(.447,.584,.625):
              ((uCut.x>100.&&uCut.x<200.)?vec3(.344,.433,.533):vec3(.529,.475,.429));
            lit=mix(paint*vec3(.344,.396,.476),mist,fog(distance(world,cameraPosition)));
            #if PAPER == 1
            if(paint.r>.8&&paint.b<.97)lit=paint;
            #endif
            bool matched=false;
            #if HAS_FILL == 1
            vec2 secondary=(coord.xy-.5)*uBackScale+.5;
            float fill=abs(coord.z-textureLod(uBackZ,secondary,0.).r);
            if(fill<.025*farZ&&uvz.w>0.&&all(greaterThan(secondary,vec2(0.)))&&all(lessThan(secondary,vec2(1.)))){
              lit=textureLod(uBack,secondary,max(0.,uLevel-.55)).rgb;matched=true;
            }
            #endif
            if(!matched){
              vec3 closest;
              if(transfer>0.&&inside&&(local||gap>=.017*farZ||spill>0.)&&onSurface(coord,farZ,closest))lit=closest;
              else if(spill==0.&&inside&&gap<.017*farZ)lit=textureLod(uPlate,coord.xy,uLevel).rgb;
            }
          }
          #if IS_BANK == 1
          if(primary&&spill>0.)lit=mix(original,lit,spill);
          #endif
          if(occludedPost&&transfer<1.){
            vec3 indirect=mix(paint*vec3(.344,.396,.476),vec3(.447,.584,.625),fog(distance(world,cameraPosition)));
            lit=mix(indirect,lit,transfer);
          }
          #else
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
          #if PAPER == 1
          if(paint.r>.8&&paint.b<.97)lit=paint;
          #endif
          #ifdef HAS_PLATE
          vec3 coord=uvz.xyz/uvz.w*.5+.5;
          vec2 bounds=min(coord.xy,1.-coord.xy);
          float inside=smoothstep(.0,.015,min(bounds.x,bounds.y))*step(.0,uvz.w);
          float z=texture2D(uZ,coord.xy).r;
          vec2 slope=vec2(0.);
          float shift=0.;
          if(uKind==1.){
            slope=planeSlope(coord);
            shift=atCentre(coord.xy,textureSize(uZ,0),slope);
          }
          float gap=abs(coord.z+shift-z)/max(.00001,1.-coord.z+uNear/(uFar-uNear));
          float mask=inside*(1.-smoothstep(.004,.019,gap));
          vec2 drift=vec2(0.);
          float impact=0.;
          if(uKind==1.){
            vec2 p=world.xz;
            vec2 wave=vec2(sin(dot(p,vec2(7.1,19.43))-4.72*uClock),cos(dot(p,vec2(-8.3,13.1))+4.12*uClock));
            wave+=.32*sin(p.yx*25.32+wave.yx+3.74*uClock);
            impact=uWeather*rainRing(p*1.43,d)*(1.-smoothstep(8.,20.,d));
            drift=vec2(.00134,.00256)*(wave+vec2(0.,1.65*impact))*min(1.,10./d);
            // A reflected highlight can move on the canal, but may not borrow light from a nearby hull.
            float edge=texture2D(uZ,coord.xy+drift).r;
            drift*=1.-smoothstep(.052,.126,abs(coord.z-edge)/max(.00001,1.-coord.z+uNear/(uFar-uNear)));
          }
          vec3 art=texture2D(uPlate,coord.xy+drift).rgb;
          float divisor=max(.00001,1.-coord.z+uNear/(uFar-uNear));
          float blocker=nearestDelta(coord,divisor);
          float hidden=smoothstep(.047,.116,blocker);
          #if IS_BANK == 1
          mask*=1.-spillWeight(art);
          #endif
          float cleanMatch=0.;
          #if HAS_FILL == 1
          vec2 secondary=(coord.xy-.5)*uBackScale+.5;
          vec2 pad=min(secondary,1.-secondary);
          float offset=uKind==1.?atCentre(secondary,textureSize(uBackZ,0),slope/uBackScale):0.;
          float delta=abs(coord.z+offset-texture2D(uBackZ,secondary).r)/max(.00001,1.-coord.z+uNear/(uFar-uNear));
          float secondaryMatch=smoothstep(.0,.012,min(pad.x,pad.y))*step(.0,uvz.w)*(1.-smoothstep(.006,.028,delta));
          mask*=1.-hidden*secondaryMatch;
          cleanMatch=secondaryMatch;
          lit=mix(lit,texture2D(uBack,secondary+uBackScale*drift).rgb,secondaryMatch);
          #endif
          if(transfer>0.&&uKind!=1.&&inside>.01&&cleanMatch<.5&&(mask<.5||(uvz.w<3.23&&blocker>.047))){
            vec3 closest;
            if(onSurface(coord,divisor,closest)){art=closest;mask=inside*transfer;}
          }
          lit=mix(lit,art,mask);
          if(uKind==1.)lit=max(vec3(.001),lit+impact*vec3(.039,.055,.065));
          #endif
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
