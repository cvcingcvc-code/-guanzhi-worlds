import {
  Box3,Frustum,DataTexture,DoubleSide,LinearFilter,LinearMipmapLinearFilter,Matrix4,Mesh,MeshDepthMaterial,OrthographicCamera,
  PlaneGeometry,RepeatWrapping,RGBAFormat,Scene,ShaderMaterial,SphereGeometry,Vector2,Vector3,Vector4,DepthTexture,WebGLRenderTarget,
  type WebGLRenderer,PerspectiveCamera,NoBlending,BackSide,LessEqualCompare
} from 'three'
import {WaterFootprint,waterWidth} from './reflected-banks'
import {seeded} from './kit'
import {snowTraces} from './traces'
import {illumination} from './field'
import {type Hour} from './hour'
import {type Land} from './places'

/** Tiling, deterministic multi-scale noise. Shader colours are authored in display space. */
let cachedPaper:Uint8Array<ArrayBuffer>|undefined
function grainData(){
  if(cachedPaper)return cachedPaper
  const r=seeded(1085),size=256,b=new Uint8Array(size*size*4)
  // Preserve the authored RGBA exactly. Adjacent scanlines interpolate
  // between the same two rows, so only resample on a grid boundary.
  const band=(side:number)=>{
    const step=size/side,grid=new Float32Array(side*side)
    for(let i=0;i<grid.length;i++)grid[i]=r()
    const weight=new Float64Array(step)
    for(let i=0;i<step;i++){
      const t=i/step
      weight[i]=t*t*(3-2*t)
    }
    function expand(row:Float64Array,j:number){
      const base=(j%side)*side
      for(let a=0,x=0;a<side;a++){
        const left=grid[base+a],right=grid[base+(a+1)%side]
        for(let k=0;k<step;k++){
          const f=weight[k]
          row[x++]=left*(1-f)+right*f
        }
      }
    }
    let prev=new Float64Array(size),next=new Float64Array(size)
    const out=new Float64Array(size)
    expand(next,0)
    return (y:number)=>{
      if(y%step===0){
        const t=prev;prev=next;next=t
        expand(next,y/step+1)
      }
      const g=weight[y%step]
      for(let i=0;i<size;i++)out[i]=prev[i]*(1-g)+next[i]*g
      return out
    }
  }
  // The finest band already has one sample per texel. Generate it last
  // to leave the same seeded sequence for the independent alpha channel.
  const bands=[4,8,16,32,64,128].map(band),fine=new Float32Array(size*size)
  for(let i=0;i<fine.length;i++)fine[i]=r()
  for(let y=0;y<size;y++){
    const n4=bands[0](y),n8=bands[1](y),n16=bands[2](y)
    const n32=bands[3](y),n64=bands[4](y),n128=bands[5](y)
    for(let x=0;x<size;x++){
      const j=y*size+x,i=j*4
      b[i]=(n4[x]*.42+n8[x]*.21+n16[x]*.16+n32[x]*.10+n64[x]*.06+n128[x]*.03+fine[j]*.02)*255
      b[i+1]=(n32[x]*.36+n64[x]*.31+n128[x]*.21+fine[j]*.12)*255
      b[i+2]=(n64[x]*.24+n128[x]*.3+fine[j]*.46)*255
      b[i+3]=Math.round(r()*255)
    }
  }
  return cachedPaper=b
}
function paper(){
  const t=new DataTexture(grainData(),256,256,RGBAFormat)
  t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true
  t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.needsUpdate=true
  return t
}

const shared=`
uniform sampler2D grain;
uniform float clock;
uniform float winter;
uniform vec3 sun;
uniform vec3 haze;
uniform float night;
uniform float evening;
uniform float morning;
uniform vec3 ferry;
uniform float rowing;
uniform float way;
uniform float shower;
uniform float snowfall;
varying vec3 wp;
float air(float d){
  return min(.98,1.-exp(-pow(max(d-3.,0.)*(.023-.006*winter),1.63)));
}
float hash(vec2 p){
  return fract(52.982*fract(.06711056*p.x+.00583715*p.y));
}
`
const bodyVertex=`
attribute vec4 ink;
varying vec3 wp,norm,c;
varying float surface;
uniform float clock;
uniform float stroke;
uniform float snowfall;
uniform float night;
void main(){
  c=ink.rgb;
  float paint=floor(ink.a*255.+.5);
  float tether=floor(paint/16.);
  surface=paint-16.*tether;
  if(paint>=248.)tether=0.;
  if(paint>=254.)surface=16.;
  norm=normalize(mat3(modelMatrix)*normal);
  vec3 localPosition=position;
  if(abs(surface-10.)<.5){
    vec2 hinge=vec2(-.15,1.76);
    mat2 wheel=mat2(cos(stroke),sin(stroke),-sin(stroke),cos(stroke));
    localPosition.xz=hinge+wheel*(localPosition.xz-hinge);
    norm=normalize(mat3(modelMatrix)*vec3((wheel*normal.xz).x,normal.y,(wheel*normal.xz).y));
  }
  vec4 p=modelMatrix*vec4(localPosition,1.);
  if(paint==254.){
    float edge=.83+.17*(1.-abs(norm.y));
    c+=c*vec3(1.68,1.32,1.06)*night*edge*(.26+.74*smoothstep(2.03,2.83,p.y));
  }
  if(tether>.5){
    float gust=.0062*sin(clock*1.73+.146*p.z)+.0019*sin(clock*.79+.44*p.x);
    p.xz+=tether*vec2(gust,.0028*sin(.124*p.x+clock*1.45));
  }
  if(surface==4.)p.x+=.033*sin(clock*1.7+p.z+p.x+p.y);
  if(surface==15.){
    // Stronger near hanging tips. All leaves of a branch share the same slow gust.
    float weight=1.-smoothstep(2.2,5.47,p.y);
    float a=sin(clock*1.19+.32*p.z+.54*p.x+.73*p.y);
    p.xz+=vec2(.139*a,.077*sin(.63*p.y+clock*.91+p.z))*(.18+weight);
    surface=4.;
    c=mix(c,c*vec3(.697,.637,.75),snowfall);
  }
  if(paint==249.||paint==250.){
    if(snowfall>.5){
      gl_Position=vec4(4.,4.,4.,1.);
      return;
    }
    p.y+=.013*sin(clock*2.31+p.z*2.81+p.x*1.202);
    p.z+=.023*sin(clock*1.47+p.x);
    surface=paint==249.?4.:11.;
  }
  if(paint==251.){
    p.xz+=.029*vec2(sin(clock*1.73+.72*p.y+p.z),cos(clock*1.42+p.x+.41*p.y));
    surface=4.;
  }
  wp=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const bodyFrag=shared+`
