import {Color,DoubleSide,ShaderMaterial,type Texture} from 'three'

// The study's three fixed lights never move. A shared dielectric/metal
// shader covers the ladle, tray, ceramic and tea without compiling a
// general material permutation for every type of map or finish.
const vertex=`
  varying vec2 surfaceUV;
  varying vec3 surfaceNormal,world;
  void main(){
    surfaceUV=uv;
    vec4 p=vec4(position,1.);
    vec3 n=normal;
    #ifdef USE_INSTANCING
      mat3 m=mat3(instanceMatrix);
      n=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
      p=instanceMatrix*p;
    #endif
    surfaceNormal=(vec4(normalize(normalMatrix*n),0.)*viewMatrix).xyz;
    vec4 pos=modelMatrix*p;
    world=pos.xyz;
    gl_Position=projectionMatrix*viewMatrix*pos;
  }
`
const fragment=`
  varying vec2 surfaceUV;
  varying vec3 surfaceNormal,world;
  uniform vec3 base;
  uniform sampler2D design;
  uniform float rough,metal,f0,f90;
  uniform bool pattern;
  #include <common>
  // GGX distribution, Schlick Fresnel and correlated visibility.
  vec3 lamp(vec3 n,vec3 v,vec3 l,vec3 tint,vec3 diffuse,vec3 shine,float a2,float nv){
    float nl=max(0.,dot(n,l));
    vec3 h=normalize(v+l);
    float nh=max(0.,dot(n,h));
    float vh=saturate(dot(v,h));
    float d=1.+nh*nh*(a2-1.);
    float distribution=a2*RECIPROCAL_PI/max(d*d,.0000001);
    float mask=nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2);
    vec3 edge=F_Schlick(shine,f90,vh);
    return nl*tint*(diffuse+edge*(.5*distribution/max(mask,.000001)));
  }
  void main(){
    vec3 paint=pattern?texture2D(design,surfaceUV).rgb:base;
    vec3 n=normalize(surfaceNormal)*(gl_FrontFacing?1.:-1.);
    vec3 v=normalize(cameraPosition-world);
    float nv=max(.0001,dot(n,v));
    vec3 diffuse=RECIPROCAL_PI*paint*(1.-metal);
    vec3 shine=mix(vec3(f0),paint,metal);
    vec3 hemisphere=mix(vec3(.20156,.07227,.03689),vec3(1.,1.,.84687),.5+.5*n.y);
    vec3 c=diffuse*(vec3(.329,.2707,.21891)+1.28*hemisphere);
    vec3 dn=max(abs(dFdx(n)),abs(dFdy(n)));
    float radius=min(1.,rough+max(max(dn.x,dn.y),dn.z));
    float a2=radius*radius*radius*radius;
    c+=lamp(n,v,normalize(vec3(-2.83,4.,3.1)),vec3(3.11,2.53417,1.89864),diffuse,shine,a2,nv);
    c+=lamp(n,v,normalize(vec3(2.7,1.,.9)),vec3(.36504,.89514,1.38096),diffuse,shine,a2,nv);
    c+=lamp(n,v,normalize(vec3(-.4,2.,-3.1)),vec3(4.6,2.02242,.50352),diffuse,shine,a2,nv);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
export function wareLight(pigment:number|Texture,roughness=.38,metalness=.14,f0=.04,f90=1){
  const map=typeof pigment==='number'?null:pigment
  return new ShaderMaterial({
    uniforms:{
      base:{value:new Color(typeof pigment==='number'?pigment:0xffffff)},
      design:{value:map},pattern:{value:!!map},
      rough:{value:roughness},metal:{value:metalness},f0:{value:f0},f90:{value:f90}
    },side:DoubleSide,vertexShader:vertex,fragmentShader:fragment
  })
}