varying vec3 norm,c;
varying float surface;
uniform highp sampler2DShadow shade;
uniform mat4 sunlight;
uniform float texel;
uniform vec3 hero;
uniform vec3 carried;
uniform vec4 shoes;
uniform vec4 pressure;
uniform float reflectionPass;
uniform vec3 motionSun,motionLamps,motionSky;
uniform sampler2D field;
#ifdef WINTER_TRACKS
uniform sampler2D snowMask;
uniform vec2 traceCentre;
float imprint(vec3 world){
  vec2 v=world.xz-traceCentre;
  float rim=max(abs(v.x),abs(v.y));
  if(rim>5.85)return 0.;
  float f=(texture2D(snowMask,v/12.+.5).r*255.-128.)/128.;
  return f*(1.-smoothstep(4.65,5.85,rim));
}
vec3 impressed(vec3 paint,vec3 world,float kind){
  if(world.y<.18||world.y>.381||world.z< -8.||world.z>19.||abs(world.x)>15.94)return paint;
  if(abs(kind-3.)>.25&&abs(kind-9.)>.25)return paint;
  float mark=imprint(world);
  float ink=kind<4.?.427:mix(.178,.31,smoothstep(1.72,3.12,abs(world.x)));
  return paint*(1.+ink*min(0.,mark))+vec3(.164,.202,.248)*max(0.,mark);
}
#endif
uniform float shadowOn;
float shadeAt(vec3 p,vec3 n){
  vec3 q=(sunlight*vec4(p+n*.021,1.)).xyz*.5+.5;
  if(max(abs(q.x-.5),abs(q.y-.5))>.494 || q.z>.999 || shadowOn<.1)return 1.;
  // A separable 1:2:1 tent. Each comparison fetch blends four
  // neighbours, preserving the sub-texel phase of a moving silhouette.
  vec2 pTex=q.xy/texel+.5;
  vec2 f=fract(pTex);
  vec2 base=(floor(pTex)-.5)*texel;
  vec2 a=3.-2.*f,b=1.+2.*f;
  vec2 lo=(2.-f)/a-1.-f,hi=1.+f/b-f;
  // Plane depth changes across a footprint at glancing angles. Project
  // its normal using the same 64 m orthographic span and 122.9 m range.
  float facing=max(.21,dot(sun,n));
  vec2 slope=(sunlight*vec4(n,0.)).xy*(texel*16.664/facing);
  float bias=max(.00025,.94*dot(abs(slope),vec2(1.))-.00015/facing);
  vec2 l=base+(lo+f)*texel,r=base+(hi+f)*texel;
  float z=q.z-bias;
  float tl=texture(shade,vec3(l,z+dot(slope,lo)));
  float tr=texture(shade,vec3(r.x,l.y,z+dot(slope,vec2(hi.x,lo.y))));
  float bl=texture(shade,vec3(l.x,r.y,z+dot(slope,vec2(lo.x,hi.y))));
  float br=texture(shade,vec3(r,z+dot(slope,hi)));
  return (a.y*(tl*a.x+tr*b.x)+b.y*(bl*a.x+br*b.x))*.0625;
}
void main(){
  vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
  vec3 view=cameraPosition-wp;
  float dist=length(view);view/=dist;
  vec3 toBody=hero-wp;
  float actor=1.-smoothstep(.44,1.23,dot(toBody.xz,toBody.xz));
  actor*=smoothstep(.01,.41,-toBody.y)*(1.-smoothstep(1.82,2.2,-toBody.y));
  vec3 hand=toBody+carried;
  float reach=dot(hand,hand);
  float self=(1.-smoothstep(.015,2.51,reach))*(.15+.46*max(0.,dot(n,hand))*inversesqrt(.005+reach));
  vec3 cold=night*actor*(vec3(.098,.146,.175)+vec3(.042,.089,.118)*(1.-abs(dot(n,view))));
  // A moving reflection retains silhouettes, lamps, mist and one shadow tap.
  // Grain, paper fibres, wet-stone highlights and foot contact are subpixel here.
  #ifdef MIRROR_PASS
    vec3 q=(sunlight*vec4(wp+n*.021,1.)).xyz*.5+.5;
    float lit=texture(shade,vec3(q.xy,q.z-.0006));
    if(max(abs(q.x-.5),abs(q.y-.5))>.494)lit=1.;
    float sunTerm=(.36+.64*max(0.,dot(n,sun)))*lit*(1.-.83*night);
    vec4 pools=texture2D(field,wp.xz/64.+.5);
    float lamps=mix(pools.b,pools.a,smoothstep(2.5,5.,wp.y))*(1.-smoothstep(5.,8.,wp.y));
    vec3 bounce=vec3(.355,.451,.493)*(.94+.18*n.y)*(1.-.29*night);
    vec3 paint=c*(bounce+cold+vec3(.706,.541,.309)*sunTerm+vec3(.95,.471,.184)*(lamps+self*(.71+.58*night)));
    paint+=cold*.21;
    if(abs(surface-2.)<.5||abs(surface-12.)<.5)paint=c+vec3(.092,.057,.021);
    vec3 fog=mix(haze,vec3(.137,.246,.342),night);
    gl_FragColor=vec4(mix(paint,fog,air(dist)),1.);
  #elif defined(QUICK_COLOUR)
    // One grain sample and a single shadow comparison. Follow the main
    // view's exposure and local lights, without the full specular pass.
    float mat=floor(surface+.5);
    #ifdef DOUBLE_SIDED
      if(mat==4.&&dist<4.1&&hash(gl_FragCoord.xy)>smoothstep(1.2,4.1,dist))discard;
    #endif
    vec3 q=(sunlight*vec4(wp+n*.021,1.)).xyz*.5+.5;
    float lit=texture(shade,vec3(q.xy,q.z-.0006));
    if(max(abs(q.x-.5),abs(q.y-.5))>.494)lit=1.;
    vec2 uv=abs(n.y)>.64?wp.xz:vec2(abs(n.z)>.67?wp.x:wp.z,wp.y);
    vec4 g=texture2D(grain,uv*.225);
    float diffuse=dot(n,sun);
    float up=.57+.43*n.y;
    if(mat==4.){diffuse=.51+.49*abs(diffuse);up=max(.56,up);}
    if(mat==5.)up=max(.52,up);
    vec3 paint=c;
    vec3 key=motionSun*(.34+.66*max(0.,diffuse));
    vec3 sky=motionSky*(.714+.46*up)+vec3(.066,.038,.026)*(1.-up);
    if(mat==5.)sky+=vec3(.034,.042,.044);
    if(mat==16.)sky+=vec3(.078,.054,.041);
    if(mat==3.){
      paint=mix(paint,vec3(.81,.898,.977),.23);
      key=motionSun*vec3(.413,.467,.568);
    }
    if(mat==9.)paint*=1.-.25*smoothstep(.41,.66,g.r+.1*(g.g-.5));
    #ifdef WINTER_TRACKS
      paint=impressed(paint,wp,surface);
    #endif
    vec4 pools=texture2D(field,(wp.xz+.12*n.xz)/64.+.5);
    float alt=max(0.,wp.y-mix(.68,.25+1.68*clamp((-wp.z-8.)/4.8,0.,1.),winter));
    float lamps=mix(mix(pools.g,pools.b,smoothstep(0.,1.78,alt)),pools.a,smoothstep(1.78,4.23,alt));
    lamps*=1.-smoothstep(4.6,7.4,alt);
    float foot=1.-.51*(1.-smoothstep(.06,.53,length(hero.xz-wp.xz)))*step(wp.y,hero.y+.13);
    float ao=1.-pools.r*.596*(1.-smoothstep(.12,1.38,alt));
    vec3 warm=motionLamps*(.74*lamps+self*(.68+.34*night));
    paint*=max(vec3(.06),sky+cold+key*lit+warm)*foot*ao*(.89+.14*g.r+.08*g.g);
    paint+=cold*.19;
    paint*=.9454+.1716*paint;
    paint+=vec3(.029,.05,.061)*max(0.,1.-dot(paint,vec3(.68)));
    if(mat==2.||mat==12.)paint=c+vec3(.092,.057,.021);
    vec3 fog=mix(haze+vec3(.095,.063,.025)*smoothstep(1.,13.,wp.y),vec3(.137,.246,.342),night);
    gl_FragColor=vec4(mix(paint,fog,air(dist)*(1.-.117*night+.151*morning)),1.);
  #else
  vec3 an=abs(n);
  vec2 uv=an.y>.64?wp.xz:vec2(an.z>.67?wp.x:wp.z,wp.y);
  vec4 g=texture2D(grain,uv*.225);
  vec4 small=texture2D(grain,uv*1.74);
  float mat=floor(surface+.5);
  #ifdef DOUBLE_SIDED
    if(mat==4.&&dist<4.1&&hash(gl_FragCoord.xy)>smoothstep(1.2,4.1,dist))discard;
  #endif
  float diffuse=clamp(dot(n,sun),0.,1.);
  float directLight=shadeAt(wp,n);
  float facing=clamp(dot(n,view),0.,1.);
  float up=.57+.43*n.y;
  vec3 color=c;
  float grainy=(g.r-.5)*.19+(g.g-.5)*.19+(small.b-.5)*.21;
  float wetness=0.;
  float glint=.025;
  if(mat==16.){
    // Warm bounce under the brim. Keep highlights soft and remove
    // the coarse world-space stone grain from small moving features.
    grainy*=.056;
    diffuse=.14+.76*diffuse;
    glint=.012;
  }else if(mat==0.){
    grainy+=(g.b-.5)*.166+(small.g-.5)*.175;
    float fine=smoothstep(.636,.854,.41*small.g+.59*g.g);
    color*=1.-.119*fine;
  }else if(mat==1.||mat==10.){
    float streak=texture2D(grain,uv*vec2(3.7,.157)+.021*small.g).g;
    float flake=smoothstep(.59,.74,.7*g.r+.19*g.b+.11*streak);
    color=mix(color,color*vec3(1.316,1.17,.895),flake*.51);
    grainy+=(streak-.5)*.387;
    glint=.052-.022*flake;
  }else if(mat==3.){
    color=mix(color,vec3(.81,.898,.977),.23);
    grainy*=.36;
  }else if(mat==4.){
    grainy*=.58;diffuse=.51+.49*abs(dot(n,sun));up=max(.56,up);
  }else if(mat==5.){
    grainy*=.48;up=max(.52,up);
    color+=vec3(.094,.082,.063)*pow(1.-facing,3.);
  }else if(mat==6.){
    float age=texture2D(grain,uv*vec2(.638,.088)).r;
    grainy+=.55*(age-.5)-.16*(1.-smoothstep(.7,2.56,wp.y));
  }else if(mat==7.){
    grainy*=.65;glint=.125;
    color*=.91+.179*g.g;
    if(n.y>.18)color+=vec3(.041,.061,.065)*smoothstep(.51,.77,g.r+.092*g.g);
  }else if(mat==8.){
    float rust=.67*smoothstep(.573,.688,g.r*.35+small.g*.44+g.g*.21);
    color=mix(color,vec3(.188,.364,.298),rust*.62);
    glint=.247-.112*rust;
  }else if(mat==13.){
    grainy*=.28;glint=.235;
  }else if(mat==14.){
    grainy=.15*(small.b-.5);
    color*=vec3(1.,.981,.947);
  }
  else if(mat==9.){
    float damp=smoothstep(.41,.66,g.r+.1*(g.g-.5));
    wetness=damp*(1.-winter*.68)*max(0.,n.y);
    color*=1.-.25*damp;glint=.069+.183*damp;
    // Broad irregularities interrupt specular pools between the stones.
    grainy+=(small.g-.5)*.164+(g.b-.5)*.188;
    if(winter>.5&&wp.y<.26){
      float margin=smoothstep(1.69,3.11,abs(wp.x));
      float drift=margin*smoothstep(.565,.712,.52*g.g+.31*g.r+.17*small.b);
      #ifdef WINTER_TRACKS
        drift*=1.+min(0.,imprint(wp));
      #endif
      color=mix(color,vec3(.77,.803,.895),.66*drift);
      glint*=1.-.72*drift;
    }
  }
  #ifdef WINTER_TRACKS
    color=impressed(color,wp,mat);
  #endif
  vec3 sky=mix(vec3(.372,.483,.568),vec3(.409,.512,.683),winter);
  vec3 ambient=sky*(.714+.46*up)+vec3(.066,.038,.026)*(1.-up);
  vec3 day=vec3(.703,.542,.331)*(.34+.66*diffuse)*directLight;
  if(mat==3.)day=vec3(.29,.253,.188)*directLight;
  vec4 local=texture2D(field,(wp.xz+.12*n.xz)/64.+.5);
  float foot=mix(.68,.25+1.68*clamp((-wp.z-8.)/4.8,0.,1.),winter);
  float alt=max(0.,wp.y-foot);
  float pool=mix(mix(local.g,local.b,smoothstep(0.,1.78,alt)),local.a,smoothstep(1.78,4.23,alt));
  pool*=1.-smoothstep(4.6,7.4,alt);
  float occlusion=1.-local.r*.596*(1.-smoothstep(.12,1.38,alt));
  float under=exp(-dot((wp.xz-hero.xz)*vec2(2.48,2.12),(wp.xz-hero.xz)*vec2(2.48,2.12)));
  vec2 shadowDir=normalize(sun.xz);
  vec2 rel=wp.xz-hero.xz;
  float along=-dot(rel,shadowDir),across=abs(dot(rel,vec2(shadowDir.y,-shadowDir.x)));
  float silhouette=(1.-smoothstep(.11,.32+along*.071,across))*smoothstep(-.19,.12,along)*(1.-smoothstep(1.65,2.31,along));
  float contact=(1.-(.47*under+.34*silhouette*directLight)*step(wp.y,hero.y+.13))*occlusion;
  if(abs(wp.y-hero.y)<.53&&dot(rel,rel)<.51){
    vec2 dl=wp.xz-shoes.xy,dr=wp.xz-shoes.zw;
    vec2 stamp=vec2(dot(dl,dl),dot(dr,dr));
    vec2 pad=(1.-smoothstep(vec2(.002),vec2(.044),stamp))*pressure.xy;
    pad*=step(vec2(wp.y),pressure.zw+.026);
    contact*=1.-.57*max(pad.x,pad.y);
  }
  vec2 point=wp.xz-ferry.xy;
  point=mat2(cos(ferry.z),-sin(ferry.z),sin(ferry.z),cos(ferry.z))*point;
  vec3 relLamp=vec3(point.x+.844,wp.y-1.125,point.y+2.655);
  float boatLight=(1.-winter)*max(0.,1.-length(relLamp)*.455);
  vec3 lamplight=vec3(1.,.435,.123)*(pool*.74+self*(.68+.34*night)+boatLight*boatLight*1.42);
  ambient*=vec3(1.)+vec3(-.059,.05,.068)*morning+vec3(-.056,-.126,-.13)*evening;
  day*=vec3(1.)+vec3(-.16,.064,.29)*morning+vec3(.231,-.159,-.341)*evening;
  lamplight*=1.-morning*.184+evening*.18;
  ambient*=mix(vec3(1.),vec3(.606,.688,.799),night);
  day*=mix(vec3(1.),vec3(.232,.329,.502),night);
  lamplight*=1.+night*.38;
  if(mat==5.)ambient+=vec3(.034,.042,.044);
  if(mat==16.){
    ambient+=vec3(.078,.054,.041);
    lamplight*=.72;
    day*=.75;
  }
  color*=max(vec3(.06),ambient+cold+day+lamplight)*contact*(1.+grainy);
  color+=cold*.19;
  color=mix(color,color*(1.06+.33*(color-.5)),.52);
  color+=vec3(.029,.05,.061)*max(0.,1.-dot(color,vec3(.68)));
  float spec=pow(max(0.,dot(reflect(-sun,n),view)),38.);
  color+=glint*(spec*directLight*vec3(1.,.775,.46)+pow(1.-facing,4.)*vec3(.69,.787,.85));
  if(mat==9.&&wetness>.01){
    // Reflect a softened footprint of the practical lights, offset along
    // the viewing direction, broken up by rough stone. No extra scene pass.
    vec2 echo=wp.xz-view.xz*min(4.7,1.46/max(view.y,.17));
    float streak=texture2D(field,(echo+(g.gb-.5)*.38)/64.+.5).b;
    float sheen=wetness*(.053+.231*(1.-facing))*(.57+.86*small.b);
    color=mix(color,haze*(1.-.59*night),sheen*.44);
    color+=vec3(1.,.532,.184)*streak*sheen*(1.+night);
  }
  if(mat==13.){
    vec3 refl=reflect(-view,n);
    color+=vec3(.33,.283,.208)*pow(max(0.,dot(refl,vec3(.13,.81,.57))),21.);
    color+=vec3(.112,.127,.124)*smoothstep(.32,.93,refl.y);
  }
  if(mat==11.)color=mix(color,c*vec3(.94,.82,.79),.61)+vec3(.078,.033,.034)*(1.-facing);
  if(mat==2.)color=c*(.92+.13*facing+.041*sin(clock*4.+wp.z))+.095*vec3(1.,.71,.18);
  if(mat==12.){
    float warmth=.777+.104*facing+.044*night+.028*sin(clock*2.321+.69*wp.z);
    float fiber=.123*(small.b-.5)+.092*(g.g-.5)+.059*(g.r-.5);
    vec3 paper=c*(warmth+fiber-.09*morning);
    color=paper+vec3(.074,.057,.023)*facing+vec3(.021,.011,.004);
  }
  float fog=air(dist)*(1.-.117*night+.151*morning);
  vec3 mist=haze+vec3(.095,.063,.025)*smoothstep(1.,13.,wp.y);
  mist=mix(mist,vec3(.137,.246,.342)+vec3(.012,.036,.093)*smoothstep(2.,12.,wp.y),night);
  color=mix(color,mist,fog);
  color+=.014*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(color,1.);
  #endif
}`
const skyVertex=`
varying vec3 wp;
void main(){
  wp=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
  gl_Position.z=gl_Position.w*.99998;
}`
const skyFrag=shared+`
void main(){
  vec3 v=normalize(wp);
  float s=max(dot(v,sun),0.);
  float h=max(0.,v.y);
  vec3 base=mix(vec3(1.,.81,.575),vec3(.972,.862,.747),winter);
  vec3 top=mix(vec3(.272,.482,.552),vec3(.294,.488,.71),winter);
  base+=morning*vec3(-.09,.061,.213)+evening*vec3(.012,-.133,-.176);
  top+=morning*vec3(.033,.094,.161)-evening*vec3(.015,.084,.137);
  vec3 sky=mix(base,top,smoothstep(-.043,.759,h));
  vec2 uv=v.xz/(v.y+.23)*.216;
  float cloud=texture2D(grain,uv+clock*.00082).r;
  cloud+=.247*texture2D(grain,uv*3.6).r;
  sky=mix(sky,vec3(.996,.906,.785),.57*smoothstep(.49,.889,cloud));
  sky+=vec3(1.,.7,.38)*pow(s,19.)*.38+vec3(.93,.83,.73)*smoothstep(.99895,.9991,s);
  sky=mix(haze,sky,smoothstep(-.092,.139,v.y));
  vec3 nightSky=mix(vec3(.18,.295,.377),vec3(.035,.094,.188),smoothstep(.08,.65,h));
  nightSky+=vec3(.12,.161,.189)*(cloud-.45);
  float moon=max(0.,dot(v,normalize(vec3(-.044-.133*winter,.319+.064*winter,-1.))));
  nightSky+=vec3(.49,.58,.661)*pow(moon,53.)+vec3(.87,.857,.777)*smoothstep(.99955,.99962,moon);
  vec2 chart=v.xz*181./max(.12,v.y+.91);
  vec2 star=fract(chart)-.5;
  float density=hash(floor(chart));
  nightSky+=vec3(.32,.38,.42)*(1.-smoothstep(.015,.145,length(star)))*step(.987,density)
    *smoothstep(.19,.59,h)*(1.-smoothstep(.44,.79,cloud));
  sky=mix(sky,nightSky,night);
  gl_FragColor=vec4(sky+.016*(hash(gl_FragCoord.xy)-.5),1.);
}`
export function lighting(land:Land,small:boolean){
  const target=new WebGLRenderTarget(small?1024:2048,small?1024:2048)
  target.depthTexture=new DepthTexture(target.width,target.height)
  target.depthTexture.magFilter=target.depthTexture.minFilter=LinearFilter
  target.depthTexture.compareFunction=LessEqualCompare
  const winter=land==='snow'
  const grain=paper(),sun=new Vector3(winter?-.54:.64,winter?.81:.72,-.61).normalize()
  const ortho=new OrthographicCamera(-32,32,32,-32,.1,123)
  ortho.position.copy(sun).multiplyScalar(57)
  ortho.lookAt(0,0,0);ortho.updateMatrixWorld()
  const field=illumination(land),traces=winter?snowTraces():undefined
  const uniforms={
    snowMask:{value:traces?.map},traceCentre:{value:traces?.centre},
    motionSun:{value:new Vector3()},motionLamps:{value:new Vector3()},motionSky:{value:new Vector3()},
    reflectionPass:{value:0},evening:{value:0},morning:{value:0},night:{value:0},way:{value:1},shower:{value:0},snowfall:{value:0},ferry:{value:new Vector3(-3.38,11.62,0)},rowing:{value:0},stroke:{value:0},
    grain:{value:grain},clock:{value:0},winter:{value:+winter},
    sun:{value:sun},haze:{value:winter?new Vector3(.67,.763,.842):new Vector3(.586,.699,.711)},
    shade:{value:target.depthTexture},texel:{value:1/target.width},shadowOn:{value:1},
    sunlight:{value:new Matrix4().multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse)},
    hero:{value:new Vector3()},carried:{value:new Vector3()},shoes:{value:new Vector4()},pressure:{value:new Vector4()},field:{value:field.map}
  }
  const paint={vertexShader:bodyVertex,fragmentShader:bodyFrag,uniforms,defines:traces?{WINTER_TRACKS:1}:{}}
  // Front faces of closed solids can be rendered before open trim.
  const closed=new ShaderMaterial(paint)
  const surface=new ShaderMaterial({...paint,side:DoubleSide})
  // Choose a cached program once per pass. Keeping both paths in the fragment
  // shader can make mobile and software drivers evaluate the full material
  // even when the whole draw uses the small reflection/motion pass.
  const quickDefines={...paint.defines,QUICK_COLOUR:1}
  const mirrorDefines={...quickDefines,MIRROR_PASS:1}
  // The sun, lamp and sky tints are constant across a frame. Do this
  // once even when twilight changes gradually during boarding.
  function palette(){
    const {night:{value:n},morning:{value:m},evening:{value:e}}=uniforms
    uniforms.motionSun.value.set(
      .703*(1-.16*m+.231*e)*(1-.768*n),
      .542*(1+.064*m-.159*e)*(1-.671*n),
      .331*(1+.29*m-.341*e)*(1-.498*n)
    )
    uniforms.motionSky.value.set(
      (winter?.409:.372)*(1-.059*m-.056*e)*(1-.394*n),
      (winter?.512:.483)*(1+.05*m-.126*e)*(1-.312*n),
      (winter?.683:.568)*(1+.068*m-.13*e)*(1-.201*n)
    )
    uniforms.motionLamps.value.set(1,.435,.123).multiplyScalar((1-.184*m+.18*e)*(1+.38*n))
  }
  function pass(phase:0|1|2){
    if(phase===2)palette()
    const previous=uniforms.reflectionPass.value
    uniforms.reflectionPass.value=phase
    if(phase===previous)return
    closed.defines=surface.defines=phase===1?mirrorDefines:phase===2?quickDefines:paint.defines
    closed.needsUpdate=surface.needsUpdate=true
  }
  function hour(value:Hour){
    const haze=uniforms.haze.value
    uniforms.night.value=+(value==='night')
    uniforms.morning.value=+(value==='dawn')
    uniforms.evening.value=+(value==='dusk')
    palette()
    if(value==='night'){
      sun.set(winter?-.177:-.044,winter?.383:.319,-1);haze.set(.221,.332,.396)
    }else if(value==='dawn'){
      sun.set(.447,.51,-1);haze.set(.686,.788,.826)
    }else if(value==='dusk'){
      sun.set(-.271,.466,-1);haze.set(.769,.599,.512)
    }else{
      sun.set(winter?-.54:.64,winter?.81:.72,-.61)
      haze.set(winter?.67:.586,winter?.763:.699,winter?.842:.711)
    }
    sun.normalize()
    ortho.position.copy(sun).multiplyScalar(57)
    ortho.lookAt(0,0,0);ortho.updateMatrixWorld()
    uniforms.sunlight.value.multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse)
  }
  // The shadow map changes on boarding, landing and every change of hour.
  // All of those draws share the same depth-only program until the world closes.
  const depth=new MeshDepthMaterial({side:DoubleSide,blending:NoBlending})
  function bake(renderer:WebGLRenderer,stage:Scene){
    const material=stage.overrideMaterial,previous=renderer.getRenderTarget()
    const face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
    try{
      stage.overrideMaterial=depth
      renderer.setRenderTarget(target)
      renderer.render(stage,ortho)
    }finally{
      stage.overrideMaterial=material
      renderer.setRenderTarget(previous,face,level)
    }
  }
  const vault=new Mesh(new SphereGeometry(95,32,20),new ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFrag,uniforms,side:BackSide,depthWrite:false
  }))
  vault.frustumCulled=false;vault.renderOrder=8
  function dispose(){depth.dispose();target.dispose();grain.dispose();field.map.dispose();traces?.map.dispose()}
  return {surface,closed,bake,hour,pass,uniforms,vault,dispose,traces,light:field.build}
}

const waterVertex=`
varying vec3 wp;
void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const waterFrag=shared+`
uniform sampler2D river;
uniform vec4 boatmanWake;
uniform vec2 puntAt;
uniform float stroke;
uniform mat4 mirror;
void main(){
  vec3 v=cameraPosition-wp;
  float d=length(v);v/=d;
  vec4 clip=mirror*vec4(wp,1.);
  vec2 pos=clip.xy/clip.w*.5+.5;
  vec2 st=wp.xz;
  float t=clock*.046;
  vec2 ripple=texture2D(grain,st*vec2(.051,.207)+vec2(t*.26,t)).rg;
  ripple+=texture2D(grain,st*vec2(.087,.362)-vec2(t*.46,t*.61)).gb*.43;
  ripple=(ripple-.715)*vec2(.116,.179);
  if(shower>.5){
    vec2 q=(st+.32)*.894,cell=floor(q);
    float seed=hash(cell);
    float age=fract(seed+clock*(.659+.24*seed));
    vec2 r=fract(q)-vec2(.32+.35*seed,.31+.36*hash(cell.yx+9.));
    float wave=length(r)-age*.347;
    ripple+=.169*r*exp(-abs(wave)*62.)*sin(141.*wave)*(1.-age);
  }
  mat2 rot=mat2(cos(ferry.z),sin(ferry.z),-sin(ferry.z),cos(ferry.z));
  vec2 hull=transpose(rot)*(st-ferry.xy);
  float wakes=0.;
  if(rowing>.013&&dot(hull,hull)<113.){
    // The waterline cuts the original scull near z=3.29 in hull space.
    // A reverse stroke moves the wash towards the bow, not the hands.
    mat2 scull=mat2(cos(stroke),sin(stroke),-sin(stroke),cos(stroke));
    vec2 at=hull-vec2(-.15,1.76)-scull*vec2(.155,1.53);
    float radius=length(at*vec2(1.04,.79));
    float blade=(1.-smoothstep(.04,1.36,radius))*sin(radius*24.-clock*7.1);
    float wake=hull.y*way;
    float rear=smoothstep(1.58,3.12,wake)*(1.-smoothstep(4.6,9.51,wake));
    float edge=abs(hull.x)-(.71+smoothstep(.12,6.5,abs(hull.y))*1.46);
    float flank=abs(hull.x)-(.43+wake*.252+ripple.x*1.59);
    float rings=exp(-abs(flank)*2.5)*cos(flank*16.-clock*5.1)*rear;
    float froth=exp(-5.13*abs(edge+ripple.x*3.71))*(1.-smoothstep(2.,7.9,abs(hull.y)));
    ripple+=rowing*(vec2(.013*sign(hull.x),-.021*way)*rings+.042*at*blade);
    wakes=rowing*(froth*.68+max(0.,rings)*.42+max(0.,blade)*.79);
  }
  // Follow the second hull and the actual point where the bamboo
  // crosses the water. Keep the extra wave math local to this mooring.
  vec2 punt=st-puntAt;
  float contact=0.;
  if(abs(punt.x)<1.74 && abs(punt.y)<2.58){
    float edge=abs(punt.x)+.044*punt.y*punt.y;
    contact=(1.-smoothstep(.411,.83,edge))*(1.-smoothstep(1.59,2.121,abs(punt.y)));
    vec2 off=st-boatmanWake.xy;
    float r=length(off);
    float strength=(1.-smoothstep(.08,.75,r))*boatmanWake.z;
    float pulse=sin(37.*r-boatmanWake.w)*strength;
    ripple+=.144*off*pulse;
    wakes+=.39*max(0.,pulse);
  }
  vec2 uv=clamp(pos+ripple*clamp(13./d,.32,1.),.003,.997);
  vec3 ref=texture2D(river,uv).rgb;
  // Previous-camera projection can extend beyond the source during a fast turn.
  // Fade that narrow strip into sky bounce instead of dragging a seam across the river.
  vec2 outside=abs(pos-.5);
  float valid=step(.001,clip.w)*(1.-smoothstep(.49,.613,max(outside.x,outside.y)));
  ref=mix(haze*vec3(.406,.49,.53),ref,valid);
  float fres=.37+.49*pow(1.-max(0.,v.y),3.);
  vec3 canal=vec3(.052,.153,.173)+vec3(.055,.092,.096)*ripple.y;
  vec3 c=mix(canal,ref*vec3(.8,.92,.926),fres);
  float foam=pow(max(0.,1.-abs(abs(wp.x)-4.95)),7.);
  c+=vec3(.092,.124,.105)*foam;
  vec2 lamp=ferry.xy+rot*vec2(-.844,-2.655);
  vec3 L=vec3(lamp.x,1.12,lamp.y)-wp;
  vec3 rippleNormal=normalize(vec3(ripple.x*5.,1.,ripple.y*6.));
  float shine=pow(max(0.,dot(rippleNormal,normalize(normalize(L)+v))),19.);
  c+=vec3(1.,.57,.193)*shine*2.2/(1.+length(L)*.29);
  c+=vec3(.34,.143,.027)*pow(max(0.,ref.r-ref.b),1.24);
  // Dim the thin contact line below the hull. Let the moon glitter move
  // with both the view direction and the water, including from the bank.
  float along=abs(hull.y+.69);
  float wetHull=1.-smoothstep(.442,.927,abs(hull.x)+.049*along*along);
  c*=1.-.42*max(wetHull,contact);
  if(night>.01){
    vec3 moon=normalize(vec3(-.044,.319,-1.));
    vec3 sight=reflect(-v,rippleNormal);
    float align=max(0.,dot(sight,moon));
    float glimmer=pow(align,149.);
    float track=pow(max(0.,dot(reflect(-v,vec3(0.,1.,0.)),moon)),41.);
    c+=night*vec3(.379,.519,.604)*(.29*track+.66*glimmer)*(1.-wetHull);
  }
  c+=vec3(.194,.304,.311)*wakes;
  gl_FragColor=vec4(mix(c,mix(haze,vec3(.117,.197,.253),night),air(d)*.62),1.);
}`
export function stream(uniforms:ReturnType<typeof lighting>['uniforms'],small:boolean){
  const width=small?384:704,height=small?384:416
  const rt=new WebGLRenderTarget(width,height)
  const bank=waterWidth/2+.01
  const bounds=new Box3(new Vector3(-bank,-.018,-36.1),new Vector3(bank,.018,36.1))
  const frustum=new Frustum(),clip=new Matrix4(),surface=new WaterFootprint()
  const camera=new PerspectiveCamera()
  const mirror=new Matrix4(),aim=new Vector3()
  const boatmanWake=new Vector4(),puntAt=new Vector2(0,70)
  const mesh=new Mesh(new PlaneGeometry(waterWidth,72),new ShaderMaterial({
    vertexShader:waterVertex,fragmentShader:waterFrag,
    uniforms:{...uniforms,river:{value:rt.texture},mirror:{value:mirror},boatmanWake:{value:boatmanWake},puntAt:{value:puntAt}}
  }))
  mesh.rotation.x=-Math.PI/2
  function draw(renderer:WebGLRenderer,scene:Scene,eye:PerspectiveCamera,before?:(view:PerspectiveCamera)=>void,economy=false){
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
    if(!surface.enters(frustum,bounds))return false
    if(economy)rt.setSize(small?202:312,202)
    else rt.setSize(width,height)
    camera.position.copy(eye.position);camera.position.y*=-1
    eye.getWorldDirection(aim);aim.y*=-1;aim.add(camera.position)
    camera.up.set(0,-1,0);camera.lookAt(aim);camera.updateMatrixWorld()
    camera.projectionMatrix.copy(eye.projectionMatrix)
    mirror.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    before?.(camera)
    mesh.visible=false
    try{renderer.setRenderTarget(rt);renderer.render(scene,camera)}
    finally{renderer.setRenderTarget(null);mesh.visible=true}
    return true
  }
  return {mesh,draw,boatmanWake,puntAt,dispose(){rt.dispose()}}
}
